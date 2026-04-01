## Why

Framekeep can now publish one review-ready directory, but teams still need to browse multiple published runs without manually opening each review URL. That makes the static-hosting and CI story harder to use day to day.

## What Changes

- Add a static publish-index workflow for published review directories
- Let the CLI scan published review manifests and produce a machine-readable index
- Emit a lightweight HTML index page with direct review links for each published run

## Impact

- Makes published review directories easier to browse in CI or static hosting
- Reuses the existing `review-manifest.json` layout instead of inventing a new publish format
- Keeps review browsing file-based and same-origin
