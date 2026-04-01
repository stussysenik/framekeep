## ADDED Requirements

### Requirement: The first adapter must support existing three.js scenes
The system SHALL provide a first adapter path for `three.js` scenes that preserves the user's current scene graph and asset flow.

#### Scenario: Instrument an existing scene
- **WHEN** a team enables the first Framekeep adapter in an existing `three.js` project
- **THEN** the team SHALL be able to benchmark that scene without rebuilding it on a new Framekeep-native API

### Requirement: The adapter must support benchmark tagging
The adapter SHALL let operators declare which scene runs are benchmark-worthy.

#### Scenario: Tag a benchmark scene
- **WHEN** an operator marks a scene or route as part of the benchmark corpus
- **THEN** the adapter SHALL include that tag in the exported benchmark artifact
- **AND** downstream proof and comparison tools SHALL preserve it
