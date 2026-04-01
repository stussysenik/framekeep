import { computeFrameTotal } from "./stats.js";
import { buildArtifactId } from "./proof.js";
import type { BenchmarkArtifact } from "./types.js";

export interface ResearchDataset {
  schemaVersion: "framekeep.research.v1";
  artifactId: string;
  scene: BenchmarkArtifact["scene"];
  runtime: BenchmarkArtifact["runtime"];
  replay: {
    checksum: string;
    checkpointCount: number;
  };
  proof: {
    status: BenchmarkArtifact["proof"]["status"];
    checks: BenchmarkArtifact["proof"]["checks"];
  };
  metrics: BenchmarkArtifact["metrics"];
  inspection: {
    findingCount: number;
    findings: BenchmarkArtifact["inspection"]["findings"];
    overBudgetStages: string[];
    overBudgetPasses: string[];
  };
  capture: {
    frameTotalsMs: number[];
    coldFrameTotalsMs: number[];
    warmFrameTotalsMs: number[];
    markers: string[];
    passes: BenchmarkArtifact["capture"]["passes"];
    resources: BenchmarkArtifact["capture"]["resources"];
  };
}

export function buildResearchDataset(artifact: BenchmarkArtifact): ResearchDataset {
  const frameTotalsMs = artifact.capture.frames.map(computeFrameTotal);
  const coldFrameTotalsMs = artifact.capture.frames
    .filter((frame) => frame.phase === "cold")
    .map(computeFrameTotal);
  const warmFrameTotalsMs = artifact.capture.frames
    .filter((frame) => frame.phase === "warm")
    .map(computeFrameTotal);
  const markers = artifact.capture.frames
    .map((frame) => frame.marker)
    .filter((marker): marker is string => marker !== undefined);

  return {
    schemaVersion: "framekeep.research.v1",
    artifactId: buildArtifactId(artifact),
    scene: artifact.scene,
    runtime: artifact.runtime,
    replay: {
      checksum: artifact.replay.checksum,
      checkpointCount: artifact.replay.checkpoints?.length ?? 0
    },
    proof: {
      status: artifact.proof.status,
      checks: artifact.proof.checks
    },
    metrics: artifact.metrics,
    inspection: {
      findingCount: artifact.inspection.findings.length,
      findings: artifact.inspection.findings,
      overBudgetStages: artifact.inspection.overBudgetStages,
      overBudgetPasses: artifact.inspection.overBudgetPasses
    },
    capture: {
      frameTotalsMs,
      coldFrameTotalsMs,
      warmFrameTotalsMs,
      markers,
      passes: artifact.capture.passes,
      resources: artifact.capture.resources
    }
  };
}

export function serializeResearchDatasetAsSExpression(dataset: ResearchDataset): string {
  return `${serializeSExpression(dataset)}\n`;
}

export function serializeArtifactForResearch(artifact: BenchmarkArtifact): string {
  return serializeResearchDatasetAsSExpression(buildResearchDataset(artifact));
}

function serializeSExpression(value: unknown): string {
  if (value === null || value === undefined) {
    return "nil";
  }

  if (typeof value === "string") {
    return `"${escapeString(value)}"`;
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "nil";
  }

  if (typeof value === "boolean") {
    return value ? "t" : "nil";
  }

  if (Array.isArray(value)) {
    return `(${value.map((item) => serializeSExpression(item)).join(" ")})`;
  }

  if (typeof value === "object") {
    const entries = Object.entries(value);
    return `(${entries
      .flatMap(([key, entryValue]) => [toKeyword(key), serializeSExpression(entryValue)])
      .join(" ")})`;
  }

  return `"${escapeString(String(value))}"`;
}

function toKeyword(key: string): string {
  return `:${key.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`)}`;
}

function escapeString(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("\"", "\\\"");
}
