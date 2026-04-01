## Why

Framekeep needs a real research layer without forcing research concerns into the shipping browser/runtime path. Common Lisp is a good fit for exploratory artifact analysis, threshold experiments, and symbolic diagnosis, but it should plug into Framekeep through a stable artifact boundary instead of replacing the TypeScript product surface.

## What Changes

- Add a first-class Common Lisp research layer for Framekeep artifact analysis
- Add a research export path that preserves JSON as the canonical product artifact while emitting a Lisp-readable dataset
- Add research summaries that remain tied to the originating benchmark artifact and proof result

## Impact

- Makes Common Lisp an explicit project surface instead of an afterthought
- Keeps the shipping adapter and review path TypeScript-first
- Creates a disciplined bridge between artifact capture and deeper research tooling
