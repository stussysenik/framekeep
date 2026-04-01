import { getMetricValue, PROOF_METRIC_KEYS, roundMetric } from "./stats.js";
import type {
  BenchmarkArtifact,
  BenchmarkThresholds,
  MetricComparison,
  ProofCheck,
  ProofMetricKey,
  ProofResult,
  ReplayRecord,
  RunStatistics
} from "./types.js";

export function evaluateProof(
  stats: RunStatistics,
  replay: ReplayRecord,
  thresholds?: BenchmarkThresholds,
  baseline?: BenchmarkArtifact
): ProofResult {
  const checks: ProofCheck[] = [];
  const absoluteMaxMs = thresholds?.absoluteMaxMs ?? {};
  const maxRegressionMs = thresholds?.maxRegressionMs ?? {};

  for (const metric of PROOF_METRIC_KEYS) {
    const actual = getMetricValue(stats, metric);
    const limit = absoluteMaxMs[metric];

    if (actual === undefined || limit === undefined) {
      continue;
    }

    const delta = roundMetric(actual - limit);
    const status = actual <= limit ? "pass" : "fail";

    checks.push({
      id: `absolute:${metric}`,
      status,
      metric,
      actual,
      expected: limit,
      delta,
      message:
        status === "pass"
          ? `${formatMetric(metric)} stayed within the absolute budget.`
          : `${formatMetric(metric)} exceeded the absolute budget by ${delta}ms.`
    });
  }

  let baselineChecks: MetricComparison[] = [];
  let checksumMatches: boolean | null = null;

  if (baseline) {
    baselineChecks = PROOF_METRIC_KEYS.flatMap((metric) => {
      const current = getMetricValue(stats, metric);
      const previous = getMetricValue(baseline.metrics, metric);

      if (current === undefined || previous === undefined) {
        return [];
      }

      const delta = roundMetric(current - previous);
      const allowedRegression = maxRegressionMs[metric];
      const status =
        allowedRegression === undefined
          ? "info"
          : delta <= allowedRegression
            ? "pass"
            : "fail";

      if (allowedRegression !== undefined) {
        checks.push({
          id: `baseline:${metric}`,
          status,
          metric,
          actual: current,
          expected: previous,
          delta,
          message:
            status === "pass"
              ? `${formatMetric(metric)} stayed within the accepted regression budget.`
              : `${formatMetric(metric)} regressed by ${delta}ms against the accepted baseline.`
        });
      }

      return [{
        metric,
        current,
        baseline: previous,
        delta,
        ...(allowedRegression !== undefined
          ? { allowedRegressionMs: allowedRegression }
          : {}),
        status
      }];
    });

    checksumMatches = replay.checksum === baseline.replay.checksum;
    const requireChecksumMatch = thresholds?.requireChecksumMatch ?? false;

    if (requireChecksumMatch) {
      checks.push({
        id: "baseline:checksum",
        status: checksumMatches ? "pass" : "fail",
        metric: "checksum",
        actual: replay.checksum,
        expected: baseline.replay.checksum,
        message: checksumMatches
          ? "Replay checksum matches the accepted baseline."
          : "Replay checksum diverged from the accepted baseline."
      });
    }
  } else if (Object.keys(maxRegressionMs).length > 0 || thresholds?.requireChecksumMatch) {
    checks.push({
      id: "baseline:missing",
      status: "info",
      message: "Regression checks were configured, but no accepted baseline was supplied."
    });
  }

  if (checks.length === 0) {
    checks.push({
      id: "proof:unconfigured",
      status: "info",
      message: "No proof thresholds are configured yet. The artifact is inspectable but not gateable."
    });
  }

  return {
    status: checks.some((check) => check.status === "fail") ? "fail" : "pass",
    checks,
    ...(baseline
      ? {
          baselineComparison: {
            baselineId: buildArtifactId(baseline),
            metrics: baselineChecks,
            checksumMatches
          }
        }
      : {})
  };
}

export function buildArtifactId(artifact: BenchmarkArtifact): string {
  return `${artifact.scene.id}@${artifact.createdAt}`;
}

function formatMetric(metric: ProofMetricKey): string {
  switch (metric) {
    case "p50FrameMs":
      return "p50 frame time";
    case "p95FrameMs":
      return "p95 frame time";
    case "p99FrameMs":
      return "p99 frame time";
    case "standardDeviationMs":
      return "frame-time standard deviation";
    case "warmColdDeltaMs":
      return "warm/cold mean delta";
  }
}
