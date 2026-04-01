## ADDED Requirements

### Requirement: The three.js bridge must export operator-ready benchmark input files
The system SHALL let a live `three.js` capture produce a canonical benchmark input file that can flow into the existing operator workflow.

#### Scenario: Export a benchmark input file from a live capture
- **WHEN** an operator captures a benchmark-tagged `three.js` route in a live app
- **THEN** the system SHALL produce a canonical `*.input.json` export for that run
- **AND** the exported file SHALL be directly consumable by the existing Framekeep CLI without manual shape translation

### Requirement: Browser capture exports must be reusable across apps
The system SHALL expose shared export helpers instead of keeping capture file generation inside one demo application.

#### Scenario: Build capture files from shared helpers
- **WHEN** a project uses the `framekeep/three` bridge to export a benchmark input, artifact, or research dataset
- **THEN** the project SHALL be able to obtain stable file descriptors from shared library code
- **AND** the in-repo demo SHALL use the same shared bridge surface
