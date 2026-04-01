## ADDED Requirements

### Requirement: Framekeep must support a Common Lisp research layer through exported artifact data
The system SHALL support a research workflow where Common Lisp tools can consume exported benchmark artifact data without replacing the canonical benchmark artifact format.

#### Scenario: Export an artifact for research
- **WHEN** an operator exports a benchmark artifact for research
- **THEN** the system SHALL emit a Lisp-readable dataset tied to that artifact
- **AND** the canonical benchmark artifact SHALL remain JSON and unchanged

### Requirement: Research summaries must remain linked to benchmark artifacts
The system SHALL preserve the connection between research outputs and the benchmark artifacts that produced them.

#### Scenario: Summarize an exported artifact
- **WHEN** a research tool analyzes an exported artifact dataset
- **THEN** the resulting summary SHALL include the originating artifact identity
- **AND** it SHALL preserve proof status or related quality-gate context
