import "./styles.css";

import {
  buildReviewPassGraph,
  buildReviewResourceViews,
  compareArtifactsForReview,
} from "../../../src/domain/review.js";
import type { BenchmarkArtifact, ReviewBundle, RunStatistics } from "../../../src/domain/types.js";
import { loadReviewSource, parseReviewQuery } from "../../../src/domain/review-source.js";

type LoadedArtifactSlot = "primary" | "comparison";

interface AppState {
  primary: BenchmarkArtifact | undefined;
  comparison: BenchmarkArtifact | undefined;
  primaryBundle: ReviewBundle | undefined;
  comparisonBundle: ReviewBundle | undefined;
  primarySource: string | undefined;
  comparisonSource: string | undefined;
  primaryLoading: boolean;
  comparisonLoading: boolean;
}

const state: AppState = {
  primary: undefined,
  comparison: undefined,
  primaryBundle: undefined,
  comparisonBundle: undefined,
  primarySource: undefined,
  comparisonSource: undefined,
  primaryLoading: false,
  comparisonLoading: false
};

const primaryInput = requireElement<HTMLInputElement>("#primary-file");
const comparisonInput = requireElement<HTMLInputElement>("#comparison-file");
const primaryStatus = requireElement<HTMLElement>("#primary-status");
const comparisonStatus = requireElement<HTMLElement>("#comparison-status");
const modeStatus = requireElement<HTMLElement>("#mode-status");
const summaryTitle = requireElement<HTMLElement>("#summary-title");
const summaryOutput = requireElement<HTMLElement>("#summary-output");
const proofPills = requireElement<HTMLElement>("#proof-pills");
const graphOutput = requireElement<HTMLElement>("#graph-output");
const bundleOutput = requireElement<HTMLElement>("#bundle-output");
const resourcesOutput = requireElement<HTMLElement>("#resources-output");
const findingsOutput = requireElement<HTMLElement>("#findings-output");
const comparisonOutput = requireElement<HTMLElement>("#comparison-output");

primaryInput.addEventListener("change", () => handleFileChange("primary", primaryInput));
comparisonInput.addEventListener("change", () => handleFileChange("comparison", comparisonInput));

render();
void initializeFromQuery();

async function handleFileChange(slot: LoadedArtifactSlot, input: HTMLInputElement): Promise<void> {
  const file = input.files?.item(0);
  if (!file) {
    return;
  }

  try {
    const parsed = JSON.parse(await file.text()) as unknown;
    const loaded = loadReviewSource(parsed);
    applyLoadedSource(slot, loaded, `file:${file.name}`);
    render();
  } catch (error) {
    renderSlotError(slot, error);
  }
}

async function initializeFromQuery(): Promise<void> {
  const query = parseReviewQuery(window.location.search);

  if (!query.primaryUrl && !query.comparisonUrl) {
    return;
  }

  if (query.primaryUrl) {
    await loadRemoteSource("primary", query.primaryUrl);
  }

  if (query.comparisonUrl) {
    await loadRemoteSource("comparison", query.comparisonUrl);
  }
}

