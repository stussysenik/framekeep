## Why

Framekeep can benchmark the in-repo demo and can process checked benchmark input files, but an external `three.js` project still has to invent its own export format and file naming. That keeps the bridge trapped inside the demo instead of letting a real app hand Framekeep operator-ready files.

## What Changes

- Add canonical benchmark input export helpers for live browser captures
- Add a thin capture controller for fixed benchmark routes on top of the existing `three.js` session API
- Add shared artifact and research export helpers so browser integrations stop duplicating ad hoc file-building logic
- Expose the bridge through the `framekeep/three` entrypoint and update the demo to use it
- Document how an external `three.js` app exports capture files into the existing batch and workspace workflows

## Impact

- Makes a live `three.js` app capable of producing `Framekeep` input files without manual shape translation
- Adds a higher-level browser capture path without replacing the lower-level session API
- Closes the gap between browser capture and the existing CLI, publish, and review paths
- Keeps the product file-based and adapter-first instead of inventing a backend service
