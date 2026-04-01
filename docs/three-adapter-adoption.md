# Three Adapter Adoption

## Goal

Adopt Framekeep in an existing `three.js` project without rewriting the scene graph.

## Minimal Integration

1. Tag the scene or benchmark route.
2. Create a Framekeep benchmark capture controller.
3. Record frame-stage timings during the route you care about.
4. Finalize one completed capture and export the files you need.

## Example

```ts
import {
  buildThreeBenchmarkCaptureExports,
  createThreeBenchmarkCaptureController,
  tagThreeSceneBenchmark
} from "framekeep/three";

tagThreeSceneBenchmark(scene, "cad-campus-review");

const capture = createThreeBenchmarkCaptureController({
  scene,
  camera,
  renderer,
  sceneId: "campus-bim-review",
  sceneName: "Campus BIM Review",
  benchmarkTag: "cad-campus-review",
  browser: navigator.userAgent,
  api: "webgl",
  thresholds: {
    absoluteMaxMs: {
      p95FrameMs: 20,
      p99FrameMs: 21
    },
    maxRegressionMs: {
      p95FrameMs: 1
    },
    requireChecksumMatch: true
  },
  captureFrameCount: 96,
  coldFrameCount: 16,
  frameMarkers: {
    0: "route-enter",
    95: "route-exit"
  },
  includeCaptureSummary: true
});

capture.startCapture({
  comparisonArtifact: acceptedBaselineArtifact
});

function captureFrame() {
  capture.beginFrame();
  capture.recordStage("update", updateMs, 2.4);
  capture.recordStage("cull", cullMs, 2.8);
  capture.recordStage("render", renderMs, 12.2);
  capture.recordStage("gpu-submit", submitMs, 1.5);

  if (capture.commitFrame()) {
    capture.recordPass({
      id: "main-opaque",
      label: "Main Opaque",
      stage: "render",
      averageMs: 11.4,
      peakMs: 12.1,
      resources: ["main-color"]
    });

    const completedCapture = capture.completeCapture();
    const exports = buildThreeBenchmarkCaptureExports(completedCapture);

    download(exports.input);
    download(exports.reviewBundle);
  }
}
```

`buildThreeBenchmarkCaptureExports` returns stable `{ fileName, mimeType, contents }` descriptors for the input, artifact, review bundle, markdown report, and research export. Your app can download them, upload them, or write them through the File System Access API.

If you need lower-level control, the original `createThreeBenchmarkSession` API still exists. The controller is the default bridge for fixed benchmark routes in existing apps.

## Bridge To The Operator Workflow

The canonical input export is the main bridge from a live `three.js` app into the existing CLI and workspace tooling, while the review bundle is the main bridge into the browser review app.

1. Capture a route in your app.
2. Export the generated `*.input.json` and `*.review-bundle.json` files from `buildThreeBenchmarkCaptureExports`.
3. Place that file under the directory your `framekeep.workspace.json` points at.
4. Run `npx tsx src/cli.ts workspace-run` or `npm run workspace:run`.

That keeps live browser capture and local review in the same file-based flow. The app produces a benchmark input file for operator reruns and a review bundle for direct inspection without introducing a separate backend.

## Local Workflow

1. Capture a baseline artifact from a stable route.
2. Accept it into the manifest.
3. Run later captures against the manifest.
4. Use the one-command daily path when you want the artifact, markdown report, and research export from the same run.
5. Use a review bundle when you want the artifact, report, and review context to travel together as one CI-friendly handoff.
6. Use the publish workflow when CI or static hosting should expose a review-ready directory and link file.
7. Build a publish index when one static root should expose multiple runs over time.
8. Use batch-run when a directory of benchmark inputs should flow through the same operator path.
9. Use workspace-run when that operator path should be captured as checked project config.
10. Fall back to standalone report or research commands only when you need to regenerate derived outputs.

