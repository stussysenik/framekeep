import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { buildBenchmarkArtifact } from "./domain/artifact.js";
import { isBaselineManifest } from "./domain/baselines.js";
import { serializeBenchmarkRunInput } from "./domain/exports.js";
import { buildPublishedReviewOutputs } from "./domain/publish.js";
import type { PublishedReviewIndex } from "./domain/publish-index.js";
import type { PublishedReviewManifest } from "./domain/publish.js";
import { isReviewBundle } from "./domain/review-bundle.js";
import { runCli } from "./cli.js";
import type { BenchmarkArtifact, BenchmarkRunInput } from "./domain/types.js";

test("runCli writes an artifact and returns success for a passing run", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const inputPath = join(directory, "input.json");
  const outputPath = join(directory, "artifact.json");
  const messages: string[] = [];

  await writeFile(inputPath, `${JSON.stringify(buildPassingInput(), null, 2)}\n`, "utf8");

  const exitCode = await runCli(["run", inputPath, "--out", outputPath], {
    stdout(message) {
      messages.push(message);
    },
    stderr(message) {
      messages.push(message);
    }
  });

  const rawArtifact = await readFile(outputPath, "utf8");
  const artifact = JSON.parse(rawArtifact) as BenchmarkArtifact;

  assert.equal(exitCode, 0);
  assert.equal(artifact.schemaVersion, "framekeep.run.v1");
  assert.equal(messages.some((message) => message.includes("proof: all configured checks passed")), true);
});

test("runCli accepts a serialized benchmark input export without manual translation", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const inputPath = join(directory, "campus.input.json");
  const outputPath = join(directory, "artifact.json");

  await writeFile(inputPath, serializeBenchmarkRunInput(buildPassingInput()), "utf8");

  const exitCode = await runCli(["run", inputPath, "--out", outputPath]);
  const rawArtifact = await readFile(outputPath, "utf8");
  const artifact = JSON.parse(rawArtifact) as BenchmarkArtifact;

  assert.equal(exitCode, 0);
  assert.equal(artifact.scene.id, "campus-review");
  assert.equal(artifact.schemaVersion, "framekeep.run.v1");
});

test("runCli returns failure for a regression against an accepted baseline", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const baselinePath = join(directory, "baseline.json");
  const inputPath = join(directory, "input.json");
  const outputPath = join(directory, "artifact.json");
  const messages: string[] = [];

  const baseline = buildBenchmarkArtifact(buildPassingInput(), {
    createdAt: "2026-04-01T15:00:00.000Z"
  });

  await writeFile(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
  await writeFile(inputPath, `${JSON.stringify(buildFailingInput(), null, 2)}\n`, "utf8");

  const exitCode = await runCli(
    ["run", inputPath, "--baseline", baselinePath, "--out", outputPath],
    {
      stdout(message) {
        messages.push(message);
      },
      stderr(message) {
        messages.push(message);
      }
    }
  );

  assert.equal(exitCode, 1);
  assert.equal(messages.some((message) => message.includes("fail:")), true);
});

