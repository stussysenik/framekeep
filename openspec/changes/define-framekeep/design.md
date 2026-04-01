## Context

Framekeep should begin as a user-serving product, not an engine ideology project. The important distinction is between a company that helps people ship difficult browser 3D software and a company that tries to replace an entrenched ecosystem before it has a painful user wedge.

The project inherits several realities:

- `three.js` is deeply entrenched and already advancing its own WebGPU path
- WebGPU is powerful but not universal enough to justify a compatibility-hostile strategy
- JS/Wasm interop is improving but still rewards coarse-grained boundaries and benchmark discipline
- professional browser 3D teams need replay, inspection, and stable performance evidence more than they need a new API on day one

## Goals / Non-Goals

**Goals:**

- create a benchmark and replay lab that improves serious browser 3D workflows
- integrate with existing scene stacks, starting with `three.js`
- make numerical proof and runtime inspection first-class product surfaces
- use low-level kernels only when benchmarks justify them

**Non-Goals:**

- replacing `three.js` in the first release
- claiming feature parity with general-purpose engines
- requiring scene rewrites to adopt the product
- using Zig/Wasm as the core identity of the company

## Decisions

### Decision 1: Start as a bridge

**Choice**: Start with a scene adapter rather than a new rendering API.

**Rationale**: Adoption collapses if teams must rewrite scenes before they can benefit from replay and proof.

### Decision 2: Numerical proof is part of the product

**Choice**: Track distributions and replay evidence, not just profiler screenshots.

**Rationale**: Users need confidence in p95 and p99 behavior, replay consistency, and explicit failure reporting.

### Decision 3: Benchmarks gate architecture

**Choice**: Any deeper runtime ambition must be justified by benchmark and design-partner pull.

**Rationale**: This prevents vanity rewrites and keeps the project tied to user pain.

### Decision 4: Kernels are optional and removable

**Choice**: Low-level acceleration lives behind benchmark gates and always keeps a fallback path.

**Rationale**: This keeps the product observable, debuggable, and honest about where leverage actually exists.

## Risks / Trade-offs

- **Wedge drift**: the project could drift into generic engine marketing. Mitigation: keep the benchmark lab and adapter story primary.
- **Tooling-only trap**: the product could become an internal-feeling profiler with no workflow leverage. Mitigation: tie artifacts to CI, replay, and review surfaces.
- **Kernel distraction**: low-level work could dominate too early. Mitigation: require benchmark wins before implementation.
- **Compatibility burden**: adapter quality may cost real engineering time. Mitigation: start with one ecosystem and one benchmark scene class.

## Migration Plan

| Phase | Scope | Acceptance Criteria |
|-------|-------|---------------------|
| 0 | Project definition | Wedge, roadmap, and founding capabilities are explicit |
| 1 | Scene adapter lab | Existing scenes can emit useful benchmark artifacts |
| 2 | Replay proof | Numerical regression and replay divergence are visible and gateable |
| 3 | Inspection | Pass and resource graphs explain why a bad run happened |
| 4 | Optional kernels | One or two kernels deliver measured wins without becoming mandatory |

## Open Questions

1. Which design-partner scene class should define the first benchmark corpus?
2. How much capture data is enough to make replay useful without turning artifacts into noise?
3. Which first hotspot is most likely to justify an acceleration kernel?
