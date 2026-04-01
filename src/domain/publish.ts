import { buildArtifactId } from "./proof.js";
import { buildArtifactMarkdownReport } from "./report.js";
import { buildReviewBundle } from "./review-bundle.js";
import { serializeArtifactForResearch } from "./research.js";
import type { BenchmarkArtifact } from "./types.js";

export interface PublishedReviewSummary {
  proofStatus: BenchmarkArtifact["proof"]["status"];
  frameCount: number;
  p95FrameMs: number;
  p99FrameMs: number;
  findingCount: number;
}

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
    name: string;
    benchmarkTag: string;
  };
  metadata: {
    primaryArtifactId: string;
    comparisonArtifactId?: string;
    includedComparisonArtifact: boolean;
    includesCaptureSummary: boolean;
  };
  summary: PublishedReviewSummary;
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
        name: primaryArtifact.scene.name,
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
      summary: buildPublishedReviewSummary(primaryArtifact),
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

export function buildPublishedReviewSummary(
  artifact: BenchmarkArtifact
): PublishedReviewSummary {
  return {
    proofStatus: artifact.proof.status,
    frameCount: artifact.metrics.frameCount,
    p95FrameMs: artifact.metrics.p95FrameMs,
    p99FrameMs: artifact.metrics.p99FrameMs,
    findingCount: artifact.inspection.findings.length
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

export function isPublishedReviewManifest(value: unknown): value is PublishedReviewManifest {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { schemaVersion?: unknown }).schemaVersion === "framekeep.review-publish.v1" &&
    typeof (value as { createdAt?: unknown }).createdAt === "string" &&
    hasPublishedReviewScene((value as { scene?: unknown }).scene) &&
    hasPublishedReviewMetadata((value as { metadata?: unknown }).metadata) &&
    hasPublishedReviewSummary((value as { summary?: unknown }).summary) &&
    hasPublishedReviewLayout((value as { files?: unknown }).files) &&
    hasPublishedReviewUrls((value as { urls?: unknown }).urls)
  );
}

function hasPublishedReviewScene(value: unknown): value is PublishedReviewManifest["scene"] {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { id?: unknown }).id === "string" &&
    typeof (value as { name?: unknown }).name === "string" &&
    typeof (value as { benchmarkTag?: unknown }).benchmarkTag === "string"
  );
}

function hasPublishedReviewMetadata(
  value: unknown
): value is PublishedReviewManifest["metadata"] {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { primaryArtifactId?: unknown }).primaryArtifactId === "string" &&
    (!("comparisonArtifactId" in value) ||
      (value as { comparisonArtifactId?: unknown }).comparisonArtifactId === undefined ||
      typeof (value as { comparisonArtifactId?: unknown }).comparisonArtifactId === "string") &&
    typeof (value as { includedComparisonArtifact?: unknown }).includedComparisonArtifact ===
      "boolean" &&
    typeof (value as { includesCaptureSummary?: unknown }).includesCaptureSummary === "boolean"
  );
}

function hasPublishedReviewSummary(value: unknown): value is PublishedReviewSummary {
  return (
    typeof value === "object" &&
    value !== null &&
    ((value as { proofStatus?: unknown }).proofStatus === "pass" ||
      (value as { proofStatus?: unknown }).proofStatus === "fail") &&
    typeof (value as { frameCount?: unknown }).frameCount === "number" &&
    typeof (value as { p95FrameMs?: unknown }).p95FrameMs === "number" &&
    typeof (value as { p99FrameMs?: unknown }).p99FrameMs === "number" &&
    typeof (value as { findingCount?: unknown }).findingCount === "number"
  );
}

function hasPublishedReviewLayout(value: unknown): value is PublishedReviewLayout {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { artifact?: unknown }).artifact === "string" &&
    typeof (value as { reviewBundle?: unknown }).reviewBundle === "string" &&
    typeof (value as { markdownReport?: unknown }).markdownReport === "string" &&
    typeof (value as { researchExport?: unknown }).researchExport === "string" &&
    typeof (value as { manifest?: unknown }).manifest === "string" &&
    typeof (value as { reviewUrl?: unknown }).reviewUrl === "string"
  );
}

function hasPublishedReviewUrls(value: unknown): value is PublishedReviewManifest["urls"] {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { artifact?: unknown }).artifact === "string" &&
    typeof (value as { reviewBundle?: unknown }).reviewBundle === "string" &&
    typeof (value as { markdownReport?: unknown }).markdownReport === "string" &&
    typeof (value as { researchExport?: unknown }).researchExport === "string" &&
    typeof (value as { review?: unknown }).review === "string"
  );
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
