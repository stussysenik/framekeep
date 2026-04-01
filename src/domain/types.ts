export type JsonScalar = string | number | boolean | null;
export type JsonRecord = Record<string, JsonScalar>;

export type FramePhase = "cold" | "warm";
export type ProofMetricKey =
  | "p50FrameMs"
  | "p95FrameMs"
  | "p99FrameMs"
  | "standardDeviationMs"
  | "warmColdDeltaMs";
export type FindingSeverity = "info" | "warn" | "error";

export interface BenchmarkSceneDescriptor {
  id: string;
  name: string;
  benchmarkTag: string;
  adapter: "three";
  narrative?: string;
}

export interface Viewport {
  width: number;
  height: number;
}

export interface RuntimeDescriptor {
  renderer: string;
  api: "webgl" | "webgpu" | "unknown";
  browser: string;
  revision?: string;
  devicePixelRatio?: number;
  viewport?: Viewport;
  metadata?: JsonRecord;
}

export interface StageSample {
  name: string;
  durationMs: number;
  budgetMs?: number;
}

export interface FrameSample {
  index: number;
  phase: FramePhase;
  stages: StageSample[];
  totalFrameMs?: number;
  marker?: string;
}

export interface ReplayCheckpoint {
  frame: number;
  checksum: string;
}

export interface ReplayRecord {
  checksum: string;
  seed?: string;
  inputTraceId?: string;
  checkpoints?: ReplayCheckpoint[];
}

export interface PassRecord {
  id: string;
  label: string;
  stage: string;
  dependsOn: string[];
  averageMs: number;
  peakMs: number;
  budgetMs?: number;
  resources: string[];
}

export interface ResourceRecord {
  id: string;
  label: string;
  kind: string;
  ownerPassIds: string[];
  createdFrame: number;
  releasedFrame?: number;
  expectedLifetime: "transient" | "persistent";
}

export interface BenchmarkThresholds {
  absoluteMaxMs?: Partial<Record<ProofMetricKey, number>>;
  maxRegressionMs?: Partial<Record<ProofMetricKey, number>>;
  requireChecksumMatch?: boolean;
}

export interface BenchmarkRunInput {
  scene: BenchmarkSceneDescriptor;
  runtime: RuntimeDescriptor;
  frames: FrameSample[];
  replay: ReplayRecord;
  passes?: PassRecord[];
  resources?: ResourceRecord[];
  thresholds?: BenchmarkThresholds;
  notes?: string[];
}

export interface StageSummary {
  name: string;
  sampleCount: number;
  meanMs: number;
  maxMs: number;
  p95Ms: number;
  budgetMs?: number;
}

export interface RunStatistics {
  frameCount: number;
  minFrameMs: number;
  maxFrameMs: number;
  meanFrameMs: number;
  p50FrameMs: number;
  p95FrameMs: number;
  p99FrameMs: number;
  varianceMs2: number;
  standardDeviationMs: number;
  coldMeanFrameMs?: number;
  warmMeanFrameMs?: number;
  warmColdDeltaMs?: number;
  stageSummaries: StageSummary[];
}

export interface ProofCheck {
  id: string;
  status: "pass" | "fail" | "info";
  metric?: ProofMetricKey | "checksum";
  actual?: number | string | boolean;
  expected?: number | string | boolean;
  delta?: number;
  message: string;
}

export interface MetricComparison {
  metric: ProofMetricKey;
  current: number;
  baseline: number;
  delta: number;
  allowedRegressionMs?: number;
  status: "pass" | "fail" | "info";
}

export interface BaselineComparison {
  baselineId: string;
  metrics: MetricComparison[];
  checksumMatches: boolean | null;
}

export interface ProofResult {
  status: "pass" | "fail";
  checks: ProofCheck[];
  baselineComparison?: BaselineComparison;
}

export interface PassEdge {
  from: string;
  to: string;
}

export interface ResourceInspectionRecord extends ResourceRecord {
  flags: string[];
}

export interface InspectionFinding {
  id: string;
  severity: FindingSeverity;
  subject: "stage" | "pass" | "resource";
  subjectId: string;
  message: string;
}

export interface InspectionReport {
  passEdges: PassEdge[];
  overBudgetStages: string[];
  overBudgetPasses: string[];
  resources: ResourceInspectionRecord[];
  findings: InspectionFinding[];
}

export interface BenchmarkArtifact {
  schemaVersion: "framekeep.run.v1";
  createdAt: string;
  scene: BenchmarkSceneDescriptor;
  runtime: RuntimeDescriptor;
  replay: ReplayRecord;
  thresholds?: BenchmarkThresholds;
  notes: string[];
  metrics: RunStatistics;
  proof: ProofResult;
  inspection: InspectionReport;
  capture: {
    frames: FrameSample[];
    passes: PassRecord[];
    resources: ResourceRecord[];
  };
}

export interface ReviewBundle {
  schemaVersion: "framekeep.review-bundle.v1";
  createdAt: string;
  metadata: {
    primaryArtifactId: string;
    comparisonArtifactId?: string;
    includedComparisonArtifact: boolean;
    includesCaptureSummary: boolean;
  };
  primaryArtifact: BenchmarkArtifact;
  comparisonArtifact?: BenchmarkArtifact;
  markdownReport: string;
  researchExport: string;
}
