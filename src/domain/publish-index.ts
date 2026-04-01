import {
  buildPublishedAssetUrl,
  buildReviewUrl,
  type PublishedReviewManifest,
  type PublishedReviewSummary
} from "./publish.js";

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

export interface PublishedReviewLatestScene {
  scene: PublishedReviewManifest["scene"];
  aliasPath: string;
  sourcePublishedPath: string;
  latestPublishedPath: string;
  latestManifestPath: string;
  latestCreatedAt: string;
  latestSummary: PublishedReviewSummary;
  latestUrls: PublishedReviewManifest["urls"];
  runCount: number;
}

export interface PublishedReviewIndex {
  schemaVersion: "framekeep.review-publish-index.v1";
  createdAt: string;
  rootLabel: string;
  entryCount: number;
  sceneCount: number;
  latestScenes: PublishedReviewLatestScene[];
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
    .map(createPublishedReviewIndexEntry);

  return {
    schemaVersion: "framekeep.review-publish-index.v1",
    createdAt: options?.createdAt ?? new Date().toISOString(),
    rootLabel: options?.rootLabel ?? "Framekeep Published Reviews",
    entryCount: entries.length,
    latestScenes: buildPublishedReviewLatestScenes(entries),
    sceneCount: new Set(entries.map((entry) => entry.scene.id)).size,
    entries
  };
}

