# Tech Stack

## Decision Summary

Framekeep is a TypeScript-first product with a Common Lisp research layer and a benchmark-gated Zig escape hatch.

That means:

- `TypeScript` ships the product
- `Common Lisp` explores and explains artifact families
- `Zig/Wasm` is optional and delayed until benchmarks justify it

## Official Runtime Support

### Shipping Path

- `Node 24`
- `npm`
- `TypeScript`
- `Vite`

Why:
- the first user-facing surfaces are a CLI, a browser adapter, and a browser review/demo path
- `three.js` integration and browser tooling are strongest in the TS ecosystem

### Opportunistic Compatibility

- `bun`: likely compatible for some local workflows, but not an official support target yet

### Deferred

- `deno`: not part of the first supported matrix

## Language Roles

### TypeScript

Use for:

- adapter SDKs
- CLI
- artifact schemas and serializers
- proof engine
- inspection logic
- browser demo and future review surfaces
- CI integration

Reason:
- the product begins inside the browser and the `three.js` ecosystem

### Common Lisp

Use for:

- research and exploratory analysis
- artifact-family mining
- threshold synthesis experiments
- bottleneck narratives
- symbolic or rule-based diagnosis

Reason:
- it is strong for exploratory systems work and lets the project keep a real research layer without compromising browser integration velocity

### Zig

Use for:

- optional hotspot kernels compiled to Wasm

Candidate areas:

- culling
- BVH work
- transform propagation
- geometry preprocessing

Rule:
- no kernel is accepted without measured benchmark wins and fallback observability

### Python

Use later for:

- one-off corpus prep
- plotting
- ad hoc statistical notebooks

Status:
- useful sidecar, but not a core architectural commitment today

## Libraries And Tools

### Core Product

- `three.js`
- `TypeScript`
- `node:test`
- `tsx`

### Browser App

- `Vite`
- browser-native canvas and DOM

### Common Lisp Research Layer

- `SBCL`
- local script loading first
- ASDF system metadata for editor/REPL integration

Note:
- the first Lisp wedge avoids a Quicklisp dependency so the layer stays easy to run on a fresh machine with SBCL installed

## Storage And Interfaces

### Canonical Artifact

- `JSON`

Reason:
- human-readable
- diffable
- easy to store in CI and repos
- easy to inspect from TS

### Research Export

- Lisp-readable S-expressions

Reason:
- gives the Common Lisp layer a zero-friction input format without forcing JSON parsing dependencies into the first wedge

## Testing And Verification

- `npm run check`: core TypeScript typecheck
- `npm test`: unit tests
- `npm run demo:typecheck`: demo typecheck
- `npm run demo:build`: browser demo build
- `openspec validate ... --strict --no-interactive`: spec validation

## Near-Term Stack Commitments

The near-term committed stack is:

- TypeScript core library and CLI
- Vite browser demo
- `three.js` first adapter
- JSON artifacts
- Common Lisp research scripts on exported S-expressions

The near-term non-commitments are:

- React
- databases
- backend services
- Deno support
- Zig kernels before benchmark pressure
