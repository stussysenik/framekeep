import { buildArtifactId } from "./proof.js";
import type {
  BenchmarkArtifact,
  InspectionFinding,
  PassRecord,
  ProofMetricKey,
  ResourceInspectionRecord
} from "./types.js";

export type ReviewPassStatus = "within-budget" | "over-budget" | "unknown";

export interface ReviewPassNode {
  id: string;
  label: string;
  stage: string;
  averageMs: number;
  peakMs: number;
  budgetMs?: number;
  status: ReviewPassStatus;
  resources: string[];
}

export interface ReviewPassGraph {
  artifactId: string;
  replayChecksum: string;
  nodes: ReviewPassNode[];
  edges: ReviewPassEdge[];
  overBudgetNodeIds: string[];
}

export interface ReviewPassEdge {
  from: string;
  to: string;
}

export interface ReviewResourceView {
  artifactId: string;
  replayChecksum: string;
  id: string;
  label: string;
  kind: string;
  expectedLifetime: ResourceInspectionRecord["expectedLifetime"];
  ownerPassIds: string[];
  createdFrame: number;
  releasedFrame?: number;
  flags: string[];
  lifetimeState: ReviewLifetimeState;
}

export type ReviewLifetimeState =
  | "persistent"
  | "released"
  | "still-open"
  | "released-before-create"
  | "orphaned";

export interface ReviewMetricComparison {
  metric: ProofMetricKey;
  current: number | undefined;
  baseline: number | undefined;
  deltaMs: number | undefined;
  direction: "improved" | "regressed" | "unchanged" | "unavailable";
}

export interface ReviewFindingComparison {
  added: InspectionFinding[];
  removed: InspectionFinding[];
  shared: InspectionFinding[];
  currentOnlyIds: string[];
  baselineOnlyIds: string[];
}

export interface ReviewComparison {
  currentArtifactId: string;
  baselineArtifactId: string;
  currentReplayChecksum: string;
  baselineReplayChecksum: string;
  metrics: ReviewMetricComparison[];
  findings: ReviewFindingComparison;
  currentPassGraph: ReviewPassGraph;
  baselinePassGraph: ReviewPassGraph;
}

const REVIEW_METRIC_KEYS: ProofMetricKey[] = [
  "p50FrameMs",
  "p95FrameMs",
  "p99FrameMs",
  "standardDeviationMs",
  "warmColdDeltaMs"
];

export function buildReviewPassGraph(artifact: BenchmarkArtifact): ReviewPassGraph {
  const overBudgetPassIds = new Set(artifact.inspection.overBudgetPasses);
  const overBudgetStageNames = new Set(artifact.inspection.overBudgetStages);

  const nodes: ReviewPassNode[] = artifact.capture.passes.map((pass) => {
    const status = derivePassStatus(pass, overBudgetPassIds, overBudgetStageNames);

    return {
      id: pass.id,
      label: pass.label,
      stage: pass.stage,
      averageMs: pass.averageMs,
      peakMs: pass.peakMs,
      ...(pass.budgetMs !== undefined ? { budgetMs: pass.budgetMs } : {}),
      status,
      resources: pass.resources
    };
  });

  return {
    artifactId: buildArtifactId(artifact),
    replayChecksum: artifact.replay.checksum,
    nodes,
    edges: buildPassEdges(artifact.capture.passes),
    overBudgetNodeIds: nodes.filter((node) => node.status === "over-budget").map((node) => node.id)
  };
}

