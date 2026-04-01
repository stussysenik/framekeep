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
  createThreeBenchmarkSession,
  readThreeSceneBenchmarkTag,
  tagThreeSceneBenchmark
} from "./three.js";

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
