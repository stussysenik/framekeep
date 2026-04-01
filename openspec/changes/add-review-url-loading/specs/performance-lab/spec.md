## ADDED Requirements

### Requirement: The review surface must load review documents from URL parameters
The system SHALL let operators open a review artifact or review bundle directly from a review-surface URL.

#### Scenario: Open a primary review document by URL
- **WHEN** an operator opens the review app with a `primary` query parameter pointing to a JSON document
- **THEN** the system SHALL fetch that document and render it if it is a benchmark artifact or review bundle
- **AND** the review surface SHALL preserve file-input loading as a fallback

### Requirement: The review surface must support compare mode through URL parameters
The system SHALL let operators enter compare mode without manual file selection when both review sources are available by URL.

#### Scenario: Open primary and comparison review documents by URL
- **WHEN** an operator opens the review app with `primary` and `comparison` query parameters
- **THEN** the system SHALL fetch both documents
- **AND** it SHALL enter compare mode when both documents load successfully
