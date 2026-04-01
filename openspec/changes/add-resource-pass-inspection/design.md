## Context

If Framekeep stops at numbers, operators will still need a second toolchain to explain failures. Inspection must therefore be tied directly to benchmark and replay artifacts so proof and diagnosis remain one flow.

## Decisions

### Decision 1: Graphs are first-class review surfaces

**Choice**: Model pass and resource relationships as explicit graphs.

**Rationale**: Dependencies and ownership are easier to understand through graph structure than through flattened logs.

### Decision 2: Inspection must stay benchmark-linked

**Choice**: Every inspection record should be traceable back to a benchmark run or replay artifact.

**Rationale**: Detached inspection data turns into debug theater instead of operational evidence.
