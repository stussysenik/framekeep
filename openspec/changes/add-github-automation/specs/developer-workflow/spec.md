## ADDED Requirements

### Requirement: The hosted repository must run the current verification workflow
The system SHALL run the existing repository verification commands on GitHub Actions for hosted pushes and pull requests.

#### Scenario: Push a feature branch to GitHub
- **WHEN** a contributor pushes a supported branch to the hosted GitHub repository
- **THEN** GitHub Actions SHALL run the current TypeScript, test, build, and browser/operator verification workflow

### Requirement: Hosted governance limitations must be documented honestly
The system SHALL document the current hosted branch-governance posture for the private GitHub repository.

#### Scenario: Review the hosted workflow docs
- **WHEN** a contributor reads the release or workflow documentation
- **THEN** the docs SHALL explain whether hosted branch protection is enforced
- **AND** they SHALL note the current private-repo limitation if GitHub plan restrictions block those protections
