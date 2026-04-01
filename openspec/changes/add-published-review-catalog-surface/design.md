## Context

The current publish-index path already solves the data problem:

- it scans published review manifests
- it sorts entries newest-first
- it refreshes stable `latest/<scene-id>/` aliases

But it still leaves the operator with a weak surface. The generated HTML is a single generic table with inline serif styling and no explicit stable latest-scene links.

This is the wrong place to widen scope with a framework. The publish-index output should stay static and zero-backend, but it should speak the same design language as the demo and review apps.

## Goals / Non-Goals

**Goals:**

- make the published catalog feel like a Framekeep operator surface
- expose stable latest review links per scene
- preserve the existing per-run history table
- keep the output fully static and portable

**Non-Goals:**

- introducing a backend or database
- replacing the publish-index JSON format wholesale
- adding client-side filtering or JavaScript to the catalog
- changing the review bundle or artifact formats

## Decisions

### Decision 1: Add a derived latest-scene layer to the JSON index

**Choice**: Extend the published review index with a `latestScenes` collection and a `sceneCount`.

**Rationale**: The newest run for each scene is already derivable from the manifests. Making it explicit in the JSON lets both the HTML catalog and external tooling consume the stable latest-scene surface.

### Decision 2: Reuse the existing latest alias convention

**Choice**: Derive stable latest-scene links from the existing `latest/<scene-id>/` alias layout.

**Rationale**: This keeps the catalog aligned with the current publish-index alias workflow instead of inventing a second "latest" convention.

### Decision 3: Render the catalog as two layers

**Choice**: Split the HTML output into:

- a latest-scene section for stable entry points
- a run-history section for full published history

**Rationale**: Operators usually want one stable link first and detailed run history second. Both matter, but they should not compete for the same level of attention.

### Decision 4: Apply the existing operator design language

**Choice**: Use the current Framekeep shell tone for the catalog: warm light background, steel structural accents, vermilion signal accents, sans + mono typography, lower radii, and line-driven grouping.

**Rationale**: The design language should cover all user-facing browser/operator surfaces, not just the interactive apps.
