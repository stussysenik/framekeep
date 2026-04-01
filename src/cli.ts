import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";

import { buildBenchmarkArtifact, isBenchmarkArtifact } from "./domain/artifact.js";
import { buildBatchRunTargets } from "./domain/batch.js";
import { discoverBatchBenchmarkInputs } from "./domain/batch.node.js";
import {
  createBaselineManifestEntry,
  createEmptyBaselineManifest,
  isBaselineManifest,
  resolveBaselineManifestEntry,
  upsertBaselineManifestEntry
} from "./domain/baselines.js";
import {
  buildPublishedReviewIndex,
  renderPublishedReviewIndexHtml
} from "./domain/publish-index.js";
import {
  loadPublishedReviewManifests,
  refreshPublishedReviewLatestAliases
} from "./domain/publish-index.node.js";
import { buildPublishedReviewOutputs } from "./domain/publish.js";
import { buildArtifactId } from "./domain/proof.js";
import { buildArtifactMarkdownReport } from "./domain/report.js";
import { buildReviewBundle } from "./domain/review-bundle.js";
import { serializeArtifactForResearch } from "./domain/research.js";
import { loadFramekeepWorkspaceConfig } from "./domain/workspace.node.js";
import type { BenchmarkArtifact, BenchmarkRunInput, MetricComparison } from "./domain/types.js";

export interface CliIO {
  stdout(message: string): void;
  stderr(message: string): void;
}

export async function runCli(argv: string[], io: CliIO = defaultCliIO): Promise<number> {
  const [command, ...rest] = argv;

  if (!command || command === "help" || command === "--help" || command === "-h") {
    io.stdout(renderHelp());
    return 0;
  }

  if (command === "run") {
    return runBenchmarkCommand(rest, io);
  }

  if (command === "batch-run") {
    return batchRunCommand(rest, io);
  }

  if (command === "workspace-run") {
    return workspaceRunCommand(rest, io);
  }

  if (command === "export-research") {
    return exportResearchCommand(rest, io);
  }

  if (command === "report-markdown") {
    return reportMarkdownCommand(rest, io);
  }

  if (command === "accept-baseline") {
    return acceptBaselineCommand(rest, io);
  }

  if (command === "publish-index") {
    return publishIndexCommand(rest, io);
  }

  io.stderr(`Unknown command: ${command}`);
  io.stderr(renderHelp());
  return 1;
}

async function exportResearchCommand(argv: string[], io: CliIO): Promise<number> {
  const parsed = parseExportArguments(argv);

  if ("error" in parsed) {
    io.stderr(parsed.error);
    io.stderr(renderHelp());
    return 1;
  }

  const inputPath = resolve(parsed.inputPath);
  const artifact = await readJsonFile<BenchmarkArtifact>(inputPath);

  if (!isBenchmarkArtifact(artifact)) {
    io.stderr(`Expected a benchmark artifact at ${inputPath}.`);
    return 1;
  }

  const outputPath = resolve(parsed.outputPath ?? inputPath.replace(/\.json$/u, ".sexp"));
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, serializeArtifactForResearch(artifact), "utf8");
  io.stdout(`research export: ${outputPath}`);
  return 0;
}

async function reportMarkdownCommand(argv: string[], io: CliIO): Promise<number> {
  const parsed = parseReportArguments(argv);

  if ("error" in parsed) {
    io.stderr(parsed.error);
    io.stderr(renderHelp());
    return 1;
  }

  const inputPath = resolve(parsed.inputPath);
  const artifact = await readJsonFile<BenchmarkArtifact>(inputPath);

  if (!isBenchmarkArtifact(artifact)) {
    io.stderr(`Expected a benchmark artifact at ${inputPath}.`);
    return 1;
  }

  const outputPath = resolve(parsed.outputPath ?? inputPath.replace(/\.json$/u, ".md"));
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(
    outputPath,
    buildArtifactMarkdownReport(artifact, {
      includeCaptureSummary: parsed.includeCaptureSummary
    }),
    "utf8"
  );
  io.stdout(`markdown report: ${outputPath}`);
  return 0;
}