async function loadRemoteSource(slot: LoadedArtifactSlot, sourceUrl: string): Promise<void> {
  setLoading(slot, sourceUrl);

  try {
    const resolvedUrl = new URL(sourceUrl, window.location.href);
    const response = await fetch(resolvedUrl);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} ${response.statusText}`.trim());
    }

    const parsed = (await response.json()) as unknown;
    const loaded = loadReviewSource(parsed);
    applyLoadedSource(slot, loaded, resolvedUrl.toString());
    render();
  } catch (error) {
    renderSlotError(slot, error, sourceUrl);
  }
}

function applyLoadedSource(
  slot: LoadedArtifactSlot,
  loaded: ReturnType<typeof loadReviewSource>,
  sourceLabel: string
): void {
  if (slot === "primary") {
    state.primary = loaded.primaryArtifact;
    state.primaryBundle = loaded.bundle;
    state.primarySource = sourceLabel;
    state.primaryLoading = false;

    if (loaded.comparisonArtifact && !hasExplicitComparisonSource()) {
      state.comparison = loaded.comparisonArtifact;
      state.comparisonBundle = undefined;
      state.comparisonSource = `${sourceLabel} (embedded comparison)`;
    } else if (!loaded.comparisonArtifact && isEmbeddedComparisonSource(state.comparisonSource)) {
      state.comparison = undefined;
      state.comparisonBundle = undefined;
      state.comparisonSource = undefined;
    }

    return;
  }

  state.comparison = loaded.comparisonArtifact ?? loaded.primaryArtifact;
  state.comparisonBundle = loaded.bundle;
  state.comparisonSource = sourceLabel;
  state.comparisonLoading = false;
}

function setLoading(slot: LoadedArtifactSlot, sourceUrl: string): void {
  if (slot === "primary") {
    state.primaryLoading = true;
    state.primarySource = sourceUrl;
  } else {
    state.comparisonLoading = true;
    state.comparisonSource = sourceUrl;
  }

  render();
}

function render(): void {
  const primary = state.primary;
  const comparison = state.comparison;
  const compareMode = Boolean(primary && comparison);

  primaryStatus.textContent = describeLoadedStatus("primary");
  comparisonStatus.textContent = describeLoadedStatus("comparison");
  modeStatus.textContent = compareMode
    ? "Compare mode active"
    : primary
      ? "Inspect mode active"
      : comparison
      ? "Inspect mode active"
      : "Inspection idle";

  const artifact = primary ?? comparison;
  if (!artifact) {
    summaryTitle.textContent = "No artifact selected";
    summaryOutput.textContent = "Load an artifact to see proof and metric summary.";
    proofPills.innerHTML = "";
    graphOutput.innerHTML = emptyState("Load a benchmark artifact to render its pass graph.");
    bundleOutput.innerHTML = emptyState("Load a bundle to review embedded metadata and outputs.");
    resourcesOutput.innerHTML = emptyState(
      "Load a benchmark artifact to inspect resource ownership."
    );
    findingsOutput.innerHTML = emptyState(
      "Load a benchmark artifact to trace proof failures into findings."
    );
    comparisonOutput.innerHTML = emptyState(
      "Load a second artifact to compare baseline and current runs."
    );
    return;
  }

  summaryTitle.textContent = `${artifact.scene.name} - ${artifact.scene.benchmarkTag}`;
  summaryOutput.textContent = formatSummary(artifact);
  proofPills.innerHTML = renderProofPills(artifact);
  graphOutput.innerHTML = renderGraph(artifact);
  bundleOutput.innerHTML = renderBundlePanel();
  resourcesOutput.innerHTML = renderResources(artifact);
  findingsOutput.innerHTML = renderFindings(artifact);
  comparisonOutput.innerHTML = compareMode && primary && comparison
    ? renderComparison(primary, comparison)
    : emptyState("Load a second artifact to compare runs.");
}

function renderSlotError(
  slot: LoadedArtifactSlot,
  error: unknown,
  sourceLabel?: string
): void {
  const message = error instanceof Error ? error.message : String(error);
  const formatted = sourceLabel ? `Failed to load ${sourceLabel}: ${message}` : message;
  if (slot === "primary") {
    state.primaryLoading = false;
    primaryStatus.textContent = formatted;
  } else {
    state.comparisonLoading = false;
    comparisonStatus.textContent = formatted;
  }
}

function hasExplicitComparisonSource(): boolean {
  return state.comparisonSource !== undefined && !isEmbeddedComparisonSource(state.comparisonSource);
}

function isEmbeddedComparisonSource(sourceLabel?: string): boolean {
  return sourceLabel?.endsWith("(embedded comparison)") === true;
}

function describeArtifact(artifact: BenchmarkArtifact): string {
  return `${artifact.scene.id} • ${artifact.proof.status.toUpperCase()} • ${artifact.metrics.frameCount} frames`;
}

function describeLoadedStatus(slot: LoadedArtifactSlot): string {
  const artifact = state[slot];
  const bundle = slot === "primary" ? state.primaryBundle : state.comparisonBundle;
  const source = slot === "primary" ? state.primarySource : state.comparisonSource;
  const loading = slot === "primary" ? state.primaryLoading : state.comparisonLoading;

  if (loading) {
    return `Loading ${source ?? "review document"}...`;
  }

  if (artifact && bundle) {
    return `${describeArtifact(artifact)} • bundle ${bundle.metadata.primaryArtifactId}${source ? ` • ${source}` : ""}`;
  }

  if (artifact) {
    return `${describeArtifact(artifact)}${source ? ` • ${source}` : ""}`;
  }

  if (bundle) {
    return `bundle ${bundle.metadata.primaryArtifactId} • ${bundle.primaryArtifact.scene.id}${source ? ` • ${source}` : ""}`;
  }

  return "No artifact loaded";
}

function describeBundle(bundle: ReviewBundle): string {
  const outputs: string[] = [];
  if (bundle.markdownReport) {
    outputs.push("report");
  }
  if (bundle.researchExport) {
    outputs.push("research");
  }

  return `${bundle.metadata.primaryArtifactId} • ${outputs.length > 0 ? outputs.join(" + ") : "no derived outputs"}`;
}

function formatSummary(artifact: BenchmarkArtifact): string {
  const lines: string[] = [];
  lines.push(`artifact: ${artifact.scene.id}`);
  lines.push(`artifact id: ${artifact.scene.id}@${artifact.createdAt}`);
  lines.push(`proof: ${artifact.proof.status.toUpperCase()}`);
  lines.push(`replay checksum: ${artifact.replay.checksum}`);
  lines.push(
    `frames: ${artifact.metrics.frameCount} | p50 ${artifact.metrics.p50FrameMs}ms | p95 ${artifact.metrics.p95FrameMs}ms | p99 ${artifact.metrics.p99FrameMs}ms`
  );
  lines.push(
    `stdev: ${artifact.metrics.standardDeviationMs}ms | warm/cold delta: ${artifact.metrics.warmColdDeltaMs ?? "n/a"}ms`
  );

  if (artifact.proof.baselineComparison) {
    lines.push(`baseline: ${artifact.proof.baselineComparison.baselineId}`);
    lines.push(
      `checksum: ${artifact.proof.baselineComparison.checksumMatches ? "match" : "diverged"}`
    );
  } else {
    lines.push("baseline: none");
  }

  if (artifact.inspection.findings.length > 0) {
    lines.push(`inspection findings: ${artifact.inspection.findings.length}`);
  }

  const failingChecks = artifact.proof.checks.filter((check) => check.status === "fail");
  if (failingChecks.length > 0) {
    lines.push("");
    lines.push("failing checks:");
    for (const check of failingChecks) {
      lines.push(`- ${check.message} -> see Inspection Findings panel`);
    }
  }

  return lines.join("\n");
}

function renderBundlePanel(): string {
  const bundles = [
    { label: "Primary bundle", bundle: state.primaryBundle },
    { label: "Comparison bundle", bundle: state.comparisonBundle }
  ].filter((entry): entry is { label: string; bundle: ReviewBundle } => Boolean(entry.bundle));

  if (bundles.length === 0) {
    return emptyState("Load a review bundle to inspect embedded metadata and outputs.");
  }

  const sections = bundles.map(({ label, bundle }) => {
    const outputs: string[] = [];
    if (bundle.markdownReport) {
      outputs.push("Markdown report embedded");
    }
    if (bundle.researchExport) {
      outputs.push("Research export embedded");
    }
    if (bundle.comparisonArtifact) {
      outputs.push(`Comparison artifact: ${bundle.comparisonArtifact.scene.id}`);
    }
    return `
      <article class="bundle-card">
        <div class="bundle-top">
          <div>
            <div class="eyebrow">${escapeHtml(label)}</div>
            <strong>${escapeHtml(bundle.metadata.primaryArtifactId)}</strong>
          </div>
          <span>${escapeHtml(bundle.createdAt)}</span>
        </div>
        <div class="bundle-meta">source ${escapeHtml(bundle.metadata.primaryArtifactId)}</div>
        <div class="bundle-meta">primary ${escapeHtml(bundle.primaryArtifact.scene.id)} • replay ${escapeHtml(bundle.primaryArtifact.replay.checksum)}</div>
        <div class="bundle-meta">${escapeHtml(describeBundle(bundle))}</div>
        <div class="bundle-meta">${escapeHtml(outputs.length > 0 ? outputs.join(" • ") : "No embedded outputs")}</div>
        ${bundle.markdownReport ? `<details><summary>Report preview</summary><pre class="mono bundle-preview">${escapeHtml(previewText(bundle.markdownReport, 18))}</pre></details>` : ""}
        ${bundle.researchExport ? `<details><summary>Research preview</summary><pre class="mono bundle-preview">${escapeHtml(previewText(bundle.researchExport, 18))}</pre></details>` : ""}
      </article>
    `;
  });

  return sections.join("");
}

function renderProofPills(artifact: BenchmarkArtifact): string {
  const checks = artifact.proof.checks.length;
  const failing = artifact.proof.checks.filter((check) => check.status === "fail").length;

  return [
    pill(
      artifact.proof.status === "pass" ? "PASS" : "FAIL",
      artifact.proof.status === "pass" ? "success" : "danger"
    ),
    pill(`${checks} checks`, "neutral"),
    pill(`${failing} failing`, failing > 0 ? "warn" : "neutral"),
    pill(`replay ${artifact.replay.checksum.slice(0, 12)}`, "neutral")
  ].join("");
}

function renderGraph(artifact: BenchmarkArtifact): string {
  const graph = buildReviewPassGraph(artifact);

  if (graph.nodes.length === 0) {
    return emptyState("This artifact does not currently include pass records.");
  }

  const nodes = graph.nodes.map((node) => {
    const overBudget = node.status === "over-budget";
    return `
      <article class="graph-node ${overBudget ? "graph-node-danger" : ""}" id="pass-${escapeHtml(node.id)}">
        <div class="graph-node-top">
          <strong>${escapeHtml(node.label)}</strong>
          <span>${escapeHtml(node.stage)}</span>
        </div>
        <div class="graph-node-body">
          mean ${node.averageMs}ms • peak ${node.peakMs}ms${
            node.budgetMs !== undefined ? ` • budget ${node.budgetMs}ms` : ""
          }
        </div>
        <div class="graph-node-meta">
          deps ${escapeHtml(
            graph.edges
              .filter((edge) => edge.to === node.id)
              .map((edge) => edge.from)
              .join(", ") || "none"
          )} • resources ${escapeHtml(node.resources.join(", ") || "none")}
        </div>
      </article>
    `;
  });

  const edges = graph.edges
    .map((edge) => `<div class="graph-edge">${escapeHtml(edge.from)} → ${escapeHtml(edge.to)}</div>`)
    .join("");

  return `
    <div class="graph-meta">artifact ${escapeHtml(graph.artifactId)} • replay ${escapeHtml(graph.replayChecksum)}</div>
    <div class="graph-nodes">${nodes.join("")}</div>
    <div class="graph-edges">${edges || emptyState("No pass edges were recorded.")}</div>
  `;
}

function renderResources(artifact: BenchmarkArtifact): string {
  const resources = buildReviewResourceViews(artifact);

  if (resources.length === 0) {
    return emptyState("No resources were captured in this artifact.");
  }

  const rows = resources.map((resource) => {
    const active = resource.flags.length > 0 ? "row-warn" : "";
    return `
      <div class="resource-row ${active}" id="resource-${escapeHtml(resource.id)}">
        <div>
          <strong>${escapeHtml(resource.label)}</strong>
          <span>${escapeHtml(resource.kind)}</span>
        </div>
        <div>${escapeHtml(resource.ownerPassIds.join(", ") || "orphaned")}</div>
        <div>${escapeHtml(resource.expectedLifetime)} • ${escapeHtml(resource.lifetimeState)}</div>
        <div>${resource.createdFrame} → ${resource.releasedFrame ?? "open"}</div>
        <div>${resource.flags.length ? escapeHtml(resource.flags.join(", ")) : "ok"}</div>
      </div>
    `;
  });

  return `
    <div class="resource-header">
      <span>Resource</span>
      <span>Owners</span>
      <span>Lifetime</span>
      <span>Frames</span>
      <span>Flags</span>
    </div>
    <div class="resource-meta">artifact ${escapeHtml(`${artifact.scene.id}@${artifact.createdAt}`)} • replay ${escapeHtml(artifact.replay.checksum)}</div>
    ${rows.join("")}
  `;
}

function renderFindings(artifact: BenchmarkArtifact): string {
  if (artifact.inspection.findings.length === 0) {
    return emptyState("No inspection findings were recorded for this artifact.");
  }

  return artifact.inspection.findings
    .map((finding) => {
      const target =
        finding.subject === "pass"
          ? `#pass-${escapeHtml(finding.subjectId)}`
          : finding.subject === "resource"
            ? `#resource-${escapeHtml(finding.subjectId)}`
            : "#summary-title";

      return `
        <article class="finding-card finding-${finding.severity}">
          <div class="finding-top">
            <strong>${escapeHtml(finding.subject)}:${escapeHtml(finding.subjectId)}</strong>
            <span>${escapeHtml(finding.severity.toUpperCase())}</span>
          </div>
          <p>${escapeHtml(finding.message)}</p>
          <a href="${target}">Jump to related inspection context</a>
        </article>
      `;
    })
    .join("");
}

