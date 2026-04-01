## ADDED Requirements

### Requirement: Benchmark artifacts must support pass-graph inspection
The system SHALL preserve enough pass information to render a meaningful pass graph for a benchmark run.

#### Scenario: Inspect a bad run
- **WHEN** a benchmark run exceeds a configured budget
- **THEN** the operator SHALL be able to inspect pass dependencies and stage timings for that run

