## ADDED Requirements

### Requirement: Framekeep must integrate with an existing scene stack before proposing a new one
The system SHALL begin with a compatibility adapter for an existing scene ecosystem.

#### Scenario: Adopt Framekeep in an existing project
- **WHEN** a team integrates the first Framekeep adapter into an existing scene project
- **THEN** the system SHALL provide value without requiring a rewrite of the scene model
- **AND** the first supported ecosystem SHALL be `three.js`

### Requirement: Scene adapters must export benchmark artifacts
The adapter SHALL expose the information needed for benchmark, replay, and proof flows.

#### Scenario: Export adapter-backed benchmark metadata
- **WHEN** the adapter observes a benchmark-tagged scene run
- **THEN** it SHALL export scene and runtime metadata into the benchmark artifact flow
- **AND** the export contract SHALL remain stable enough for CI and local review
