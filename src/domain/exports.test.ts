import test from "node:test";
import assert from "node:assert/strict";

import { buildBenchmarkArtifact } from "./artifact.js";
import {
  buildBenchmarkArtifactExport,
  buildBenchmarkInputExport,
  buildResearchExport,
  serializeBenchmarkRunInput
} from "./exports.js";
import type { BenchmarkRunInput } from "./types.js";

test("serializeBenchmarkRunInput emits a canonical input document", () => {
  const serialized = serializeBenchmarkRunInput(buildRunInput());
  const parsed = JSON.parse(serialized) as { schemaVersion?: string; scene?: { id?: string } };

  assert.equal(parsed.schemaVersion, "framekeep.input.v1");
  assert.equal(parsed.scene?.id, "campus-review");
  assert.equal(serialized.endsWith("\n"), true);
});

test("capture export helpers build stable file descriptors", () => {
  const input = buildRunInput();
  const artifact = buildBenchmarkArtifact(input, {
    createdAt: "2026-04-01T22:00:00.000Z"
  });

  const inputExport = buildBenchmarkInputExport(input, {
    createdAt: "2026-04-01T21:00:00.000Z"
  });
  const artifactExport = buildBenchmarkArtifactExport(artifact);
  const researchExport = buildResearchExport(artifact);

  assert.equal(inputExport.fileName, "campus-review.2026-04-01T21-00-00.000Z.input.json");
  assert.equal(inputExport.mimeType, "application/json");
  assert.match(inputExport.contents, /"schemaVersion": "framekeep\.input\.v1"/);

  assert.equal(
    artifactExport.fileName,
    "campus-review.2026-04-01T22-00-00.000Z.artifact.json"
  );
  assert.equal(artifactExport.mimeType, "application/json");
  assert.match(artifactExport.contents, /"schemaVersion": "framekeep\.run\.v1"/);

  assert.equal(researchExport.fileName, "campus-review.2026-04-01T22-00-00.000Z.research.sexp");
  assert.equal(researchExport.mimeType, "text/plain");
  assert.match(researchExport.contents, /\(:schema-version "framekeep\.research\.v1"/);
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
      renderer: "ThreeWebGLRenderer",
      api: "webgl",
      browser: "Chrome 136"
    },
    frames: [
      {
        index: 0,
        phase: "cold",
        stages: [
          { name: "update", durationMs: 1.1, budgetMs: 2 },
          { name: "render", durationMs: 8.2, budgetMs: 10 }
        ]
      },
      {
        index: 1,
        phase: "warm",
        stages: [
          { name: "update", durationMs: 1, budgetMs: 2 },
          { name: "render", durationMs: 7.8, budgetMs: 10 }
        ]
      }
    ],
    replay: {
      checksum: "shared-checksum"
    }
  };
}
