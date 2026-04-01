import test from "node:test";
import assert from "node:assert/strict";

import { buildBenchmarkArtifact } from "./artifact.js";
import { buildResearchDataset, serializeArtifactForResearch } from "./research.js";
import type { BenchmarkRunInput } from "./types.js";

test("serializeArtifactForResearch emits a Lisp-readable keyword plist", () => {
  const artifact = buildBenchmarkArtifact(buildRunInput(), {
    createdAt: "2026-04-01T18:00:00.000Z"
  });

  const dataset = buildResearchDataset(artifact);
  const serialized = serializeArtifactForResearch(artifact);

  assert.equal(dataset.schemaVersion, "framekeep.research.v1");
  assert.match(serialized, /\(:schema-version "framekeep\.research\.v1"/);
  assert.match(serialized, /:artifact-id "campus-review@2026-04-01T18:00:00\.000Z"/);
  assert.match(serialized, /:frame-totals-ms/);
  assert.match(serialized, /:proof/);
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
      checksum: "research-checksum"
    },
    frames: [
      {
        index: 0,
        phase: "cold",
        stages: [
          { name: "update", durationMs: 1.8, budgetMs: 2.4 },
          { name: "render", durationMs: 12.4, budgetMs: 13.5 }
        ]
      },
      {
        index: 1,
        phase: "warm",
        marker: "steady-state",
        stages: [
          { name: "update", durationMs: 1.4, budgetMs: 2.4 },
          { name: "render", durationMs: 10.9, budgetMs: 13.5 }
        ]
      }
    ]
  };
}
