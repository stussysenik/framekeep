import type { PublishedReviewManifest, PublishedReviewSummary } from "./publish.js";

export const PUBLISHED_REVIEW_LATEST_ALIAS_ROOT = "latest";

export interface LoadedPublishedReviewManifest {
  publishedPath: string;
  manifestPath: string;
  manifest: PublishedReviewManifest;
}

export interface PublishedReviewIndexEntry {
  publishedPath: string;
  manifestPath: string;
  createdAt: string;
  scene: PublishedReviewManifest["scene"];
  metadata: PublishedReviewManifest["metadata"];
  summary: PublishedReviewSummary;
  urls: PublishedReviewManifest["urls"];
}

export interface PublishedReviewIndex {
  schemaVersion: "framekeep.review-publish-index.v1";
  createdAt: string;
  rootLabel: string;
  entryCount: number;
  entries: PublishedReviewIndexEntry[];
}

export interface BuildPublishedReviewIndexOptions {
  createdAt?: string;
  rootLabel?: string;
}

export function buildPublishedReviewIndex(
  loadedManifests: LoadedPublishedReviewManifest[],
  options?: BuildPublishedReviewIndexOptions
): PublishedReviewIndex {
  const entries = [...loadedManifests]
    .sort((left, right) => right.manifest.createdAt.localeCompare(left.manifest.createdAt))
    .map((entry) => ({
      publishedPath: entry.publishedPath,
      manifestPath: entry.manifestPath,
      createdAt: entry.manifest.createdAt,
      scene: entry.manifest.scene,
      metadata: entry.manifest.metadata,
      summary: entry.manifest.summary,
      urls: entry.manifest.urls
    }));

  return {
    schemaVersion: "framekeep.review-publish-index.v1",
    createdAt: options?.createdAt ?? new Date().toISOString(),
    rootLabel: options?.rootLabel ?? "Framekeep Published Reviews",
    entryCount: entries.length,
    entries
  };
}

export function renderPublishedReviewIndexHtml(index: PublishedReviewIndex): string {
  const rows = index.entries
    .map(
      (entry) => `
        <tr>
          <td>
            <strong>${escapeHtml(entry.scene.name)}</strong><br />
            <span class="muted">${escapeHtml(entry.scene.id)}</span>
          </td>
          <td>${escapeHtml(entry.scene.benchmarkTag)}</td>
          <td><span class="pill ${entry.summary.proofStatus}">${escapeHtml(entry.summary.proofStatus.toUpperCase())}</span></td>
          <td>p95 ${formatMetric(entry.summary.p95FrameMs)}<br /><span class="muted">p99 ${formatMetric(entry.summary.p99FrameMs)}</span></td>
          <td>${entry.summary.frameCount} frames<br /><span class="muted">${entry.summary.findingCount} findings</span></td>
          <td>${escapeHtml(entry.createdAt)}</td>
          <td>
            <a href="${escapeHtml(entry.urls.review)}">Open Review</a><br />
            <span class="muted"><a href="${escapeHtml(entry.urls.artifact)}">artifact.json</a> • <a href="${escapeHtml(entry.urls.markdownReport)}">report.md</a></span>
          </td>
        </tr>`
    )
    .join("");

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1" />',
    `  <title>${escapeHtml(index.rootLabel)}</title>`,
    "  <style>",
    "    :root { color-scheme: light; --ink: #122033; --muted: #5d6b7a; --line: #d4dde7; --bg: #f5f7fb; --panel: #ffffff; --pass: #0b6b45; --fail: #a03131; }",
    "    * { box-sizing: border-box; }",
    "    body { margin: 0; font: 16px/1.5 'Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', Palatino, serif; color: var(--ink); background: radial-gradient(circle at top left, #ffffff, var(--bg)); }",
    "    main { max-width: 1100px; margin: 0 auto; padding: 40px 20px 64px; }",
    "    h1 { margin: 0 0 12px; font-size: clamp(2rem, 4vw, 3rem); }",
    "    p { margin: 0 0 24px; color: var(--muted); }",
    "    table { width: 100%; border-collapse: collapse; background: var(--panel); border: 1px solid var(--line); border-radius: 18px; overflow: hidden; }",
    "    th, td { padding: 14px 16px; border-bottom: 1px solid var(--line); vertical-align: top; text-align: left; }",
    "    th { font-size: 0.85rem; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); background: #eef3f8; }",
    "    tr:last-child td { border-bottom: none; }",
    "    a { color: inherit; }",
    "    .muted { color: var(--muted); font-size: 0.95rem; }",
    "    .pill { display: inline-block; padding: 0.15rem 0.55rem; border-radius: 999px; font-size: 0.75rem; letter-spacing: 0.05em; }",
    "    .pill.pass { background: #dff3e9; color: var(--pass); }",
    "    .pill.fail { background: #f7dede; color: var(--fail); }",
    "  </style>",
    "</head>",
    "<body>",
    "  <main>",
    `    <h1>${escapeHtml(index.rootLabel)}</h1>`,
    `    <p>${index.entryCount} published review ${index.entryCount === 1 ? "entry" : "entries"} sorted from newest to oldest.</p>`,
    "    <table>",
    "      <thead>",
    "        <tr><th>Scene</th><th>Benchmark</th><th>Proof</th><th>Metrics</th><th>Capture</th><th>Created</th><th>Links</th></tr>",
    "      </thead>",
    `      <tbody>${rows}</tbody>`,
    "    </table>",
    "  </main>",
    "</body>",
    "</html>"
  ].join("\n");
}

function formatMetric(value: number): string {
  return `${value}ms`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
