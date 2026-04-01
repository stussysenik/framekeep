import test from "node:test";
import assert from "node:assert/strict";

import {
  buildBenchmarkInputExport,
  buildThreeBenchmarkCaptureExports,
  createThreeBenchmarkCaptureController,
  createThreeBenchmarkSession
} from "./three.js";

test("three entrypoint re-exports the adapter and capture bridge surface", () => {
  assert.equal(typeof createThreeBenchmarkSession, "function");
  assert.equal(typeof createThreeBenchmarkCaptureController, "function");
  assert.equal(typeof buildBenchmarkInputExport, "function");
  assert.equal(typeof buildThreeBenchmarkCaptureExports, "function");
});
