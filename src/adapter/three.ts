import type { Camera, Material, Object3D } from "three";

import { buildBenchmarkArtifact } from "../domain/artifact.js";
import type {
  BenchmarkArtifact,
  BenchmarkRunInput,
  BenchmarkThresholds,
  FramePhase,
  FrameSample,
  JsonRecord,
  PassRecord,
  ReplayCheckpoint,
  ResourceRecord,
  RuntimeDescriptor,
  StageSample
} from "../domain/types.js";

const FRAMEKEEP_USER_DATA_KEY = "framekeep";

export interface ThreeRendererInfoLike {
  memory?: {
    geometries?: number;
    textures?: number;
  };
  render?: {
    calls?: number;
    triangles?: number;
    points?: number;
    lines?: number;
  };
}

export interface ThreeRendererLike {
  info?: ThreeRendererInfoLike;
  domElement?: {
    width: number;
    height: number;
  };
  getPixelRatio?(): number;
  constructor?: {
    name?: string;
  };
}

export interface ThreeBenchmarkSessionOptions {
  scene: Object3D;
  renderer: ThreeRendererLike;
  camera?: Camera;
  sceneId?: string;
  sceneName?: string;
  benchmarkTag?: string;
  narrative?: string;
  browser?: string;
  api?: RuntimeDescriptor["api"];
  rendererName?: string;
  revision?: string;
  runtimeMetadata?: JsonRecord;
  thresholds?: BenchmarkThresholds;
  notes?: string[];
  replaySeed?: string;
  inputTraceId?: string;
}

export interface ThreeBenchmarkSession {
  beginFrame(index: number, phase?: FramePhase): void;
  measureStage<T>(name: string, operation: () => T, budgetMs?: number): T;
  recordStage(name: string, durationMs: number, budgetMs?: number): void;
  setFrameMarker(marker: string): void;
  commitFrame(totalFrameMs?: number): void;
  recordPass(
    pass: Omit<PassRecord, "dependsOn" | "resources"> & {
      dependsOn?: string[];
      resources?: string[];
    }
  ): void;
  recordResource(resource: ResourceRecord): void;
  setReplayChecksum(checksum: string, checkpoints?: ReplayCheckpoint[]): void;
  snapshotSceneMetadata(): JsonRecord;
  buildRunInput(): BenchmarkRunInput;
  buildArtifact(baseline?: BenchmarkArtifact): BenchmarkArtifact;
}

export function createThreeBenchmarkSession(
  options: ThreeBenchmarkSessionOptions
): ThreeBenchmarkSession {
  const frames: FrameSample[] = [];
  const passes: PassRecord[] = [];
  const resources: ResourceRecord[] = [];
  let currentFrame: { index: number; phase: FramePhase; marker?: string; stages: StageSample[] } | undefined;
  let replayChecksum = deriveReplayChecksum(options.scene.name || options.scene.uuid, frames);
  let replayCheckpoints: ReplayCheckpoint[] | undefined;

  return {
    beginFrame(index, phase = "warm") {
      if (currentFrame) {
        throw new Error("A frame is already open. Commit it before beginning another frame.");
      }

      currentFrame = {
        index,
        phase,
        stages: []
      };
    },

    measureStage(name, operation, budgetMs) {
      const startedAt = now();
      const result = operation();
      this.recordStage(name, now() - startedAt, budgetMs);
      return result;
    },

    recordStage(name, durationMs, budgetMs) {
      const frame = requireOpenFrame(currentFrame);
      frame.stages.push({
        name,
        durationMs,
        ...(budgetMs !== undefined ? { budgetMs } : {})
      });
    },

    setFrameMarker(marker) {
      requireOpenFrame(currentFrame).marker = marker;
    },

    commitFrame(totalFrameMs) {
      const frame = requireOpenFrame(currentFrame);

      frames.push({
        index: frame.index,
        phase: frame.phase,
        ...(frame.marker !== undefined ? { marker: frame.marker } : {}),
        stages: frame.stages,
        ...(totalFrameMs !== undefined ? { totalFrameMs } : {})
      });

      currentFrame = undefined;

      if (replayCheckpoints === undefined) {
        replayChecksum = deriveReplayChecksum(options.scene.name || options.scene.uuid, frames);
      }
    },

    recordPass(pass) {
      passes.push({
        ...pass,
        dependsOn: pass.dependsOn ?? [],
        resources: pass.resources ?? []
      });
    },

    recordResource(resource) {
      resources.push(resource);
    },

    setReplayChecksum(checksum, checkpoints) {
      replayChecksum = checksum;
      replayCheckpoints = checkpoints;
    },

    snapshotSceneMetadata() {
      return buildSceneMetadata(options.scene, options.camera, options.renderer);
    },

    buildRunInput() {
      flushOpenFrame();

      return {
        scene: {
          id: options.sceneId ?? slugify(options.scene.name || "three-scene"),
          name: options.sceneName ?? (options.scene.name || "Unnamed Three Scene"),
          benchmarkTag:
            options.benchmarkTag ??
            readThreeSceneBenchmarkTag(options.scene) ??
            "untagged-three-scene",
          adapter: "three",
          ...(options.narrative ? { narrative: options.narrative } : {})
        },
        runtime: {
          renderer:
            options.rendererName ??
            options.renderer.constructor?.name ??
            "ThreeRenderer",
          api: options.api ?? "webgl",
          browser: options.browser ?? "unknown",
          ...(options.revision ? { revision: options.revision } : {}),
          ...(options.renderer.domElement
            ? {
                viewport: {
                  width: options.renderer.domElement.width,
                  height: options.renderer.domElement.height
                }
              }
            : {}),
          ...(options.renderer.getPixelRatio
            ? { devicePixelRatio: options.renderer.getPixelRatio() }
            : {}),
          metadata: {
            ...options.runtimeMetadata,
            ...buildSceneMetadata(options.scene, options.camera, options.renderer)
          }
        },
        frames,
        replay: {
          checksum: replayChecksum,
          ...(options.replaySeed ? { seed: options.replaySeed } : {}),
          ...(options.inputTraceId ? { inputTraceId: options.inputTraceId } : {}),
          ...(replayCheckpoints ? { checkpoints: replayCheckpoints } : {})
        },
        passes,
        resources,
        ...(options.thresholds ? { thresholds: options.thresholds } : {}),
        ...(options.notes ? { notes: options.notes } : {})
      };
    },

    buildArtifact(baseline) {
      return buildBenchmarkArtifact(
        this.buildRunInput(),
        baseline ? { baseline } : undefined
      );
    }
  };

  function flushOpenFrame(): void {
    if (currentFrame) {
      const autoTotal = currentFrame.stages.reduce((sum, stage) => sum + stage.durationMs, 0);
      frames.push({
        index: currentFrame.index,
        phase: currentFrame.phase,
        ...(currentFrame.marker !== undefined ? { marker: currentFrame.marker } : {}),
        stages: currentFrame.stages,
        totalFrameMs: autoTotal
      });
      currentFrame = undefined;
    }

    if (replayCheckpoints === undefined) {
      replayChecksum = deriveReplayChecksum(options.scene.name || options.scene.uuid, frames);
    }
  }
}