export function renderPublishedReviewIndexHtml(index: PublishedReviewIndex): string {
  const latestCards = index.latestScenes
    .map(
      (scene) => `
        <article class="latest-card">
          <div class="latest-card-top">
            <div>
              <div class="eyebrow">Latest Review</div>
              <h3>${escapeHtml(scene.scene.name)}</h3>
            </div>
            ${renderProofPill(scene.latestSummary.proofStatus)}
          </div>
          <p class="muted latest-copy">${escapeHtml(scene.scene.id)} • ${escapeHtml(scene.scene.benchmarkTag)}</p>
          <div class="metric-grid">
            <div>
              <span class="metric-label">p95</span>
              <strong class="metric-value">${formatMetric(scene.latestSummary.p95FrameMs)}</strong>
            </div>
            <div>
              <span class="metric-label">p99</span>
              <strong class="metric-value">${formatMetric(scene.latestSummary.p99FrameMs)}</strong>
            </div>
            <div>
              <span class="metric-label">Runs</span>
              <strong class="metric-value">${scene.runCount}</strong>
            </div>
            <div>
              <span class="metric-label">Findings</span>
              <strong class="metric-value">${scene.latestSummary.findingCount}</strong>
            </div>
          </div>
          <div class="latest-links">
            <a class="action-link action-link-primary" href="${escapeHtml(scene.latestUrls.review)}">Open Stable Review</a>
            <a class="action-link" href="${escapeHtml(scene.latestUrls.artifact)}">artifact.json</a>
            <a class="action-link" href="${escapeHtml(scene.latestUrls.markdownReport)}">report.md</a>
          </div>
          <div class="latest-meta">
            <span>latest alias</span>
            <code>${escapeHtml(scene.aliasPath)}</code>
            <span>published ${escapeHtml(scene.latestCreatedAt)}</span>
          </div>
        </article>`
    )
    .join("");
  const rows = index.entries.map(renderHistoryRow).join("");

  return [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8" />',
    '  <meta name="viewport" content="width=device-width, initial-scale=1" />',
    `  <title>${escapeHtml(index.rootLabel)}</title>`,
    "  <style>",
    '    @import url("https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Instrument+Sans:wght@400;500;600;700&display=swap");',
    "    :root { color-scheme: light; --paper: #f4f1ea; --surface: #fbf9f4; --surface-muted: #efe9df; --ink: #171614; --muted: #5e5951; --line: #d8d0c4; --line-strong: #b9b09f; --accent: #39586a; --accent-strong: #274756; --signal: #b24c2c; --success: #2f6a52; --warn: #8a6220; --danger: #973126; --radius-sm: 4px; --radius-md: 6px; --radius-lg: 8px; --radius-xl: 12px; --shadow-soft: 0 1px 0 rgba(23, 22, 20, 0.08), 0 16px 36px rgba(23, 22, 20, 0.04); }",
    "    * { box-sizing: border-box; }",
    "    html { min-height: 100%; }",
    "    body { margin: 0; min-height: 100vh; font: 500 16px/1.55 'Instrument Sans', 'Segoe UI', sans-serif; color: var(--ink); background: linear-gradient(rgba(23, 22, 20, 0.04) 1px, transparent 1px) 0 0 / 100% 28px, linear-gradient(180deg, var(--surface), var(--paper)); }",
    "    a { color: var(--accent); text-decoration-color: rgba(57, 88, 106, 0.28); text-underline-offset: 0.18em; }",
    "    h1, h2, h3 { margin: 0; font: inherit; font-weight: 600; letter-spacing: -0.04em; text-wrap: balance; }",
    "    p { margin: 0; }",
    "    code, time, .mono, .metric-value { font-family: 'IBM Plex Mono', 'SFMono-Regular', monospace; font-variant-numeric: tabular-nums; }",
    "    .skip-link { position: absolute; left: 16px; top: 16px; z-index: 20; padding: 0.6rem 0.8rem; border: 1px solid var(--line-strong); border-radius: var(--radius-md); background: var(--surface); color: var(--ink); transform: translateY(-140%); }",
    "    .skip-link:focus-visible { transform: translateY(0); }",
    "    .shell { width: min(1320px, calc(100vw - 48px)); margin: 0 auto; padding: 24px 0 40px; display: grid; gap: 24px; }",
    "    .surface { border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--surface); box-shadow: var(--shadow-soft); }",
    "    .masthead { display: grid; gap: 12px; padding: 24px 0 0; }",
    "    .eyebrow { display: inline-flex; align-items: center; gap: 10px; color: var(--accent); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; }",
    "    .eyebrow::before { content: ''; width: 28px; height: 1px; background: currentColor; opacity: 0.65; }",
    "    .masthead h1 { font-size: clamp(2.4rem, 4.8vw, 4.2rem); line-height: 0.94; max-width: 11ch; }",
    "    .lede { max-width: 60ch; color: var(--muted); }",
    "    .summary-strip { display: grid; gap: 0; overflow: hidden; }",
    "    .summary-cell { display: grid; gap: 6px; padding: 16px 18px; border-top: 1px solid var(--line); }",
    "    .summary-cell:first-child { border-top: 0; }",
    "    .summary-label { color: var(--muted); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; }",
    "    .summary-value { font-weight: 600; font-variant-numeric: tabular-nums; }",
    "    .section { padding: 18px 20px; display: grid; gap: 16px; }",
    "    .section-heading { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: start; padding-bottom: 12px; border-bottom: 1px solid var(--line); }",
    "    .section-heading h2 { font-size: 1.2rem; line-height: 1.05; }",
    "    .section-heading p { max-width: 48ch; color: var(--muted); }",
    "    .latest-grid { display: grid; gap: 12px; }",
    "    .latest-card { border: 1px solid var(--line); border-radius: var(--radius-xl); background: var(--surface-muted); padding: 14px 16px; display: grid; gap: 14px; }",
    "    .latest-card-top { display: flex; justify-content: space-between; align-items: start; gap: 12px; }",
    "    .latest-card h3 { font-size: 1.12rem; line-height: 1.08; margin-top: 2px; }",
    "    .latest-copy { color: var(--muted); }",
    "    .metric-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }",
    "    .metric-label { display: block; color: var(--muted); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; margin-bottom: 6px; }",
    "    .metric-value { display: block; font-size: 1rem; }",
    "    .latest-links { display: flex; flex-wrap: wrap; gap: 8px; }",
    "    .action-link { display: inline-flex; align-items: center; min-height: 36px; padding: 0.65rem 0.8rem; border: 1px solid var(--line); border-radius: var(--radius-md); background: var(--surface); color: var(--accent); text-decoration: none; }",
    "    .action-link:hover { border-color: var(--line-strong); background: #fffdf9; }",
    "    .action-link-primary { border-color: rgba(178, 76, 44, 0.4); background: var(--signal); color: #fff6f2; }",
    "    .action-link-primary:hover { border-color: rgba(151, 49, 38, 0.42); background: #9f4529; }",
    "    .latest-meta { display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; color: var(--muted); font-size: 0.88rem; }",
    "    .latest-meta code { padding: 0.2rem 0.42rem; border: 1px solid var(--line); border-radius: var(--radius-sm); background: var(--surface); color: var(--ink); }",
    "    .pill { display: inline-flex; align-items: center; border: 1px solid var(--line); border-radius: var(--radius-sm); padding: 0.32rem 0.58rem; background: var(--surface-muted); font-size: 0.76rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; font-variant-numeric: tabular-nums; }",
    "    .pill.pass { color: var(--success); border-color: rgba(47, 106, 82, 0.24); background: rgba(47, 106, 82, 0.08); }",
    "    .pill.fail { color: var(--danger); border-color: rgba(151, 49, 38, 0.24); background: rgba(151, 49, 38, 0.08); }",
    "    .history-table { width: 100%; border-collapse: collapse; }",
    "    .history-table th, .history-table td { padding: 12px 0; border-top: 1px solid var(--line); vertical-align: top; text-align: left; }",
    "    .history-table thead th { padding-top: 0; border-top: 0; color: var(--muted); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; }",
    "    .history-table tbody tr:first-child td { border-top-width: 1px; }",
    "    .history-table td + td, .history-table th + th { padding-left: 18px; }",
    "    .scene-cell { min-width: 14rem; }",
    "    .scene-cell strong { display: block; }",
    "    .muted { color: var(--muted); }",
    "    .history-links { display: flex; flex-wrap: wrap; gap: 6px 10px; }",
    "    .empty-state { border: 1px dashed var(--line-strong); border-radius: var(--radius-md); padding: 18px; color: var(--muted); background: var(--surface-muted); }",
    "    @media (min-width: 920px) { .summary-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); } .summary-cell { border-top: 0; border-left: 1px solid var(--line); } .summary-cell:first-child { border-left: 0; } .latest-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }",
    "    @media (max-width: 860px) { .section-heading { grid-template-columns: 1fr; } .history-table, .history-table thead, .history-table tbody, .history-table tr, .history-table th, .history-table td { display: block; } .history-table thead { display: none; } .history-table td { padding: 10px 0; } .history-table td + td { padding-left: 0; } }",
    "    @media (max-width: 720px) { .shell { width: min(1320px, calc(100vw - 32px)); padding: 12px 0 24px; } .metric-grid { grid-template-columns: 1fr 1fr; } }",
    "  </style>",
    "</head>",
    "<body>",
    '  <a class="skip-link" href="#main-content">Skip to Main Content</a>',
    '  <main id="main-content" class="shell">',
    "    <header class=\"masthead\">",
    "      <div class=\"eyebrow\">Framekeep Catalog</div>",
    `      <h1>${escapeHtml(index.rootLabel)}</h1>`,
    `      <p class="lede">${index.entryCount} published review ${index.entryCount === 1 ? "entry" : "entries"} sorted from newest to oldest. Stable latest aliases are surfaced per scene so CI and teammates can open one predictable review URL.</p>`,
    "    </header>",
    '    <section class="surface summary-strip" aria-label="Catalog Summary">',
    `      <div class="summary-cell"><span class="summary-label">Published Runs</span><strong class="summary-value">${index.entryCount}</strong></div>`,
    `      <div class="summary-cell"><span class="summary-label">Scenes</span><strong class="summary-value">${index.sceneCount}</strong></div>`,
    `      <div class="summary-cell"><span class="summary-label">Catalog Built</span><strong class="summary-value"><time datetime="${escapeHtml(index.createdAt)}">${escapeHtml(index.createdAt)}</time></strong></div>`,
    "    </section>",
    '    <section class="surface section" aria-labelledby="latest-reviews-heading">',
    '      <div class="section-heading">',
    '        <div><div class="eyebrow">Latest Reviews</div><h2 id="latest-reviews-heading">Open one stable review per scene</h2></div>',
    '        <p>The stable link follows the newest published run for each scene through the generated <span class="mono">latest/&lt;scene-id&gt;/</span> alias.</p>',
    "      </div>",
    `      <div class="latest-grid">${latestCards || '<div class="empty-state">No published scenes were found for this catalog.</div>'}</div>`,
    "    </section>",
    '    <section class="surface section" aria-labelledby="run-history-heading">',
    '      <div class="section-heading">',
    '        <div><div class="eyebrow">Run History</div><h2 id="run-history-heading">Published review history</h2></div>',
    '        <p>Each row keeps the run-specific review, artifact, and report links while the latest section above stays stable per scene.</p>',
    "      </div>",
    '      <table class="history-table" aria-label="Published Review History">',
    "        <thead>",
    "          <tr><th>Scene</th><th>Benchmark</th><th>Proof</th><th>Metrics</th><th>Capture</th><th>Created</th><th>Links</th></tr>",
    "        </thead>",
    `        <tbody>${rows || '<tr><td colspan="7"><div class="empty-state">No published review entries were found.</div></td></tr>'}</tbody>`,
    "      </table>",
    "    </section>",
    "  </main>",
    "</body>",
    "</html>"
  ].join("\n");
}

