## Context

The current review publishing workflow produces one self-contained directory per run. That is good for a single handoff, but it does not help when operators or design partners need to browse many published runs at once.

## Goals / Non-Goals

**Goals:**

- scan published review directories from one root
- emit a machine-readable index that static hosting or tooling can consume
- emit a lightweight HTML index page with direct review links
- keep the workflow file-based and same-origin

**Non-Goals:**

- adding a database or backend service
- replacing the review app
- mutating the published review directories themselves

## Decisions

### Decision 1: Use a dedicated `publish-index` command

**Choice**: Add a separate CLI command that scans published directories and writes index outputs.

**Rationale**: Index generation is a publication step over many directories, not part of one benchmark capture.

### Decision 2: Build the index from published manifests and artifacts

**Choice**: Read `review-manifest.json` plus the local published `artifact.json` to build each entry.

**Rationale**: The manifest already contains URLs, while the artifact adds scene names, proof status, and headline metrics for browsing.

### Decision 3: Emit both JSON and HTML

**Choice**: Write a JSON index and a simple HTML page from the same command.

**Rationale**: JSON keeps the workflow machine-readable, while HTML makes static hosting immediately useful without another app layer.

## Risks / Trade-offs

- The index can become stale if new publish directories are added later. Mitigation: keep generation cheap and explicit so CI can rerun it.
- HTML rendering is intentionally minimal. Mitigation: keep the JSON index canonical and treat the HTML page as a convenience surface.