async function runBenchmarkCommand(argv: string[], io: CliIO): Promise<number> {
  const parsed = parseRunArguments(argv);

  if ("error" in parsed) {
    io.stderr(parsed.error);
    io.stderr(renderHelp());
    return 1;
  }

  const inputPath = resolve(parsed.inputPath);
  const outputPath = resolve(
    parsed.outputPath ?? defaultArtifactPath(parsed.inputPath, new Date().toISOString())
  );
  const runInput = await readJsonFile<BenchmarkRunInput>(inputPath);

  if (isBenchmarkArtifact(runInput)) {
    io.stderr(`Expected a benchmark input at ${inputPath}, but received an artifact.`);
    return 1;
  }

  const baseline = await loadResolvedBaseline({
    runInput,
    io,
    ...(parsed.baselinePath ? { baselinePath: parsed.baselinePath } : {}),
    ...(parsed.manifestPath ? { manifestPath: parsed.manifestPath } : {})
  });

  if ("error" in baseline) {
    io.stderr(baseline.error);
    return 1;
  }

  const artifact = buildBenchmarkArtifact(
    runInput,
    baseline.artifact ? { baseline: baseline.artifact } : undefined
  );
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");

  if (parsed.reportMarkdownOutputPath) {
    const reportPath = resolve(parsed.reportMarkdownOutputPath);
    await mkdir(dirname(reportPath), { recursive: true });
    await writeFile(
      reportPath,
      buildArtifactMarkdownReport(artifact, {
        includeCaptureSummary: parsed.includeCaptureSummary
      }),
      "utf8"
    );
    io.stdout(`markdown report: ${reportPath}`);
  }

  if (parsed.researchOutputPath) {
    const researchPath = resolve(parsed.researchOutputPath);
    await mkdir(dirname(researchPath), { recursive: true });
    await writeFile(researchPath, serializeArtifactForResearch(artifact), "utf8");
    io.stdout(`research export: ${researchPath}`);
  }

  if (parsed.reviewBundleOutputPath) {
    const bundlePath = resolve(parsed.reviewBundleOutputPath);
    await mkdir(dirname(bundlePath), { recursive: true });
    await writeFile(
      bundlePath,
      `${JSON.stringify(
        buildReviewBundle(artifact, {
          ...(baseline.artifact ? { comparisonArtifact: baseline.artifact } : {}),
          includeCaptureSummary: parsed.includeCaptureSummary
        }),
        null,
        2
      )}\n`,
      "utf8"
    );
    io.stdout(`review bundle: ${bundlePath}`);
  }

  if (parsed.publishDirectoryPath) {
    const publishDirectoryPath = resolve(parsed.publishDirectoryPath);
    const publishedOutputs = buildPublishedReviewOutputs(artifact, {
      ...(baseline.artifact ? { comparisonArtifact: baseline.artifact } : {}),
      publishBasePath: parsed.publishBasePath,
      ...(parsed.reviewAppPath ? { reviewAppPath: parsed.reviewAppPath } : {}),
      includeCaptureSummary: parsed.includeCaptureSummary
    });

    await mkdir(publishDirectoryPath, { recursive: true });
    await writeFile(
      join(publishDirectoryPath, publishedOutputs.layout.artifact),
      publishedOutputs.artifact,
      "utf8"
    );
    await writeFile(
      join(publishDirectoryPath, publishedOutputs.layout.reviewBundle),
      publishedOutputs.reviewBundle,
      "utf8"
    );
    await writeFile(
      join(publishDirectoryPath, publishedOutputs.layout.markdownReport),
      publishedOutputs.markdownReport,
      "utf8"
    );
    await writeFile(
      join(publishDirectoryPath, publishedOutputs.layout.researchExport),
      publishedOutputs.researchExport,
      "utf8"
    );
    await writeFile(
      join(publishDirectoryPath, publishedOutputs.layout.manifest),
      `${JSON.stringify(publishedOutputs.manifest, null, 2)}\n`,
      "utf8"
    );
    await writeFile(
      join(publishDirectoryPath, publishedOutputs.layout.reviewUrl),
      `${publishedOutputs.reviewUrl}\n`,
      "utf8"
    );
    io.stdout(`published review: ${publishDirectoryPath}`);
    io.stdout(`review url: ${publishedOutputs.reviewUrl}`);
  }

  io.stdout(renderArtifactSummary(artifact, outputPath));
  return artifact.proof.status === "pass" ? 0 : 1;
}

