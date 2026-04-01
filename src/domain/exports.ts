import { validateBenchmarkRunInput } from "./artifact.js";
import { serializeArtifactForResearch } from "./research.js";
import type { BenchmarkArtifact, BenchmarkRunInput } from "./types.js";

export interface BenchmarkRunInputDocument extends BenchmarkRunInput {
  schemaVersion: "framekeep.input.v1";
}

export interface FramekeepTextExport {
  fileName: string;
  mimeType: string;
  contents: string;
}

export function toBenchmarkRunInputDocument(
  input: BenchmarkRunInput
): BenchmarkRunInputDocument {
  validateBenchmarkRunInput(input);

  return {
    schemaVersion: "framekeep.input.v1",
    ...input
  };
}

export function serializeBenchmarkRunInput(input: BenchmarkRunInput): string {
  return `${JSON.stringify(toBenchmarkRunInputDocument(input), null, 2)}\n`;
}

export function serializeBenchmarkArtifact(artifact: BenchmarkArtifact): string {
  return `${JSON.stringify(artifact, null, 2)}\n`;
}

export function buildBenchmarkInputExport(
  input: BenchmarkRunInput,
  options?: { createdAt?: string; fileStem?: string }
): FramekeepTextExport {
  return {
    fileName: `${resolveFileStem(
      input.scene.id,
      options?.createdAt ?? new Date().toISOString(),
      options?.fileStem
    )}.input.json`,
    mimeType: "application/json",
    contents: serializeBenchmarkRunInput(input)
  };
}

export function buildBenchmarkArtifactExport(
  artifact: BenchmarkArtifact,
  options?: { fileStem?: string }
): FramekeepTextExport {
  return {
    fileName: `${resolveFileStem(
      artifact.scene.id,
      artifact.createdAt,
      options?.fileStem
    )}.artifact.json`,
    mimeType: "application/json",
    contents: serializeBenchmarkArtifact(artifact)
  };
}

export function buildResearchExport(
  artifact: BenchmarkArtifact,
  options?: { fileStem?: string }
): FramekeepTextExport {
  return {
    fileName: `${resolveFileStem(
      artifact.scene.id,
      artifact.createdAt,
      options?.fileStem
    )}.research.sexp`,
    mimeType: "text/plain",
    contents: serializeArtifactForResearch(artifact)
  };
}

function resolveFileStem(sceneId: string, createdAt: string, fileStem: string | undefined): string {
  return fileStem ?? `${sceneId}.${createdAt.replaceAll(":", "-")}`;
}
