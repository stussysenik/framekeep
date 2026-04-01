# Benchmark Corpus

This document defines the first benchmark corpus for Framekeep. It keeps the wedge narrow: one ecosystem, a few real scene classes, and one heavy-scene demo that can be measured, compared, and explained.

## Corpus Goals

- Measure scenes that reflect real browser 3D pain, not synthetic toy demos.
- Keep the first corpus small enough to run locally and in CI.
- Make every benchmark artifact useful for proof, replay, and inspection.
- Start with `three.js` scenes that can be instrumented without a rewrite.

## Scene Categories

The initial corpus should include these scene classes:

- `cad/bim review`
  - Dense geometry, layered materials, sectioning, and multiple render passes.
  - Primary pain: frame spikes, pass budget pressure, and resource churn.
- `digital twin walkthrough`
  - Large spatial scenes with route-based navigation and repeated camera motion.
  - Primary pain: warm/cold variance and repeatability under interaction.
- `simulation viewer`
  - Animated state changes, object churn, and repeated replay of known camera paths.
  - Primary pain: replay divergence and lifetime mistakes.

## Target User Narratives

- “I need to know why the p95 got worse after the last asset or material change.”
- “I need to replay the bad run exactly enough to fix the bug with confidence.”
- “I need to see which pass or resource actually owns the regression.”
- “I need a CI gate that fails on real tail regressions, not only on obvious crashes.”

## First Heavy-Scene Benchmark

The first heavy-scene benchmark is the `Campus BIM Review` route.

Why this scene:

- It represents a real professional browser 3D workflow.
- It exercises pass ordering, resource ownership, and frame-stage timing.
- It is dense enough to expose tail behavior without requiring a full engine rewrite.
- It already maps cleanly to the current adapter and proof pipeline.

Selected corpus tag:

- `cad-campus-review`

Current artifact family:

- accepted baseline artifact
- current comparison artifact
- manifest-backed accepted baseline workflow
- exported research dataset for Common Lisp analysis

## Useful First Report

A useful first report must answer three questions quickly:

1. Did the scene stay within the expected performance envelope?
2. If not, which pass, stage, or resource is the likely cause?
3. Is this a real regression compared to the accepted baseline?

The first report should include:

- scene identity and benchmark tag
- artifact id and replay checksum
- frame count and distribution metrics
- `p50`, `p95`, `p99`, and standard deviation
- warm/cold delta
- pass graph with dependencies and over-budget annotations
- resource table with ownership and lifetime context
- proof result with failing checks called out explicitly
- comparison summary against the accepted baseline when available

## User-Visible Success Criteria

The first adapter-driven demo succeeds when a user can:

- load or capture a real `three.js` scene
- tag it as benchmark-worthy without rewriting the scene model
- produce a stable benchmark artifact
- accept a baseline artifact and compare later runs against it
- inspect pass and resource context for a bad run
- export the artifact into a research-readable dataset
- open the review surface and see the same artifact explained in one place

If those steps work, Framekeep is already useful as a daily tool even before any optional kernel work exists.

The next operator threshold is batch handling: a user should be able to hand Framekeep a directory of benchmark inputs, let it produce artifacts and published reviews for all of them, and then browse the refreshed review catalog without repeating the one-run command manually.
