import test from "node:test";
import assert from "node:assert/strict";

import { buildBenchmarkArtifact } from "./artifact.js";
import {
  createBaselineManifestEntry,
  createEmptyBaselineManifest,
  resolveBaselineManifestEntry,
  upsertBaselineManifestEntry
} from "./baselines.js";
import type { BenchmarkRunInput } from "./types.js";

test("upsertBaselineManifestEntry replaces prior baseline for the same scene", () => {
  const manifest = createEmptyBaselineManifest();
  const firstArtifact = buildBenchmarkArtifact(buildRunInput("accepted-a"), {
    createdAt: "2026-04-01T12:00:00.000Z"
  });
  const secondArtifact = buildBenchmarkArtifact(buildRunInput("accepted-b"), {
    createdAt: "2026-04-01T13:00:00.000Z"
  });

  const firstEntry = createBaselineManifestEntry(firstArtifact, {
    artifactPath: "artifacts/a.json"
  });
  const secondEntry = createBaselineManifestEntry(secondArtifact, {
    artifactPath: "artifacts/b.json",
    revision: "route-b"
  });

  const nextManifest = upsertBaselineManifestEntry(
    upsertBaselineManifestEntry(manifest, firstEntry),
    secondEntry
  );

  assert.equal(nextManifest.entries.length, 1);
  assert.equal(nextManifest.entries[0]?.artifactPath, "artifacts/b.json");
  assert.equal(nextManifest.entries[0]?.revision, "route-b");
});

test("resolveBaselineManifestEntry matches by scene id first and benchmark tag second", () => {
  const artifact = buildBenchmarkArtifact(buildRunInput("accepted-a"), {
    createdAt: "2026-04-01T12:00:00.000Z"
  });
  const manifest = upsertBaselineManifestEntry(
    createEmptyBaselineManifest(),
    createBaselineManifestEntry(artifact, {
      artifactPath: "artifacts/a.json"
    })
  );

  assert.equal(
    resolveBaselineManifestEntry(manifest, artifact.scene)?.artifactPath,
    "artifacts/a.json"
  );
  assert.equal(
    resolveBaselineManifestEntry(manifest, {
      ...artifact.scene,
      id: "renamed-scene"
    })?.artifactPath,
    "artifacts/a.json"
  );
});

function buildRunInput(checksum: string): BenchmarkRunInput {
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
    frames: [
      {
        index: 0,
        phase: "cold",
        stages: [
          { name: "update", durationMs: 1.7, budgetMs: 2.4 },
          { name: "render", durationMs: 12.1, budgetMs: 13 }
        ]
      },
      {
        index: 1,
        phase: "warm",
        stages: [
          { name: "update", durationMs: 1.4, budgetMs: 2.4 },
          { name: "render", durationMs: 10.8, budgetMs: 13 }
        ]
      }
    ]
  };
}
