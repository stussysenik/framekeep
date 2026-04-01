# Framekeep Vision

## Table Of Contents

- [One Sentence](#one-sentence)
- [Purpose](#purpose)
- [Why This Should Exist](#why-this-should-exist)
- [The Problem](#the-problem)
- [Who It Serves](#who-it-serves)
- [What Framekeep Is](#what-framekeep-is)
- [What Framekeep Is Not](#what-framekeep-is-not)
- [How It Works](#how-it-works)
- [Core Surfaces](#core-surfaces)
- [Product Wedge](#product-wedge)
- [Vision](#vision)
- [Philosophy](#philosophy)
- [Engineering Milestones](#engineering-milestones)
- [Measures Of Success](#measures-of-success)
- [Kill Criteria](#kill-criteria)

## One Sentence

Framekeep helps serious web 3D teams measure, reproduce, inspect, and improve heavy scenes without forcing them to leave the ecosystem they already use.

## Purpose

The purpose of Framekeep is to make complex browser-based 3D software more trustworthy.

That means:

- fewer unexplained frame spikes
- reproducible replay for hard rendering and simulation bugs
- explicit resource and frame-pipeline inspection
- benchmark gates that stop performance regressions before they ship

The tool should serve people building software that matters, not just demo scenes:

- CAD and BIM viewers
- digital twins
- scientific and medical visualization
- training and simulation players
- large-scene review and presentation tools

## Why This Should Exist

Modern browser 3D stacks are powerful, but when scenes become large and workloads become serious, teams still fight the same class of problems:

- frame timing becomes noisy
- replay is weak or missing
- resource ownership is implicit
- benchmarks are ad hoc
- debugging becomes folklore rather than engineering

Existing engines help developers render things.
Framekeep is meant to help developers understand and control what the runtime is doing when the scene becomes difficult.

The opportunity is not to replace `three.js` on day one.
The opportunity is to become the system people reach for when they need confidence under load.

## The Problem

The browser graphics stack has three persistent tensions:

1. Ergonomics versus control
2. Ecosystem gravity versus runtime specialization
3. Visual success versus operational proof

Many teams can get a scene rendering.
Far fewer teams can answer questions like:

- Why did p99 frame time jump after this asset change?
- Which pass owns this transient buffer?
- Did the simulation diverge or did the renderer drift?
- Is the bad frame caused by CPU culling, GPU queue pressure, or shader warmup?
- Can this bug be replayed exactly enough to fix it with confidence?

Framekeep exists to make those questions answerable.

## Who It Serves

The primary user is an engine-minded product team working in the browser:

- graphics engineers
- technical artists
- simulation engineers
- platform engineers responsible for browser 3D quality

The user outcome is:

- ship heavy interactive scenes with reproducible performance behavior and inspectable runtime evidence

## What Framekeep Is

Framekeep is a layered product:

1. A benchmark and replay lab for heavy web 3D scenes
2. A resource and frame-pipeline inspection surface
3. A compatibility layer for existing scene stacks, starting with `three.js`
4. An optional execution host for a small number of benchmark-proven acceleration kernels

Framekeep should make it easy to say:

- this scene got better
- this regression is real
- this replay diverged at this point
- this pass is over budget
- this kernel is worth keeping because it moves the distribution, not because it is clever

## What Framekeep Is Not

Framekeep is not:

- a full engine rewrite project
- a feature-parity competitor to `three.js`
- a speculative Zig showcase
- a generic game engine
- a replacement for WebGPU itself

The project may eventually own more runtime surface area, but only after it proves that people need that additional control.

## How It Works

Framekeep works as a bridge between scene authorship and proof.

### Layer 1: Scene Adapter

The first layer adapts an existing scene stack, starting with `three.js`.
It should observe scene structure, frame stages, assets, passes, and runtime timings without demanding a rewrite of the scene model.

### Layer 2: Replay And Benchmark Capture

Framekeep records the information needed to replay or compare a scene run:

- scene identity and asset version
- runtime configuration
- frame-stage timings
- selected input traces
- selected resource and pass metadata
- benchmark outputs such as p50, p95, p99, and warm/cold variance

### Layer 3: Proof And Inspection

The product computes numerical and structural checks:

- frame-budget thresholds
- replay checksum consistency
- resource lifetime violations
- regression thresholds against accepted baselines

This is where Framekeep becomes more than a profiler.
It should let teams set and defend quality bars.

### Layer 4: Optional Kernel Acceleration

Only after the benchmark lab identifies repeat hotspots should Framekeep add low-level acceleration modules, such as:

- BVH construction or traversal
- culling
- transform propagation
- geometry preprocessing

These modules may be implemented in Zig/Wasm if they deliver measured gains.
They are optional and subordinate to the product wedge.

## Core Surfaces

Framekeep should grow around four core surfaces:

### 1. CLI

Used for:

- running benchmark scenes
- exporting replay artifacts
- comparing baselines
- gating CI on proof thresholds

### 2. Browser Review Surface

Used for:

- inspecting frame timelines
- browsing pass and resource graphs
- reviewing replay divergence
- comparing before/after runs

### 3. Scene Adapter SDK

Used for:

- connecting `three.js` scenes
- tagging benchmark scenes
- defining capture points
- turning proof into CI automation

### 4. Kernel Host

Used for:

- registering optional acceleration kernels
- validating benchmark wins
- ensuring kernels remain observable and removable

## Product Wedge

The first public wedge should be:

**"A performance and replay lab for serious `three.js` scenes."**

This wedge is strong because it:

- serves real users immediately
- respects the existing ecosystem
- creates benchmark artifacts that are useful even if the deeper runtime thesis never lands
- gives the project a credible way to earn attention from people like Mr.doob

The right way to catch attention is not to posture against the ecosystem.
It is to improve the ecosystem where it currently hurts.

## Vision

The long-term vision is to create a trustworthy runtime-quality layer for web 3D.

In its strongest form, Framekeep could evolve from a compatibility and proof lab into a stricter runtime substrate with:

- explicit frame graphs
- typed resource lifetime ownership
- replay-first simulation semantics
- benchmark-native CI gating
- optional low-level acceleration modules

But that evolution must be earned.
The first product is not "the future engine."
The first product is "the thing teams adopt because it saves them time and pain today."

## Philosophy

### Serve software that serves people

Do not optimize for engine prestige.
Optimize for the kinds of browser 3D products people actually depend on.

### Measure distributions, not anecdotes

Single good runs are noise.
The truth lives in p50, p95, p99, variance, and replay behavior.

### Keep the bridge before the replacement

Compatibility is a force multiplier.
If a team must rewrite its scene model to try Framekeep, adoption collapses.

### Proof is part of the product

Replay, benchmark gating, and resource inspection are not internal tooling only.
They are user-facing value.

### Low-level code must earn its existence

Zig/Wasm should appear only where it creates a measured win.
There is no credit for cleverness without distribution improvement.

### Make failure explicit

A good product tells the user:

- what got worse
- where it got worse
- whether the run is reproducible
- which threshold failed

## Engineering Milestones

### Milestone 0: Foundation

- define the benchmark scenes and proof vocabulary
- lock the initial project context and roadmap
- define the first user narratives and design-partner profile

### Milestone 1: Three.js Performance Lab

- instrument `three.js` scenes without forcing rewrites
- capture frame-stage timing and asset metadata
- export benchmark reports from a CLI

### Milestone 2: Replay And Numerical Proof

- store replay traces and accepted baselines
- compare runs over p50, p95, p99, warm/cold variance, and replay checksums
- gate CI on explicit numerical thresholds

### Milestone 3: Resource And Pass Inspector

- render a frame and resource graph
- show pass dependencies and over-budget stages
- expose likely ownership or lifetime failures

### Milestone 4: Kernel Acceleration

- ship one or two optional kernels behind benchmark proof
- start with BVH or culling, not broad runtime replacement
- keep the kernels observable and removable

### Milestone 5: Design Partner Hardening

- validate the product with serious scene owners
- harden capture stability and benchmark ergonomics
- refine the product around repeated operational pain

### Milestone 6: Runtime Decision Gate

- decide whether the project should stay a bridge
- or own more runtime surface because users keep pulling for it

This decision should be benchmark-led and user-led, not ideology-led.

## Measures Of Success

Framekeep is succeeding when:

- teams can integrate it into existing scene workflows quickly
- benchmarks become part of release practice
- replay artifacts actually help fix bugs
- p99 and variance improve on real scenes
- users ask for deeper control because the first layer already solved a real problem

## Kill Criteria

The project should narrow or stop if:

- design partners do not care about replay, proof, or inspection
- the tooling cannot produce meaningful benchmark wins
- the team spends most effort on wrappers and engine rhetoric
- users consistently ask for more rendering features instead of better runtime evidence
- the product becomes a vanity rewrite with no operational wedge
