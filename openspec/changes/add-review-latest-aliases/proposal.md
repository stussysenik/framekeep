## Why

Published review directories are review-ready, but their URLs are still tied to run-specific paths. That makes CI links and team bookmarks fragile when operators want a stable "latest" review for each scene.

## What Changes

- Add a `publish-index` alias workflow that writes `latest/<scene-id>/` review directories for the newest published run of each scene
- Keep alias manifests and review URLs same-origin and review-ready
- Refresh those aliases as part of the existing batch and workspace operator path through the publish-index step
- Exclude generated aliases from the main publish catalog so the index does not duplicate entries

## Impact

- Gives operators one predictable latest-review URL per scene
- Improves CI and design-partner handoff without adding a backend
- Keeps the canonical per-run published directories intact
