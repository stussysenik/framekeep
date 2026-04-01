## Why

Framekeep can now generate shareable review bundles and the review app can open same-origin URLs, but operators still have to assemble a publish directory and link by hand. That leaves the CI and static-hosting path one step short of daily use.

## What Changes

- Add a stable review publish layout emitted from `framekeep run`
- Write the canonical artifact plus derived review outputs into one publish directory
- Emit a machine-readable publish manifest and a review URL text file for same-origin review links
- Keep the canonical artifact primary and treat the publish directory as a derivative handoff

## Impact

- Makes CI artifact publication and static-hosted review links routine
- Reuses the existing artifact, report, research, and review-bundle formats
- Keeps the product focused on operator workflow instead of adding a backend service