```bash
npm run example:baseline
npm run example:accept-baseline
npm run example:manifest-run
npm run example:daily-run
npm run example:review-bundle
npm run example:publish-review
npm run example:publish-index
npm run example:batch-run
npm run workspace:run
npm run example:report
npm run example:research
npm run research:summary
```

Review bundles are the preferred shareable format when you want one file that captures the canonical artifact plus the derived operator outputs. That makes them easier to attach to CI artifacts, hand to a teammate, or archive alongside a bug report without losing the proof context.

The publish workflow is the preferred static-hosting or CI handoff when the review app and artifacts live on the same origin. It writes one stable directory with the canonical artifact, review bundle, markdown report, research export, machine-readable manifest, and review URL text file.

The publish-index workflow is the preferred follow-up when the same static root holds more than one published run. It scans the published review manifests, writes a machine-readable catalog, and emits a small HTML page for direct browsing.
It also refreshes stable `latest/<scene-id>/` review directories so a team can keep one predictable same-origin review URL for the newest run of each scene, and the generated catalog now surfaces those stable latest links directly.

The batch-run workflow is the preferred local or CI path when several benchmark inputs should be processed together. It reuses the same proof and publish surfaces, then refreshes the published index automatically.

The workspace-run workflow is the preferred “just use the repo” path once a project checks in a workspace config. It turns the batch operator path into one stable command.

If the review app is deployed on the same origin as the artifacts, you can open it with URL parameters instead of downloading files first:

```text
/review/?primary=/artifacts/cad-campus.review-bundle.json
/review/?primary=/artifacts/cad-campus.review-bundle.json&comparison=/artifacts/cad-campus.accepted.json
```

The query parameters accept either a raw benchmark artifact or a review bundle. That makes the review surface useful for static hosting, CI artifact links, and shared bug reports without changing the canonical artifact format.

If you publish from `framekeep run`, the generated `review-url.txt` can be surfaced directly by CI because it already points at the published review bundle:

```bash
npx tsx src/cli.ts run examples/cad-campus.current.input.json \
  --manifest baselines/manifest.json \
  --out artifacts/cad-campus.publish-run.json \
  --publish-dir artifacts/published/cad-campus-daily \
  --publish-base-path /artifacts/published/cad-campus-daily \
  --review-app-path /review/ \
  --include-capture-summary
```

After multiple runs are published under the same root, build the static catalog:

```bash
npx tsx src/cli.ts publish-index artifacts/published \
  --out artifacts/published/review-index.json \
  --html-out artifacts/published/index.html \
  --root-label "Framekeep Published Reviews"
```

For a directory of benchmark inputs, use the batch operator path:

```bash
npx tsx src/cli.ts batch-run examples \
  --artifacts-dir artifacts/batch \
  --publish-root artifacts/published/batch \
  --publish-base-path /artifacts/published/batch \
  --review-app-path /review/ \
  --root-label "Framekeep Batch Reviews" \
  --include-capture-summary
```

Once a project checks in `framekeep.workspace.json`, the shorter operator path is:

```bash
npx tsx src/cli.ts workspace-run
```

After `publish-index`, the newest review for a scene is also available at a stable same-origin path:

```text
/review/?primary=/artifacts/published/latest/campus-review/review-bundle.json
```

The generated `index.html` now surfaces that stable latest link in a dedicated latest-review section, so operators do not need to infer the alias path from docs or directory layout.

## CI Workflow

Use the accepted-baseline manifest in CI and rely on the Framekeep exit code:

```bash
npx tsx src/cli.ts run examples/cad-campus.current.input.json --manifest baselines/manifest.json --out artifacts/ci-run.json
```

Behavior:

- exit code `0`: all configured proof checks passed
- exit code `1`: a proof failure or baseline-resolution error occurred

## Current Boundaries

The current adapter layer is intentionally narrow:

- it observes a route
- it records stage timings and metadata
- it emits artifacts for proof and inspection

It does not:

- replace `three.js`
- own your scene graph
- abstract the renderer behind a new runtime API
