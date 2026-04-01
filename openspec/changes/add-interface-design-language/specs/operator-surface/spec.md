## ADDED Requirements

### Requirement: Browser operator surfaces must share a coherent design language
The system SHALL present the browser demo and review surfaces with a consistent interface language rather than disconnected prototype styling.

#### Scenario: Move between demo and review apps
- **WHEN** an operator moves from the benchmark demo to the review surface
- **THEN** the typography, color system, and interaction tone SHALL feel like one product family
- **AND** the shell SHALL emphasize operator tasks over decorative styling

### Requirement: The review surface must foreground proof and inspection hierarchy
The system SHALL present proof state, loading state, and inspection context in a visually clear order.

#### Scenario: Inspect a loaded artifact
- **WHEN** an operator loads an artifact into the review app
- **THEN** the interface SHALL make proof state and artifact identity easy to scan first
- **AND** the pass, resource, and findings surfaces SHALL remain legible without decorative clutter
