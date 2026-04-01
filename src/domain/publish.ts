import { buildArtifactId } from "./proof.js";
import { buildArtifactMarkdownReport } from "./report.js";
import { buildReviewBundle } from "./review-bundle.js";
import { serializeArtifactForResearch } from "./research.js";
import type { BenchmarkArtifact } from "./types.js";

export interface PublishedReviewLayout {
  artifact: string;
  reviewBundle: string;
  markdownReport: string;
  researchExport: string;
  manifest: string;
  reviewUrl: string;
}

export interface PublishedReviewManifest {
  schemaVersion: "framekeep.review-publish.v1";
  createdAt: string;
  scene: {
    id: string;
    benchmarkTag: string;
  };
  metadata: {
    primaryArtifactId: string;
    comparisonArtifactId?: string;
    includedComparisonArtifact: boolean;
    includesCaptureSummary: boolean;
  };
  files: PublishedReviewLayout;
  urls: {
    artifact: string;
    reviewBundle: string;
    markdownReport: string;
    researchExport: string;
    review: string;
  };
}

export interface BuildPublishedReviewOutputsOptions {
  comparisonArtifact?: BenchmarkArtifact;
  publishBasePath: string;
  reviewAppPath?: string;
  includeCaptureSummary?: boolean;
  createdAt?: string;
  layout?: Partial<PublishedReviewLayout>;
}

export interface PublishedReviewOutputs {
  layout: PublishedReviewLayout;
  manifest: PublishedReviewManifest;
  reviewUrl: string;
  artifact: string;
  reviewBundle: string;
  markdownReport: string;
  researchExport: string;
}

const defaultLayout: PublishedReviewLayout = {
  artifact: "artifact.json",
  reviewBundle: "review-bundle.json",
  markdownReport: "report.md",
  researchExport: "research.sexp",
  manifest: "review-manifest.json",
  reviewUrl: "review-url.txt"
};

export function buildPublishedReviewOutputs(
  primaryArtifact: BenchmarkArtifact,
  options: BuildPublishedReviewOutputsOptions
): PublishedReviewOutputs {
  const createdAt = options.createdAt ?? new Date().toISOString();
  const layout = {
    ...defaultLayout,
    ...options.layout
  };
  const reviewBundle = buildReviewBundle(primaryArtifact, {
    ...(options.comparisonArtifact ? { comparisonArtifact: options.comparisonArtifact } : {}),
    ...(options.includeCaptureSummary !== undefined
      ? { includeCaptureSummary: options.includeCaptureSummary }
      : {}),
    createdAt
  });

  const artifactUrl = buildPublishedAssetUrl(options.publishBasePath, layout.artifact);
  const reviewBundleUrl = buildPublishedAssetUrl(options.publishBasePath, layout.reviewBundle);
  const markdownReportUrl = buildPublishedAssetUrl(options.publishBasePath, layout.markdownReport);
  const researchExportUrl = buildPublishedAssetUrl(options.publishBasePath, layout.researchExport);
  const reviewUrl = buildReviewUrl(options.reviewAppPath, reviewBundleUrl);

  return {
    layout,
    manifest: {
      schemaVersion: "framekeep.review-publish.v1",
      createdAt,
      scene: {
        id: primaryArtifact.scene.id,
        benchmarkTag: primaryArtifact.scene.benchmarkTag
      },
      metadata: {
        primaryArtifactId: buildArtifactId(primaryArtifact),
        ...(options.comparisonArtifact
          ? { comparisonArtifactId: buildArtifactId(options.comparisonArtifact) }
          : {}),
        includedComparisonArtifact: options.comparisonArtifact !== undefined,
        includesCaptureSummary: options.includeCaptureSummary === true
      },
      files: layout,
      urls: {
        artifact: artifactUrl,
        reviewBundle: reviewBundleUrl,
        markdownReport: markdownReportUrl,
        researchExport: researchExportUrl,
        review: reviewUrl
      }
    },
    reviewUrl,
    artifact: `${JSON.stringify(primaryArtifact, null, 2)}\n`,
    reviewBundle: `${JSON.stringify(reviewBundle, null, 2)}\n`,
    markdownReport: buildArtifactMarkdownReport(primaryArtifact, {
      includeCaptureSummary: options.includeCaptureSummary === true
    }),
    researchExport: serializeArtifactForResearch(primaryArtifact)
  };
}

export function buildPublishedAssetUrl(basePath: string, assetName: string): string {
  const normalizedBasePath = normalizeSitePath(basePath);
  return normalizedBasePath === "/" ? `/${assetName}` : `${normalizedBasePath}/${assetName}`;
}

export function buildReviewUrl(reviewAppPath: string | undefined, primaryDocumentUrl: string): string {
  const reviewPath = normalizeReviewAppPath(reviewAppPath);
  const separator = reviewPath.includes("?") ? "&" : "?";
  return `${reviewPath}${separator}primary=${encodeURIComponent(primaryDocumentUrl)}`;
}

function normalizeSitePath(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new Error("publishBasePath must not be empty.");
  }

  const normalized = trimmed.replaceAll(/\/+/gu, "/");
  const absolutePath = normalized.startsWith("/") ? normalized : `/${normalized}`;

  if (absolutePath === "/") {
    return absolutePath;
  }

  return absolutePath.endsWith("/") ? absolutePath.slice(0, -1) : absolutePath;
}

function normalizeReviewAppPath(value = "/review/"): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new Error("reviewAppPath must not be empty.");
  }

  const absolutePath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;

  if (absolutePath.endsWith("/") || absolutePath.endsWith(".html")) {
    return absolutePath;
  }

  return `${absolutePath}/`;
}
