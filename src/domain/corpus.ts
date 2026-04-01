export type CorpusPriority = "primary" | "secondary" | "research";
export type CorpusReportExpectation =
  | "p50-p95-p99-distribution"
  | "warm-cold-variance"
  | "baseline-comparison"
  | "pass-graph-inspection"
  | "resource-lifetime-diagnosis"
  | "ci-gateability";

export interface BenchmarkSceneCategory {
  id: string;
  name: string;
  priority: CorpusPriority;
  narrative: string;
  sceneClass: string;
  benchmarkTag: string;
  userOutcome: string;
  reportExpectations: CorpusReportExpectation[];
  notes: string[];
}

export interface CorpusTargetUser {
  role: string;
  painPoint: string;
  whyFramekeepHelps: string;
}

export interface FirstDemonstration {
  sceneId: string;
  artifactId: string;
  routeName: string;
  status: "planned" | "current" | "accepted";
  userWorkflow: string;
  successCriteria: string[];
  reportContents: string[];
}

export interface BenchmarkCorpusManifest {
  schemaVersion: "framekeep.corpus.v1";
  corpusName: string;
  purpose: string;
  sceneCategories: BenchmarkSceneCategory[];
  targetUsers: CorpusTargetUser[];
  firstDemonstration: FirstDemonstration;
  reportExpectations: CorpusReportExpectation[];
  notes: string[];
}

export interface CorpusSummary {
  corpusName: string;
  primaryCategories: string[];
  targetRoles: string[];
  firstDemonstration: FirstDemonstration;
  reportExpectations: CorpusReportExpectation[];
}

export function isBenchmarkCorpusManifest(value: unknown): value is BenchmarkCorpusManifest {
  return (
    typeof value === "object" &&
    value !== null &&
    "schemaVersion" in value &&
    (value as { schemaVersion?: string }).schemaVersion === "framekeep.corpus.v1" &&
    Array.isArray((value as { sceneCategories?: unknown }).sceneCategories) &&
    Array.isArray((value as { targetUsers?: unknown }).targetUsers) &&
    typeof (value as { corpusName?: unknown }).corpusName === "string" &&
    typeof (value as { purpose?: unknown }).purpose === "string"
  );
}

export function validateBenchmarkCorpusManifest(manifest: BenchmarkCorpusManifest): void {
  if (manifest.corpusName.trim().length === 0) {
    throw new Error("Corpus name must not be empty.");
  }

  if (manifest.sceneCategories.length === 0) {
    throw new Error("Corpus must define at least one scene category.");
  }

  if (manifest.targetUsers.length === 0) {
    throw new Error("Corpus must define at least one target user narrative.");
  }

  if (manifest.reportExpectations.length === 0) {
    throw new Error("Corpus must define at least one report expectation.");
  }

  assertUniqueIds(manifest.sceneCategories.map((category) => category.id), "scene category");
  assertUniqueIds(manifest.sceneCategories.map((category) => category.benchmarkTag), "benchmark tag");

  for (const category of manifest.sceneCategories) {
    if (category.narrative.trim().length === 0) {
      throw new Error(`Scene category ${category.id} needs a narrative.`);
    }

    if (category.reportExpectations.length === 0) {
      throw new Error(`Scene category ${category.id} needs report expectations.`);
    }
  }

  if (manifest.firstDemonstration.sceneId.trim().length === 0) {
    throw new Error("First demonstration scene id must not be empty.");
  }

  if (manifest.firstDemonstration.artifactId.trim().length === 0) {
    throw new Error("First demonstration artifact id must not be empty.");
  }

  if (manifest.firstDemonstration.successCriteria.length === 0) {
    throw new Error("First demonstration must define success criteria.");
  }

  if (manifest.firstDemonstration.reportContents.length === 0) {
    throw new Error("First demonstration must define report contents.");
  }
}

export function summarizeBenchmarkCorpus(manifest: BenchmarkCorpusManifest): CorpusSummary {
  return {
    corpusName: manifest.corpusName,
    primaryCategories: manifest.sceneCategories
      .filter((category) => category.priority === "primary")
      .map((category) => category.name),
    targetRoles: manifest.targetUsers.map((user) => user.role),
    firstDemonstration: manifest.firstDemonstration,
    reportExpectations: manifest.reportExpectations
  };
}

export function listCorpusNarratives(manifest: BenchmarkCorpusManifest): string[] {
  return manifest.sceneCategories.map((category) => category.narrative);
}

export function getPrimaryCorpusCategories(
  manifest: BenchmarkCorpusManifest
): BenchmarkSceneCategory[] {
  return manifest.sceneCategories.filter((category) => category.priority === "primary");
}

export function getFirstDemonstration(manifest: BenchmarkCorpusManifest): FirstDemonstration {
  return manifest.firstDemonstration;
}

function assertUniqueIds(ids: string[], label: string): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) {
      throw new Error(`Corpus contains a duplicate ${label}: ${id}`);
    }

    seen.add(id);
  }
}
