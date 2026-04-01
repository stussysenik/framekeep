## Why

Framekeep now has a real browser design language in the demo and review apps, but the static published review catalog still looks like a temporary HTML export. It also hides one of the most useful operator affordances we already generate: the stable `latest/<scene-id>/` review alias for each scene.

That leaves the catalog weaker than the rest of the workflow:

- it does not feel like part of the same product
- it does not foreground the stable review link operators actually want to share
- it presents history, but not a strong "latest scene state" layer

## What Changes

- Extend the published review index model with derived latest-scene entries
- Render the static catalog with the existing Framekeep design language
- Surface stable latest review links and latest artifact/report links per scene
- Keep full run history visible below the latest-scene layer

## Impact

- Makes the publish-index output a real operator surface instead of a utility dump
- Extends the design system to the remaining daily-use browser output
- Gives CI and shared static hosting a clearer entry point for "latest scene review"
