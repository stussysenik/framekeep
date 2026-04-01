## ADDED Requirements

### Requirement: Framekeep must benchmark heavy browser 3D scenes
The system SHALL let operators run benchmark scenes and export performance artifacts that are stable enough to compare over time.

#### Scenario: Run a benchmark scene
- **WHEN** an operator runs a tagged heavy-scene benchmark
- **THEN** the system SHALL record scene identity, runtime configuration, and benchmark outputs
- **AND** it SHALL emit a machine-readable report suitable for local review and CI

### Requirement: Framekeep must capture frame-stage timing evidence
The system SHALL capture frame-stage timing evidence instead of relying on one aggregate frame number only.

#### Scenario: Inspect stage timings
- **WHEN** a benchmark scene completes
- **THEN** the system SHALL report timing information for the major frame stages it observed
- **AND** it SHALL preserve that stage timing data in the exported artifact
