## ADDED Requirements

### Requirement: Framekeep must record replayable run artifacts
The system SHALL record replay artifacts that allow operators to compare runs and diagnose divergence.

#### Scenario: Save a replay artifact
- **WHEN** an operator records a benchmark run
- **THEN** the system SHALL persist a replay artifact with enough metadata to compare that run against a later run
- **AND** the replay artifact SHALL remain human-readable and diffable

### Requirement: Framekeep must support numerical proof gates
The system SHALL express numerical proof gates for performance-sensitive scenes.

#### Scenario: Regression threshold fails
- **WHEN** a benchmark run exceeds an accepted threshold such as p95 or p99 frame time
- **THEN** the system SHALL mark the proof result as failed
- **AND** it SHALL explain which threshold failed and by how much
