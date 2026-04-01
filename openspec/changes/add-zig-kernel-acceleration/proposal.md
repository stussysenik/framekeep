## Why

Framekeep should eventually be able to accelerate a few true hotspots, but only after the benchmark lab identifies them clearly. This change formalizes how optional Zig/Wasm kernels enter the system without hijacking the product.

## What Changes

- Add benchmark-gated rules for optional Zig/Wasm acceleration modules
- Define fallback requirements and observability requirements for each kernel
- Define the first candidate hotspot classes as measured opportunities rather than architectural commitments

## Impact

- Gives the project a disciplined path for low-level performance work
- Prevents kernel enthusiasm from outrunning user-serving evidence
- Keeps Framekeep honest about where low-level leverage actually exists
