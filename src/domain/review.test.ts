import test from "node:test";
import assert from "node:assert/strict";

import { buildBenchmarkArtifact } from "./artifact.js";
import {
  buildReviewPassGraph,
  buildReviewResourceViews,
  compareArtifactsForReview,
  compareFindings
} from "./review.js";
import type { BenchmarkRunInput } from "./types.js";

test("buildReviewPassGraph annotates edges and over-budget nodes", () => {
  const artifact = buildBenchmarkArtifact(buildCurrentInput(), {
    createdAt: "2026-04-01T12:00:00.000Z"
  });
  const graph = buildReviewPassGraph(artifact);

  assert.equal(graph.artifactId, "campus-review@2026-04-01T12:00:00.000Z");
  assert.equal(graph.replayChecksum, "review-checksum");
  assert.deepEqual(
    graph.edges,
    [
      { from: "shadow-map", to: "main-opaque" },
      { from: "main-opaque", to: "post-compose" }
    ]
  );
  assert.equal(graph.overBudgetNodeIds.includes("main-opaque"), true);
  assert.equal(
    graph.nodes.find((node) => node.id === "main-opaque")?.status,
    "over-budget"
  );
});

test("buildReviewResourceViews links resources to artifact identity and lifetime state", () => {
  const artifact = buildBenchmarkArtifact(buildCurrentInput(), {
    createdAt: "2026-04-01T12:00:00.000Z"
  });
  const resources = buildReviewResourceViews(artifact);

  assert.equal(resources.length, 2);
  assert.equal(resources[0]?.artifactId, "campus-review@2026-04-01T12:00:00.000Z");
  assert.equal(resources[0]?.replayChecksum, "review-checksum");
  assert.equal(resources[0]?.lifetimeState, "released");
  assert.equal(resources[1]?.lifetimeState, "released");
});

test("compareArtifactsForReview returns metric and finding deltas", () => {
  const baseline = buildBenchmarkArtifact(buildBaselineInput(), {
    createdAt: "2026-04-01T12:00:00.000Z"
  });
  const current = buildBenchmarkArtifact(buildCurrentInput(), {
    createdAt: "2026-04-01T13:00:00.000Z"
  });
  const comparison = compareArtifactsForReview(current, baseline);

  assert.equal(comparison.currentArtifactId, "campus-review@2026-04-01T13:00:00.000Z");
  assert.equal(comparison.baselineArtifactId, "campus-review@2026-04-01T12:00:00.000Z");
  assert.equal(comparison.metrics.some((metric) => metric.metric === "p95FrameMs"), true);
  assert.equal(
    comparison.metrics.find((metric) => metric.metric === "p95FrameMs")?.direction,
    "regressed"
  );
  assert.deepEqual(
    comparison.findings.added.map((finding) => finding.id),
    ["stage:render:budget", "pass:main-opaque:budget", "pass:post-compose:budget"]
  );
  assert.deepEqual(comparison.findings.removed, []);
});

test("compareFindings isolates shared, added, and removed findings", () => {
  const current = [
    finding("a", "warn", "resource", "r1", "current"),
    finding("b", "error", "pass", "p1", "current")
  ];
  const baseline = [finding("a", "warn", "resource", "r1", "current"), finding("c", "info", "stage", "s1", "baseline")];

  const comparison = compareFindings(current, baseline);

  assert.deepEqual(comparison.shared.map((finding) => finding.id), ["a"]);
  assert.deepEqual(comparison.currentOnlyIds, ["b"]);
  assert.deepEqual(comparison.baselineOnlyIds, ["c"]);
});

function buildBaselineInput(): BenchmarkRunInput {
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
      checksum: "review-checksum"
    },
    frames: [
      {
        index: 0,
        phase: "cold",
        stages: [
          { name: "update", durationMs: 1.7, budgetMs: 2.4 },
          { name: "render", durationMs: 12, budgetMs: 13 }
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
    ],
    passes: [
      {
        id: "shadow-map",
        label: "Shadow Map",
        stage: "render",
        dependsOn: [],
        averageMs: 2,
        peakMs: 2.4,
        budgetMs: 2.6,
        resources: ["shadow-depth"]
      },
      {
        id: "main-opaque",
        label: "Main Opaque",
        stage: "render",
        dependsOn: ["shadow-map"],
        averageMs: 8.4,
        peakMs: 9,
        budgetMs: 9.5,
        resources: ["main-color"]
      }
    ],
    resources: [
      {
        id: "shadow-depth",
        label: "Shadow Depth",
        kind: "texture",
        ownerPassIds: ["shadow-map"],
        createdFrame: 0,
        releasedFrame: 1,
        expectedLifetime: "transient"
      },
      {
        id: "main-color",
        label: "Main Color",
        kind: "texture",
        ownerPassIds: ["main-opaque"],
        createdFrame: 0,
        releasedFrame: 1,
        expectedLifetime: "transient"
      }
    ]
  };
}

function buildCurrentInput(): BenchmarkRunInput {
  return {
    ...buildBaselineInput(),
    frames: [
      {
        index: 0,
        phase: "cold",
        stages: [
          { name: "update", durationMs: 1.9, budgetMs: 2.4 },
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
    passes: [
      {
        id: "shadow-map",
        label: "Shadow Map",
        stage: "render",
        dependsOn: [],
        averageMs: 2.1,
        peakMs: 2.6,
        budgetMs: 2.6,
        resources: ["shadow-depth"]
      },
      {
        id: "main-opaque",
        label: "Main Opaque",
        stage: "render",
        dependsOn: ["shadow-map"],
        averageMs: 8.8,
        peakMs: 9.7,
        budgetMs: 9.5,
        resources: ["main-color"]
      },
      {
        id: "post-compose",
        label: "Post Compose",
        stage: "gpu-submit",
        dependsOn: ["main-opaque"],
        averageMs: 0.9,
        peakMs: 1.2,
        budgetMs: 1.1,
        resources: ["tone-map"]
      }
    ],
    resources: [
      {
        id: "shadow-depth",
        label: "Shadow Depth",
        kind: "texture",
        ownerPassIds: ["shadow-map"],
        createdFrame: 0,
        releasedFrame: 1,
        expectedLifetime: "transient"
      },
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
      },
      maxRegressionMs: {
        p95FrameMs: 1
      },
      requireChecksumMatch: true
    }
  };
}

function finding(
  id: string,
  severity: "info" | "warn" | "error",
  subject: "stage" | "pass" | "resource",
  subjectId: string,
  message: string
) {
  return { id, severity, subject, subjectId, message };
}
