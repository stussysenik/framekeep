import { readFile } from "node:fs/promises";

import {
  isBenchmarkCorpusManifest,
  validateBenchmarkCorpusManifest,
  type BenchmarkCorpusManifest
} from "./corpus.js";

// Keep filesystem access out of the browser bundle while preserving a simple
// Node-side helper for loading the checked-in corpus manifest.
export async function loadBenchmarkCorpusManifest(
  filePath: string
): Promise<BenchmarkCorpusManifest> {
  const raw = await readFile(filePath, "utf8");
  const parsed = JSON.parse(raw) as unknown;

  if (!isBenchmarkCorpusManifest(parsed)) {
    throw new Error(`Invalid benchmark corpus manifest at ${filePath}.`);
  }

  validateBenchmarkCorpusManifest(parsed);
  return parsed;
}