function createPublishedReviewIndexEntry(
  entry: LoadedPublishedReviewManifest
): PublishedReviewIndexEntry {
  return {
    publishedPath: entry.publishedPath,
    manifestPath: entry.manifestPath,
    createdAt: entry.manifest.createdAt,
    scene: entry.manifest.scene,
    metadata: entry.manifest.metadata,
    summary: entry.manifest.summary,
    urls: entry.manifest.urls
  };
}

function buildPublishedReviewLatestScenes(
  entries: PublishedReviewIndexEntry[]
): PublishedReviewLatestScene[] {
  const latestByScene = new Map<string, PublishedReviewLatestScene>();
  const runCountByScene = new Map<string, number>();

  for (const entry of entries) {
    runCountByScene.set(entry.scene.id, (runCountByScene.get(entry.scene.id) ?? 0) + 1);

    if (!latestByScene.has(entry.scene.id)) {
      const aliasPath = `${PUBLISHED_REVIEW_LATEST_ALIAS_ROOT}/${encodeURIComponent(entry.scene.id)}`;
      latestByScene.set(entry.scene.id, {
        scene: entry.scene,
        aliasPath,
        sourcePublishedPath: entry.publishedPath,
        latestPublishedPath: entry.publishedPath,
        latestManifestPath: entry.manifestPath,
        latestCreatedAt: entry.createdAt,
        latestSummary: entry.summary,
        latestUrls: buildLatestSceneUrls(entry),
        runCount: 0
      });
    }
  }

  return [...latestByScene.values()]
    .map((scene) => ({
      ...scene,
      runCount: runCountByScene.get(scene.scene.id) ?? 0
    }))
    .sort((left, right) => right.latestCreatedAt.localeCompare(left.latestCreatedAt));
}