async function batchRunCommand(argv: string[], io: CliIO): Promise<number> {
  const parsed = parseBatchRunArguments(argv);

  if ("error" in parsed) {
    io.stderr(parsed.error);
    io.stderr(renderHelp());
    return 1;
  }

  const inputRoot = resolve(parsed.inputRoot);
  const discoveredInputs = await discoverBatchBenchmarkInputs(inputRoot);
  if (discoveredInputs.length === 0) {
    io.stderr(`No benchmark input files found under ${inputRoot}.`);
    return 1;
  }

  const artifactsRoot = resolve(parsed.artifactsRoot ?? join(inputRoot, "artifacts"));
  const publishRoot = parsed.publishRoot ? resolve(parsed.publishRoot) : undefined;
  const targets = buildBatchRunTargets(discoveredInputs, {
    artifactsRoot,
    ...(publishRoot && parsed.publishBasePath
      ? { publishRoot, publishBasePath: parsed.publishBasePath }
      : {})
  });

  let failedRuns = 0;

  for (const target of targets) {
    io.stdout(`batch input: ${target.relativeInputPath}`);

    const runArguments = [
      target.inputPath,
      "--out",
      target.artifactOutputPath,
      ...(parsed.baselinePath ? ["--baseline", parsed.baselinePath] : []),
      ...(parsed.manifestPath ? ["--manifest", parsed.manifestPath] : []),
      ...(target.publishDirectoryPath ? ["--publish-dir", target.publishDirectoryPath] : []),
      ...(target.publishBasePath ? ["--publish-base-path", target.publishBasePath] : []),
      ...(parsed.reviewAppPath ? ["--review-app-path", parsed.reviewAppPath] : []),
      ...(parsed.includeCaptureSummary ? ["--include-capture-summary"] : [])
    ];

    const exitCode = await runBenchmarkCommand(runArguments, io);
    if (exitCode !== 0) {
      failedRuns += 1;
    }
  }

  let batchExitCode = failedRuns > 0 ? 1 : 0;

  if (publishRoot) {
    const indexExitCode = await publishIndexCommand(
      [
        publishRoot,
        "--out",
        join(publishRoot, "review-index.json"),
        "--html-out",
        join(publishRoot, "index.html"),
        ...(parsed.rootLabel ? ["--root-label", parsed.rootLabel] : [])
      ],
      io
    );

    if (indexExitCode !== 0) {
      batchExitCode = 1;
    }
  }

  io.stdout(`batch summary: ${targets.length} inputs | ${failedRuns} failed`);
  return batchExitCode;
}

async function workspaceRunCommand(argv: string[], io: CliIO): Promise<number> {
  const parsed = parseWorkspaceRunArguments(argv);

  if ("error" in parsed) {
    io.stderr(parsed.error);
    io.stderr(renderHelp());
    return 1;
  }

  const configPath = resolve(parsed.configPath ?? "framekeep.workspace.json");
  const configDirectory = dirname(configPath);
  const config = await loadFramekeepWorkspaceConfig(configPath);

  return batchRunCommand(
    [
      resolve(configDirectory, config.inputRoot),
      ...(config.artifactsDir
        ? ["--artifacts-dir", resolve(configDirectory, config.artifactsDir)]
        : []),
      ...(config.baselinePath ? ["--baseline", resolve(configDirectory, config.baselinePath)] : []),
      ...(config.manifestPath ? ["--manifest", resolve(configDirectory, config.manifestPath)] : []),
      ...(config.publishRoot ? ["--publish-root", resolve(configDirectory, config.publishRoot)] : []),
      ...(config.publishBasePath ? ["--publish-base-path", config.publishBasePath] : []),
      ...(config.reviewAppPath ? ["--review-app-path", config.reviewAppPath] : []),
      ...(config.rootLabel ? ["--root-label", config.rootLabel] : []),
      ...(config.includeCaptureSummary ? ["--include-capture-summary"] : [])
    ],
    io
  );
}