function renderComparison(primary: BenchmarkArtifact, comparison: BenchmarkArtifact): string {
  const review = compareArtifactsForReview(primary, comparison);
  const metrics: Array<keyof RunStatistics> = [
    "p50FrameMs",
    "p95FrameMs",
    "p99FrameMs",
    "standardDeviationMs",
    "warmColdDeltaMs"
  ];

  const metricRows = metrics
    .map((metric) => {
      const metricComparison = review.metrics.find((entry) => entry.metric === metric);
      const current = metricComparison?.current;
      const baseline = metricComparison?.baseline;
      if (typeof current !== "number" || typeof baseline !== "number") {
        return "";
      }

      const delta = metricComparison?.deltaMs ?? round(current - baseline);
      return `
        <div class="comparison-row">
          <span>${metric}</span>
          <strong>${current}ms</strong>
          <strong>${baseline}ms</strong>
          <strong class="${delta >= 0 ? "delta-up" : "delta-down"}">${delta >= 0 ? "+" : ""}${delta}ms</strong>
        </div>
      `;
    })
    .filter(Boolean)
    .join("");

  const proofDelta = `Proof check delta: ${
    review.findings.added.length >= review.findings.removed.length ? "+" : ""
  }${review.findings.added.length - review.findings.removed.length} net new finding ids relative to the comparison artifact.`;
  const findingDelta = review.findings.added.length - review.findings.removed.length;
  const resourceDelta =
    buildReviewResourceViews(primary).length - buildReviewResourceViews(comparison).length;
  const addedFindingLines =
    review.findings.added.length > 0
      ? review.findings.added.map(
          (finding) => `+ ${finding.subject}:${finding.subjectId} ${finding.message}`
        )
      : ["No new findings."];
  const removedFindingLines =
    review.findings.removed.length > 0
      ? review.findings.removed.map(
          (finding) => `- ${finding.subject}:${finding.subjectId} ${finding.message}`
        )
      : ["No removed findings."];

  return `
    <div class="comparison-kpis">
      <article>
        <span>Proof Status</span>
        <strong>${primary.proof.status.toUpperCase()}</strong>
        <small>vs ${comparison.proof.status.toUpperCase()}</small>
      </article>
      <article>
        <span>Finding Delta</span>
        <strong>${findingDelta >= 0 ? "+" : ""}${findingDelta}</strong>
        <small>inspection findings</small>
      </article>
      <article>
        <span>Resource Delta</span>
        <strong>${resourceDelta >= 0 ? "+" : ""}${resourceDelta}</strong>
        <small>resources</small>
      </article>
    </div>
    <div class="comparison-table">
      <div class="comparison-header">
        <span>Metric</span>
        <span>Primary</span>
        <span>Comparison</span>
        <span>Delta</span>
      </div>
      ${metricRows || ""}
    </div>
    <div class="comparison-proof">${escapeHtml(proofDelta)}</div>
    <div class="comparison-findings">
      <strong>Added findings</strong>
      <pre>${escapeHtml(addedFindingLines.join("\n"))}</pre>
      <strong>Removed findings</strong>
      <pre>${escapeHtml(removedFindingLines.join("\n"))}</pre>
    </div>
  `;
}

function previewText(text: string, maxLines: number): string {
  return text
    .split(/\r?\n/u)
    .slice(0, maxLines)
    .join("\n");
}

function pill(label: string, kind: "success" | "danger" | "warn" | "neutral"): string {
  return `<span class="pill pill-${kind}">${escapeHtml(label)}</span>`;
}

function emptyState(message: string): string {
  return `<div class="empty-state">${escapeHtml(message)}</div>`;
}

function round(value: number): number {
  return Number(value.toFixed(3));
}

function requireElement<T extends Element>(selector: string): T {
  const element = document.querySelector(selector);
  if (!element) {
    throw new Error(`Missing element ${selector}`);
  }

  return element as T;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
