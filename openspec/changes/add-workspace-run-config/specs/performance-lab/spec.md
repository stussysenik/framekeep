## ADDED Requirements

### Requirement: The CLI must support checked workspace execution
The system SHALL let operators run the batch benchmark workflow from a checked workspace config.

#### Scenario: Run the workspace command
- **WHEN** an operator runs `framekeep workspace-run`
- **THEN** the system SHALL load the workspace config
- **AND** it SHALL execute the configured batch-run workflow

### Requirement: The workspace config must stay aligned with batch publishing
The system SHALL keep workspace execution equivalent to the explicit batch operator path.

#### Scenario: Workspace config drives published review outputs
- **WHEN** a workspace config includes publish settings
- **THEN** the system SHALL emit per-input published review directories
- **AND** it SHALL refresh the published review index and HTML catalog