async function acceptBaselineCommand(argv: string[], io: CliIO): Promise<number> {
  const parsed = parseAcceptBaselineArguments(argv);

  if ("error" in parsed) {
    io.stderr(parsed.error);
    io.stderr(renderHelp());
    return 1;
  }

  const sourceArtifactPath = resolve(parsed.artifactPath);
  const manifestPath = resolve(parsed.manifestPath ?? "baselines/manifest.json");
  const manifestDirectory = dirname(manifestPath);
  const artifact = await readJsonFile<BenchmarkArtifact>(sourceArtifactPath);

  if (!isBenchmarkArtifact(artifact)) {
    io.stderr(`Expected a benchmark artifact at ${sourceArtifactPath}.`);
    return 1;
  }

  const acceptedAt = parsed.acceptedAt ?? new Date().toISOString();
  const storageDirectory = resolve(parsed.copyTo ?? join(manifestDirectory, "artifacts"));
  const storedArtifactPath = join(
    storageDirectory,
    artifact.scene.id,
    `${sanitizeTimestamp(acceptedAt)}.json`
  );

  await mkdir(dirname(storedArtifactPath), { recursive: true });
  await copyFile(sourceArtifactPath, storedArtifactPath);

  const existingManifest = await readOptionalJsonFile(manifestPath);
  if (existingManifest !== undefined && !isBaselineManifest(existingManifest)) {
    io.stderr(`Expected a baseline manifest at ${manifestPath}.`);
    return 1;
  }

  const manifest = existingManifest ?? createEmptyBaselineManifest();
  const nextManifest = upsertBaselineManifestEntry(
    manifest,
    createBaselineManifestEntry(artifact, {
      artifactPath: relative(manifestDirectory, storedArtifactPath),
      acceptedAt,
      ...(parsed.revision ? { revision: parsed.revision } : {}),
      notes: parsed.note ? [parsed.note] : []
    })
  );

  await mkdir(manifestDirectory, { recursive: true });
  await writeFile(manifestPath, `${JSON.stringify(nextManifest, null, 2)}\n`, "utf8");

  io.stdout(
    [
      `accepted baseline: ${buildArtifactId(artifact)}`,
      `manifest: ${manifestPath}`,
      `stored artifact: ${storedArtifactPath}`
    ].join("\n")
  );
  return 0;
}

