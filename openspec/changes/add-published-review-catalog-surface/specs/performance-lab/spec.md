## ADDED Requirements

### Requirement: Published review indexes must expose stable latest-scene links
The system SHALL derive a latest-scene layer for published review indexes so operators can consume one stable review entry point per scene.

#### Scenario: Build a published review index with repeated scene runs
- **WHEN** an operator runs `framekeep publish-index` against a root containing multiple published runs for the same scene
- **THEN** the generated index SHALL expose the newest run for that scene in a latest-scene collection
- **AND** that latest-scene collection SHALL include stable `latest/<scene-id>/` review links

### Requirement: Published review indexes must retain full run history
The system SHALL preserve the existing per-run history in the published index while adding the latest-scene layer.

#### Scenario: Inspect published runs after index generation
- **WHEN** an operator opens the generated JSON or HTML catalog
- **THEN** the full newest-to-oldest run history SHALL still be available
- **AND** the latest-scene layer SHALL not replace the underlying per-run entries
