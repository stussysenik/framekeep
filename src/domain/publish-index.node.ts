import { readdir, readFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";

import { isPublishedReviewManifest, type PublishedReviewManifest } from "./publish.js";
import type { LoadedPublishedReviewManifest } from "./publish-index.js";

export async function loadPublishedReviewManifests(
  rootDirectory: string
): Promise<LoadedPublishedReviewManifest[]> {
  const manifestPaths = await findReviewManifestPaths(rootDirectory);

  const loadedManifests = await Promise.all(
    manifestPaths.map(async (manifestPath) => {
      const raw = await readFile(manifestPath, "utf8");
      const parsed = JSON.parse(raw) as unknown;

      if (!isPublishedReviewManifest(parsed)) {
        throw new Error(`Invalid published review manifest at ${manifestPath}.`);
      }

      return createLoadedPublishedReviewManifest(rootDirectory, manifestPath, parsed);
    })
  );

  return loadedManifests;
}

async function findReviewManifestPaths(rootDirectory: string): Promise<string[]> {
  const manifestPaths: string[] = [];
  const entries = await readdir(rootDirectory, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = join(rootDirectory, entry.name);
    if (entry.isDirectory()) {
      manifestPaths.push(...(await findReviewManifestPaths(entryPath)));
      continue;
    }

    if (entry.isFile() && entry.name === "review-manifest.json") {
      manifestPaths.push(entryPath);
    }
  }

  return manifestPaths;
}

function createLoadedPublishedReviewManifest(
  rootDirectory: string,
  manifestPath: string,
  manifest: PublishedReviewManifest
): LoadedPublishedReviewManifest {
  const relativeManifestPath = relative(rootDirectory, manifestPath);
  const publishedPath = dirname(relativeManifestPath);

  return {
    publishedPath: publishedPath === "." ? "" : publishedPath,
    manifestPath: relativeManifestPath,
    manifest
  };
}
