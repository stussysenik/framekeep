import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { buildBenchmarkArtifact } from "./artifact.js";
import { buildPublishedReviewOutputs, type PublishedReviewManifest } from "./publish.js";
import {
  loadPublishedReviewManifests,
  refreshPublishedReviewLatestAliases
} from "./publish-index.node.js";
import type { BenchmarkRunInput } from "./types.js";

test("refreshPublishedReviewLatestAliases writes stable latest directories for the newest scene runs", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-publish-latest-"));
  const publishRoot = join(directory, "published");

  await writePublishedReviewDirectory(
    publishRoot,
    "runs/campus-older",
    "/artifacts/published/runs/campus-older",
    buildRunInput("campus-review", "older"),
    "2026-04-02T08:00:00.000Z",
    "2026-04-02T08:05:00.000Z"
  );
  await writePublishedReviewDirectory(
    publishRoot,
    "runs/campus-newer",
    "/artifacts/published/runs/campus-newer",
    buildRunInput("campus-review", "newer"),
    "2026-04-02T09:00:00.000Z",
    "2026-04-02T09:05:00.000Z"
  );
  await writePublishedReviewDirectory(
    publishRoot,
    "runs/atrium-newer",
    "/artifacts/published/runs/atrium-newer",
    buildRunInput("atrium-review", "atrium"),
    "2026-04-02T09:30:00.000Z",
    "2026-04-02T09:35:00.000Z"
  );

  const loaded = await loadPublishedReviewManifests(publishRoot);
  const aliases = await refreshPublishedReviewLatestAliases(publishRoot, loaded);

  const campusAliasManifest = JSON.parse(
    await readFile(join(publishRoot, "latest", "campus-review", "review-manifest.json"), "utf8")
  ) as PublishedReviewManifest;
  const campusAliasReviewUrl = await readFile(
    join(publishRoot, "latest", "campus-review", "review-url.txt"),
    "utf8"
  );
  const campusAliasArtifact = await readFile(
    join(publishRoot, "latest", "campus-review", "artifact.json"),
    "utf8"
  );

  assert.equal(aliases.length, 2);
  assert.equal(
    aliases.some((alias) => alias.sceneId === "campus-review" && alias.sourcePublishedPath === "runs/campus-newer"),
    true
  );
  assert.equal(
    campusAliasManifest.urls.reviewBundle,
    "/artifacts/published/latest/campus-review/review-bundle.json"
  );
  assert.equal(
    campusAliasManifest.urls.review,
    "/review/?primary=%2Fartifacts%2Fpublished%2Flatest%2Fcampus-review%2Freview-bundle.json"
  );
  assert.equal(
    campusAliasReviewUrl.trim(),
    "/review/?primary=%2Fartifacts%2Fpublished%2Flatest%2Fcampus-review%2Freview-bundle.json"
  );
  assert.match(campusAliasArtifact, /"revision": "newer"/);
});

test("loadPublishedReviewManifests ignores derived latest aliases", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-publish-latest-"));
  const publishRoot = join(directory, "published");

  await writePublishedReviewDirectory(
    publishRoot,
    "runs/campus",
    "/artifacts/published/runs/campus",
    buildRunInput("campus-review", "source"),
    "2026-04-02T08:00:00.000Z",
    "2026-04-02T08:05:00.000Z"
  );
  await writePublishedReviewDirectory(
    publishRoot,
    "latest/campus-review",
    "/artifacts/published/latest/campus-review",
    buildRunInput("campus-review", "alias"),
    "2026-04-02T09:00:00.000Z",
    "2026-04-02T09:05:00.000Z"
  );

  const loaded = await loadPublishedReviewManifests(publishRoot);

  assert.equal(loaded.length, 1);
  assert.equal(loaded[0]?.publishedPath, "runs/campus");
});

async function writePublishedReviewDirectory(
  rootDirectory: string,
  directoryName: string,
  publishBasePath: string,
  input: BenchmarkRunInput,
  artifactCreatedAt: string,
  publishCreatedAt: string
): Promise<void> {
  const artifact = buildBenchmarkArtifact(input, {
    createdAt: artifactCreatedAt
  });
  const published = buildPublishedReviewOutputs(artifact, {
    publishBasePath,
    includeCaptureSummary: true,
    createdAt: publishCreatedAt
  });
  const outputDirectory = join(rootDirectory, directoryName);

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

function buildRunInput(sceneId: string, revision: string): BenchmarkRunInput {
  return {
    scene: {
      id: sceneId,
      name: sceneId === "campus-review" ? "Campus Review" : "Atrium Review",
      benchmarkTag: sceneId === "campus-review" ? "cad-campus-review" : "atrium-review",
      adapter: "three"
    },
    runtime: {
      renderer: "ThreeRenderer",
      api: "webgl",
      browser: "Chrome 135",
      revision
    },
    replay: {
      checksum: revision
    },
    frames: [
      {
        index: 0,
        phase: "cold",
        stages: [
          { name: "update", durationMs: 1.8, budgetMs: 2.4 },
          { name: "render", durationMs: 13.1, budgetMs: 13 }
        ]
      },
      {
        index: 1,
        phase: "warm",
        stages: [
          { name: "update", durationMs: 1.5, budgetMs: 2.4 },
          { name: "render", durationMs: 11.1, budgetMs: 13 }
        ]
      }
    ],
    thresholds: {
      absoluteMaxMs: {
        p95FrameMs: 20
      }
    }
  };
}
