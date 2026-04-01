## Context

The current workflow can generate all the useful outputs from one run, but those outputs are still separate files. A serious operator path needs something more portable than "keep these three or four files together and load them manually."

## Goals / Non-Goals

**Goals:**

- create a single JSON review bundle that can be moved or uploaded as one file
- preserve the benchmark artifact as the canonical source record
- let the review app load the bundle directly
- keep the bundle tied to one captured run and its optional accepted baseline comparison

**Non-Goals:**

- replacing the standalone artifact, report, or research export files
- creating a hosted artifact service
- embedding the full review app into an exported HTML file

## Decisions

### Decision 1: The bundle is derivative, not canonical

**Choice**: The review bundle embeds the canonical artifact and any derived review payloads, but it does not replace the artifact JSON.

**Rationale**: Proof and CI should still reason about the benchmark artifact directly.

### Decision 2: The bundle is self-contained

**Choice**: The bundle stores the primary artifact, optional comparison artifact, Markdown report, and research export inline in one JSON file.

**Rationale**: This keeps the file portable across CI downloads, bug reports, and design-partner sharing.

### Decision 3: Review app support stays narrow

**Choice**: The review app accepts either a benchmark artifact or a review bundle file through the existing file inputs.

**Rationale**: This adds leverage without requiring a new hosting or routing layer.

## Risks / Trade-offs

- The bundle duplicates artifact data. Mitigation: keep it derivative and optional.
- Inline derived payloads make the bundle larger. Mitigation: scope it to operator review, not hot-path runtime usage.
- The review app will now accept two file shapes. Mitigation: make the schema explicit and validate before rendering.