export function buildReviewResourceViews(artifact: BenchmarkArtifact): ReviewResourceView[] {
  const byId = new Map(
    artifact.inspection.resources.map((resource) => [resource.id, resource] as const)
  );

  return artifact.capture.resources.map((resource) => {
    const inspection = byId.get(resource.id);
    const flags = inspection?.flags ?? [];

    return {
      artifactId: buildArtifactId(artifact),
      replayChecksum: artifact.replay.checksum,
      id: resource.id,
      label: resource.label,
      kind: resource.kind,
      expectedLifetime: resource.expectedLifetime,
      ownerPassIds: resource.ownerPassIds,
      createdFrame: resource.createdFrame,
      ...(resource.releasedFrame !== undefined ? { releasedFrame: resource.releasedFrame } : {}),
      flags,
      lifetimeState: deriveLifetimeState(
        { ...resource, flags } as ResourceInspectionRecord,
        flags
      )
    } satisfies ReviewResourceView;
  });
}

export function compareArtifactsForReview(
  current: BenchmarkArtifact,
  baseline: BenchmarkArtifact
): ReviewComparison {
  const currentArtifactId = buildArtifactId(current);
  const baselineArtifactId = buildArtifactId(baseline);
  const currentGraph = buildReviewPassGraph(current);
  const baselineGraph = buildReviewPassGraph(baseline);

  return {
    currentArtifactId,
    baselineArtifactId,
    currentReplayChecksum: current.replay.checksum,
    baselineReplayChecksum: baseline.replay.checksum,
    metrics: REVIEW_METRIC_KEYS.map((metric) => ({
      metric,
      current: current.metrics[metric],
      baseline: baseline.metrics[metric],
      deltaMs:
        current.metrics[metric] !== undefined && baseline.metrics[metric] !== undefined
          ? roundMetric(current.metrics[metric] - baseline.metrics[metric])
          : undefined,
      direction: compareDirection(current.metrics[metric], baseline.metrics[metric])
    })),
    findings: compareFindings(current.inspection.findings, baseline.inspection.findings),
    currentPassGraph: currentGraph,
    baselinePassGraph: baselineGraph
  };
}

export function compareFindings(
  current: InspectionFinding[],
  baseline: InspectionFinding[]
): ReviewFindingComparison {
  const currentById = new Map(current.map((finding) => [finding.id, finding] as const));
  const baselineById = new Map(baseline.map((finding) => [finding.id, finding] as const));

  const added = current.filter((finding) => !baselineById.has(finding.id));
  const removed = baseline.filter((finding) => !currentById.has(finding.id));
  const shared = current.filter((finding) => baselineById.has(finding.id));

  return {
    added,
    removed,
    shared,
    currentOnlyIds: added.map((finding) => finding.id),
    baselineOnlyIds: removed.map((finding) => finding.id)
  };
}

function derivePassStatus(
  pass: PassRecord,
  overBudgetPassIds: Set<string>,
  overBudgetStageNames: Set<string>
): ReviewPassStatus {
  if (overBudgetPassIds.has(pass.id)) {
    return "over-budget";
  }

  if (pass.budgetMs !== undefined) {
    return pass.peakMs > pass.budgetMs ? "over-budget" : "within-budget";
  }

  if (overBudgetStageNames.has(pass.stage)) {
    return "over-budget";
  }

  return "unknown";
}

function buildPassEdges(passes: PassRecord[]): ReviewPassEdge[] {
  return passes.flatMap((pass) => pass.dependsOn.map((from) => ({ from, to: pass.id })));
}

function deriveLifetimeState(
  resource: ResourceInspectionRecord,
  flags: string[]
): ReviewLifetimeState {
  if (flags.includes("release-before-create")) {
    return "released-before-create";
  }

  if (resource.expectedLifetime === "persistent") {
    return "persistent";
  }

  if (resource.releasedFrame === undefined) {
    return flags.includes("orphaned-resource") ? "orphaned" : "still-open";
  }

  return "released";
}

function compareDirection(
  current: number | undefined,
  baseline: number | undefined
): ReviewMetricComparison["direction"] {
  if (current === undefined || baseline === undefined) {
    return "unavailable";
  }

  if (current === baseline) {
    return "unchanged";
  }

  return current < baseline ? "improved" : "regressed";
}

function roundMetric(value: number): number {
  return Number(value.toFixed(3));
}
