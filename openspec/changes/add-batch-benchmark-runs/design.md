## Context

The current CLI is useful, but it is still one-run-at-a-time. A meaningful product needs to accept a directory of benchmark inputs and turn that into artifacts and published review outputs without manual repetition.

## Goals / Non-Goals

**Goals:**

- scan a directory recursively for `*.input.json` benchmark inputs
- run the existing benchmark flow for each input
- write stable artifact paths under one artifacts root
- optionally publish per-input review directories and refresh the published index

**Non-Goals:**

- inventing a new corpus manifest format
- replacing the single-run CLI path
- adding remote execution or queueing

## Decisions

### Decision 1: Add a dedicated `batch-run` command

**Choice**: Add `framekeep batch-run <input-root>` as a separate command instead of overloading `run`.

**Rationale**: Batch execution is an operator workflow over many inputs, not a single-input variant.

### Decision 2: Reuse the existing `run` and `publish-index` flows

**Choice**: The batch command will build per-input arguments and invoke the existing run and index code paths.

**Rationale**: This keeps proof, publish outputs, and review behavior consistent.

### Decision 3: Preserve relative input structure in outputs

**Choice**: Output artifact paths and publish directories derive from each input path relative to the batch root.

**Rationale**: Users can organize inputs into folders without losing that structure in outputs.

## Risks / Trade-offs

- Batch runs can mix passing and failing proof results. Mitigation: keep per-input summaries and return a non-zero exit code when any run fails.
- Recursive scanning could pick up unrelated files. Mitigation: restrict matching to `*.input.json`.
