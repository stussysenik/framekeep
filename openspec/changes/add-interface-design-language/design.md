## Context

The demo and review apps currently prove functionality, but their presentation still reads as placeholder tooling. The user pain is not missing framework capability. The user pain is missing design discipline.

The design direction should be:

- minimal
- technical without decorative chrome
- clean lines over glow
- restrained highlights over decorative gradients
- clear hierarchy for proof, inspection, and capture actions

## Goals / Non-Goals

**Goals:**

- establish one shared visual system across the browser apps
- improve hierarchy and scanability for operator tasks
- reduce the “vibe-coded dashboard” feel
- keep the current front-end stack

**Non-Goals:**

- migrating to SvelteKit, React, or another framework
- adding a design system build tool
- rewriting the underlying app logic
- turning the product shells into marketing pages

## Decisions

### Decision 1: Keep `Vite + TypeScript + vanilla DOM`

**Choice**: Do not bring in SvelteKit for this slice.

**Rationale**: The apps are small, static, and already functional. A framework migration would add surface area without solving the actual design problem.

### Decision 2: Use a shared interface language

**Choice**: Introduce shared typography, color, spacing, and border rules that both apps consume.

**Rationale**: The demo and review surfaces should feel like one product, not two separate experiments.

### Decision 3: Move to a lighter, more precise shell

**Choice**: Use a light neutral shell with dark canvas surfaces where the 3D content or dense diagnostics need contrast.

**Rationale**: This creates clearer hierarchy, avoids generic neon-tooling aesthetics, and lets accents carry meaning instead of atmosphere.

### Decision 4: Use one sans family plus one mono family

**Choice**: Use a single sans-serif for UI and headings, with monospace reserved for measured evidence and identifiers.

**Rationale**: Serif display type pushed the current shell toward editorial mood. The product needs to read as an operator tool first.

## Risks / Trade-offs

- A lighter shell can reduce perceived “graphics tool” drama. Mitigation: keep the viewport and dense data surfaces darker where contrast helps.
- Shared styles can over-normalize the apps. Mitigation: share the system, not every layout decision.
