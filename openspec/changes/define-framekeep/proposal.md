## Why

Serious browser-based 3D teams already have ways to render scenes, but they still lack a strong operating layer for replay, proof, and runtime inspection. The wedge is not "replace three.js." The wedge is "help teams understand and stabilize hard scenes without forcing rewrites."

## What Changes

- Define Framekeep as a performance, replay, and proof lab for serious web 3D
- Add a `three.js`-first scene adapter strategy instead of a replacement-engine strategy
- Add benchmark and inspection capabilities centered on heavy-scene performance evidence
- Add replay and numerical proof as first-class product behavior
- Add an optional kernel-acceleration capability for benchmark-proven Zig/Wasm modules
- **BREAKING** Reject the "full engine rewrite first" direction for v1

## Capabilities

### New Capabilities

- `performance-lab`: benchmark capture, scene comparison, and CI-facing regression outputs
- `scene-adapter`: compatibility layer for existing scene stacks, starting with `three.js`
- `replay-proof`: replay traces, numerical proof, and accepted baseline comparison
- `kernel-acceleration`: optional hotspot kernels behind benchmark gates

### Modified Capabilities

- None. This is a greenfield OpenSpec project.

## Impact

- Establishes the founding project context and product wedge
- Narrows the initial market to serious browser 3D teams with expensive runtime failures
- Commits the project to compatibility, replay, and proof before lower-level runtime ambition
- Creates the first milestone path for adapter lab, numerical proof, inspection, and optional acceleration
