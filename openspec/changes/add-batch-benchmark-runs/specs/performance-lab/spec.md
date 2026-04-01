## ADDED Requirements

### Requirement: The CLI must support batch benchmark execution
The system SHALL let operators process a directory of benchmark inputs without invoking the single-run workflow manually for each file.

#### Scenario: Run a directory of benchmark inputs
- **WHEN** an operator runs `framekeep batch-run` against a directory containing `*.input.json` files
- **THEN** the system SHALL execute the benchmark workflow for each discovered input
- **AND** it SHALL write per-input artifacts under the configured artifacts root

### Requirement: Batch publishing must refresh the static review catalog
The system SHALL keep the published review catalog in sync when batch execution writes published review directories.

#### Scenario: Batch run with publish roots
- **WHEN** an operator runs `framekeep batch-run` with a publish root and published base path
- **THEN** the system SHALL emit per-input published review directories
- **AND** it SHALL refresh the published review index and HTML catalog after processing the batch
