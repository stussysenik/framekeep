import test from "node:test";
import assert from "node:assert/strict";

import {
  isFramekeepWorkspaceConfig,
  validateFramekeepWorkspaceConfig
} from "./workspace.js";

test("isFramekeepWorkspaceConfig recognizes a valid workspace document", () => {
  assert.equal(
    isFramekeepWorkspaceConfig({
      schemaVersion: "framekeep.workspace.v1",
      inputRoot: "examples",
      artifactsDir: "artifacts/workspace",
      publishRoot: "artifacts/published/workspace",
      publishBasePath: "/artifacts/published/workspace",
      reviewAppPath: "/review/",
      rootLabel: "Workspace Reviews",
      includeCaptureSummary: true
    }),
    true
  );
});

test("validateFramekeepWorkspaceConfig rejects publish settings without a base path", () => {
  assert.throws(
    () =>
      validateFramekeepWorkspaceConfig({
        schemaVersion: "framekeep.workspace.v1",
        inputRoot: "examples",
        publishRoot: "artifacts/published/workspace"
      }),
    /publishRoot requires publishBasePath/
  );
});
