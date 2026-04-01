## ADDED Requirements

### Requirement: Low-level kernels must remain optional
The system SHALL treat low-level acceleration modules as optional enhancements rather than mandatory runtime dependencies.

#### Scenario: Kernel disabled
- **WHEN** an operator runs a benchmark without an optional kernel enabled
- **THEN** the system SHALL still function through the non-kernel path
- **AND** benchmark and proof flows SHALL remain available

### Requirement: Low-level kernels require benchmark justification
The system SHALL not add a kernel unless it is tied to a measured hotspot and a user-relevant benchmark win.

#### Scenario: Propose a new kernel
- **WHEN** a new acceleration kernel is proposed
- **THEN** the proposal SHALL identify the hotspot, the expected metric improvement, and the affected benchmark scenes
- **AND** the kernel SHALL not be accepted on aesthetic preference alone
