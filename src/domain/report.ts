import { buildArtifactId } from "./proof.js";
import type { BenchmarkArtifact, InspectionFinding, StageSummary } from "./types.js";

export interface ArtifactMarkdownReportOptions {
  includeCaptureSummary?: boolean;
}

export function buildArtifactMarkdownReport(
  artifact: BenchmarkArtifact,
  options?: ArtifactMarkdownReportOptions
): string {
  const lines: string[] = [];
  const failingChecks = artifact.proof.checks.filter((check) => check.status === "fail");
  const topStages = [...artifact.metrics.stageSummaries]
    .sort(compareStageStress)
    .slice(0, 5);

  lines.push(`# Framekeep Report: ${artifact.scene.name}`);
  lines.push("");
  lines.push(`- Artifact: \`${buildArtifactId(artifact)}\``);
  lines.push(`- Scene ID: \`${artifact.scene.id}\``);
  lines.push(`- Benchmark Tag: \`${artifact.scene.benchmarkTag}\``);
  lines.push(`- Adapter: \`${artifact.scene.adapter}\``);
  lines.push(`- Proof Status: **${artifact.proof.status.toUpperCase()}**`);
  lines.push(`- Replay Checksum: \`${artifact.replay.checksum}\``);
  lines.push("");

  lines.push(`## Runtime`);
  lines.push("");
  lines.push(`- Renderer: \`${artifact.runtime.renderer}\``);
  lines.push(`- API: \`${artifact.runtime.api}\``);
  lines.push(`- Browser: \`${artifact.runtime.browser}\``);
  if (artifact.runtime.revision) {
    lines.push(`- Revision: \`${artifact.runtime.revision}\``);
  }
  if (artifact.runtime.viewport) {
    lines.push(
      `- Viewport: ${artifact.runtime.viewport.width}x${artifact.runtime.viewport.height}`
    );
  }
  lines.push("");

  lines.push(`## Metrics`);
  lines.push("");
  lines.push(`- Frames: ${artifact.metrics.frameCount}`);
  lines.push(`- p50: ${artifact.metrics.p50FrameMs}ms`);
  lines.push(`- p95: ${artifact.metrics.p95FrameMs}ms`);
  lines.push(`- p99: ${artifact.metrics.p99FrameMs}ms`);
  lines.push(`- Standard Deviation: ${artifact.metrics.standardDeviationMs}ms`);
  lines.push(
    `- Warm/Cold Delta: ${artifact.metrics.warmColdDeltaMs !== undefined ? `${artifact.metrics.warmColdDeltaMs}ms` : "n/a"}`
  );
  lines.push("");

  lines.push(`## Stage Stress`);
  lines.push("");
  if (topStages.length === 0) {
    lines.push(`No stage summaries were recorded.`);
  } else {
    for (const stage of topStages) {
      lines.push(
        `- ${stage.name}: mean ${stage.meanMs}ms, p95 ${stage.p95Ms}ms${stage.budgetMs !== undefined ? `, budget ${stage.budgetMs}ms` : ""}`
      );
    }
  }
  lines.push("");

  lines.push(`## Proof`);
  lines.push("");
  if (artifact.proof.baselineComparison) {
    lines.push(`- Baseline: \`${artifact.proof.baselineComparison.baselineId}\``);
    if (artifact.proof.baselineComparison.checksumMatches !== null) {
      lines.push(
        `- Replay Checksum Match: ${artifact.proof.baselineComparison.checksumMatches ? "yes" : "no"}`
      );
    }
    for (const metric of artifact.proof.baselineComparison.metrics) {
      const deltaLabel = metric.delta > 0 ? `+${metric.delta}` : `${metric.delta}`;
      lines.push(
        `- ${metric.metric}: current ${metric.current}ms vs baseline ${metric.baseline}ms (${deltaLabel}ms)`
      );
    }
  } else {
    lines.push(`- No accepted baseline comparison was recorded.`);
  }
  if (failingChecks.length > 0) {
    lines.push("");
    lines.push(`### Failing Checks`);
    lines.push("");
    for (const check of failingChecks) {
      lines.push(`- ${check.message}`);
    }
  }
  lines.push("");

  lines.push(`## Inspection`);
  lines.push("");
  lines.push(
    `- Over-budget stages: ${
      artifact.inspection.overBudgetStages.length > 0
        ? artifact.inspection.overBudgetStages.join(", ")
        : "none"
    }`
  );
  lines.push(
    `- Over-budget passes: ${
      artifact.inspection.overBudgetPasses.length > 0
        ? artifact.inspection.overBudgetPasses.join(", ")
        : "none"
    }`
  );
  if (artifact.inspection.findings.length > 0) {
    lines.push(`- Findings:`);
    for (const finding of artifact.inspection.findings) {
      lines.push(`  - ${formatFinding(finding)}`);
    }
  } else {
    lines.push(`- Findings: none`);
  }
  lines.push("");

  if (options?.includeCaptureSummary) {
    lines.push(`## Capture Summary`);
    lines.push("");
    lines.push(`- Pass records: ${artifact.capture.passes.length}`);
    lines.push(`- Resource records: ${artifact.capture.resources.length}`);
    lines.push(`- Frame samples: ${artifact.capture.frames.length}`);
    lines.push("");
  }

  lines.push(`## Operator Verdict`);
  lines.push("");
  lines.push(deriveOperatorVerdict(artifact));
  lines.push("");

  return `${lines.join("\n")}\n`;
}

function compareStageStress(left: StageSummary, right: StageSummary): number {
  return stageStressScore(right) - stageStressScore(left);
}

function stageStressScore(stage: StageSummary): number {
  if (stage.budgetMs !== undefined) {
    return stage.p95Ms / Math.max(stage.budgetMs, 0.001);
  }

  return stage.p95Ms;
}

function formatFinding(finding: InspectionFinding): string {
  return `${finding.severity.toUpperCase()} ${finding.subject}:${finding.subjectId} ${finding.message}`;
}

function deriveOperatorVerdict(artifact: BenchmarkArtifact): string {
  if (artifact.proof.status === "fail") {
    return `This run should not be accepted. Review failing proof checks and the inspection findings before updating any baseline.`;
  }

  if (artifact.inspection.findings.length > 0) {
    return `This run passed proof, but the inspection surface still shows runtime stress worth reviewing before broad rollout.`;
  }

  return `This run passed proof and inspection did not surface immediate issues. It is a reasonable candidate for local acceptance or CI comparison.`;
}
