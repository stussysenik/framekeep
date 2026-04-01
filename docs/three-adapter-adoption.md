# Three Adapter Adoption

## Goal

Adopt Framekeep in an existing `three.js` project without rewriting the scene graph.

## Minimal Integration

1. Tag the scene or benchmark route.
2. Create a Framekeep benchmark session.
3. Record frame-stage timings during the route you care about.
4. Build an artifact and either store it directly or accept it into the baseline manifest.

## Example

```ts
import {
  createThreeBenchmarkSession,
  tagThreeSceneBenchmark
} from "framekeep/three";

tagThreeSceneBenchmark(scene, "cad-campus-review");

const session = createThreeBenchmarkSession({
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
  }
});

function captureFrame(index: number, phase: "cold" | "warm") {
  session.beginFrame(index, phase);
  session.recordStage("update", updateMs, 2.4);
  session.recordStage("cull", cullMs, 2.8);
  session.recordStage("render", renderMs, 12.2);
  session.recordStage("gpu-submit", submitMs, 1.5);
  session.commitFrame();
}

const artifact = session.buildArtifact(acceptedBaselineArtifact);
```

## Local Workflow

1. Capture a baseline artifact from a stable route.
2. Accept it into the manifest.
3. Run later captures against the manifest.
4. Use the one-command daily path when you want the artifact, markdown report, and research export from the same run.
5. Use a review bundle when you want the artifact, report, and review context to travel together as one CI-friendly handoff.
6. Fall back to standalone report or research commands only when you need to regenerate derived outputs.

```bash
npm run example:baseline
npm run example:accept-baseline
npm run example:manifest-run
npm run example:daily-run
npm run example:review-bundle
npm run example:report
npm run example:research
npm run research:summary
```

Review bundles are the preferred shareable format when you want one file that captures the canonical artifact plus the derived operator outputs. That makes them easier to attach to CI artifacts, hand to a teammate, or archive alongside a bug report without losing the proof context.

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
