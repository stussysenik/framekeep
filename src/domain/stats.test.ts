import test from "node:test";
import assert from "node:assert/strict";

import { computeRunStatistics } from "./stats.js";
import type { BenchmarkRunInput } from "./types.js";

test("computeRunStatistics derives distribution and warm/cold delta metrics", () => {
  const input = buildRunInput();
  const stats = computeRunStatistics(input.frames);

  assert.equal(stats.frameCount, 6);
  assert.equal(stats.p50FrameMs, 15.4);
  assert.equal(stats.p95FrameMs, 18.8);
  assert.equal(stats.p99FrameMs, 18.8);
  assert.equal(stats.coldMeanFrameMs, 18.4);
  assert.equal(stats.warmMeanFrameMs, 15.375);
  assert.equal(stats.warmColdDeltaMs, 3.025);
  assert.deepEqual(
    stats.stageSummaries.map((stage) => stage.name),
    ["cull", "gpu-submit", "render", "update"]
  );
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
      browser: "Chrome 135"
    },
    replay: {
      checksum: "demo-checksum"
    },
    frames: [
      makeFrame(0, "cold", [1.8, 2.6, 13.1, 1.3]),
      makeFrame(1, "cold", [1.7, 2.4, 12.5, 1.4]),
      makeFrame(2, "warm", [1.5, 2.0, 10.7, 1.2]),
      makeFrame(3, "warm", [1.4, 2.1, 10.6, 1.3]),
      makeFrame(4, "warm", [1.5, 1.9, 10.7, 1.1]),
      makeFrame(5, "warm", [1.4, 2.0, 10.9, 1.2])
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
      { name: "update", durationMs: durations[0], budgetMs: 2.2 },
      { name: "cull", durationMs: durations[1], budgetMs: 2.7 },
      { name: "render", durationMs: durations[2], budgetMs: 11.5 },
      { name: "gpu-submit", durationMs: durations[3], budgetMs: 1.5 }
    ]
  };
}
