import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  getFirstDemonstration,
  getPrimaryCorpusCategories,
  isBenchmarkCorpusManifest,
  listCorpusNarratives,
  summarizeBenchmarkCorpus,
  validateBenchmarkCorpusManifest
} from "./corpus.js";
import { loadBenchmarkCorpusManifest } from "./corpus.node.js";

test("loadBenchmarkCorpusManifest loads and validates the checked-in corpus", async () => {
  const manifest = await loadBenchmarkCorpusManifest("corpus/benchmark-corpus.json");

  assert.equal(manifest.schemaVersion, "framekeep.corpus.v1");
  assert.equal(manifest.corpusName, "Framekeep Benchmark Corpus");
  assert.equal(getPrimaryCorpusCategories(manifest).length >= 1, true);
  assert.equal(getFirstDemonstration(manifest).status, "accepted");
});

test("summarizeBenchmarkCorpus exposes the first demonstration and target roles", async () => {
  const manifest = await loadBenchmarkCorpusManifest("corpus/benchmark-corpus.json");
  const summary = summarizeBenchmarkCorpus(manifest);

  assert.deepEqual(summary.targetRoles, [
    "graphics engineer",
    "technical artist",
    "platform engineer"
  ]);
  assert.equal(summary.firstDemonstration.sceneId, "campus-bim-review");
  assert.equal(summary.reportExpectations.includes("pass-graph-inspection"), true);
});

test("listCorpusNarratives returns the user-facing scene narratives", async () => {
  const manifest = await loadBenchmarkCorpusManifest("corpus/benchmark-corpus.json");
  const narratives = listCorpusNarratives(manifest);

  assert.equal(narratives.some((narrative) => narrative.includes("campus")), true);
  assert.equal(narratives.some((narrative) => narrative.includes("operations")), true);
});

test("validateBenchmarkCorpusManifest rejects empty corpora", () => {
  assert.throws(
    () =>
      validateBenchmarkCorpusManifest({
        schemaVersion: "framekeep.corpus.v1",
        corpusName: "Empty",
        purpose: "invalid",
        sceneCategories: [],
        targetUsers: [],
        firstDemonstration: {
          sceneId: "demo",
          artifactId: "artifact",
          routeName: "route",
          status: "planned",
          userWorkflow: "workflow",
          successCriteria: ["one"],
          reportContents: ["one"]
        },
        reportExpectations: ["ci-gateability"],
        notes: []
      }),
    /at least one scene category/
  );
});

test("isBenchmarkCorpusManifest recognizes the manifest shape", async () => {
  const manifest = await loadBenchmarkCorpusManifest("corpus/benchmark-corpus.json");
  assert.equal(isBenchmarkCorpusManifest(manifest), true);
});

test("loadBenchmarkCorpusManifest reads arbitrary corpus files", async () => {
  const directory = await mkdtemp(join(tmpdir(), "framekeep-corpus-"));
  const filePath = join(directory, "corpus.json");
  const manifestText = JSON.stringify(
    {
      schemaVersion: "framekeep.corpus.v1",
      corpusName: "Local Corpus",
      purpose: "testing",
      sceneCategories: [
        {
          id: "ops",
          name: "Operations Twin",
          priority: "primary",
          narrative: "Operators need stable route timing under load.",
          sceneClass: "operations-twin",
          benchmarkTag: "ops-twin-route",
          userOutcome: "Trust frame stability during review and incident response.",
          reportExpectations: ["p50-p95-p99-distribution", "ci-gateability"],
          notes: []
        }
      ],
      targetUsers: [
        {
          role: "platform engineer",
          painPoint: "Cannot explain performance regressions quickly.",
          whyFramekeepHelps: "It turns runs into proof artifacts."
        }
      ],
      firstDemonstration: {
        sceneId: "ops-twin-route",
        artifactId: "ops-twin@2026-04-01T12:00:00.000Z",
        routeName: "incident-review",
        status: "planned",
        userWorkflow: "capture -> baseline -> compare -> inspect",
        successCriteria: ["proof passes"],
        reportContents: ["summary"]
      },
      reportExpectations: ["ci-gateability"],
      notes: []
    },
    null,
    2
  );

  await writeFile(filePath, `${manifestText}\n`, "utf8");
  const manifest = await loadBenchmarkCorpusManifest(filePath);

  assert.equal(manifest.corpusName, "Local Corpus");
  assert.equal(manifest.sceneCategories[0]?.benchmarkTag, "ops-twin-route");
});
