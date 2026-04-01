import test from "node:test";
import assert from "node:assert/strict";

import { buildBenchmarkArtifact } from "./artifact.js";
import { buildPublishedReviewOutputs } from "./publish.js";
import type { BenchmarkRunInput } from "./types.js";

test("buildPublishedReviewOutputs creates a stable publish manifest and review URL", () => {
  const comparisonArtifact = buildBenchmarkArtifact(buildRunInput("accepted"), {
    createdAt: "2026-04-02T08:00:00.000Z"
  });
  const primaryArtifact = buildBenchmarkArtifact(buildRunInput("current"), {
    baseline: comparisonArtifact,
    createdAt: "2026-04-02T08:05:00.000Z"
  });

  const outputs = buildPublishedReviewOutputs(primaryArtifact, {
    comparisonArtifact,
    publishBasePath: "/artifacts/cad-campus/daily-run",
    reviewAppPath: "/review/",
    includeCaptureSummary: true,
    createdAt: "2026-04-02T08:10:00.000Z"
  });

  assert.equal(outputs.layout.artifact, "artifact.json");
  assert.equal(outputs.layout.reviewBundle, "review-bundle.json");
  assert.equal(outputs.layout.manifest, "review-manifest.json");
  assert.equal(
    outputs.reviewUrl,
    "/review/?primary=%2Fartifacts%2Fcad-campus%2Fdaily-run%2Freview-bundle.json"
  );
  assert.equal(outputs.manifest.metadata.includedComparisonArtifact, true);
  assert.equal(outputs.manifest.metadata.includesCaptureSummary, true);
  assert.equal(outputs.manifest.scene.name, "Campus Review");
  assert.equal(outputs.manifest.summary.proofStatus, "pass");
  assert.equal(outputs.manifest.summary.frameCount, 2);
  assert.equal(outputs.manifest.urls.artifact, "/artifacts/cad-campus/daily-run/artifact.json");
  assert.equal(
    outputs.manifest.urls.reviewBundle,
    "/artifacts/cad-campus/daily-run/review-bundle.json"
  );
  assert.equal(outputs.manifest.urls.review, outputs.reviewUrl);
  assert.match(outputs.markdownReport, /## Capture Summary/);
  assert.match(outputs.reviewBundle, /"schemaVersion": "framekeep\.review-bundle\.v1"/);
  assert.match(outputs.researchExport, /\(:schema-version "framekeep\.research\.v1"/);
});

test("buildPublishedReviewOutputs normalizes the publish base path and uses the default review app", () => {
  const primaryArtifact = buildBenchmarkArtifact(buildRunInput("current"), {
    createdAt: "2026-04-02T08:05:00.000Z"
  });

  const outputs = buildPublishedReviewOutputs(primaryArtifact, {
    publishBasePath: "/published/campus-review/",
    createdAt: "2026-04-02T08:10:00.000Z"
  });

  assert.equal(
    outputs.reviewUrl,
    "/review/?primary=%2Fpublished%2Fcampus-review%2Freview-bundle.json"
  );
  assert.equal(outputs.manifest.metadata.includedComparisonArtifact, false);
  assert.equal(outputs.manifest.metadata.includesCaptureSummary, false);
  assert.equal(outputs.manifest.summary.findingCount, 1);
  assert.equal(outputs.manifest.urls.markdownReport, "/published/campus-review/report.md");
});

function buildRunInput(replayChecksum: string): BenchmarkRunInput {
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
      browser: "Chrome 135",
      revision: replayChecksum
    },
    replay: {
      checksum: replayChecksum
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
