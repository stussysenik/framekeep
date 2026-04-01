# Roadmap

This is the product-facing roadmap for Framekeep. The detailed spec sequencing still lives in `openspec/roadmap.md`; this file is the faster read.

## Current State

Framekeep already has the first meaningful alpha:

- single benchmark runs with proof and inspection
- accepted-baseline comparison
- review bundle export
- review app URL loading
- published review directories
- static review index and catalog
- batch benchmark runs
- checked workspace execution

That means the repo is no longer just a spec seed. It can already take benchmark input files, generate artifacts, publish review outputs, and browse them in one workflow.

## Next Product Threshold

The next meaningful threshold is moving from fixture-driven inputs toward live project use.

Near-term priorities:

1. External project bridge
- make it easy for an existing `three.js` app to emit benchmark inputs or artifacts directly
- reduce hand-authored JSON in the normal workflow

2. Stable workspace aliases
- add predictable `latest/` or named publish aliases
- make CI and shared review links stable across runs

3. Design-partner hardening
- validate the workflow on real scenes and repeated daily use
- tighten failure messages, defaults, and review ergonomics from that pressure

## Later Decisions

These stay later on purpose:

- Zig/Wasm acceleration
- broader runtime ownership
- any “replacement engine” claim

Those only happen if benchmark evidence and design-partner pull justify them.

## Rule Of Thumb

The wedge stays the same:

- adapters before replacement
- proof before performance theater
- operator workflow before engine ideology
