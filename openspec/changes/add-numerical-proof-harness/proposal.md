## Why

Framekeep only becomes more than a profiler if it can turn runtime evidence into explicit pass or fail outcomes. Numerical proof is the difference between "interesting data" and "operational quality gate."

## What Changes

- Add accepted baselines and numerical proof thresholds to replay and benchmark flows
- Add p50, p95, p99, variance, and replay checksum checks as first-class proof outputs
- Add CI-facing regression semantics for benchmark scenes

## Impact

- Strengthens the `replay-proof` capability with real operating pressure
- Moves the project from observability into proof
- Creates the main moat for teams that care about stability under load
