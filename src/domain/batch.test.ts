import test from "node:test";
import assert from "node:assert/strict";

import { buildBatchRunTargets } from "./batch.js";

test("buildBatchRunTargets preserves relative input structure for artifacts and publish outputs", () => {
  const targets = buildBatchRunTargets(
    [
      {
        absoluteInputPath: "/tmp/inputs/campus/cad.input.json",
        relativeInputPath: "campus/cad.input.json"
      },
      {
        absoluteInputPath: "/tmp/inputs/atrium.input.json",
        relativeInputPath: "atrium.input.json"
      }
    ],
    {
      artifactsRoot: "artifacts/batch",
      publishRoot: "artifacts/published",
      publishBasePath: "/artifacts/published"
    }
  );

  assert.deepEqual(targets, [
    {
      inputPath: "/tmp/inputs/campus/cad.input.json",
      relativeInputPath: "campus/cad.input.json",
      artifactOutputPath: "artifacts/batch/campus/cad.artifact.json",
      publishDirectoryPath: "artifacts/published/campus/cad",
      publishBasePath: "/artifacts/published/campus/cad"
    },
    {
      inputPath: "/tmp/inputs/atrium.input.json",
      relativeInputPath: "atrium.input.json",
      artifactOutputPath: "artifacts/batch/atrium.artifact.json",
      publishDirectoryPath: "artifacts/published/atrium",
      publishBasePath: "/artifacts/published/atrium"
    }
  ]);
});

test("buildBatchRunTargets can plan artifact outputs without publish settings", () => {
  const targets = buildBatchRunTargets(
    [
      {
        absoluteInputPath: "/tmp/inputs/campus.input.json",
        relativeInputPath: "campus.input.json"
      }
    ],
    {
      artifactsRoot: "artifacts/batch"
    }
  );

  assert.deepEqual(targets, [
    {
      inputPath: "/tmp/inputs/campus.input.json",
      relativeInputPath: "campus.input.json",
      artifactOutputPath: "artifacts/batch/campus.artifact.json"
    }
  ]);
});
