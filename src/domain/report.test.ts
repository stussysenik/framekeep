import test from "node:test";
import assert from "node:assert/strict";

import { buildBenchmarkArtifact } from "./artifact.js";
import { buildArtifactMarkdownReport } from "./report.js";
import type { BenchmarkRunInput } from "./types.js";

test("buildArtifactMarkdownReport emits a useful first report shape", () => {
  const artifact = buildBenchmarkArtifact(buildRunInput(), {
    createdAt: "2026-04-01T21:00:00.000Z"
  });

  const report = buildArtifactMarkdownReport(artifact, {
    includeCaptureSummary: true
  });

  assert.match(report, /^# Framekeep Report: Campus Review/m);
  assert.match(report, /## Metrics/);
  assert.match(report, /## Stage Stress/);
  assert.match(report, /## Inspection/);
  assert.match(report, /Operator Verdict/);
  assert.match(report, /render: mean/);
});

function buildRunInput(): BenchmarkRunInput {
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
      revision: "demo-report"
    },
    replay: {
      checksum: "report-checksum"
    },
    frames: [
      {
        index: 0,
        phase: "cold",
        stages: [
          { name: "update", durationMs: 1.8, budgetMs: 2.4 },
          { name: "render", durationMs: 13.2, budgetMs: 13 },
          { name: "gpu-submit", durationMs: 1.3, budgetMs: 1.6 }
        ]
      },
      {
        index: 1,
        phase: "warm",
        stages: [
          { name: "update", durationMs: 1.5, budgetMs: 2.4 },
          { name: "render", durationMs: 11.0, budgetMs: 13 },
          { name: "gpu-submit", durationMs: 1.2, budgetMs: 1.6 }
        ]
      }
    ],
    passes: [
      {
        id: "main-opaque",
        label: "Main Opaque",
        stage: "render",
        dependsOn: [],
        averageMs: 8.8,
        peakMs: 9.6,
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
