import test from "node:test";
import assert from "node:assert/strict";

import { buildBenchmarkArtifact } from "./artifact.js";
import { buildPublishedReviewOutputs } from "./publish.js";
import {
  buildPublishedReviewIndex,
  renderPublishedReviewIndexHtml
} from "./publish-index.js";
import type { BenchmarkRunInput } from "./types.js";

test("buildPublishedReviewIndex sorts entries by publish time and exposes review links", () => {
  const olderArtifact = buildBenchmarkArtifact(buildRunInput("older"), {
    createdAt: "2026-04-02T09:00:00.000Z"
  });
  const newerArtifact = buildBenchmarkArtifact(buildRunInput("newer"), {
    createdAt: "2026-04-02T10:00:00.000Z"
  });
  const olderPublish = buildPublishedReviewOutputs(olderArtifact, {
    publishBasePath: "/artifacts/published/run-a",
    createdAt: "2026-04-02T09:05:00.000Z"
  });
  const newerPublish = buildPublishedReviewOutputs(newerArtifact, {
    publishBasePath: "/artifacts/published/run-b",
    createdAt: "2026-04-02T10:05:00.000Z"
  });

  const index = buildPublishedReviewIndex(
    [
      {
        publishedPath: "run-a",
        manifestPath: "run-a/review-manifest.json",
        manifest: olderPublish.manifest
      },
      {
        publishedPath: "run-b",
        manifestPath: "run-b/review-manifest.json",
        manifest: newerPublish.manifest
      }
    ],
    {
      createdAt: "2026-04-02T10:06:00.000Z"
    }
  );

  assert.equal(index.schemaVersion, "framekeep.review-publish-index.v1");
  assert.equal(index.entryCount, 2);
  assert.equal(index.entries[0]?.publishedPath, "run-b");
  assert.equal(index.entries[0]?.scene.name, "Campus Review");
  assert.equal(index.entries[0]?.summary.proofStatus, "pass");
  assert.equal(index.entries[0]?.summary.p95FrameMs, newerArtifact.metrics.p95FrameMs);
  assert.equal(
    index.entries[0]?.urls.review,
    "/review/?primary=%2Fartifacts%2Fpublished%2Frun-b%2Freview-bundle.json"
  );
});

test("buildPublishedReviewIndex derives stable latest review links per scene", () => {
  const olderCampusArtifact = buildBenchmarkArtifact(buildRunInput("campus-older"), {
    createdAt: "2026-04-02T09:00:00.000Z"
  });
  const newerCampusArtifact = buildBenchmarkArtifact(buildRunInput("campus-newer"), {
    createdAt: "2026-04-02T10:00:00.000Z"
  });
  const atriumArtifact = buildBenchmarkArtifact(buildAtriumRunInput("atrium"), {
    createdAt: "2026-04-02T10:30:00.000Z"
  });
  const olderCampusPublish = buildPublishedReviewOutputs(olderCampusArtifact, {
    publishBasePath: "/artifacts/published/run-a",
    createdAt: "2026-04-02T09:05:00.000Z"
  });
  const newerCampusPublish = buildPublishedReviewOutputs(newerCampusArtifact, {
    publishBasePath: "/artifacts/published/run-b",
    createdAt: "2026-04-02T10:05:00.000Z"
  });
  const atriumPublish = buildPublishedReviewOutputs(atriumArtifact, {
    publishBasePath: "/artifacts/published/run-c",
    createdAt: "2026-04-02T10:35:00.000Z"
  });

  const index = buildPublishedReviewIndex([
    {
      publishedPath: "run-a",
      manifestPath: "run-a/review-manifest.json",
      manifest: olderCampusPublish.manifest
    },
    {
      publishedPath: "run-b",
      manifestPath: "run-b/review-manifest.json",
      manifest: newerCampusPublish.manifest
    },
    {
      publishedPath: "run-c",
      manifestPath: "run-c/review-manifest.json",
      manifest: atriumPublish.manifest
    }
  ]);

  assert.equal(index.latestScenes.length, 2);
  assert.deepEqual(index.latestScenes.map((scene) => scene.scene.id), [
    "atrium-review",
    "campus-review"
  ]);

  const campusLatest = index.latestScenes.find((scene) => scene.scene.id === "campus-review");
  assert.equal(campusLatest?.runCount, 2);
  assert.equal(campusLatest?.sourcePublishedPath, "run-b");
  assert.equal(campusLatest?.aliasPath, "latest/campus-review");
  assert.equal(
    campusLatest?.latestUrls.reviewBundle,
    "/artifacts/published/latest/campus-review/review-bundle.json"
  );
  assert.equal(
    campusLatest?.latestUrls.review,
    "/review/?primary=%2Fartifacts%2Fpublished%2Flatest%2Fcampus-review%2Freview-bundle.json"
  );
});

test("renderPublishedReviewIndexHtml includes scene labels, proof status, and review links", () => {
  const artifact = buildBenchmarkArtifact(buildRunInput("published"), {
    createdAt: "2026-04-02T10:00:00.000Z"
  });
  const published = buildPublishedReviewOutputs(artifact, {
    publishBasePath: "/artifacts/published/run-a",
    createdAt: "2026-04-02T10:05:00.000Z"
  });
  const index = buildPublishedReviewIndex(
    [
      {
        publishedPath: "run-a",
        manifestPath: "run-a/review-manifest.json",
        manifest: published.manifest
      }
    ],
    {
      createdAt: "2026-04-02T10:06:00.000Z"
    }
  );

  const html = renderPublishedReviewIndexHtml(index);

  assert.match(html, /<title>Framekeep Published Reviews<\/title>/);
  assert.match(html, /Campus Review/);
  assert.match(html, /PASS/);
  assert.match(html, /Open Review/);
  assert.match(html, /Latest Reviews/);
  assert.match(html, /Open Stable Review/);
  assert.match(
    html,
    /\/review\/\?primary=%2Fartifacts%2Fpublished%2Frun-a%2Freview-bundle\.json/
  );
  assert.match(
    html,
    /\/review\/\?primary=%2Fartifacts%2Fpublished%2Flatest%2Fcampus-review%2Freview-bundle\.json/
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

function buildAtriumRunInput(replayChecksum: string): BenchmarkRunInput {
  return {
    scene: {
      id: "atrium-review",
      name: "Atrium Review",
      benchmarkTag: "atrium-review",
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
          { name: "update", durationMs: 2.1, budgetMs: 2.6 },
          { name: "render", durationMs: 11.8, budgetMs: 13 }
        ]
      },
      {
        index: 1,
        phase: "warm",
        stages: [
          { name: "update", durationMs: 1.7, budgetMs: 2.6 },
          { name: "render", durationMs: 10.2, budgetMs: 13 }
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
