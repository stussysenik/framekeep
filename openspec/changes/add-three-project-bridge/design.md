## Context

The current adapter proves that a `three.js` scene can be observed, but the export path is still demo-local. The live demo hand-builds download files, and external projects are left to reverse-engineer how to turn a capture into something the CLI can consume. The next narrow step is not a bigger runtime. It is a stable bridge from browser capture to operator-ready files.

## Goals / Non-Goals

**Goals:**

- export a canonical benchmark input JSON file from a live capture
- add a thin controller for fixed-length benchmark routes
- keep exported files directly usable by the existing CLI and workspace flows
- reuse shared export helpers for artifact and research downloads
- keep the adapter surface importable from `framekeep/three`

**Non-Goals:**

- adding a hosted upload service
- auto-instrumenting arbitrary render loops
- replacing the lower-level benchmark session API
- changing the CLI workflow model

## Decisions

### Decision 1: Treat the benchmark input file as the primary bridge artifact

**Choice**: Add a canonical serialized benchmark input document for browser-captured runs.

**Rationale**: The CLI and workspace workflow already understand benchmark inputs. Exporting that file from a live app closes the loop with the least new machinery.

### Decision 2: Share file-building logic instead of sharing DOM code

**Choice**: Add typed file-descriptor helpers that return `{ fileName, mimeType, contents }`.

**Rationale**: That keeps the library portable and testable. Apps can decide whether they download, upload, or store those files.

### Decision 3: Keep the route controller thin

**Choice**: Add a fixed-length capture controller that wraps the existing session API instead of replacing it.

**Rationale**: External apps need less boilerplate around route capture, but the controller should stay subordinate to the session model so advanced integrations are not boxed in.

### Decision 4: Keep `framekeep/three` as the adoption entrypoint

**Choice**: Expose the new bridge helpers from `framekeep/three` alongside the adapter session APIs.

**Rationale**: Existing adoption docs already point external `three.js` users there, so the new bridge should not require a second discovery step.

## Risks / Trade-offs

- Export helpers can drift from the CLI expectations if their schemas change casually. Mitigation: cover the serialized input file with tests that round-trip through the existing CLI.
- A file descriptor API is less magical than a one-call browser download helper. Mitigation: keep the demo and docs explicit so integration remains understandable and portable.
