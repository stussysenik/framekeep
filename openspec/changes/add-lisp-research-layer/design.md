## Context

Framekeep needs room for serious research work, but the browser adapter, CLI, and review surfaces should stay close to the `three.js` and TypeScript ecosystem. The clean answer is to let the product emit stable research datasets and let the Common Lisp layer consume them without becoming the canonical runtime artifact format.

## Decisions

### Decision 1: Keep JSON canonical

**Choice**: The benchmark artifact remains JSON-first.

**Rationale**: JSON is still the strongest fit for CI, local review, and the main product path.

### Decision 2: Give Common Lisp a stable export boundary

**Choice**: Export a Lisp-readable S-expression dataset from the canonical artifact instead of parsing browser-facing runtime structures directly.

**Rationale**: This keeps the research layer easy to run on a fresh SBCL install and avoids coupling the research workflow to browser/runtime implementation details.

### Decision 3: Keep research outputs artifact-linked

**Choice**: Research summaries should always include the originating artifact identity and proof status.

**Rationale**: Research that drifts away from concrete benchmark artifacts becomes interesting but operationally weak.

## Risks / Trade-offs

- **Dual-format complexity**: exporting both JSON and S-expressions adds one more boundary. Mitigation: keep JSON canonical and S-expression export derived-only.
- **Toolchain split**: more than one language increases repo complexity. Mitigation: keep the boundary narrow and documented.
- **Research drift**: research tools can turn into detached experiments. Mitigation: require artifact linkage in every summary.
