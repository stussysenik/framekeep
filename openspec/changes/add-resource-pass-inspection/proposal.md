## Why

Benchmark numbers alone do not explain a bad run. Framekeep needs pass and resource inspection so operators can understand where a regression or lifetime issue is coming from.

## What Changes

- Add pass-graph and resource-lifetime inspection requirements
- Add review surfaces that map benchmark failures back to likely runtime causes
- Preserve the tie between inspection data and the benchmark artifacts that produced it

## Impact

- Makes the `performance-lab` capability explanatory rather than numeric-only
- Strengthens the usefulness of replay and proof artifacts
- Improves the path from failure to diagnosis
