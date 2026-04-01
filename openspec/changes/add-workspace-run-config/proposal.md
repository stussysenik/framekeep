## Why

Framekeep can now batch-run a directory of benchmark inputs, but the operator still has to remember a long CLI string. That keeps the product in “command expert” mode instead of “checked workspace tool” mode.

## What Changes

- Add a checked workspace config format for the batch/publish workflow
- Add a `framekeep workspace-run` command that loads the config and reuses the batch-run path
- Add a root `framekeep.workspace.json` for this repo so the workspace command is immediately usable
- Add a root `ROADMAP.md` that summarizes progress and near-term milestones in product language

## Impact

- Reduces routine CLI friction for local use and design-partner onboarding
- Makes the repo feel like a real tool rather than a collection of example commands
- Keeps the workflow file-based and spec-driven
