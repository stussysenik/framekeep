## Why

Framekeep can run one benchmark input at a time and can publish one review directory at a time, but a user still has to drive each run manually. That is the main reason the product still feels like “prompt Codex” instead of “use the tool.”

## What Changes

- Add a batch benchmark command that scans a directory for benchmark input files
- Reuse the existing `run` workflow for each input so artifacts, proof, and publish outputs stay consistent
- Optionally refresh the published review index after a batch run
- Preserve per-input output directories and summaries so failures are still explainable

## Impact

- Moves Framekeep closer to a real daily operator workflow
- Makes a folder of benchmark inputs a first-class unit of work
- Reuses the existing artifact, publish, and review surfaces instead of inventing a new runtime
