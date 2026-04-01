import test from "node:test";
import assert from "node:assert/strict";

import { buildBenchmarkArtifact } from "./artifact.js";
import type { BenchmarkRunInput } from "./types.js";

test("buildBenchmarkArtifact fails proof when baseline regression exceeds tolerance", () => {
  const baseline = buildBenchmarkArtifact(buildRunInput(14.8, "shared-checksum"), {
    createdAt: "2026-04-01T15:00:00.000Z"
  });
  const current = buildBenchmarkArtifact(buildRunInput(16.9, "shared-checksum"), {
    baseline,
    createdAt: "2026-04-01T16:00:00.000Z"
  });

  assert.equal(current.proof.status, "fail");
  assert.equal(
    current.proof.checks.some((check) => check.id === "baseline:p95FrameMs" && check.status === "fail"),
    true
  );
});

test("buildBenchmarkArtifact fails proof on checksum divergence when required", () => {
  const baseline = buildBenchmarkArtifact(buildRunInput(14.8, "accepted-checksum"), {
    createdAt: "2026-04-01T15:00:00.000Z"
  });
  const current = buildBenchmarkArtifact(buildRunInput(15.0, "diverged-checksum"), {
    baseline,
    createdAt: "2026-04-01T16:00:00.000Z"
  });

  assert.equal(current.proof.status, "fail");
  assert.equal(
    current.proof.checks.some((check) => check.id === "baseline:checksum" && check.status === "fail"),
    true
  );
});

function buildRunInput(warmRenderMs: number, checksum: string): BenchmarkRunInput {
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
      checksum
    },
    thresholds: {
      absoluteMaxMs: {
        p95FrameMs: 20,
        p99FrameMs: 21,
        standardDeviationMs: 2.5,
        warmColdDeltaMs: 4
      },
      maxRegressionMs: {
        p95FrameMs: 1,
        p99FrameMs: 1,
        warmColdDeltaMs: 1.5
      },
      requireChecksumMatch: true
    },
    frames: [
      makeFrame(0, "cold", [1.9, 2.6, warmRenderMs + 3.3, 1.3]),
      makeFrame(1, "cold", [1.8, 2.5, warmRenderMs + 2.8, 1.2]),
      makeFrame(2, "warm", [1.4, 2.0, warmRenderMs, 1.1]),
      makeFrame(3, "warm", [1.5, 2.1, warmRenderMs + 0.1, 1.2]),
      makeFrame(4, "warm", [1.4, 2.0, warmRenderMs - 0.1, 1.1]),
      makeFrame(5, "warm", [1.5, 2.0, warmRenderMs, 1.2])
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
      { name: "cull", durationMs: durations[1], budgetMs: 2.9 },
      { name: "render", durationMs: durations[2], budgetMs: 12.5 },
      { name: "gpu-submit", durationMs: durations[3], budgetMs: 1.5 }
    ]
  };
}
