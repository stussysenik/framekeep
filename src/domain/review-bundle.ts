import { isBenchmarkArtifact } from "./artifact.js";
import { buildArtifactId } from "./proof.js";
import { buildArtifactMarkdownReport } from "./report.js";
import { serializeArtifactForResearch } from "./research.js";
import type { BenchmarkArtifact, ReviewBundle } from "./types.js";

export interface ReviewBundleOptions {
  comparisonArtifact?: BenchmarkArtifact;
  includeCaptureSummary?: boolean;
  createdAt?: string;
}

export function buildReviewBundle(
  primaryArtifact: BenchmarkArtifact,
  options?: ReviewBundleOptions
): ReviewBundle {
  const comparisonArtifact = options?.comparisonArtifact;

  return {
    schemaVersion: "framekeep.review-bundle.v1",
    createdAt: options?.createdAt ?? new Date().toISOString(),
    metadata: {
      primaryArtifactId: buildArtifactId(primaryArtifact),
      ...(comparisonArtifact
        ? { comparisonArtifactId: buildArtifactId(comparisonArtifact) }
        : {}),
      includedComparisonArtifact: comparisonArtifact !== undefined,
      includesCaptureSummary: options?.includeCaptureSummary === true
    },
    primaryArtifact,
    ...(comparisonArtifact ? { comparisonArtifact } : {}),
    markdownReport: buildArtifactMarkdownReport(primaryArtifact, {
      ...(options?.includeCaptureSummary !== undefined
        ? { includeCaptureSummary: options.includeCaptureSummary }
        : {})
    }),
    researchExport: serializeArtifactForResearch(primaryArtifact)
  };
}

export function isReviewBundle(value: unknown): value is ReviewBundle {
  return (
    typeof value === "object" &&
    value !== null &&
    "schemaVersion" in value &&
    (value as { schemaVersion?: string }).schemaVersion === "framekeep.review-bundle.v1" &&
    isBenchmarkArtifact((value as { primaryArtifact?: unknown }).primaryArtifact) &&
    (!("comparisonArtifact" in value) ||
      (value as { comparisonArtifact?: unknown }).comparisonArtifact === undefined ||
      isBenchmarkArtifact((value as { comparisonArtifact?: unknown }).comparisonArtifact)) &&
    typeof (value as { markdownReport?: unknown }).markdownReport === "string" &&
    typeof (value as { researchExport?: unknown }).researchExport === "string"
  );
}
