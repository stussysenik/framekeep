## ADDED Requirements

### Requirement: The publish-index workflow must support stable latest review aliases
The system SHALL let operators materialize a stable latest-review directory for each scene under a published review root.

#### Scenario: Generate latest aliases from published reviews
- **WHEN** an operator runs `framekeep publish-index` with latest-alias generation enabled against a root containing published review manifests
- **THEN** the system SHALL write a `latest/<scene-id>/` review directory for the newest published run of each scene
- **AND** each alias directory SHALL include the review-ready files and same-origin review URL metadata

### Requirement: Generated latest aliases must not duplicate catalog history
The system SHALL keep generated latest aliases out of the main published review catalog.

#### Scenario: Build an index after latest aliases exist
- **WHEN** the system scans a published review root that already contains generated `latest/` aliases
- **THEN** it SHALL exclude those aliases from the main publish index entries
- **AND** it SHALL continue to index the real per-run published directories
