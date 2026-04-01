import type {
  FrameSample,
  ProofMetricKey,
  RunStatistics,
  StageSummary
} from "./types.js";

export const PROOF_METRIC_KEYS: ProofMetricKey[] = [
  "p50FrameMs",
  "p95FrameMs",
  "p99FrameMs",
  "standardDeviationMs",
  "warmColdDeltaMs"
];

export function computeFrameTotal(frame: FrameSample): number {
  if (frame.totalFrameMs !== undefined) {
    return roundMetric(frame.totalFrameMs);
  }

  const total = frame.stages.reduce((sum, stage) => sum + stage.durationMs, 0);
  return roundMetric(total);
}

export function computeRunStatistics(frames: FrameSample[]): RunStatistics {
  if (frames.length === 0) {
    throw new Error("Benchmark runs require at least one frame sample.");
  }

  const totals = frames.map(computeFrameTotal);
  const meanFrameMs = average(totals);
  const varianceMs2 = variance(totals, meanFrameMs);
  const stageBuckets = new Map<string, { durations: number[]; budgetMs?: number }>();

  for (const frame of frames) {
    for (const stage of frame.stages) {
      const bucket = stageBuckets.get(stage.name) ?? { durations: [] };
      bucket.durations.push(stage.durationMs);

      // Keep the most conservative budget if multiple capture points disagree.
      if (stage.budgetMs !== undefined) {
        bucket.budgetMs =
          bucket.budgetMs === undefined
            ? stage.budgetMs
            : Math.min(bucket.budgetMs, stage.budgetMs);
      }

      stageBuckets.set(stage.name, bucket);
    }
  }

  const stageSummaries: StageSummary[] = [...stageBuckets.entries()]
    .map(([name, bucket]) => ({
      name,
      sampleCount: bucket.durations.length,
      meanMs: roundMetric(average(bucket.durations)),
      maxMs: roundMetric(Math.max(...bucket.durations)),
      p95Ms: roundMetric(percentile(bucket.durations, 0.95)),
      ...(bucket.budgetMs !== undefined ? { budgetMs: bucket.budgetMs } : {})
    }))
    .sort((left, right) => left.name.localeCompare(right.name));

  const coldFrames = frames.filter((frame) => frame.phase === "cold").map(computeFrameTotal);
  const warmFrames = frames.filter((frame) => frame.phase === "warm").map(computeFrameTotal);

  const coldMeanFrameMs = coldFrames.length > 0 ? roundMetric(average(coldFrames)) : undefined;
  const warmMeanFrameMs = warmFrames.length > 0 ? roundMetric(average(warmFrames)) : undefined;

  return {
    frameCount: frames.length,
    minFrameMs: roundMetric(Math.min(...totals)),
    maxFrameMs: roundMetric(Math.max(...totals)),
    meanFrameMs: roundMetric(meanFrameMs),
    p50FrameMs: roundMetric(percentile(totals, 0.5)),
    p95FrameMs: roundMetric(percentile(totals, 0.95)),
    p99FrameMs: roundMetric(percentile(totals, 0.99)),
    varianceMs2: roundMetric(varianceMs2),
    standardDeviationMs: roundMetric(Math.sqrt(varianceMs2)),
    ...(coldMeanFrameMs !== undefined ? { coldMeanFrameMs } : {}),
    ...(warmMeanFrameMs !== undefined ? { warmMeanFrameMs } : {}),
    ...(coldMeanFrameMs !== undefined && warmMeanFrameMs !== undefined
      ? { warmColdDeltaMs: roundMetric(Math.abs(coldMeanFrameMs - warmMeanFrameMs)) }
      : {}),
    stageSummaries
  };
}

export function getMetricValue(
  stats: RunStatistics,
  metric: ProofMetricKey
): number | undefined {
  return stats[metric];
}

export function roundMetric(value: number): number {
  return Number(value.toFixed(3));
}

function percentile(values: number[], ratio: number): number {
  if (values.length === 0) {
    throw new Error("Cannot compute a percentile for an empty sample set.");
  }

  const sorted = [...values].sort((left, right) => left - right);
  const rank = Math.max(0, Math.ceil(ratio * sorted.length) - 1);
  return sorted[rank] ?? sorted[sorted.length - 1]!;
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function variance(values: number[], mean: number): number {
  return (
    values.reduce((sum, value) => sum + (value - mean) * (value - mean), 0) / values.length
  );
}
