## ADDED Requirements

### Requirement: Optional kernels must publish benchmark evidence
The system SHALL require a kernel-backed run to publish its benchmark evidence alongside the non-kernel comparison.

#### Scenario: Review a kernel proposal
- **WHEN** a new kernel-backed path is proposed for acceptance
- **THEN** the system SHALL present comparable benchmark evidence for the kernel and non-kernel paths
- **AND** that evidence SHALL include user-relevant metrics rather than peak throughput alone

### Requirement: Optional kernels must preserve fallback behavior
The system SHALL preserve a stable fallback path for each optional kernel.

#### Scenario: Disable a kernel
- **WHEN** an operator disables an optional kernel
- **THEN** the benchmark, replay, and proof flows SHALL continue through the fallback path
- **AND** the comparison artifact SHALL make the kernel-on and kernel-off difference inspectable
