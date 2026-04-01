## ADDED Requirements

### Requirement: The repository must support conventional-commit release inference
The system SHALL define a repository workflow where commits on the release branch can be interpreted by `semantic-release`.

#### Scenario: Analyze a release branch commit history
- **WHEN** a contributor lands conventional commits on `main`
- **THEN** the repository SHALL provide `semantic-release` configuration that can infer release type and notes from that history
- **AND** the workflow SHALL keep publishing concerns separate from commit inference

### Requirement: The repository must support local commit-message validation
The system SHALL provide a local validation path for commit messages before they land.

#### Scenario: Validate a commit message locally
- **WHEN** a contributor enables the checked-in git hooks or runs the local validation script
- **THEN** the repository SHALL lint commit messages against the conventional-commit workflow
- **AND** the workflow SHALL be documented alongside branch and worktree usage
