## ADDED Requirements

### Requirement: The static published catalog must use the Framekeep operator language
The system SHALL render the published review catalog with the same design language used by the browser operator surfaces.

#### Scenario: Open the generated catalog
- **WHEN** an operator opens the `publish-index` HTML output
- **THEN** the surface SHALL use the Framekeep browser-shell tone, typography, spacing, and accent rules
- **AND** it SHALL present latest-scene links before full run history

### Requirement: The published catalog must foreground stable review entry points
The system SHALL make stable latest-scene review links easy to identify and open from the generated catalog.

#### Scenario: Browse the catalog for the current scene state
- **WHEN** an operator needs the newest stable review URL for a scene
- **THEN** the catalog SHALL expose a clear latest-scene review action
- **AND** it SHALL keep supporting links to the latest artifact and derived outputs
