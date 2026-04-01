## ADDED Requirements

### Requirement: The CLI must build a browseable index of published review directories
The system SHALL let operators scan a root directory of published review outputs and emit an index of the discovered review runs.

#### Scenario: Build a publish index from multiple review directories
- **WHEN** an operator runs the publish-index command against a root directory containing published review manifests
- **THEN** the system SHALL build a machine-readable index of the discovered runs
- **AND** it SHALL include direct review URLs for each published run

### Requirement: The publish index workflow must emit a static HTML page
The system SHALL provide a simple static HTML output for browsing published review runs without additional tooling.

#### Scenario: Emit HTML from the publish index
- **WHEN** the system builds a publish index
- **THEN** it SHALL emit an HTML page that lists the discovered runs
- **AND** each entry SHALL link to the published review URL
