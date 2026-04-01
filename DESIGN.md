# Framekeep Design

## One Sentence

Framekeep is a benchmark, replay, proof, inspection, and research layer for serious web 3D scenes, starting with `three.js`.

## Product Wedge

The first product is not a replacement renderer.

The first product is:

- a `three.js` adapter that can observe an existing scene without rewriting it
- a capture pipeline that records stable benchmark artifacts
- a proof engine that turns runtime evidence into pass/fail outcomes
- an inspection surface that maps regressions back to stages, passes, and resources
- a research layer that can mine artifact families for patterns and threshold ideas

This keeps the wedge narrow and user-serving:

- better evidence before deeper runtime ambition
- compatibility before replacement
- measured wins before low-level optimization

## Architectural Layers

### 1. Adapter Layer

Purpose:
- instrument existing scene stacks, starting with `three.js`

Responsibilities:
- tag benchmark-worthy scenes or routes
- record frame-stage timings
- snapshot scene and runtime metadata
- export pass/resource inspection records without taking ownership of the whole renderer

Current code:
- [three.ts](/Users/s3nik/Desktop/framekeep/src/adapter/three.ts)

### 2. Artifact And Proof Layer

Purpose:
- convert one benchmark run into a stable, reviewable artifact

Responsibilities:
- validate run input
- compute `p50`, `p95`, `p99`, variance, and warm/cold behavior
- compare runs against accepted baselines
- surface replay checksum agreement or divergence
- generate CI-facing pass/fail results

Current code:
- [artifact.ts](/Users/s3nik/Desktop/framekeep/src/domain/artifact.ts)
- [stats.ts](/Users/s3nik/Desktop/framekeep/src/domain/stats.ts)
- [proof.ts](/Users/s3nik/Desktop/framekeep/src/domain/proof.ts)

### 3. Inspection Layer

Purpose:
- explain why a bad run happened

Responsibilities:
- preserve pass graph information
- surface over-budget stages and passes
- flag likely resource-lifetime issues
- keep inspection records tied to the originating artifact

Current code:
- [inspection.ts](/Users/s3nik/Desktop/framekeep/src/domain/inspection.ts)

### 4. Review And Demo Layer

Purpose:
- give users a real browser-facing path to capture and inspect runs

Responsibilities:
- host a live `three.js` benchmark scene
- capture artifacts from the browser, not just fixtures
- compare to an accepted baseline artifact
- export both JSON artifacts and research-facing data

Current code:
- [main.ts](/Users/s3nik/Desktop/framekeep/apps/demo-three/src/main.ts)
- [main.ts](/Users/s3nik/Desktop/framekeep/apps/review/src/main.ts)

### 5. Research Layer

Purpose:
- let deeper analysis evolve without destabilizing the shipping product path

Responsibilities:
- ingest canonical Framekeep artifact data
- derive secondary metrics, bottleneck narratives, and threshold suggestions
- stay file-boundary compatible with the TypeScript product path

Current code:
- [research.ts](/Users/s3nik/Desktop/framekeep/src/domain/research.ts)
- [framekeep-research.lisp](/Users/s3nik/Desktop/framekeep/research/common-lisp/framekeep-research.lisp)

Design rule:
- Common Lisp is a first-class research surface, not the browser adapter runtime

### 6. Optional Kernel Layer

Purpose:
- accelerate measured hotspots only after repeated benchmark evidence

Responsibilities:
- provide removable, observable kernels
- retain non-kernel fallback behavior
- justify existence with real benchmark wins

Status:
- intentionally deferred

## Canonical Data Flow

1. A scene is tagged through the adapter layer.
2. A run captures frame stages, runtime metadata, pass data, and replay identity.
3. The run becomes a `framekeep.run.v1` JSON artifact.
4. Proof compares the run to configured thresholds and an accepted baseline.
5. Inspection records highlight likely causes.
6. The same artifact can be exported into a Lisp-friendly research form for deeper analysis.

## Daily-Drive Workflow

1. Run a live benchmark scene in the browser demo.
2. Capture an artifact from a real animation route.
3. Accept a baseline artifact for a scene class.
4. Compare later runs against that baseline locally or in CI.
5. Use the Common Lisp layer to summarize tail pressure, stage stress, and research hypotheses.

## Boundaries And Anti-Goals

Framekeep should not currently:

- replace `three.js`
- expose a new mandatory rendering API
- claim kernel value before benchmark evidence
- turn the research layer into the main user path
- require a database before the artifact model proves itself

## Repo Shape

- `src/`: core library, CLI, proof, adapter, and research export
- `apps/demo-three/`: live browser capture demo
- `apps/review/`: artifact review surface for pass/resource inspection
- `research/common-lisp/`: Common Lisp artifact analysis tools
- `examples/`: benchmark input fixtures
- `artifacts/`: generated artifact outputs
- `openspec/`: project context and capability changes