async function publishIndexCommand(argv: string[], io: CliIO): Promise<number> {
  const parsed = parsePublishIndexArguments(argv);

  if ("error" in parsed) {
    io.stderr(parsed.error);
    io.stderr(renderHelp());
    return 1;
  }

  const rootDirectory = resolve(parsed.rootDirectory);
  const loadedManifests = await loadPublishedReviewManifests(rootDirectory);
  if (loadedManifests.length === 0) {
    io.stderr(`No published review manifests found under ${rootDirectory}.`);
    return 1;
  }

  const index = buildPublishedReviewIndex(loadedManifests, {
    ...(parsed.rootLabel ? { rootLabel: parsed.rootLabel } : {})
  });
  const outputPath = resolve(parsed.outputPath ?? join(rootDirectory, "review-index.json"));
  const htmlOutputPath = resolve(parsed.htmlOutputPath ?? join(rootDirectory, "index.html"));

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(index, null, 2)}\n`, "utf8");
  await mkdir(dirname(htmlOutputPath), { recursive: true });
  await writeFile(htmlOutputPath, renderPublishedReviewIndexHtml(index), "utf8");
  const latestAliases = await refreshPublishedReviewLatestAliases(rootDirectory, loadedManifests);

  io.stdout(`review index: ${outputPath}`);
  io.stdout(`review catalog: ${htmlOutputPath}`);
  io.stdout(`latest aliases: ${latestAliases.length}`);
  return 0;
}

function parseRunArguments(argv: string[]):
  | {
      inputPath: string;
      outputPath?: string;
      baselinePath?: string;
      manifestPath?: string;
      reportMarkdownOutputPath?: string;
      researchOutputPath?: string;
      reviewBundleOutputPath?: string;
      publishDirectoryPath?: string;
      publishBasePath: string;
      reviewAppPath?: string;
      includeCaptureSummary: boolean;
    }
  | { error: string } {
  const [inputPath, ...rest] = argv;

  if (!inputPath) {
    return { error: "Missing benchmark input path." };
  }

  let outputPath: string | undefined;
  let baselinePath: string | undefined;
  let manifestPath: string | undefined;
  let reportMarkdownOutputPath: string | undefined;
  let researchOutputPath: string | undefined;
  let reviewBundleOutputPath: string | undefined;
  let publishDirectoryPath: string | undefined;
  let publishBasePath: string | undefined;
  let reviewAppPath: string | undefined;
  let includeCaptureSummary = false;

  for (let index = 0; index < rest.length; index += 1) {
    const argument = rest[index];
    const next = rest[index + 1];

    if (argument === "--out") {
      if (!next) {
        return { error: "Missing value after --out." };
      }

      outputPath = next;
      index += 1;
      continue;
    }

    if (argument === "--baseline") {
      if (!next) {
        return { error: "Missing value after --baseline." };
      }

      baselinePath = next;
      index += 1;
      continue;
    }

    if (argument === "--manifest") {
      if (!next) {
        return { error: "Missing value after --manifest." };
      }

      manifestPath = next;
      index += 1;
      continue;
    }

    if (argument === "--report-markdown-out") {
      if (!next) {
        return { error: "Missing value after --report-markdown-out." };
      }

      reportMarkdownOutputPath = next;
      index += 1;
      continue;
    }

    if (argument === "--research-out") {
      if (!next) {
        return { error: "Missing value after --research-out." };
      }

      researchOutputPath = next;
      index += 1;
      continue;
    }

    if (argument === "--review-bundle-out") {
      if (!next) {
        return { error: "Missing value after --review-bundle-out." };
      }

      reviewBundleOutputPath = next;
      index += 1;
      continue;
    }

    if (argument === "--publish-dir") {
      if (!next) {
        return { error: "Missing value after --publish-dir." };
      }

      publishDirectoryPath = next;
      index += 1;
      continue;
    }

    if (argument === "--publish-base-path") {
      if (!next) {
        return { error: "Missing value after --publish-base-path." };
      }

      publishBasePath = next;
      index += 1;
      continue;
    }

    if (argument === "--review-app-path") {
      if (!next) {
        return { error: "Missing value after --review-app-path." };
      }

      reviewAppPath = next;
      index += 1;
      continue;
    }

    if (argument === "--include-capture-summary") {
      includeCaptureSummary = true;
      continue;
    }

    return { error: `Unknown argument: ${argument}` };
  }

  if (publishDirectoryPath && !publishBasePath) {
    return { error: "--publish-dir requires --publish-base-path." };
  }

  if (publishBasePath && !publishDirectoryPath) {
    return { error: "--publish-base-path requires --publish-dir." };
  }

  if (reviewAppPath && !publishDirectoryPath) {
    return { error: "--review-app-path requires --publish-dir." };
  }

  if (
    includeCaptureSummary &&
    !reportMarkdownOutputPath &&
    !reviewBundleOutputPath &&
    !publishDirectoryPath
  ) {
    return {
      error:
        "--include-capture-summary requires --report-markdown-out, --review-bundle-out, or --publish-dir."
    };
  }

  return {
    inputPath,
    ...(outputPath ? { outputPath } : {}),
    ...(baselinePath ? { baselinePath } : {}),
    ...(manifestPath ? { manifestPath } : {}),
    ...(reportMarkdownOutputPath ? { reportMarkdownOutputPath } : {}),
    ...(researchOutputPath ? { researchOutputPath } : {}),
    ...(reviewBundleOutputPath ? { reviewBundleOutputPath } : {}),
    ...(publishDirectoryPath ? { publishDirectoryPath } : {}),
    publishBasePath: publishBasePath ?? "",
    ...(reviewAppPath ? { reviewAppPath } : {}),
    includeCaptureSummary
  };
}

function parseBatchRunArguments(argv: string[]):
  | {
      inputRoot: string;
      artifactsRoot?: string;
      baselinePath?: string;
      manifestPath?: string;
      publishRoot?: string;
      publishBasePath?: string;
      reviewAppPath?: string;
      rootLabel?: string;
      includeCaptureSummary: boolean;
    }
  | { error: string } {
  const [inputRoot, ...rest] = argv;

  if (!inputRoot) {
    return { error: "Missing benchmark input root directory." };
  }

  let artifactsRoot: string | undefined;
  let baselinePath: string | undefined;
  let manifestPath: string | undefined;
  let publishRoot: string | undefined;
  let publishBasePath: string | undefined;
  let reviewAppPath: string | undefined;
  let rootLabel: string | undefined;
  let includeCaptureSummary = false;

  for (let index = 0; index < rest.length; index += 1) {
    const argument = rest[index];
    const next = rest[index + 1];

    if (
      argument === "--artifacts-dir" ||
      argument === "--baseline" ||
      argument === "--manifest" ||
      argument === "--publish-root" ||
      argument === "--publish-base-path" ||
      argument === "--review-app-path" ||
      argument === "--root-label"
    ) {
      if (!next) {
        return { error: `Missing value after ${argument}.` };
      }

      if (argument === "--artifacts-dir") {
        artifactsRoot = next;
      } else if (argument === "--baseline") {
        baselinePath = next;
      } else if (argument === "--manifest") {
        manifestPath = next;
      } else if (argument === "--publish-root") {
        publishRoot = next;
      } else if (argument === "--publish-base-path") {
        publishBasePath = next;
      } else if (argument === "--review-app-path") {
        reviewAppPath = next;
      } else {
        rootLabel = next;
      }

      index += 1;
      continue;
    }

    if (argument === "--include-capture-summary") {
      includeCaptureSummary = true;
      continue;
    }

    return { error: `Unknown argument: ${argument}` };
  }

  if (publishRoot && !publishBasePath) {
    return { error: "--publish-root requires --publish-base-path." };
  }

  if (publishBasePath && !publishRoot) {
    return { error: "--publish-base-path requires --publish-root." };
  }

  if (reviewAppPath && !publishRoot) {
    return { error: "--review-app-path requires --publish-root." };
  }

  if (rootLabel && !publishRoot) {
    return { error: "--root-label requires --publish-root." };
  }

  if (includeCaptureSummary && !publishRoot) {
    return { error: "--include-capture-summary requires --publish-root." };
  }

  return {
    inputRoot,
    ...(artifactsRoot ? { artifactsRoot } : {}),
    ...(baselinePath ? { baselinePath } : {}),
    ...(manifestPath ? { manifestPath } : {}),
    ...(publishRoot ? { publishRoot } : {}),
    ...(publishBasePath ? { publishBasePath } : {}),
    ...(reviewAppPath ? { reviewAppPath } : {}),
    ...(rootLabel ? { rootLabel } : {}),
    includeCaptureSummary
  };
}

function parseWorkspaceRunArguments(argv: string[]):
  | { configPath?: string }
  | { error: string } {
  let configPath: string | undefined;

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const next = argv[index + 1];

    if (argument === "--config") {
      if (!next) {
        return { error: "Missing value after --config." };
      }

      configPath = next;
      index += 1;
      continue;
    }

    return { error: `Unknown argument: ${argument}` };
  }

  return configPath ? { configPath } : {};
}

function parsePublishIndexArguments(argv: string[]):
  | {
      rootDirectory: string;
      outputPath?: string;
      htmlOutputPath?: string;
      rootLabel?: string;
    }
  | { error: string } {
  const [rootDirectory, ...rest] = argv;

  if (!rootDirectory) {
    return { error: "Missing published review root directory." };
  }

  let outputPath: string | undefined;
  let htmlOutputPath: string | undefined;
  let rootLabel: string | undefined;

  for (let index = 0; index < rest.length; index += 1) {
    const argument = rest[index];
    const next = rest[index + 1];

    if (argument === "--out" || argument === "--html-out" || argument === "--root-label") {
      if (!next) {
        return { error: `Missing value after ${argument}.` };
      }

      if (argument === "--out") {
        outputPath = next;
      } else if (argument === "--html-out") {
        htmlOutputPath = next;
      } else {
        rootLabel = next;
      }

      index += 1;
      continue;
    }

    return { error: `Unknown argument: ${argument}` };
  }

  return {
    rootDirectory,
    ...(outputPath ? { outputPath } : {}),
    ...(htmlOutputPath ? { htmlOutputPath } : {}),
    ...(rootLabel ? { rootLabel } : {})
  };
}

function parseExportArguments(argv: string[]):
  | { inputPath: string; outputPath?: string }
  | { error: string } {
  const [inputPath, ...rest] = argv;

  if (!inputPath) {
    return { error: "Missing artifact path." };
  }

  let outputPath: string | undefined;

  for (let index = 0; index < rest.length; index += 1) {
    const argument = rest[index];
    const next = rest[index + 1];

    if (argument === "--out") {
      if (!next) {
        return { error: "Missing value after --out." };
      }

      outputPath = next;
      index += 1;
      continue;
    }

    return { error: `Unknown argument: ${argument}` };
  }

  return {
    inputPath,
    ...(outputPath ? { outputPath } : {})
  };
}

function parseAcceptBaselineArguments(argv: string[]):
  | {
      artifactPath: string;
      manifestPath?: string;
      copyTo?: string;
      acceptedAt?: string;
      revision?: string;
      note?: string;
    }
  | { error: string } {
  const [artifactPath, ...rest] = argv;

  if (!artifactPath) {
    return { error: "Missing artifact path." };
  }

  let manifestPath: string | undefined;
  let copyTo: string | undefined;
  let acceptedAt: string | undefined;
  let revision: string | undefined;
  let note: string | undefined;

  for (let index = 0; index < rest.length; index += 1) {
    const argument = rest[index];
    const next = rest[index + 1];

    if (
      argument === "--manifest" ||
      argument === "--copy-to" ||
      argument === "--accepted-at" ||
      argument === "--revision" ||
      argument === "--note"
    ) {
      if (!next) {
        return { error: `Missing value after ${argument}.` };
      }

      if (argument === "--manifest") {
        manifestPath = next;
      } else if (argument === "--copy-to") {
        copyTo = next;
      } else if (argument === "--accepted-at") {
        acceptedAt = next;
      } else if (argument === "--revision") {
        revision = next;
      } else if (argument === "--note") {
        note = next;
      }

      index += 1;
      continue;
    }

    return { error: `Unknown argument: ${argument}` };
  }

  return {
    artifactPath,
    ...(manifestPath ? { manifestPath } : {}),
    ...(copyTo ? { copyTo } : {}),
    ...(acceptedAt ? { acceptedAt } : {}),
    ...(revision ? { revision } : {}),
    ...(note ? { note } : {})
  };
}

function parseReportArguments(argv: string[]):
  | { inputPath: string; outputPath?: string; includeCaptureSummary: boolean }
  | { error: string } {
  const [inputPath, ...rest] = argv;

  if (!inputPath) {
    return { error: "Missing artifact path." };
  }

  let outputPath: string | undefined;
  let includeCaptureSummary = false;

  for (let index = 0; index < rest.length; index += 1) {
    const argument = rest[index];
    const next = rest[index + 1];

    if (argument === "--out") {
      if (!next) {
        return { error: "Missing value after --out." };
      }

      outputPath = next;
      index += 1;
      continue;
    }

    if (argument === "--include-capture-summary") {
      includeCaptureSummary = true;
      continue;
    }

    return { error: `Unknown argument: ${argument}` };
  }

  return {
    inputPath,
    ...(outputPath ? { outputPath } : {}),
    includeCaptureSummary
  };
}

async function readJsonFile<T>(filePath: string): Promise<T> {
  const raw = await readFile(filePath, "utf8");
  return JSON.parse(raw) as T;
}

async function readOptionalJsonFile(filePath: string): Promise<unknown | undefined> {
  try {
    return await readJsonFile(filePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return undefined;
    }

    throw error;
  }
}

async function loadResolvedBaseline(options: {
  baselinePath?: string;
  manifestPath?: string;
  runInput: BenchmarkRunInput;
  io: CliIO;
}): Promise<{ artifact?: BenchmarkArtifact } | { error: string }> {
  if (options.baselinePath) {
    const artifact = await readJsonFile<BenchmarkArtifact>(resolve(options.baselinePath));
    if (!isBenchmarkArtifact(artifact)) {
      return { error: `Expected a benchmark artifact at ${options.baselinePath}.` };
    }

    return { artifact };
  }

  if (!options.manifestPath) {
    return {};
  }

  const manifestPath = resolve(options.manifestPath);
  const rawManifest = await readOptionalJsonFile(manifestPath);
  if (rawManifest === undefined) {
    return { error: `No baseline manifest found at ${manifestPath}.` };
  }

  if (!isBaselineManifest(rawManifest)) {
    return { error: `Expected a baseline manifest at ${manifestPath}.` };
  }

  const entry = resolveBaselineManifestEntry(rawManifest, options.runInput.scene);
  if (!entry) {
    options.io.stdout(
      `baseline manifest loaded, but no accepted baseline matches ${options.runInput.scene.id}`
    );
    return {};
  }

  const artifactPath = resolve(dirname(manifestPath), entry.artifactPath);
  const artifact = await readJsonFile<BenchmarkArtifact>(artifactPath);
  if (!isBenchmarkArtifact(artifact)) {
    return { error: `Expected a benchmark artifact at ${artifactPath}.` };
  }

  options.io.stdout(`using accepted baseline ${entry.artifactId}`);
  return { artifact };
}

function renderArtifactSummary(artifact: BenchmarkArtifact, outputPath: string): string {
  const lines: string[] = [];

  lines.push(
    `${artifact.scene.name} [${artifact.scene.benchmarkTag}] ${artifact.proof.status.toUpperCase()}`
  );
  lines.push(`artifact: ${outputPath}`);
  lines.push(
    `frames: ${artifact.metrics.frameCount} | p50 ${artifact.metrics.p50FrameMs}ms | p95 ${artifact.metrics.p95FrameMs}ms | p99 ${artifact.metrics.p99FrameMs}ms`
  );
  lines.push(
    `stdev: ${artifact.metrics.standardDeviationMs}ms | warm/cold delta: ${artifact.metrics.warmColdDeltaMs ?? "n/a"}ms`
  );

  if (artifact.proof.baselineComparison) {
    lines.push(`baseline: ${artifact.proof.baselineComparison.baselineId}`);

    for (const comparison of artifact.proof.baselineComparison.metrics) {
      lines.push(`compare: ${renderMetricComparison(comparison)}`);
    }

    if (artifact.proof.baselineComparison.checksumMatches !== null) {
      lines.push(
        `checksum: ${
          artifact.proof.baselineComparison.checksumMatches ? "match" : "diverged"
        }`
      );
    }
  }

  if (artifact.inspection.findings.length > 0) {
    lines.push(`inspection findings: ${artifact.inspection.findings.length}`);
  }

  const failingChecks = artifact.proof.checks.filter((check) => check.status === "fail");
  for (const check of failingChecks) {
    lines.push(`fail: ${check.message}`);
  }

  if (failingChecks.length === 0) {
    lines.push(`proof: all configured checks passed`);
  }

  lines.push(`artifact id: ${buildArtifactId(artifact)}`);
  return lines.join("\n");
}

function renderMetricComparison(comparison: MetricComparison): string {
  const deltaLabel = comparison.delta > 0 ? `+${comparison.delta}` : `${comparison.delta}`;
  const budgetLabel =
    comparison.allowedRegressionMs !== undefined
      ? ` (budget ${comparison.allowedRegressionMs}ms)`
      : "";

  return `${comparison.metric} ${deltaLabel}ms vs baseline${budgetLabel}`;
}

function defaultArtifactPath(inputPath: string, createdAt: string): string {
  const sanitizedTimestamp = createdAt.replaceAll(":", "-");
  const baseName = inputPath.replace(/\.json$/u, "");
  return `${baseName}.${sanitizedTimestamp}.artifact.json`;
}

function renderHelp(): string {
  return [
    "framekeep",
    "",
    "Usage:",
    "  framekeep run <input.json> [--baseline <artifact.json>] [--manifest <manifest.json>] [--out <artifact.json>]",
    "    [--report-markdown-out <report.md>] [--research-out <artifact.sexp>] [--review-bundle-out <bundle.json>]",
    "    [--publish-dir <dir> --publish-base-path <site-path> [--review-app-path <path>]]",
    "    [--include-capture-summary]",
    "  framekeep batch-run <input-root-dir> [--artifacts-dir <dir>] [--baseline <artifact.json>]",
    "    [--manifest <manifest.json>] [--publish-root <dir> --publish-base-path <site-path>]",
    "    [--review-app-path <path>] [--root-label <label>] [--include-capture-summary]",
    "  framekeep workspace-run [--config <workspace.json>]",
    "  framekeep publish-index <published-root-dir> [--out <index.json>] [--html-out <index.html>]",
    "    [--root-label <label>]",
    "  framekeep export-research <artifact.json> [--out <artifact.sexp>]",
    "  framekeep report-markdown <artifact.json> [--out <report.md>] [--include-capture-summary]",
    "  framekeep accept-baseline <artifact.json> [--manifest <manifest.json>] [--copy-to <dir>]",
    "",
    "The run command loads a benchmark input, computes p50/p95/p99 and variance metrics,",
    "evaluates proof thresholds, and writes a stable JSON artifact for local review or CI.",
    "It can also emit a Markdown operator report, Lisp-readable research export, self-contained review bundle,",
    "and a publish-ready review directory from the same run.",
    "The batch-run command scans a directory of benchmark inputs and reuses the same run and publish workflows for each file.",
    "The workspace-run command loads a checked workspace config and executes the batch operator path.",
    "The publish-index command scans published review directories, emits static JSON and HTML catalogs,",
    "and refreshes stable latest-review aliases for the newest run of each scene.",
    "The export-research command turns an artifact into a Lisp-readable S-expression dataset.",
    "The report-markdown command turns an artifact into a review-friendly Markdown report.",
    "The accept-baseline command stores an artifact in the accepted-baseline manifest for later runs."
  ].join("\n");
}

function sanitizeTimestamp(value: string): string {
  return value.replaceAll(":", "-");
}

const defaultCliIO: CliIO = {
  stdout(message) {
    process.stdout.write(`${message}\n`);
  },
  stderr(message) {
    process.stderr.write(`${message}\n`);
  }
};

if (import.meta.url === `file://${process.argv[1]}`) {
  runCli(process.argv.slice(2)).then((exitCode) => {
    process.exitCode = exitCode;
  });
}