function buildLatestSceneUrls(
  entry: PublishedReviewIndexEntry
): PublishedReviewManifest["urls"] {
  const publishedRootBasePath = inferPublishedRootBasePath(entry);
  const latestAliasPath = `${PUBLISHED_REVIEW_LATEST_ALIAS_ROOT}/${encodeURIComponent(entry.scene.id)}`;
  const latestBasePath = buildPublishedAssetUrl(publishedRootBasePath, latestAliasPath);
  const reviewBundleUrl = buildPublishedAssetUrl(latestBasePath, "review-bundle.json");

  return {
    artifact: buildPublishedAssetUrl(latestBasePath, "artifact.json"),
    reviewBundle: reviewBundleUrl,
    markdownReport: buildPublishedAssetUrl(latestBasePath, "report.md"),
    researchExport: buildPublishedAssetUrl(latestBasePath, "research.sexp"),
    review: buildReviewUrl(inferReviewAppPath(entry.urls.review), reviewBundleUrl)
  };
}

function renderHistoryRow(entry: PublishedReviewIndexEntry): string {
  return `
    <tr>
      <td class="scene-cell">
        <strong>${escapeHtml(entry.scene.name)}</strong>
        <span class="muted">${escapeHtml(entry.scene.id)}</span>
      </td>
      <td>${escapeHtml(entry.scene.benchmarkTag)}</td>
      <td>${renderProofPill(entry.summary.proofStatus)}</td>
      <td>
        <span class="mono">p95 ${formatMetric(entry.summary.p95FrameMs)}</span><br />
        <span class="muted mono">p99 ${formatMetric(entry.summary.p99FrameMs)}</span>
      </td>
      <td>
        <span class="mono">${entry.summary.frameCount} frames</span><br />
        <span class="muted mono">${entry.summary.findingCount} findings</span>
      </td>
      <td><time class="mono" datetime="${escapeHtml(entry.createdAt)}">${escapeHtml(entry.createdAt)}</time></td>
      <td>
        <div class="history-links">
          <a href="${escapeHtml(entry.urls.review)}">Open Review</a>
          <a href="${escapeHtml(entry.urls.artifact)}">artifact.json</a>
          <a href="${escapeHtml(entry.urls.markdownReport)}">report.md</a>
        </div>
      </td>
    </tr>`;
}

function renderProofPill(status: PublishedReviewSummary["proofStatus"]): string {
  return `<span class="pill ${status}">${escapeHtml(status.toUpperCase())}</span>`;
}

function formatMetric(value: number): string {
  return `${value}ms`;
}

function inferPublishedRootBasePath(entry: PublishedReviewIndexEntry): string {
  const expectedSuffix = `/${toSitePath(entry.publishedPath)}/artifact.json`.replaceAll(/\/+/gu, "/");

  if (entry.urls.artifact.endsWith(expectedSuffix)) {
    const rootBasePath = entry.urls.artifact.slice(0, entry.urls.artifact.length - expectedSuffix.length);
    return rootBasePath.length > 0 ? rootBasePath : "/";
  }

  if (entry.urls.artifact.endsWith("/artifact.json")) {
    const rootBasePath = entry.urls.artifact.slice(0, entry.urls.artifact.length - "/artifact.json".length);
    return rootBasePath.length > 0 ? rootBasePath : "/";
  }

  throw new Error(`Unable to infer published root base path from ${entry.urls.artifact}.`);
}

function inferReviewAppPath(reviewUrl: string): string {
  const [reviewAppPath] = reviewUrl.split("?");
  if (!reviewAppPath || reviewAppPath.length === 0) {
    throw new Error(`Unable to infer review app path from ${reviewUrl}.`);
  }

  return reviewAppPath;
}

function toSitePath(value: string): string {
  return value.replaceAll("\\", "/");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
