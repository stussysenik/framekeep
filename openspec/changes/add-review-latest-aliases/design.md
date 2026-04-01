## Context

Framekeep already publishes stable per-run review directories and can build a static index across them. The remaining friction is link stability: operators still need to know the latest run-specific directory for a given scene.

## Goals / Non-Goals

**Goals:**

- generate stable latest aliases from already published review directories
- keep alias URLs compatible with the current review app and publish manifest format
- let batch and workspace workflows refresh those aliases automatically through the existing publish-index step
- avoid duplicate entries in the static publish catalog

**Non-Goals:**

- replacing the per-run published directory model
- adding redirect services or backend state
- introducing arbitrary alias naming beyond the initial `latest/<scene-id>` path

## Decisions

### Decision 1: Generate aliases during the publish-index workflow

**Choice**: Attach latest-alias generation directly to `publish-index` instead of the single-run publish step.

**Rationale**: The publish-index step already scans the full published root and can deterministically choose the newest run for each scene. Batch and workspace workflows already call it automatically.

### Decision 2: Copy the review-ready files into alias directories

**Choice**: Materialize `artifact.json`, `review-bundle.json`, `report.md`, `research.sexp`, `review-manifest.json`, and `review-url.txt` under `latest/<scene-id>/`.

**Rationale**: That keeps the alias directory directly usable by static hosting and the review app without depending on the original run path in the browser.

### Decision 3: Exclude aliases from catalog discovery

**Choice**: Treat `latest/` as a generated convenience layer and skip it when building the main publish index.

**Rationale**: The catalog should stay focused on the real per-run history instead of duplicating alias entries.

## Risks / Trade-offs

- Alias generation assumes published manifests carry enough URL shape to derive the root base path. Mitigation: derive the alias base path from existing manifest URLs and file layout, and fail clearly when the mapping is inconsistent.
- Copying files means slightly more disk usage. Mitigation: the alias layer is optional and limited to one latest directory per scene.
