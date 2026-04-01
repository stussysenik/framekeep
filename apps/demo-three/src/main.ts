import "./styles.css";

import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  TorusKnotGeometry,
  Vector3,
  WebGLRenderer
} from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

import {
  buildArtifactId,
  buildBenchmarkArtifact,
  buildBenchmarkArtifactExport,
  buildBenchmarkInputExport,
  buildResearchExport,
  createThreeBenchmarkSession,
  type FramekeepTextExport,
  isBenchmarkArtifact,
  tagThreeSceneBenchmark,
  type BenchmarkArtifact,
  type BenchmarkRunInput,
  type BenchmarkThresholds
} from "../../../src/three.js";

const CAPTURE_FRAME_COUNT = 96;
const thresholds: BenchmarkThresholds = {
  absoluteMaxMs: {
    p95FrameMs: 22,
    p99FrameMs: 24,
    standardDeviationMs: 4,
    warmColdDeltaMs: 7
  },
  maxRegressionMs: {
    p95FrameMs: 1.5,
    p99FrameMs: 2,
    standardDeviationMs: 1,
    warmColdDeltaMs: 2
  },
  requireChecksumMatch: true
};

const viewport = requireElement<HTMLDivElement>("#viewport");
const captureButton = requireElement<HTMLButtonElement>("#capture-button");
const baselineInput = requireElement<HTMLInputElement>("#baseline-input");
const downloadInputButton = requireElement<HTMLButtonElement>("#download-input");
const downloadArtifactButton = requireElement<HTMLButtonElement>("#download-artifact");
const downloadResearchButton = requireElement<HTMLButtonElement>("#download-research");
const statusOutput = requireElement<HTMLElement>("#status-output");
const telemetryOutput = requireElement<HTMLElement>("#telemetry-output");
const proofOutput = requireElement<HTMLElement>("#proof-output");
const inspectionOutput = requireElement<HTMLElement>("#inspection-output");

const renderer = new WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(viewport.clientWidth, viewport.clientHeight);
renderer.setClearColor(new Color("#08131d"));
viewport.append(renderer.domElement);

const scene = new Scene();
scene.background = new Color("#091722");
scene.fog = null;
scene.name = "Campus Ops Route";
tagThreeSceneBenchmark(scene, "three-demo-campus-ops");

const camera = new PerspectiveCamera(48, viewport.clientWidth / viewport.clientHeight, 0.1, 250);
camera.position.set(22, 16, 22);
camera.name = "Ops Review Camera";

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 4, 0);

scene.add(new AmbientLight("#8cc3ff", 0.75));

const keyLight = new DirectionalLight("#ffd39b", 1.9);
keyLight.position.set(18, 26, 8);
scene.add(keyLight);

const fillLight = new DirectionalLight("#7bdcc5", 1.1);
fillLight.position.set(-12, 16, -14);
scene.add(fillLight);

const routeGroup = new Group();
scene.add(routeGroup);