test("runCli can emit bundled operator outputs during a benchmark run", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const inputPath = join(directory, "input.json");
  const outputPath = join(directory, "artifact.json");
  const reportPath = join(directory, "artifact.md");
  const researchPath = join(directory, "artifact.sexp");
  const messages: string[] = [];

  await writeFile(inputPath, `${JSON.stringify(buildPassingInput(), null, 2)}\n`, "utf8");

  const exitCode = await runCli(
    [
      "run",
      inputPath,
      "--out",
      outputPath,
      "--report-markdown-out",
      reportPath,
      "--research-out",
      researchPath,
      "--include-capture-summary"
    ],
    {
      stdout(message) {
        messages.push(message);
      },
      stderr(message) {
        messages.push(message);
      }
    }
  );

  const report = await readFile(reportPath, "utf8");
  const researchExport = await readFile(researchPath, "utf8");

  assert.equal(exitCode, 0);
  assert.match(report, /^# Framekeep Report: Campus Review/m);
  assert.match(report, /## Capture Summary/);
  assert.match(researchExport, /\(:schema-version "framekeep\.research\.v1"/);
  assert.equal(messages.some((message) => message.includes("markdown report:")), true);
  assert.equal(messages.some((message) => message.includes("research export:")), true);
});

test("runCli can emit a self-contained review bundle during a benchmark run", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const baselinePath = join(directory, "baseline.json");
  const inputPath = join(directory, "input.json");
  const outputPath = join(directory, "artifact.json");
  const bundlePath = join(directory, "review-bundle.json");
  const messages: string[] = [];

  const baseline = buildBenchmarkArtifact(buildPassingInput(), {
    createdAt: "2026-04-01T15:00:00.000Z"
  });

  await writeFile(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
  await writeFile(inputPath, `${JSON.stringify(buildPassingInput(), null, 2)}\n`, "utf8");

  const exitCode = await runCli(
    [
      "run",
      inputPath,
      "--baseline",
      baselinePath,
      "--out",
      outputPath,
      "--review-bundle-out",
      bundlePath,
      "--include-capture-summary"
    ],
    {
      stdout(message) {
        messages.push(message);
      },
      stderr(message) {
        messages.push(message);
      }
    }
  );

  const bundle = JSON.parse(await readFile(bundlePath, "utf8")) as unknown;

  assert.equal(exitCode, 0);
  assert.equal(isReviewBundle(bundle), true);
  if (isReviewBundle(bundle)) {
    assert.equal(bundle.metadata.includedComparisonArtifact, true);
    assert.equal(bundle.metadata.includesCaptureSummary, true);
    assert.equal(bundle.comparisonArtifact?.createdAt, "2026-04-01T15:00:00.000Z");
    assert.match(bundle.markdownReport, /## Capture Summary/);
    assert.match(bundle.researchExport, /\(:schema-version "framekeep\.research\.v1"/);
  }
  assert.equal(messages.some((message) => message.includes("review bundle:")), true);
});

test("runCli can publish a stable review directory from the same run", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const baselinePath = join(directory, "baseline.json");
  const inputPath = join(directory, "input.json");
  const outputPath = join(directory, "artifact.json");
  const publishDirectory = join(directory, "published-review");
  const messages: string[] = [];

  const baseline = buildBenchmarkArtifact(buildPassingInput(), {
    createdAt: "2026-04-01T15:00:00.000Z"
  });

  await writeFile(baselinePath, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
  await writeFile(inputPath, `${JSON.stringify(buildPassingInput(), null, 2)}\n`, "utf8");

  const exitCode = await runCli(
    [
      "run",
      inputPath,
      "--baseline",
      baselinePath,
      "--out",
      outputPath,
      "--publish-dir",
      publishDirectory,
      "--publish-base-path",
      "/artifacts/cad-campus/daily-run",
      "--review-app-path",
      "/review/",
      "--include-capture-summary"
    ],
    {
      stdout(message) {
        messages.push(message);
      },
      stderr(message) {
        messages.push(message);
      }
    }
  );

  const artifactCopy = JSON.parse(
    await readFile(join(publishDirectory, "artifact.json"), "utf8")
  ) as BenchmarkArtifact;
  const bundle = JSON.parse(
    await readFile(join(publishDirectory, "review-bundle.json"), "utf8")
  ) as unknown;
  const report = await readFile(join(publishDirectory, "report.md"), "utf8");
  const researchExport = await readFile(join(publishDirectory, "research.sexp"), "utf8");
  const manifest = JSON.parse(
    await readFile(join(publishDirectory, "review-manifest.json"), "utf8")
  ) as PublishedReviewManifest;
  const reviewUrl = await readFile(join(publishDirectory, "review-url.txt"), "utf8");

  assert.equal(exitCode, 0);
  assert.equal(artifactCopy.schemaVersion, "framekeep.run.v1");
  assert.equal(isReviewBundle(bundle), true);
  if (isReviewBundle(bundle)) {
    assert.equal(bundle.metadata.includedComparisonArtifact, true);
  }
  assert.match(report, /^# Framekeep Report: Campus Review/m);
  assert.match(report, /## Capture Summary/);
  assert.match(researchExport, /\(:schema-version "framekeep\.research\.v1"/);
  assert.equal(manifest.schemaVersion, "framekeep.review-publish.v1");
  assert.equal(manifest.urls.artifact, "/artifacts/cad-campus/daily-run/artifact.json");
  assert.equal(
    manifest.urls.review,
    "/review/?primary=%2Fartifacts%2Fcad-campus%2Fdaily-run%2Freview-bundle.json"
  );
  assert.equal(
    reviewUrl.trim(),
    "/review/?primary=%2Fartifacts%2Fcad-campus%2Fdaily-run%2Freview-bundle.json"
  );
  assert.equal(messages.some((message) => message.includes("published review:")), true);
  assert.equal(messages.some((message) => message.includes("review url:")), true);
});

test("runCli can build a static index for published review directories", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const publishRoot = join(directory, "published");
  const jsonOutputPath = join(publishRoot, "review-index.json");
  const htmlOutputPath = join(publishRoot, "index.html");
  const messages: string[] = [];

  await writePublishedReviewDirectory(
    publishRoot,
    "run-a",
    "/artifacts/published/run-a",
    "older",
    "2026-04-02T09:00:00.000Z",
    "2026-04-02T09:05:00.000Z"
  );
  await writePublishedReviewDirectory(
    publishRoot,
    "run-b",
    "/artifacts/published/run-b",
    "newer",
    "2026-04-02T10:00:00.000Z",
    "2026-04-02T10:05:00.000Z"
  );

  const exitCode = await runCli(
    ["publish-index", publishRoot, "--out", jsonOutputPath, "--html-out", htmlOutputPath],
    {
      stdout(message) {
        messages.push(message);
      },
      stderr(message) {
        messages.push(message);
      }
    }
  );

  const index = JSON.parse(await readFile(jsonOutputPath, "utf8")) as PublishedReviewIndex;
  const html = await readFile(htmlOutputPath, "utf8");
  const latestManifest = JSON.parse(
    await readFile(join(publishRoot, "latest", "campus-review", "review-manifest.json"), "utf8")
  ) as PublishedReviewManifest;

  assert.equal(exitCode, 0);
  assert.equal(index.schemaVersion, "framekeep.review-publish-index.v1");
  assert.equal(index.entryCount, 2);
  assert.equal(index.sceneCount, 1);
  assert.equal(index.entries[0]?.publishedPath, "run-b");
  assert.equal(index.latestScenes[0]?.sourcePublishedPath, "run-b");
  assert.equal(index.latestScenes[0]?.aliasPath, "latest/campus-review");
  assert.equal(
    index.latestScenes[0]?.latestUrls.review,
    "/review/?primary=%2Fartifacts%2Fpublished%2Flatest%2Fcampus-review%2Freview-bundle.json"
  );
  assert.match(html, /Framekeep Published Reviews/);
  assert.match(html, /Open Review/);
  assert.match(html, /Open Stable Review/);
  assert.match(
    html,
    /\/review\/\?primary=%2Fartifacts%2Fpublished%2Flatest%2Fcampus-review%2Freview-bundle\.json/
  );
  assert.equal(
    latestManifest.urls.review,
    "/review/?primary=%2Fartifacts%2Fpublished%2Flatest%2Fcampus-review%2Freview-bundle.json"
  );
  assert.equal(messages.some((message) => message.includes("review index:")), true);
  assert.equal(messages.some((message) => message.includes("review catalog:")), true);

  const secondExitCode = await runCli(
    ["publish-index", publishRoot, "--out", jsonOutputPath, "--html-out", htmlOutputPath],
    {
      stdout() {},
      stderr() {}
    }
  );
  const secondIndex = JSON.parse(await readFile(jsonOutputPath, "utf8")) as PublishedReviewIndex;

  assert.equal(secondExitCode, 0);
  assert.equal(secondIndex.entryCount, 2);
});

test("runCli can batch-run a directory of benchmark inputs and refresh the publish index", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const inputRoot = join(directory, "inputs");
  const artifactsRoot = join(directory, "artifacts", "batch");
  const publishRoot = join(directory, "artifacts", "published");
  const messages: string[] = [];

  await mkdir(join(inputRoot, "campus"), { recursive: true });
  await writeFile(
    join(inputRoot, "campus", "cad.input.json"),
    `${JSON.stringify(buildPassingInput(), null, 2)}\n`,
    "utf8"
  );
  await writeFile(
    join(inputRoot, "atrium.input.json"),
    `${JSON.stringify(buildAlternativePassingInput(), null, 2)}\n`,
    "utf8"
  );

  const exitCode = await runCli(
    [
      "batch-run",
      inputRoot,
      "--artifacts-dir",
      artifactsRoot,
      "--publish-root",
      publishRoot,
      "--publish-base-path",
      "/artifacts/published",
      "--review-app-path",
      "/review/",
      "--root-label",
      "Batch Reviews",
      "--include-capture-summary"
    ],
    {
      stdout(message) {
        messages.push(message);
      },
      stderr(message) {
        messages.push(message);
      }
    }
  );

  const batchArtifact = JSON.parse(
    await readFile(join(artifactsRoot, "campus", "cad.artifact.json"), "utf8")
  ) as BenchmarkArtifact;
  const secondArtifact = JSON.parse(
    await readFile(join(artifactsRoot, "atrium.artifact.json"), "utf8")
  ) as BenchmarkArtifact;
  const index = JSON.parse(
    await readFile(join(publishRoot, "review-index.json"), "utf8")
  ) as PublishedReviewIndex;
  const html = await readFile(join(publishRoot, "index.html"), "utf8");

  assert.equal(exitCode, 0);
  assert.equal(batchArtifact.scene.id, "campus-review");
  assert.equal(secondArtifact.scene.id, "atrium-review");
  assert.equal(index.entryCount, 2);
  assert.equal(index.rootLabel, "Batch Reviews");
  assert.equal(
    index.entries.some((entry) => entry.publishedPath === "campus/cad"),
    true
  );
  assert.equal(
    index.entries.some((entry) => entry.publishedPath === "atrium"),
    true
  );
  assert.match(html, /Batch Reviews/);
  assert.equal(messages.some((message) => message.includes("batch summary: 2 inputs")), true);
  assert.equal(messages.some((message) => message.includes("review index:")), true);
});

test("runCli workspace-run loads a checked config and executes the batch workflow", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const inputRoot = join(directory, "inputs");
  const publishRoot = join(directory, "artifacts", "published");
  const workspaceConfigPath = join(directory, "framekeep.workspace.json");
  const messages: string[] = [];
  const originalCwd = process.cwd();

  await mkdir(inputRoot, { recursive: true });
  await writeFile(
    join(inputRoot, "campus.input.json"),
    `${JSON.stringify(buildPassingInput(), null, 2)}\n`,
    "utf8"
  );
  await writeFile(
    workspaceConfigPath,
    `${JSON.stringify(
      {
        schemaVersion: "framekeep.workspace.v1",
        inputRoot: "inputs",
        artifactsDir: "artifacts/workspace",
        publishRoot: "artifacts/published",
        publishBasePath: "/artifacts/published",
        reviewAppPath: "/review/",
        rootLabel: "Workspace Reviews",
        includeCaptureSummary: true
      },
      null,
      2
    )}\n`,
    "utf8"
  );

  process.chdir(tmpdir());

  try {
    const exitCode = await runCli(["workspace-run", "--config", workspaceConfigPath], {
      stdout(message) {
        messages.push(message);
      },
      stderr(message) {
        messages.push(message);
      }
    });

    const index = JSON.parse(
      await readFile(join(publishRoot, "review-index.json"), "utf8")
    ) as PublishedReviewIndex;

    assert.equal(exitCode, 0);
    assert.equal(index.rootLabel, "Workspace Reviews");
    assert.equal(index.entryCount, 1);
    assert.equal(messages.some((message) => message.includes("batch summary: 1 inputs")), true);
  } finally {
    process.chdir(originalCwd);
  }
});

test("runCli batch-run returns a clear error when no benchmark inputs are found", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const inputRoot = join(directory, "inputs");
  const messages: string[] = [];

  await mkdir(inputRoot, { recursive: true });

  const exitCode = await runCli(["batch-run", inputRoot], {
    stdout(message) {
      messages.push(message);
    },
    stderr(message) {
      messages.push(message);
    }
  });

  assert.equal(exitCode, 1);
  assert.equal(
    messages.some((message) => message.includes("No benchmark input files found")),
    true
  );
});

test("runCli publish-index returns a clear error when no manifests are found", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const publishRoot = join(directory, "published");
  const messages: string[] = [];

  await mkdir(publishRoot, { recursive: true });

  const exitCode = await runCli(["publish-index", publishRoot], {
    stdout(message) {
      messages.push(message);
    },
    stderr(message) {
      messages.push(message);
    }
  });

  assert.equal(exitCode, 1);
  assert.equal(
    messages.some((message) => message.includes("No published review manifests found")),
    true
  );
});

test("runCli exports a Lisp-readable research dataset from an artifact", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const artifactPath = join(directory, "artifact.json");
  const outputPath = join(directory, "artifact.sexp");
  const messages: string[] = [];

  const artifact = buildBenchmarkArtifact(buildPassingInput(), {
    createdAt: "2026-04-01T19:00:00.000Z"
  });

  await writeFile(artifactPath, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");

  const exitCode = await runCli(["export-research", artifactPath, "--out", outputPath], {
    stdout(message) {
      messages.push(message);
    },
    stderr(message) {
      messages.push(message);
    }
  });

  const researchExport = await readFile(outputPath, "utf8");

  assert.equal(exitCode, 0);
  assert.match(researchExport, /\(:schema-version "framekeep\.research\.v1"/);
  assert.equal(messages.some((message) => message.includes("research export:")), true);
});

test("runCli writes a markdown report for an artifact", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const artifactPath = join(directory, "artifact.json");
  const outputPath = join(directory, "artifact.md");
  const messages: string[] = [];

  const artifact = buildBenchmarkArtifact(buildPassingInput(), {
    createdAt: "2026-04-01T19:00:00.000Z"
  });

  await writeFile(artifactPath, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");

  const exitCode = await runCli(
    ["report-markdown", artifactPath, "--out", outputPath, "--include-capture-summary"],
    {
      stdout(message) {
        messages.push(message);
      },
      stderr(message) {
        messages.push(message);
      }
    }
  );

  const report = await readFile(outputPath, "utf8");

  assert.equal(exitCode, 0);
  assert.match(report, /^# Framekeep Report: Campus Review/m);
  assert.match(report, /## Capture Summary/);
  assert.equal(messages.some((message) => message.includes("markdown report:")), true);
});

test("runCli accepts a baseline artifact into a manifest", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const artifactPath = join(directory, "artifact.json");
  const manifestPath = join(directory, "baselines", "manifest.json");
  const storageDirectory = join(directory, "baselines", "artifacts");
  const messages: string[] = [];

  const artifact = buildBenchmarkArtifact(buildPassingInput(), {
    createdAt: "2026-04-01T19:00:00.000Z"
  });

  await writeFile(artifactPath, `${JSON.stringify(artifact, null, 2)}\n`, "utf8");

  const exitCode = await runCli(
    [
      "accept-baseline",
      artifactPath,
      "--manifest",
      manifestPath,
      "--copy-to",
      storageDirectory,
      "--accepted-at",
      "2026-04-01T19:10:00.000Z",
      "--revision",
      "baseline-r1"
    ],
    {
      stdout(message) {
        messages.push(message);
      },
      stderr(message) {
        messages.push(message);
      }
    }
  );

  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as unknown;

  assert.equal(exitCode, 0);
  assert.equal(isBaselineManifest(manifest), true);
  if (isBaselineManifest(manifest)) {
    assert.equal(manifest.entries.length, 1);
    assert.equal(manifest.entries[0]?.revision, "baseline-r1");
    assert.match(manifest.entries[0]?.artifactPath ?? "", /artifacts\/campus-review\//);
  }
  assert.equal(messages.some((message) => message.includes("accepted baseline:")), true);
});

test("runCli uses a manifest-backed accepted baseline when evaluating a run", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-cli-"));
  const baselineArtifactPath = join(directory, "baseline-artifact.json");
  const inputPath = join(directory, "input.json");
  const manifestPath = join(directory, "baselines", "manifest.json");
  const storageDirectory = join(directory, "baselines", "artifacts");
  const outputPath = join(directory, "artifact.json");
  const messages: string[] = [];

  const baselineArtifact = buildBenchmarkArtifact(buildPassingInput(), {
    createdAt: "2026-04-01T19:00:00.000Z"
  });

  await writeFile(
    baselineArtifactPath,
    `${JSON.stringify(baselineArtifact, null, 2)}\n`,
    "utf8"
  );

  await runCli(
    [
      "accept-baseline",
      baselineArtifactPath,
      "--manifest",
      manifestPath,
      "--copy-to",
      storageDirectory,
      "--accepted-at",
      "2026-04-01T19:10:00.000Z"
    ],
    {
      stdout() {},
      stderr() {}
    }
  );

  await writeFile(inputPath, `${JSON.stringify(buildFailingInput(), null, 2)}\n`, "utf8");

  const exitCode = await runCli(
    ["run", inputPath, "--manifest", manifestPath, "--out", outputPath],
    {
      stdout(message) {
        messages.push(message);
      },
      stderr(message) {
        messages.push(message);
      }
    }
  );

  assert.equal(exitCode, 1);
  assert.equal(
    messages.some((message) => message.includes("using accepted baseline")),
    true
  );
  assert.equal(messages.some((message) => message.includes("fail:")), true);
});

function buildPassingInput(): BenchmarkRunInput {
  return {
    scene: {
      id: "campus-review",
      name: "Campus Review",
      benchmarkTag: "cad-campus-review",
      adapter: "three"
    },
    runtime: {
      renderer: "ThreeRenderer",
      api: "webgl",
      browser: "Chrome 135"
    },
    replay: {
      checksum: "accepted-checksum"
    },
    thresholds: {
      absoluteMaxMs: {
        p95FrameMs: 20,
        p99FrameMs: 20.5,
        standardDeviationMs: 2.5,
        warmColdDeltaMs: 4
      },
      maxRegressionMs: {
        p95FrameMs: 0.8,
        p99FrameMs: 1,
        warmColdDeltaMs: 1.2
      },
      requireChecksumMatch: true
    },
    frames: [
      makeFrame(0, "cold", [1.8, 2.4, 13.5, 1.2]),
      makeFrame(1, "cold", [1.7, 2.3, 12.9, 1.2]),
      makeFrame(2, "warm", [1.5, 1.9, 10.7, 1.1]),
      makeFrame(3, "warm", [1.4, 2.0, 10.8, 1.2]),
      makeFrame(4, "warm", [1.4, 1.9, 10.7, 1.1]),
      makeFrame(5, "warm", [1.5, 2.0, 10.8, 1.1])
    ],
    passes: [
      {
        id: "main-opaque",
        label: "Main Opaque",
        stage: "render",
        dependsOn: [],
        averageMs: 8.6,
        peakMs: 9.2,
        budgetMs: 9.5,
        resources: ["gbuffer-color"]
      }
    ],
    resources: [
      {
        id: "gbuffer-color",
        label: "GBuffer Color",
        kind: "texture",
        ownerPassIds: ["main-opaque"],
        createdFrame: 0,
        releasedFrame: 5,
        expectedLifetime: "transient"
      }
    ]
  };
}

function buildAlternativePassingInput(): BenchmarkRunInput {
  return {
    ...buildPassingInput(),
    scene: {
      id: "atrium-review",
      name: "Atrium Review",
      benchmarkTag: "atrium-review",
      adapter: "three"
    },
    replay: {
      checksum: "atrium-checksum"
    },
    frames: [
      makeFrame(0, "cold", [1.6, 2.2, 12.1, 1.1]),
      makeFrame(1, "cold", [1.5, 2.1, 12.0, 1.1]),
      makeFrame(2, "warm", [1.3, 1.8, 10.2, 1.0]),
      makeFrame(3, "warm", [1.3, 1.9, 10.1, 1.0]),
      makeFrame(4, "warm", [1.2, 1.8, 10.1, 1.0]),
      makeFrame(5, "warm", [1.3, 1.8, 10.2, 1.0])
    ]
  };
}

async function writePublishedReviewDirectory(
  rootDirectory: string,
  directoryName: string,
  publishBasePath: string,
  replayChecksum: string,
  artifactCreatedAt: string,
  publishCreatedAt: string
): Promise<void> {
  const artifact = buildBenchmarkArtifact(buildPassingInput(), {
    createdAt: artifactCreatedAt
  });
  artifact.replay.checksum = replayChecksum;

  const published = buildPublishedReviewOutputs(artifact, {
    publishBasePath,
    includeCaptureSummary: true,
    createdAt: publishCreatedAt
  });
  const outputDirectory = join(rootDirectory, directoryName);

  await mkdir(outputDirectory, { recursive: true });

  await writeFile(
    join(outputDirectory, "artifact.json"),
    published.artifact,
    "utf8"
  );
  await writeFile(
    join(outputDirectory, "review-bundle.json"),
    published.reviewBundle,
    "utf8"
  );
  await writeFile(
    join(outputDirectory, "report.md"),
    published.markdownReport,
    "utf8"
  );
  await writeFile(
    join(outputDirectory, "research.sexp"),
    published.researchExport,
    "utf8"
  );
  await writeFile(
    join(outputDirectory, "review-manifest.json"),
    `${JSON.stringify(published.manifest, null, 2)}\n`,
    "utf8"
  );
  await writeFile(
    join(outputDirectory, "review-url.txt"),
    `${published.reviewUrl}\n`,
    "utf8"
  );
}

async function writePublishedDirectory(
  outputDirectory: string,
  published: ReturnType<typeof buildPublishedReviewOutputs>
): Promise<void> {
  await mkdir(outputDirectory, { recursive: true });
  await writeFile(join(outputDirectory, "artifact.json"), published.artifact, "utf8");
  await writeFile(join(outputDirectory, "review-bundle.json"), published.reviewBundle, "utf8");
  await writeFile(join(outputDirectory, "report.md"), published.markdownReport, "utf8");
  await writeFile(join(outputDirectory, "research.sexp"), published.researchExport, "utf8");
  await writeFile(
    join(outputDirectory, "review-manifest.json"),
    `${JSON.stringify(published.manifest, null, 2)}\n`,
    "utf8"
  );
  await writeFile(join(outputDirectory, "review-url.txt"), `${published.reviewUrl}\n`, "utf8");
}

function buildFailingInput(): BenchmarkRunInput {
  return {
    ...buildPassingInput(),
    frames: [
      makeFrame(0, "cold", [2.0, 2.8, 15.4, 1.4]),
      makeFrame(1, "cold", [1.9, 2.6, 14.8, 1.3]),
      makeFrame(2, "warm", [1.6, 2.1, 11.8, 1.2]),
      makeFrame(3, "warm", [1.6, 2.2, 11.9, 1.2]),
      makeFrame(4, "warm", [1.5, 2.1, 11.8, 1.2]),
      makeFrame(5, "warm", [1.6, 2.1, 11.9, 1.3])
    ]
  };
}

function makeFrame(
  index: number,
  phase: "cold" | "warm",
  durations: [number, number, number, number]
) {
  return {
    index,
    phase,
    stages: [
      { name: "update", durationMs: durations[0], budgetMs: 2.4 },
      { name: "cull", durationMs: durations[1], budgetMs: 2.8 },
      { name: "render", durationMs: durations[2], budgetMs: 12.2 },
      { name: "gpu-submit", durationMs: durations[3], budgetMs: 1.5 }
    ]
  };
}
