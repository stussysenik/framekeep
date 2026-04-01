## Why

Framekeep can now generate a self-contained review bundle, but the review app still depends on manual file selection. That is fine locally, but it weakens the CI and design-partner handoff story because operators cannot link directly to a hosted artifact or review bundle.

## What Changes

- Add URL-parameter loading for the review app
- Let the review app fetch either a raw artifact JSON or a review-bundle JSON from a same-origin URL
- Support direct compare mode through primary and comparison URL parameters
- Keep local file loading available as the fallback path

## Impact

- Makes CI artifact browsing and design-partner review easier
- Preserves the existing review bundle and artifact formats
- Keeps the review surface narrow while making it more useful in real sharing workflows
