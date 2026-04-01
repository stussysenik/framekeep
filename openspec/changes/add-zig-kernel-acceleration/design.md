## Context

Low-level kernels are attractive because they feel like deep engineering. They are also a common way to derail a young infrastructure product. Framekeep needs a precise rule for when such kernels are justified and how they remain subordinate to the benchmark and proof story.

## Decisions

### Decision 1: No kernel without a user-relevant hotspot

**Choice**: Kernels only enter when a benchmark scene exposes a repeat hotspot that matters to a user workflow.

**Rationale**: Microbenchmark wins are not enough.

### Decision 2: Fallback is mandatory

**Choice**: Every kernel must keep a non-kernel execution path.

**Rationale**: This preserves debuggability, compatibility, and comparative measurement.

### Decision 3: Kernel wins must be distribution-aware

**Choice**: Kernel wins must improve the observed distribution, not just the best case.

**Rationale**: The project is trying to improve operational stability, not just peak throughput.
