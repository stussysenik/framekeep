import { buildArtifactId } from "./proof.js";
import type { BenchmarkArtifact, BenchmarkSceneDescriptor } from "./types.js";

export interface BaselineManifestEntry {
  sceneId: string;
  benchmarkTag: string;
  artifactId: string;
  artifactPath: string;
  acceptedAt: string;
  revision?: string;
  notes: string[];
}

export interface BaselineManifest {
  schemaVersion: "framekeep.baselines.v1";
  entries: BaselineManifestEntry[];
}

export function createEmptyBaselineManifest(): BaselineManifest {
  return {
    schemaVersion: "framekeep.baselines.v1",
    entries: []
  };
}

export function isBaselineManifest(value: unknown): value is BaselineManifest {
  return (
    typeof value === "object" &&
    value !== null &&
    "schemaVersion" in value &&
    (value as { schemaVersion?: string }).schemaVersion === "framekeep.baselines.v1"
  );
}

export function createBaselineManifestEntry(
  artifact: BenchmarkArtifact,
  options: {
    artifactPath: string;
    acceptedAt?: string;
    revision?: string;
    notes?: string[];
  }
): BaselineManifestEntry {
  const acceptedAt = options.acceptedAt ?? new Date().toISOString();

  return {
    sceneId: artifact.scene.id,
    benchmarkTag: artifact.scene.benchmarkTag,
    artifactId: buildArtifactId(artifact),
    artifactPath: normalizePathForManifest(options.artifactPath),
    acceptedAt,
    ...(options.revision ? { revision: options.revision } : {}),
    notes: options.notes ?? []
  };
}

export function upsertBaselineManifestEntry(
  manifest: BaselineManifest,
  entry: BaselineManifestEntry
): BaselineManifest {
  const nextEntries = manifest.entries.filter(
    (candidate) =>
      !(candidate.sceneId === entry.sceneId && candidate.benchmarkTag === entry.benchmarkTag)
  );

  nextEntries.push(entry);
  nextEntries.sort(compareBaselineEntries);

  return {
    schemaVersion: manifest.schemaVersion,
    entries: nextEntries
  };
}

export function resolveBaselineManifestEntry(
  manifest: BaselineManifest,
  scene: BenchmarkSceneDescriptor
): BaselineManifestEntry | undefined {
  return (
    manifest.entries.find((entry) => entry.sceneId === scene.id) ??
    manifest.entries.find((entry) => entry.benchmarkTag === scene.benchmarkTag)
  );
}

function compareBaselineEntries(
  left: BaselineManifestEntry,
  right: BaselineManifestEntry
): number {
  return `${left.sceneId}:${left.benchmarkTag}`.localeCompare(
    `${right.sceneId}:${right.benchmarkTag}`
  );
}

function normalizePathForManifest(value: string): string {
  return value.split("\\").join("/");
}
