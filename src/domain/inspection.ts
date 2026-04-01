import type {
  BenchmarkRunInput,
  InspectionFinding,
  InspectionReport,
  ResourceInspectionRecord,
  RunStatistics
} from "./types.js";

export function buildInspectionReport(
  input: BenchmarkRunInput,
  metrics: RunStatistics
): InspectionReport {
  const findings: InspectionFinding[] = [];
  const overBudgetStages: string[] = [];
  const overBudgetPasses: string[] = [];

  for (const stage of metrics.stageSummaries) {
    if (stage.budgetMs !== undefined && stage.p95Ms > stage.budgetMs) {
      overBudgetStages.push(stage.name);
      findings.push({
        id: `stage:${stage.name}:budget`,
        severity: "warn",
        subject: "stage",
        subjectId: stage.name,
        message: `${stage.name} p95 is ${stage.p95Ms}ms against a ${stage.budgetMs}ms budget.`
      });
    }
  }

  for (const pass of input.passes ?? []) {
    if (pass.budgetMs !== undefined && pass.peakMs > pass.budgetMs) {
      overBudgetPasses.push(pass.id);
      findings.push({
        id: `pass:${pass.id}:budget`,
        severity: "warn",
        subject: "pass",
        subjectId: pass.id,
        message: `${pass.label} peaked at ${pass.peakMs}ms against a ${pass.budgetMs}ms budget.`
      });
    }
  }

  const knownPasses = new Set((input.passes ?? []).map((pass) => pass.id));
  const resources: ResourceInspectionRecord[] = (input.resources ?? []).map((resource) => {
    const flags: string[] = [];

    if (resource.expectedLifetime === "transient" && resource.releasedFrame === undefined) {
      flags.push("transient-without-release");
      findings.push({
        id: `resource:${resource.id}:release`,
        severity: "warn",
        subject: "resource",
        subjectId: resource.id,
        message: `${resource.label} is transient but has no release frame.`
      });
    }

    if (
      resource.releasedFrame !== undefined &&
      resource.releasedFrame < resource.createdFrame
    ) {
      flags.push("release-before-create");
      findings.push({
        id: `resource:${resource.id}:ordering`,
        severity: "error",
        subject: "resource",
        subjectId: resource.id,
        message: `${resource.label} releases before it is created.`
      });
    }

    if (resource.ownerPassIds.length === 0) {
      flags.push("orphaned-resource");
      findings.push({
        id: `resource:${resource.id}:owner`,
        severity: "warn",
        subject: "resource",
        subjectId: resource.id,
        message: `${resource.label} has no owning pass.`
      });
    } else if (resource.ownerPassIds.some((ownerPassId) => !knownPasses.has(ownerPassId))) {
      flags.push("unknown-owner-pass");
      findings.push({
        id: `resource:${resource.id}:unknown-owner`,
        severity: "warn",
        subject: "resource",
        subjectId: resource.id,
        message: `${resource.label} references a pass that is not present in this artifact.`
      });
    }

    return { ...resource, flags };
  });

  return {
    passEdges: (input.passes ?? []).flatMap((pass) =>
      pass.dependsOn.map((dependency) => ({ from: dependency, to: pass.id }))
    ),
    overBudgetStages: [...overBudgetStages].sort(),
    overBudgetPasses: [...overBudgetPasses].sort(),
    resources,
    findings: findings.sort(compareFindingSeverity)
  };
}

function compareFindingSeverity(left: InspectionFinding, right: InspectionFinding): number {
  return severityScore(right.severity) - severityScore(left.severity);
}

function severityScore(severity: InspectionFinding["severity"]): number {
  switch (severity) {
    case "error":
      return 3;
    case "warn":
      return 2;
    case "info":
      return 1;
  }
}