export function tagThreeSceneBenchmark(scene: Object3D, benchmarkTag: string): void {
  const userData = getFramekeepUserData(scene);
  userData.benchmarkTag = benchmarkTag;
  scene.userData[FRAMEKEEP_USER_DATA_KEY] = userData;
}

export function readThreeSceneBenchmarkTag(scene: Object3D): string | undefined {
  const userData = getFramekeepUserData(scene);
  return typeof userData.benchmarkTag === "string" ? userData.benchmarkTag : undefined;
}

function getFramekeepUserData(scene: Object3D): Record<string, unknown> {
  const userData = scene.userData[FRAMEKEEP_USER_DATA_KEY];
  if (typeof userData === "object" && userData !== null) {
    return { ...userData };
  }

  return {};
}

function requireOpenFrame(
  frame: { index: number; phase: FramePhase; marker?: string; stages: StageSample[] } | undefined
): { index: number; phase: FramePhase; marker?: string; stages: StageSample[] } {
  if (!frame) {
    throw new Error("No frame is currently open. Call beginFrame before recording stages.");
  }

  return frame;
}

function buildSceneMetadata(
  scene: Object3D,
  camera: Camera | undefined,
  renderer: ThreeRendererLike
): JsonRecord {
  let objectCount = 0;
  let meshCount = 0;
  const geometryIds = new Set<string>();
  const materialIds = new Set<string>();
  const textureIds = new Set<string>();

  scene.traverse((object: Object3D) => {
    objectCount += 1;

    const candidate = object as Object3D & {
      isMesh?: boolean;
      geometry?: { uuid?: string };
      material?: Material | Material[];
    };

    if (candidate.isMesh) {
      meshCount += 1;
    }

    if (candidate.geometry?.uuid) {
      geometryIds.add(candidate.geometry.uuid);
    }

    collectMaterialMetadata(candidate.material, materialIds, textureIds);
  });

  return {
    objectCount,
    meshCount,
    geometryCount: geometryIds.size,
    materialCount: materialIds.size,
    textureCount: textureIds.size,
    cameraName: camera?.name ?? null,
    rendererCalls: renderer.info?.render?.calls ?? 0,
    rendererTriangles: renderer.info?.render?.triangles ?? 0,
    rendererPoints: renderer.info?.render?.points ?? 0,
    rendererLines: renderer.info?.render?.lines ?? 0,
    rendererGeometries: renderer.info?.memory?.geometries ?? geometryIds.size,
    rendererTextures: renderer.info?.memory?.textures ?? textureIds.size
  };
}

function collectMaterialMetadata(
  material: Material | Material[] | undefined,
  materialIds: Set<string>,
  textureIds: Set<string>
): void {
  if (!material) {
    return;
  }

  const materials = Array.isArray(material) ? material : [material];

  for (const item of materials) {
    materialIds.add(item.uuid);

    for (const value of Object.values(item)) {
      if (isTextureLike(value) && typeof value.uuid === "string") {
        textureIds.add(value.uuid);
      }
    }
  }
}

function isTextureLike(value: unknown): value is { isTexture?: boolean; uuid?: string } {
  return typeof value === "object" && value !== null && "isTexture" in value;
}

function deriveReplayChecksum(sceneId: string, frames: FrameSample[]): string {
  const source = JSON.stringify({
    sceneId,
    frames: frames.map((frame) => ({
      index: frame.index,
      phase: frame.phase,
      totalFrameMs: frame.totalFrameMs,
      stages: frame.stages.map((stage) => ({
        name: stage.name,
        durationMs: Number(stage.durationMs.toFixed(3))
      }))
    }))
  });

  let hash = 2166136261;

  for (const character of source) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }

  return `fnv1a:${(hash >>> 0).toString(16).padStart(8, "0")}`;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function now(): number {
  return globalThis.performance?.now?.() ?? Date.now();
}
