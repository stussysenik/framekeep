## Context

Framekeep now has both review bundles and URL-based review loading. The remaining gap is operational: a CI job or design-partner handoff still needs a predictable directory layout and a generated review URL instead of ad hoc file naming.

## Goals / Non-Goals

**Goals:**

- publish one stable directory from the same `run` invocation
- keep the canonical artifact alongside the derived review outputs
- generate a machine-readable manifest and a review URL text file
- keep the output compatible with same-origin static hosting

**Non-Goals:**

- adding a backend service or upload API
- inventing a new canonical artifact format
- duplicating arbitrary comparison artifacts beyond the review bundle

## Decisions

### Decision 1: Extend the existing `run` command

**Choice**: Add review publishing flags to `framekeep run` rather than a new top-level command.

**Rationale**: Publishing is an operator output from the same capture, not a separate product surface.

### Decision 2: Publish a fixed directory layout

**Choice**: Use fixed filenames inside the publish directory: `artifact.json`, `review-bundle.json`, `report.md`, `research.sexp`, `review-manifest.json`, and `review-url.txt`.

**Rationale**: CI and static hosting are simpler when one directory can be uploaded as-is and inspected predictably.

### Decision 3: Require an explicit published base path

**Choice**: Require a same-origin `publishBasePath` when emitting the review URL and manifest.

**Rationale**: The CLI can know the local output directory, but it cannot safely guess the deployed site path.

## Risks / Trade-offs

- Publish URLs can still be wrong if CI serves the directory from a different path than requested. Mitigation: require the path to be explicit and surface it in the manifest.
- The publish directory duplicates the canonical artifact and derived outputs. Mitigation: keep filenames fixed and treat the directory as a deliberate handoff artifact.
