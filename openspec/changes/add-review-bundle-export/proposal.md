## Why

Framekeep can already emit the canonical artifact, a Markdown report, and a Lisp-readable research export. That is enough for local development, but it is still awkward for CI or design-partner sharing because operators have to move several files together and the review app only opens raw artifacts.

## What Changes

- Add a self-contained review bundle JSON format for daily review and CI sharing
- Allow `framekeep run` to emit that bundle from the same captured run
- Include the resolved baseline artifact in the bundle when a run compared against one
- Let the review app open either a raw artifact or a review bundle file

## Impact

- Makes a benchmark run easier to hand to another engineer or attach to CI artifacts
- Keeps the canonical benchmark artifact unchanged and primary
- Connects capture, proof, inspection, and review into one portable operator path
