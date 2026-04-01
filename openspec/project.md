# Project Context

## Purpose

Framekeep is a performance, replay, and proof lab for serious web 3D. The project starts by helping existing browser 3D stacks become more stable, measurable, and inspectable, with `three.js` as the first ecosystem bridge.

## Tech Stack

- **Adapter and operator surfaces:** TypeScript for SDKs, CLI, browser review tools, and CI integration
- **Optional acceleration kernels:** Zig compiled to Wasm only where benchmarks prove a durable win
- **Shader and GPU work:** WGSL and WebGPU for GPU-native stages and inspection-oriented demos
- **Benchmark and replay artifacts:** JSON and stable typed traces for portability and diffability
- **Verification:** numerical performance budgets, replay checksums, and structural resource-lifetime checks

## Project Conventions

### Code Style

- Keep artifacts human-readable and diffable
- Prefer explicit graphs and typed records over implicit runtime state
- Make proof outputs explain failures, not just pass or fail
- Treat instrumentation and inspection as product features

### Architecture Patterns

- Scene adapter -> capture -> replay artifact -> proof -> inspection -> optional acceleration
- Compatibility first, specialization second
- Numerical proof over intuition for performance claims
- Optional kernels behind benchmark gates, never ahead of them

### Testing Strategy

- Heavy-scene benchmark corpus with fixed acceptance thresholds
- Replay tests with checksum and divergence reporting
- Browser smoke tests for adapter integration
- Regression tests for pass timings, resource lifetimes, and kernel fallback behavior

## Domain Context

- The first target domain is professional browser 3D, not general consumer demos
- The initial users are graphics engineers, technical artists, and platform engineers
- The strongest near-term wedge is performance and replay tooling for existing scene stacks
- A stricter runtime substrate is a later option, not a founding requirement

## Important Constraints

- Do not require scene rewrites for the first product
- Do not claim engine replacement before design partners pull for it
- Do not add Zig/Wasm kernels without benchmark evidence
- Do not treat profiler-style visibility as sufficient; the product needs proof and replay semantics
- Do not confuse structural proof with real runtime validation; numerical obligations matter

## External Dependencies

- `three.js` as the first adapter ecosystem
- WebGPU where available, with graceful degradation where necessary
- Existing CI systems for proof gating
- Design-partner scenes and benchmark datasets for real acceptance pressure
