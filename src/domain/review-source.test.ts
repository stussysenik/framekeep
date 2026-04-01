import test from "node:test";
import assert from "node:assert/strict";

import { buildBenchmarkArtifact } from "./artifact.js";
import { buildReviewBundle } from "./review-bundle.js";
import { loadReviewSource, parseReviewQuery } from "./review-source.js";
import type { BenchmarkRunInput } from "./types.js";

test("parseReviewQuery returns primary and comparison URLs when present", () => {
  const parsed = parseReviewQuery("?primary=/artifacts/a.json&comparison=/artifacts/b.json");

  assert.deepEqual(parsed, {
    primaryUrl: "/artifacts/a.json",
    comparisonUrl: "/artifacts/b.json"
  });
});

test("parseReviewQuery ignores empty query values", () => {
  const parsed = parseReviewQuery("?primary=&comparison=   ");

  assert.deepEqual(parsed, {});
});

test("loadReviewSource accepts a benchmark artifact", () => {
  const artifact = buildBenchmarkArtifact(buildRunInput("artifact-only"), {
    createdAt: "2026-04-02T09:00:00.000Z"
  });

  const loaded = loadReviewSource(artifact);

  assert.equal(loaded.primaryArtifact.createdAt, "2026-04-02T09:00:00.000Z");
  assert.equal(loaded.comparisonArtifact, undefined);
  assert.equal(loaded.bundle, undefined);
});

test("loadReviewSource accepts a review bundle and exposes its comparison artifact", () => {
  const comparisonArtifact = buildBenchmarkArtifact(buildRunInput("baseline"), {
    createdAt: "2026-04-02T09:00:00.000Z"
  });
  const primaryArtifact = buildBenchmarkArtifact(buildRunInput("current"), {
    baseline: comparisonArtifact,
    createdAt: "2026-04-02T09:10:00.000Z"
  });
  const bundle = buildReviewBundle(primaryArtifact, {
    comparisonArtifact,
    includeCaptureSummary: true,
    createdAt: "2026-04-02T09:12:00.000Z"
  });

  const loaded = loadReviewSource(bundle);

  assert.equal(loaded.primaryArtifact.createdAt, "2026-04-02T09:10:00.000Z");
  assert.equal(loaded.comparisonArtifact?.createdAt, "2026-04-02T09:00:00.000Z");
  assert.equal(loaded.bundle?.createdAt, "2026-04-02T09:12:00.000Z");
});

test("loadReviewSource rejects unknown documents", () => {
  assert.throws(
    () => loadReviewSource({ schemaVersion: "unknown" }),
    /not a Framekeep benchmark artifact or review bundle/
  );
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
