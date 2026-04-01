import test from "node:test";
import assert from "node:assert/strict";

import { buildBenchmarkArtifact } from "./artifact.js";
import { buildReviewBundle, isReviewBundle } from "./review-bundle.js";
import type { BenchmarkRunInput } from "./types.js";

test("buildReviewBundle embeds the primary artifact and optional comparison artifact", () => {
  const baseline = buildBenchmarkArtifact(buildRunInput("baseline"), {
    createdAt: "2026-04-02T08:00:00.000Z"
  });
  const current = buildBenchmarkArtifact(buildRunInput("current"), {
    baseline,
    createdAt: "2026-04-02T08:05:00.000Z"
  });

  const bundle = buildReviewBundle(current, {
    comparisonArtifact: baseline,
    includeCaptureSummary: true,
    createdAt: "2026-04-02T08:06:00.000Z"
  });

  assert.equal(isReviewBundle(bundle), true);
  assert.equal(bundle.metadata.includedComparisonArtifact, true);
  assert.equal(bundle.metadata.includesCaptureSummary, true);
  assert.equal(bundle.primaryArtifact.createdAt, "2026-04-02T08:05:00.000Z");
  assert.equal(bundle.comparisonArtifact?.createdAt, "2026-04-02T08:00:00.000Z");
  assert.match(bundle.markdownReport, /# Framekeep Report: Campus Review/);
  assert.match(bundle.markdownReport, /## Capture Summary/);
  assert.match(bundle.researchExport, /\(:schema-version "framekeep\.research\.v1"/);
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
          { name: "render", durationMs: 13.1, budgetMs: 13 },
          { name: "gpu-submit", durationMs: 1.2, budgetMs: 1.6 }
        ]
      },
      {
        index: 1,
        phase: "warm",
        stages: [
          { name: "update", durationMs: 1.6, budgetMs: 2.4 },
          { name: "render", durationMs: 10.9, budgetMs: 13 },
          { name: "gpu-submit", durationMs: 1.1, budgetMs: 1.6 }
        ]
      }
    ],
    passes: [
      {
        id: "main-opaque",
        label: "Main Opaque",
        stage: "render",
        dependsOn: [],
        averageMs: 8.7,
        peakMs: 9.3,
        budgetMs: 9.5,
        resources: ["main-color"]
      }
    ],
    resources: [
      {
        id: "main-color",
        label: "Main Color",
        kind: "texture",
        ownerPassIds: ["main-opaque"],
        createdFrame: 0,
        releasedFrame: 1,
        expectedLifetime: "transient"
      }
    ],
    thresholds: {
      absoluteMaxMs: {
        p95FrameMs: 20
      }
    }
  };
}
