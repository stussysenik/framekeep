# Framekeep Roadmap

This roadmap is the current staged view for turning Framekeep from a thesis into a user-serving product.

The ordering is intentional:

- bridge before replacement
- benchmarks before engine claims
- proof before optimization theater

## Phase 1: Project Foundation

Goal:
- define the wedge, the benchmark scenes, and the first proof vocabulary

Likely change slug:
- `define-framekeep`

Acceptance criteria:
- project context, vision, and roadmap are written
- benchmark scene categories and user narratives are explicit
- first OpenSpec capability set exists

## Phase 2: Three.js Adapter Lab

Goal:
- make Framekeep useful to an existing scene stack without requiring rewrites

Likely change slug:
- `add-three-adapter-lab`

Acceptance criteria:
- a `three.js` scene can be instrumented and benchmarked
- frame-stage and asset metadata can be exported
- adapter integration works in local dev and CI paths

## Phase 3: Replay And Numerical Proof

Goal:
- move from profiling toward reproducible quality gates

Likely change slug:
- `add-numerical-proof-harness`

Acceptance criteria:
- replay artifacts can be recorded and compared
- proof includes p50, p95, p99, warm/cold variance, and replay checksum checks
- accepted benchmark baselines can gate regressions in CI

## Phase 4: Resource And Pass Inspection

Goal:
- expose frame and resource graphs in a way that explains why a bad run happened

Likely change slug:
- `add-resource-pass-inspection`

Acceptance criteria:
- pass dependencies can be rendered as a graph
- over-budget stages and likely lifetime violations are visible
- inspection surfaces remain tied to benchmark artifacts

## Phase 5: Benchmark-Proven Kernel Acceleration

Goal:
- add a very small number of optional acceleration kernels where the distributions justify them

Likely change slug:
- `add-zig-kernel-acceleration`

Acceptance criteria:
- at least one kernel demonstrates a material hotspot improvement
- fallback behavior is retained and observable
- kernel wins are benchmarked on real scenes, not isolated microbenchmarks only

## Phase 6: Design Partner Hardening

Goal:
- refine the product with teams who have expensive browser 3D failure modes

Likely change slug:
- `add-design-partner-hardening`

Acceptance criteria:
- at least three serious design partners are using benchmark artifacts
- repeated pain points shape the next roadmap
- the product language reflects real user operations instead of engine vanity

## Phase 7: Runtime Decision Gate

Goal:
- decide whether Framekeep should remain a bridge or own more runtime surface area

Likely change slug:
- `evaluate-standalone-runtime`

Acceptance criteria:
- decision is based on benchmark evidence and design-partner pull
- anti-goals and scope expansion risks are documented
- any move toward a stricter runtime preserves proof and inspection as first-class features
