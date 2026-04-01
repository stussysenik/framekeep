## Context

Many rendering tools stop at telemetry. Framekeep should go further and let teams operationalize runtime quality. That requires numerical proof primitives that are explicit, inspectable, and stable enough to use in CI and review flows.

## Decisions

### Decision 1: Use distributions, not single-frame anecdotes

**Choice**: Center proof on distributions such as p50, p95, p99, and warm/cold variance.

**Rationale**: Heavy-scene quality is about stability and tails, not the single best frame.

### Decision 2: Pair numerical proof with replay consistency

**Choice**: Numerical thresholds and replay checks must be interpreted together.

**Rationale**: A stable number with a divergent replay is not trustworthy enough for diagnosis.
