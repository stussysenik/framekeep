import { buildInspectionReport } from "./inspection.js";
import { evaluateProof } from "./proof.js";
import { computeRunStatistics } from "./stats.js";
import type { BenchmarkArtifact, BenchmarkRunInput } from "./types.js";

export function buildBenchmarkArtifact(
  input: BenchmarkRunInput,
  options?: { baseline?: BenchmarkArtifact; createdAt?: string }
): BenchmarkArtifact {
  validateBenchmarkRunInput(input);

  const metrics = computeRunStatistics(input.frames);
  const proof = evaluateProof(metrics, input.replay, input.thresholds, options?.baseline);
  const inspection = buildInspectionReport(input, metrics);

  return {
    schemaVersion: "framekeep.run.v1",
    createdAt: options?.createdAt ?? new Date().toISOString(),
    scene: input.scene,
    runtime: input.runtime,
    replay: input.replay,
    ...(input.thresholds ? { thresholds: input.thresholds } : {}),
    notes: input.notes ?? [],
    metrics,
    proof,
    inspection,
    capture: {
      frames: input.frames,
      passes: input.passes ?? [],
      resources: input.resources ?? []
    }
  };
}

export function isBenchmarkArtifact(value: unknown): value is BenchmarkArtifact {
  return (
    typeof value === "object" &&
    value !== null &&
    "schemaVersion" in value &&
    (value as { schemaVersion?: string }).schemaVersion === "framekeep.run.v1"
  );
}

export function validateBenchmarkRunInput(input: BenchmarkRunInput): void {
  if (input.scene.id.trim().length === 0) {
    throw new Error("Scene id must not be empty.");
  }

  if (input.scene.name.trim().length === 0) {
    throw new Error("Scene name must not be empty.");
  }

  if (input.scene.benchmarkTag.trim().length === 0) {
    throw new Error("Benchmark tag must not be empty.");
  }

  if (input.frames.length === 0) {
    throw new Error("At least one frame sample is required.");
  }

  if (input.replay.checksum.trim().length === 0) {
    throw new Error("Replay checksum must not be empty.");
  }

  for (const frame of input.frames) {
    if (frame.stages.length === 0 && frame.totalFrameMs === undefined) {
      throw new Error(
        `Frame ${frame.index} must include stage timings or an explicit total frame duration.`
      );
    }

    for (const stage of frame.stages) {
      if (stage.durationMs < 0) {
        throw new Error(`Stage ${stage.name} in frame ${frame.index} has a negative duration.`);
      }
    }
  }
}
