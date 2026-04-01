## ADDED Requirements

### Requirement: Benchmark runs must optionally emit a self-contained review bundle
The system SHALL let operators request a review bundle derived from the same benchmark run as the canonical artifact.

#### Scenario: Emit a review bundle during a benchmark run
- **WHEN** an operator runs a benchmark with a review-bundle output option
- **THEN** the system SHALL write the canonical benchmark artifact and a self-contained review bundle from that same captured run
- **AND** the review bundle SHALL remain linked to the originating artifact identity without changing the canonical JSON artifact

### Requirement: The review surface must accept a review bundle directly
The system SHALL let operators inspect a review bundle without manually unpacking its embedded artifacts first.

#### Scenario: Open a review bundle in the review app
- **WHEN** an operator loads a review bundle file into the review surface
- **THEN** the system SHALL render the embedded primary artifact
- **AND** it SHALL use the embedded comparison artifact when one is present
