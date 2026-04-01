import test from "node:test";
import assert from "node:assert/strict";

import {
  BoxGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene
} from "three";

import {
  buildThreeBenchmarkCaptureExports,
  createThreeBenchmarkCaptureController,
  createThreeBenchmarkSession,
  readThreeSceneBenchmarkTag,
  tagThreeSceneBenchmark
} from "./three.js";
import { buildBenchmarkArtifact } from "../domain/artifact.js";

test("three benchmark session preserves scene tagging and exports adapter metadata", () => {
  const scene = new Scene();
  scene.name = "Tagged Scene";

  const mesh = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
  scene.add(mesh);

  const camera = new PerspectiveCamera(60, 1.6, 0.1, 100);
  camera.name = "Review Camera";

  tagThreeSceneBenchmark(scene, "cad-campus-review");
  assert.equal(readThreeSceneBenchmarkTag(scene), "cad-campus-review");

  const session = createThreeBenchmarkSession({
    scene,
    camera,
    renderer: {
      domElement: { width: 1280, height: 800 },
      getPixelRatio: () => 2,
      info: {
        memory: {
          geometries: 1,
          textures: 0
        },
        render: {
          calls: 4,
          triangles: 12
        }
      },
      constructor: {
        name: "ThreeWebGLRenderer"
      }
    },
    browser: "Chrome 135"
  });

  session.beginFrame(0, "cold");
  session.recordStage("update", 1.2, 2);
  session.recordStage("render", 7.8, 9);
  session.commitFrame();

  const runInput = session.buildRunInput();

  assert.equal(runInput.scene.benchmarkTag, "cad-campus-review");
  assert.equal(runInput.scene.adapter, "three");
  assert.equal(runInput.runtime.renderer, "ThreeWebGLRenderer");
  assert.equal(runInput.runtime.viewport?.width, 1280);
  assert.equal(runInput.runtime.metadata?.cameraName, "Review Camera");
  assert.equal(runInput.runtime.metadata?.meshCount, 1);
  assert.ok(runInput.replay.checksum.startsWith("fnv1a:"));
});

test("three capture controller completes a fixed-length route and builds browser exports", () => {
  const scene = new Scene();
  scene.name = "Campus Route";
  scene.add(new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial()));

  const camera = new PerspectiveCamera(50, 1.6, 0.1, 100);
  camera.name = "Route Camera";

  tagThreeSceneBenchmark(scene, "cad-campus-review");

  const baseline = buildBenchmarkArtifact(
    {
      scene: {
        id: "campus-route",
        name: "Campus Route",
        benchmarkTag: "cad-campus-review",
        adapter: "three"
      },
      runtime: {
        renderer: "ThreeWebGLRenderer",
        api: "webgl",
        browser: "Chrome 135"
      },
      frames: [
        {
          index: 0,
          phase: "cold",
          stages: [
            { name: "update", durationMs: 1.1, budgetMs: 2 },
            { name: "render", durationMs: 6.2, budgetMs: 8 }
          ]
        },
        {
          index: 1,
          phase: "warm",
          stages: [
            { name: "update", durationMs: 1, budgetMs: 2 },
            { name: "render", durationMs: 6, budgetMs: 8 }
          ]
        }
      ],
      replay: {
        checksum: "baseline-route"
      },
      thresholds: {
        requireChecksumMatch: true
      }
    },
    {
      createdAt: "2026-04-01T20:00:00.000Z"
    }
  );

  const controller = createThreeBenchmarkCaptureController({
    scene,
    camera,
    renderer: {
      domElement: { width: 1440, height: 900 },
      getPixelRatio: () => 2,
      constructor: {
        name: "ThreeWebGLRenderer"
      }
    },
    sceneId: "campus-route",
    sceneName: "Campus Route",
    benchmarkTag: "cad-campus-review",
    browser: "Chrome 135",
    api: "webgl",
    captureFrameCount: 3,
    coldFrameCount: 1,
    frameMarkers: {
      0: "route-enter",
      2: "route-exit"
    },
    thresholds: {
      requireChecksumMatch: true
    },
    includeCaptureSummary: true
  });

  controller.startCapture({
    comparisonArtifact: baseline
  });
  controller.setReplayChecksum("route-a", [
    { frame: 0, checksum: "route-enter" },
    { frame: 2, checksum: "route-exit" }
  ]);

  for (let frameIndex = 0; frameIndex < 3; frameIndex += 1) {
    assert.equal(controller.beginFrame(), frameIndex);
    controller.recordStage("update", 1.2 + frameIndex * 0.1, 2);
    controller.recordStage("render", 6.4 + frameIndex * 0.2, 8);
    const readyToFinalize = controller.commitFrame();
    assert.equal(readyToFinalize, frameIndex === 2);
  }

  controller.recordPass({
    id: "main-opaque",
    label: "Main Opaque",
    stage: "render",
    averageMs: 6.5,
    peakMs: 6.8,
    budgetMs: 8,
    resources: ["main-color"]
  });
  controller.recordResource({
    id: "main-color",
    label: "Main Color",
    kind: "texture",
    ownerPassIds: ["main-opaque"],
    createdFrame: 0,
    releasedFrame: 2,
    expectedLifetime: "transient"
  });

  const completedCapture = controller.completeCapture();
  const exports = buildThreeBenchmarkCaptureExports(completedCapture, {
    fileStem: "campus-route.latest"
  });

  assert.equal(completedCapture.artifact.metrics.frameCount, 3);
  assert.equal(completedCapture.runInput.frames.length, 3);
  assert.equal(completedCapture.artifact.capture.frames[0]?.phase, "cold");
  assert.equal(completedCapture.artifact.capture.frames[1]?.phase, "warm");
  assert.equal(completedCapture.artifact.capture.frames[0]?.marker, "route-enter");
  assert.equal(completedCapture.artifact.capture.frames[2]?.marker, "route-exit");
  assert.equal(
    completedCapture.artifact.proof.baselineComparison?.baselineId,
    "campus-route@2026-04-01T20:00:00.000Z"
  );
  assert.equal(completedCapture.reviewBundle.metadata.includedComparisonArtifact, true);
  assert.equal(completedCapture.reviewBundle.metadata.includesCaptureSummary, true);
  assert.match(completedCapture.reviewBundle.markdownReport, /## Capture Summary/);
  assert.match(completedCapture.researchExport, /\(:schema-version "framekeep\.research\.v1"/);
  assert.equal(exports.input.fileName, "campus-route.latest.input.json");
  assert.equal(exports.artifact.fileName, "campus-route.latest.artifact.json");
  assert.equal(exports.reviewBundle.fileName, "campus-route.latest.review-bundle.json");
  assert.equal(exports.markdownReport.fileName, "campus-route.latest.report.md");
  assert.equal(exports.researchExport.fileName, "campus-route.latest.research.sexp");
  assert.match(exports.input.contents, /"schemaVersion": "framekeep\.input\.v1"/);
  assert.match(exports.artifact.contents, /"schemaVersion": "framekeep\.run\.v1"/);
  assert.match(exports.reviewBundle.contents, /"schemaVersion": "framekeep\.review-bundle\.v1"/);
  assert.match(exports.markdownReport.contents, /^# Framekeep Report: Campus Route/m);
  assert.match(exports.researchExport.contents, /\(:schema-version "framekeep\.research\.v1"/);
});
