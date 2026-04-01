## Context

The current batch operator path works, but users still need to carry several flags for inputs, artifacts, publishing, and review-index refresh. A meaningful local product should let one checked config define that workspace behavior.

## Goals / Non-Goals

**Goals:**

- define a stable workspace config for the batch operator flow
- add a top-level CLI command that reads that config
- keep the config narrow and tied to existing batch/publish semantics
- make this repo itself runnable through one checked command

**Non-Goals:**

- adding environment-variable templating
- creating a broad project plugin system
- replacing the existing explicit CLI flags

## Decisions

### Decision 1: Add a dedicated `workspace-run` command

**Choice**: Add `framekeep workspace-run [--config <path>]` rather than bolting config loading onto `batch-run`.

**Rationale**: This gives users a clear “work in the tool” entry point while preserving the lower-level batch command.

### Decision 2: Keep the config schema small

**Choice**: Store only the paths and toggles already supported by `batch-run`.

**Rationale**: The config should remove repetition, not invent a second workflow model.

### Decision 3: Check in a real workspace config for this repo

**Choice**: Add `framekeep.workspace.json` at the repo root.

**Rationale**: That makes the command demonstrably useful right away and provides a concrete template for later users.

## Risks / Trade-offs

- The workspace config can drift from the CLI if it grows casually. Mitigation: validate it strictly and keep it mapped to the existing batch-run arguments.
- A checked workspace config may not fit every future repo layout. Mitigation: support `--config` to point elsewhere.
