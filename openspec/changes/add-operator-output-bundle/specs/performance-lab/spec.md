## ADDED Requirements

### Requirement: Benchmark runs must optionally emit linked operator outputs
The system SHALL let operators request additional derived outputs from the same benchmark run without requiring a second capture command.

#### Scenario: Emit review outputs during a benchmark run
- **WHEN** an operator runs a benchmark with bundled markdown-report or research-export options
- **THEN** the system SHALL write the canonical benchmark artifact and each requested derived output from that same captured run
- **AND** the derived outputs SHALL remain linked to the originating artifact identity without changing the canonical JSON artifact
