## Context

The current review surface can explain a run well once a file is loaded, but it still assumes the operator is sitting at a local machine with the file picker open. That is one step short of a practical CI and review workflow.

## Goals / Non-Goals

**Goals:**

- let the review app load from query parameters such as `?primary=` and `?comparison=`
- accept either raw artifact JSON or review-bundle JSON at those URLs
- keep file-input loading as a first-class fallback
- make compare mode possible without manual file selection

**Non-Goals:**

- adding a backend service
- bypassing browser CORS restrictions for arbitrary URLs
- replacing the existing file-input workflow

## Decisions

### Decision 1: Use narrow query parameters

**Choice**: Use `primary` and `comparison` query parameters that each point to a JSON document.

**Rationale**: One parameter shape works for both raw artifacts and review bundles and keeps the mental model simple.

### Decision 2: Keep same-origin assumptions explicit

**Choice**: The review app will fetch JSON URLs directly and surface fetch errors clearly rather than inventing a proxy.

**Rationale**: This is realistic for static hosting and CI artifact publication without creating a larger platform surface.

### Decision 3: Share parsing rules between local files and fetched documents

**Choice**: Use one typed loading path for "artifact or review bundle" regardless of whether the source came from a file or a URL.

**Rationale**: This keeps the review surface consistent and testable.

## Risks / Trade-offs

- Remote fetches can fail because of CORS or missing files. Mitigation: keep the error visible in the status bar and preserve file-input fallback.
- Query parameters can become stale. Mitigation: treat them as pointers only and show the loaded source clearly in the UI.
