import { isBenchmarkArtifact } from "./artifact.js";
import { isReviewBundle } from "./review-bundle.js";
import type { BenchmarkArtifact, ReviewBundle } from "./types.js";

export interface ReviewQuerySources {
  primaryUrl?: string;
  comparisonUrl?: string;
}

export interface LoadedReviewSource {
  primaryArtifact: BenchmarkArtifact;
  comparisonArtifact?: BenchmarkArtifact;
  bundle?: ReviewBundle;
}

export function parseReviewQuery(search: string | URLSearchParams): ReviewQuerySources {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const primaryUrl = normalizeQueryValue(params.get("primary"));
  const comparisonUrl = normalizeQueryValue(params.get("comparison"));

  return {
    ...(primaryUrl ? { primaryUrl } : {}),
    ...(comparisonUrl ? { comparisonUrl } : {})
  };
}

export function loadReviewSource(value: unknown): LoadedReviewSource {
  if (isBenchmarkArtifact(value)) {
    return {
      primaryArtifact: value
    };
  }

  if (isReviewBundle(value)) {
    return {
      primaryArtifact: value.primaryArtifact,
      ...(value.comparisonArtifact ? { comparisonArtifact: value.comparisonArtifact } : {}),
      bundle: value
    };
  }

  throw new Error("Selected document is not a Framekeep benchmark artifact or review bundle.");
}

function normalizeQueryValue(value: string | null): string | undefined {
  if (value === null) {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
