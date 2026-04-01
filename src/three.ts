export { buildBenchmarkArtifact, isBenchmarkArtifact } from "./domain/artifact.js";
export {
  buildBenchmarkArtifactExport,
  buildBenchmarkInputExport,
  buildResearchExport,
  serializeBenchmarkArtifact,
  serializeBenchmarkRunInput,
  toBenchmarkRunInputDocument
} from "./domain/exports.js";
export { buildArtifactId } from "./domain/proof.js";
export {
  buildResearchDataset,
  serializeArtifactForResearch,
  serializeResearchDatasetAsSExpression
} from "./domain/research.js";
export {
  buildThreeBenchmarkCaptureExports,
  createThreeBenchmarkCaptureController,
  createThreeBenchmarkSession,
  readThreeSceneBenchmarkTag,
  tagThreeSceneBenchmark
} from "./adapter/three.js";
export type {
  CompletedThreeBenchmarkCapture,
  ThreeBenchmarkCaptureController,
  ThreeBenchmarkCaptureControllerOptions,
  ThreeBenchmarkCaptureExports,
  ThreeBenchmarkCaptureFile,
  ThreeBenchmarkCaptureStartOptions,
  ThreeBenchmarkSession,
  ThreeBenchmarkSessionOptions,
  ThreeRendererInfoLike,
  ThreeRendererLike
} from "./adapter/three.js";
export type { BenchmarkRunInputDocument, FramekeepTextExport } from "./domain/exports.js";
export type {
  BenchmarkArtifact,
  BenchmarkRunInput,
  BenchmarkThresholds,
  FrameSample,
  PassRecord,
  ResourceRecord
} from "./domain/types.js";
