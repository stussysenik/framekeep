## Why

Framekeep's first user-serving wedge depends on being useful inside a scene stack people already trust. The fastest credible path is a `three.js` adapter that can export benchmark and replay artifacts without forcing a scene rewrite.

## What Changes

- Add the first concrete `three.js` adapter milestone
- Define the adapter SDK boundary, benchmark tagging flow, and artifact export shape
- Require the first adapter demo to operate on an existing heavy scene rather than a toy rewrite

## Impact

- Makes the `scene-adapter` capability concrete
- Creates the first product surface users can try in a real project
- Forces the project to prove compatibility rather than talk about it
