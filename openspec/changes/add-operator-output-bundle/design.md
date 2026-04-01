## Context

Framekeep already has the artifact, report, and research-export surfaces, but they are split across separate commands. That is acceptable for development, but it adds unnecessary operator friction when the same benchmark run should drive all derived outputs.

## Goals / Non-Goals

**Goals:**

- let one benchmark run emit the canonical artifact plus requested derived outputs
- keep derived outputs tied to the same artifact identity
- avoid adding a new artifact format or a second capture path

**Non-Goals:**

- replacing the standalone `report-markdown` or `export-research` commands
- changing the canonical JSON artifact format
- adding a larger workflow engine around benchmark execution

## Decisions

### Decision 1: Keep the canonical artifact primary

**Choice**: `run` continues to write the JSON benchmark artifact first, then writes any requested derived outputs from that artifact.

**Rationale**: JSON remains the source of truth for proof, review, and CI.

### Decision 2: Bundle outputs through explicit flags

**Choice**: `run` will accept explicit output-path flags for the markdown report and the Lisp-readable research export.

**Rationale**: Explicit paths are easy to automate in CI and avoid hidden file-generation behavior.

## Risks / Trade-offs

- More CLI flags can increase surface area. Mitigation: keep the flags narrow and output-only.
- Derived output generation could fail after the artifact is already written. Mitigation: treat that as a command failure and report the written paths explicitly.
