## ADDED Requirements

### Requirement: The benchmark runner must publish a stable review directory
The system SHALL let operators emit a fixed-layout review directory from the same benchmark run that writes the canonical artifact.

#### Scenario: Publish review outputs from one run
- **WHEN** an operator runs `framekeep run` with a publish directory and published base path
- **THEN** the system SHALL write the canonical artifact, review bundle, markdown report, research export, publish manifest, and review URL text file into that directory
- **AND** it SHALL preserve the normal proof status and canonical artifact output

### Requirement: The publish manifest must expose review-ready same-origin links
The system SHALL expose publish metadata that static hosting or CI can use directly with the review surface.

#### Scenario: Review URL generation for a published directory
- **WHEN** the system publishes review outputs from a run
- **THEN** the publish manifest SHALL contain same-origin URLs for the published files
- **AND** it SHALL contain a review URL that opens the review surface against the published review bundle
