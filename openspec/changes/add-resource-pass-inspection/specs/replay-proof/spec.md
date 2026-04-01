## ADDED Requirements

### Requirement: Replay and proof artifacts must support resource-lifetime diagnosis
The system SHALL retain enough information to connect proof failures to likely resource-lifetime or ownership issues.

#### Scenario: Diagnose a lifetime issue
- **WHEN** a benchmark proof fails due to a resource-related issue
- **THEN** the system SHALL surface the implicated resources and their relevant ownership or lifetime context
- **AND** that context SHALL be linked to the originating replay or benchmark artifact
