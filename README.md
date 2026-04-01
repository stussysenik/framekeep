# Framekeep

Framekeep is a performance, replay, and proof lab for serious web 3D.

The project starts from a simple premise: teams shipping heavy browser-based 3D scenes do not need another general-purpose engine first. They need better ways to understand frame spikes, reproduce failures, inspect GPU and resource behavior, and prove that a scene stays inside a real performance envelope.

Framekeep is designed to work with the ecosystem people already use, especially `three.js` and WebGPU-oriented workflows. It begins as a bridge and only earns the right to become a deeper runtime if users keep pulling it there.

## Documents

- `VISION.md`: detailed founding document, product thesis, philosophy, and engineering milestones
- `openspec/project.md`: project context and constraints
- `openspec/roadmap.md`: phased delivery order
- `openspec/changes/`: proposed capability and milestone changes
- `DESIGN.md`: system architecture and workflow boundaries
- `TECHSTACK.md`: language and runtime decisions
- `ROADMAP.md`: product-facing roadmap and near-term milestones
- `docs/benchmark-corpus.md`: first benchmark corpus, report expectations, and first demo success criteria
- `docs/design-language.md`: browser shell tone, palette, and layout rules
- `docs/release-workflow.md`: git, branch, worktree, and release discipline
- `docs/three-adapter-adoption.md`: current `three.js` integration and CI workflow

## Project Thesis

- Users buy stable frame timing, replayable bugs, and better debugging.
- Benchmarks matter more than engine rhetoric.
- Proof and inspection are features, not internal engineering chores.
- Compatibility with existing scene authoring matters more than purity.
- Zig/Wasm is a means to a measured win, not the identity of the company.

## Initial Wedge

Framekeep will start as:

- a `three.js`-compatible performance and replay toolkit
- a benchmark runner for heavy professional scenes
- a frame and resource inspection surface
- an optional host for a small number of benchmark-proven Zig/Wasm kernels

It will not start as:

- a drop-in replacement for `three.js`
- a full game engine
- a broad rendering abstraction competing on feature parity

## Status

This repository now includes the first implementation slice:

- a typed benchmark artifact model
- a proof engine for p50, p95, p99, variance, warm/cold delta, and baseline checks
- a reusable `three.js` capture controller and low-level session API for live route captures
- a small CLI for producing stable JSON artifacts for local review and CI
- a Vite-powered browser demo that captures real adapter-backed runs
- a shared browser export bridge for benchmark input, artifact, review-bundle, report, and research files
- a Vite-powered browser review app for pass graph and resource inspection
- a Common Lisp research export path for artifact-family analysis
- an accepted-baseline manifest workflow for local and CI proof runs

The current scope is intentionally narrow. It starts the performance lab, replay-proof path, and inspection record shape without pretending the broader runtime thesis is already earned.

## First Run

Install dependencies:

```bash
npm install
```

Enable the checked-in git hooks:

```bash
npm run hooks:install
```

Generate an accepted baseline artifact:

```bash
npm run example:baseline
```

Run the current capture against that baseline:

```bash
npm run example:artifact
```

Accept that artifact as the current baseline:

```bash
npm run example:accept-baseline
```

Run against the accepted-baseline manifest:

```bash
npm run example:manifest-run
```

Run the daily operator path from one benchmark capture:

```bash
npm run example:daily-run
```

Generate a self-contained review bundle from the same run:

```bash
npm run example:review-bundle
```

The review-bundle workflow packages the canonical artifact together with the derived operator outputs so one file can be shared in CI, bug reports, or design-partner reviews.

Publish a stable review directory for static hosting or CI artifacts:

```bash
npm run example:publish-review
```

That publish directory includes `artifact.json`, `review-bundle.json`, `report.md`, `research.sexp`, `review-manifest.json`, and `review-url.txt`.

Build a static catalog over all published review directories:

```bash
npm run example:publish-index
```

That emits `artifacts/published/review-index.json` and `artifacts/published/index.html` so multiple published runs can be browsed from one static artifact root. It also refreshes stable alias directories under `artifacts/published/latest/<scene-id>/` so one same-origin review URL can follow the newest run for each scene, and the generated catalog now surfaces those stable latest links directly.

Run a whole directory of benchmark inputs in one shot:

```bash
npm run example:batch-run
```

That turns every `*.input.json` file under `examples/` into artifacts, published review directories, and a refreshed static catalog.

Run the checked workspace config:

```bash
npm run workspace:run
```

That uses the repo root `framekeep.workspace.json` so the tool can run without restating the batch and publish flags each time.

Or invoke the CLI directly:

```bash
npx tsx src/cli.ts run examples/cad-campus.current.input.json --baseline artifacts/cad-campus.accepted.json --out artifacts/cad-campus.current.json
```

Export a Lisp-readable research dataset:

```bash
npx tsx src/cli.ts export-research artifacts/cad-campus.current.json --out artifacts/cad-campus.current.sexp
```

Generate a markdown operator report from an artifact:

```bash
npm run example:report
```

Run the live browser demo:

```bash
npm run demo:dev
```

The demo can now download a canonical `*.input.json` file for batch or workspace reruns, plus a review bundle for direct inspection handoff.

Run the browser review app:

```bash
npm run review:dev
```

The review app can load either a raw benchmark artifact or a review bundle JSON file.

When the review bundle workflow is enabled, it is the preferred handoff format for daily use because it keeps the proof record, derived report, and review context together without changing the canonical artifact.

You can also open the review app against same-origin JSON URLs for CI artifact browsing or static hosting:

```text
/review/?primary=/artifacts/cad-campus.review-bundle.json
/review/?primary=/artifacts/cad-campus.review-bundle.json&comparison=/artifacts/cad-campus.accepted.json
/review/?primary=/artifacts/published/latest/campus-review/review-bundle.json
```

The `primary` and `comparison` query parameters can point at either a raw artifact JSON or a review bundle JSON, which makes it easy to share a link instead of a local file.

When you use the publish workflow, the generated `review-url.txt` already contains the same-origin review link for the published `review-bundle.json`.
The publish-index workflow builds a browsable catalog over those published directories without introducing a backend, refreshes stable `latest/<scene-id>/` aliases for the newest published run of each scene, and renders those latest links in the catalog itself.
The batch-run workflow is the first path that feels like a tool instead of a one-off command because it accepts a directory of inputs and refreshes the review catalog automatically.
The workspace-run workflow removes the long batch command entirely by loading the checked workspace config.

See `docs/three-adapter-adoption.md` for the current `three.js` integration and CI workflow.
See `docs/benchmark-corpus.md` for the first corpus and first-demo acceptance shape.
See `docs/release-workflow.md` for the git, branch, worktree, and semantic-release workflow.

The hosted private GitHub repository now runs the Node-based CI path through GitHub Actions. The current account plan does not allow branch protection or rulesets on this private repo, so hosted governance still relies on feature branches and CI rather than enforced `main` protection.
