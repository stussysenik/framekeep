import { readdir } from "node:fs/promises";
import { join, relative } from "node:path";

import type { BatchDiscoveredInput } from "./batch.js";

export async function discoverBatchBenchmarkInputs(
  rootDirectory: string
): Promise<BatchDiscoveredInput[]> {
  const discovered = await discoverRecursively(rootDirectory, rootDirectory);
  return discovered.sort((left, right) => left.relativeInputPath.localeCompare(right.relativeInputPath));
}

async function discoverRecursively(
  rootDirectory: string,
  currentDirectory: string
): Promise<BatchDiscoveredInput[]> {
  const entries = await readdir(currentDirectory, { withFileTypes: true });
  const discovered: BatchDiscoveredInput[] = [];

  for (const entry of entries) {
    const absolutePath = join(currentDirectory, entry.name);

    if (entry.isDirectory()) {
      discovered.push(...(await discoverRecursively(rootDirectory, absolutePath)));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith(".input.json")) {
      discovered.push({
        absoluteInputPath: absolutePath,
        relativeInputPath: relative(rootDirectory, absolutePath).replaceAll("\\", "/")
      });
    }
  }

  return discovered;
}
