## ADDED Requirements

### Requirement: Framekeep must use a release-governed git workflow
The repository SHALL define a release branch and a conventional-commit workflow that semantic-release can analyze.

#### Scenario: Land a feature branch
- **WHEN** a contributor prepares a Framekeep change for merge
- **THEN** the repository SHALL support a feature-branch workflow with `main` as the release branch
- **AND** commit messages SHALL be compatible with semantic-release

### Requirement: Release governance must remain previewable locally
The repository SHALL provide a local way to validate the release workflow before any hosted automation exists.

#### Scenario: Preview a release
- **WHEN** a contributor runs the local release dry-run workflow on the release branch
- **THEN** the repository SHALL be able to analyze conventional commits and generate release notes without publishing a real release
- **AND** the workflow SHALL document any remaining requirement for a real remote or token