const floor = new Mesh(
  new PlaneGeometry(120, 120),
  new MeshStandardMaterial({
    color: "#102231",
    metalness: 0.08,
    roughness: 0.92
  })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.35;
scene.add(floor);

const blockMaterial = new MeshStandardMaterial({
  color: "#8fb7cb",
  metalness: 0.22,
  roughness: 0.66
});
const blockGeometry = new BoxGeometry(0.7, 0.7, 0.7);
const gridWidth = 38;
const gridDepth = 38;
const instanceCount = gridWidth * gridDepth;
const cityBlocks = new InstancedMesh(blockGeometry, blockMaterial, instanceCount);
cityBlocks.instanceMatrix.needsUpdate = true;
routeGroup.add(cityBlocks);

const transform = new Matrix4();
let instanceIndex = 0;
for (let x = 0; x < gridWidth; x += 1) {
  for (let z = 0; z < gridDepth; z += 1) {
    const height = 0.8 + ((x * 17 + z * 29) % 9) * 0.65;
    transform.compose(
      new Vector3((x - gridWidth / 2) * 1.1, height * 0.5, (z - gridDepth / 2) * 1.1),
      routeGroup.quaternion,
      new Vector3(0.8, height, 0.8)
    );
    cityBlocks.setMatrixAt(instanceIndex, transform);
    instanceIndex += 1;
  }
}

const heroGroup = new Group();
heroGroup.position.set(0, 4.8, 0);
routeGroup.add(heroGroup);

const heroMaterial = new MeshStandardMaterial({
  color: "#f4b16f",
  metalness: 0.34,
  roughness: 0.28
});

for (let index = 0; index < 4; index += 1) {
  const knot = new Mesh(new TorusKnotGeometry(0.9, 0.22, 140, 20), heroMaterial);
  knot.position.set(
    Math.cos((index / 4) * Math.PI * 2) * 5.6,
    index * 1.3,
    Math.sin((index / 4) * Math.PI * 2) * 5.6
  );
  heroGroup.add(knot);
}

let baselineArtifact: BenchmarkArtifact | undefined;
let latestRunInput: BenchmarkRunInput | undefined;
let latestArtifact: BenchmarkArtifact | undefined;
let latestExportFileStem: string | undefined;

interface CaptureState {
  frameIndex: number;
  stageDurations: Record<"update" | "cull" | "render" | "gpu-submit", number[]>;
  session: ReturnType<typeof createThreeBenchmarkSession>;
}

let captureState: CaptureState | null = null;

captureButton.addEventListener("click", () => {
  if (captureState) {
    return;
  }

  const session = createThreeBenchmarkSession({
    scene,
    camera,
    renderer,
    sceneId: "demo-campus-ops",
    sceneName: "Demo Campus Ops Route",
    benchmarkTag: "three-demo-campus-ops",
    narrative: "Dense instanced review route with animated hero geometry and baseline comparison.",
    browser: navigator.userAgent,
    api: "webgl",
    rendererName: "ThreeWebGLRenderer",
    revision: "demo-lab-v1",
    thresholds,
    notes: [
      "Live browser capture from the Framekeep demo app.",
      "Use Download Artifact to establish a baseline and reload it for comparisons."
    ],
    replaySeed: "demo-campus-ops-seed",
    inputTraceId: "camera-orbit-route-a"
  });

  session.setReplayChecksum("framekeep-demo-campus-ops-v1", [
    { frame: 0, checksum: "route-enter" },
    { frame: 47, checksum: "route-mid" },
    { frame: 95, checksum: "route-exit" }
  ]);

  captureState = {
    frameIndex: 0,
    stageDurations: {
      update: [],
      cull: [],
      render: [],
      "gpu-submit": []
    },
    session
  };

  captureButton.disabled = true;
  setStatus(
    `Capturing ${CAPTURE_FRAME_COUNT} frames.\n${
      baselineArtifact
        ? `Baseline loaded: ${buildArtifactId(baselineArtifact)}`
        : "No baseline loaded. The next artifact can become one."
    }`
  );
});

baselineInput.addEventListener("change", async () => {
  const file = baselineInput.files?.item(0);
  if (!file) {
    return;
  }

  const raw = await file.text();
  const parsed = JSON.parse(raw) as unknown;

  if (!isBenchmarkArtifact(parsed)) {
    setStatus("The selected file is not a Framekeep artifact.");
    return;
  }

  baselineArtifact = parsed;
  setStatus(`Loaded baseline artifact ${buildArtifactId(parsed)}.`);
});

downloadInputButton.addEventListener("click", () => {
  if (!latestRunInput) {
    return;
  }

  downloadText(
    buildBenchmarkInputExport(latestRunInput, {
      ...(latestExportFileStem ? { fileStem: latestExportFileStem } : {})
    })
  );
});

downloadArtifactButton.addEventListener("click", () => {
  if (!latestArtifact) {
    return;
  }

  downloadText(
    buildBenchmarkArtifactExport(latestArtifact, {
      ...(latestExportFileStem ? { fileStem: latestExportFileStem } : {})
    })
  );
});

downloadResearchButton.addEventListener("click", () => {
  if (!latestArtifact) {
    return;
  }

  downloadText(
    buildResearchExport(latestArtifact, {
      ...(latestExportFileStem ? { fileStem: latestExportFileStem } : {})
    })
  );
});

window.addEventListener("resize", () => {
  camera.aspect = viewport.clientWidth / viewport.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(viewport.clientWidth, viewport.clientHeight);
});

let frameCounter = 0;

function animate(time: number): void {
  frameCounter += 1;
  requestAnimationFrame(animate);

  const elapsed = time * 0.001;

  if (captureState) {
    const phase = captureState.frameIndex < 16 ? "cold" : "warm";
    captureState.session.beginFrame(captureState.frameIndex, phase);
    if (captureState.frameIndex === 0) {
      captureState.session.setFrameMarker("route-enter");
    } else if (captureState.frameIndex === Math.floor(CAPTURE_FRAME_COUNT / 2)) {
      captureState.session.setFrameMarker("route-mid");
    } else if (captureState.frameIndex === CAPTURE_FRAME_COUNT - 1) {
      captureState.session.setFrameMarker("route-exit");
    }
  }

  runStage("update", 2.7, () => updateScene(elapsed));
  const visibleMeshCount = runStage("cull", 3.4, () => sampleVisibility());
  controls.update();
  runStage("render", 16.5, () => renderer.render(scene, camera));
  runStage("gpu-submit", 1.7, () => postRenderWork(visibleMeshCount, elapsed));

  renderTelemetry(visibleMeshCount);

  if (!captureState) {
    return;
  }

  captureState.session.commitFrame();
  captureState.frameIndex += 1;

  setStatus(
    `Capturing frame ${captureState.frameIndex}/${CAPTURE_FRAME_COUNT}.\n${
      baselineArtifact
        ? `Baseline loaded: ${buildArtifactId(baselineArtifact)}`
        : "No baseline loaded."
    }`
  );

  if (captureState.frameIndex >= CAPTURE_FRAME_COUNT) {
    finalizeCapture(captureState);
    captureState = null;
    captureButton.disabled = false;
  }
}

requestAnimationFrame(animate);

function finalizeCapture(state: CaptureState): void {
  recordSyntheticPasses(state);
  recordSyntheticResources(state.session);

  latestRunInput = state.session.buildRunInput();
  latestArtifact = buildBenchmarkArtifact(
    latestRunInput,
    baselineArtifact ? { baseline: baselineArtifact } : undefined
  );
  latestExportFileStem = `${latestArtifact.scene.id}.${latestArtifact.createdAt.replaceAll(":", "-")}`;
  downloadInputButton.disabled = false;
  downloadArtifactButton.disabled = false;
  downloadResearchButton.disabled = false;

  const failingChecks = latestArtifact.proof.checks.filter((check) => check.status === "fail");
  const stageLines = latestArtifact.metrics.stageSummaries.map(
    (stage) =>
      `${stage.name}: mean ${stage.meanMs}ms | p95 ${stage.p95Ms}ms${
        stage.budgetMs !== undefined ? ` | budget ${stage.budgetMs}ms` : ""
      }`
  );
  const findingLines =
    latestArtifact.inspection.findings.length === 0
      ? ["No inspection findings."]
      : latestArtifact.inspection.findings.map(
          (finding) => `${finding.severity.toUpperCase()} ${finding.subject}:${finding.subjectId} ${finding.message}`
        );

  proofOutput.textContent = [
    `${latestArtifact.proof.status.toUpperCase()} ${buildArtifactId(latestArtifact)}`,
    `p50 ${latestArtifact.metrics.p50FrameMs}ms`,
    `p95 ${latestArtifact.metrics.p95FrameMs}ms`,
    `p99 ${latestArtifact.metrics.p99FrameMs}ms`,
    `stdev ${latestArtifact.metrics.standardDeviationMs}ms`,
    `warm/cold ${latestArtifact.metrics.warmColdDeltaMs ?? "n/a"}ms`,
    latestArtifact.proof.baselineComparison
      ? `baseline ${latestArtifact.proof.baselineComparison.baselineId}`
      : "baseline none",
    ...(failingChecks.length > 0
      ? failingChecks.map((check) => `fail ${check.message}`)
      : ["All configured proof checks passed."]),
    "",
    ...stageLines
  ].join("\n");

  inspectionOutput.textContent = [
    `over-budget stages: ${latestArtifact.inspection.overBudgetStages.join(", ") || "none"}`,
    `over-budget passes: ${latestArtifact.inspection.overBudgetPasses.join(", ") || "none"}`,
    `findings: ${latestArtifact.inspection.findings.length}`,
    "",
    ...findingLines
  ].join("\n");

  setStatus(
    `Captured ${CAPTURE_FRAME_COUNT} frames.\n` +
      `Artifact ${buildArtifactId(latestArtifact)} is ready.\n` +
      `Use Download Input to feed the CLI or Download Artifact to keep a baseline candidate.`
  );
}

function runStage<T>(
  name: keyof CaptureState["stageDurations"],
  budgetMs: number,
  operation: () => T
): T {
  const startedAt = performance.now();
  const result = operation();
  const durationMs = performance.now() - startedAt;

  if (captureState) {
    captureState.session.recordStage(name, durationMs, budgetMs);
    captureState.stageDurations[name].push(durationMs);
  }

  return result;
}

function updateScene(elapsed: number): void {
  routeGroup.rotation.y = elapsed * 0.08;
  heroGroup.rotation.y = elapsed * 0.36;
  heroGroup.position.y = 4.8 + Math.sin(elapsed * 1.7) * 0.6;

  for (let index = 0; index < heroGroup.children.length; index += 1) {
    const mesh = heroGroup.children[index] as Mesh;
    mesh.rotation.x = elapsed * (0.7 + index * 0.09);
    mesh.rotation.y = elapsed * (0.5 + index * 0.11);
  }

  camera.position.x = 22 + Math.sin(elapsed * 0.28) * 2.6;
  camera.position.z = 22 + Math.cos(elapsed * 0.24) * 2.3;
}

function sampleVisibility(): number {
  let visibleMeshCount = 0;

  scene.traverse((object) => {
    if ((object as Mesh).isMesh || (object as InstancedMesh).isInstancedMesh) {
      visibleMeshCount += 1;
    }
  });

  return visibleMeshCount;
}

function postRenderWork(visibleMeshCount: number, elapsed: number): number {
  // Mimic small CPU-side post-render bookkeeping without pulling in a fake GPU model.
  return visibleMeshCount + Math.round(Math.sin(elapsed * 2.2) * 4);
}

function recordSyntheticPasses(state: CaptureState): void {
  const renderMean = average(state.stageDurations.render);
  const renderPeak = Math.max(...state.stageDurations.render);
  const submitMean = average(state.stageDurations["gpu-submit"]);
  const submitPeak = Math.max(...state.stageDurations["gpu-submit"]);

  state.session.recordPass({
    id: "shadow-prep",
    label: "Shadow Prep",
    stage: "render",
    averageMs: roundMetric(renderMean * 0.28),
    peakMs: roundMetric(renderPeak * 0.32),
    budgetMs: 5.6,
    dependsOn: [],
    resources: ["shadow-depth"]
  });
  state.session.recordPass({
    id: "main-opaque",
    label: "Main Opaque",
    stage: "render",
    averageMs: roundMetric(renderMean * 0.72),
    peakMs: roundMetric(renderPeak * 0.78),
    budgetMs: 12.8,
    dependsOn: ["shadow-prep"],
    resources: ["main-color", "main-depth"]
  });
  state.session.recordPass({
    id: "tone-map",
    label: "Tone Map",
    stage: "gpu-submit",
    averageMs: roundMetric(submitMean),
    peakMs: roundMetric(submitPeak),
    budgetMs: 1.9,
    dependsOn: ["main-opaque"],
    resources: ["tone-map-target"]
  });
}

function recordSyntheticResources(
  session: ReturnType<typeof createThreeBenchmarkSession>
): void {
  session.recordResource({
    id: "shadow-depth",
    label: "Shadow Depth",
    kind: "texture",
    ownerPassIds: ["shadow-prep"],
    createdFrame: 0,
    releasedFrame: CAPTURE_FRAME_COUNT - 1,
    expectedLifetime: "transient"
  });
  session.recordResource({
    id: "main-color",
    label: "Main Color",
    kind: "texture",
    ownerPassIds: ["main-opaque"],
    createdFrame: 0,
    releasedFrame: CAPTURE_FRAME_COUNT - 1,
    expectedLifetime: "transient"
  });
  session.recordResource({
    id: "main-depth",
    label: "Main Depth",
    kind: "texture",
    ownerPassIds: ["main-opaque"],
    createdFrame: 0,
    releasedFrame: CAPTURE_FRAME_COUNT - 1,
    expectedLifetime: "transient"
  });
  session.recordResource({
    id: "tone-map-target",
    label: "Tone Map Target",
    kind: "texture",
    ownerPassIds: ["tone-map"],
    createdFrame: 0,
    releasedFrame: CAPTURE_FRAME_COUNT - 1,
    expectedLifetime: "transient"
  });
}

function renderTelemetry(visibleMeshCount: number): void {
  if (frameCounter % 8 !== 0) {
    return;
  }

  telemetryOutput.textContent = [
    `renderer calls ${renderer.info.render.calls}`,
    `triangles ${renderer.info.render.triangles}`,
    `geometries ${renderer.info.memory.geometries}`,
    `textures ${renderer.info.memory.textures}`,
    `visible mesh-like objects ${visibleMeshCount}`,
    latestArtifact ? `latest proof ${latestArtifact.proof.status}` : "latest proof n/a",
    baselineArtifact ? `baseline ${buildArtifactId(baselineArtifact)}` : "baseline none"
  ].join("\n");
}

function setStatus(message: string): void {
  statusOutput.textContent = message;
}

function downloadText(file: FramekeepTextExport): void {
  const blob = new Blob([file.contents], { type: file.mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector(selector);
  if (!element) {
    throw new Error(`Missing element ${selector}`);
  }

  return element as T;
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function roundMetric(value: number): number {
  return Number(value.toFixed(3));
}
