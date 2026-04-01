## ADDED Requirements

### Requirement: Proof results must include numerical distributions
The system SHALL report numerical distributions for benchmark scenes rather than only aggregate summaries.

#### Scenario: Review a proof result
- **WHEN** an operator reviews a benchmark proof result
- **THEN** the system SHALL include p50, p95, p99, and variance-oriented metrics for the run

### Requirement: Proof results must compare against accepted baselines
The system SHALL compare current benchmark runs against accepted baselines.

#### Scenario: Compare against a baseline
- **WHEN** a benchmark scene has an accepted baseline
- **THEN** the system SHALL report whether the current run regressed or improved against that baseline
- **AND** it SHALL expose replay checksum agreement or divergence where relevant
