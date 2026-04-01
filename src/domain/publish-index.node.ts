import { copyFile, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";

import {
  buildPublishedAssetUrl,
  buildReviewUrl,
  isPublishedReviewManifest,
  type PublishedReviewManifest
} from "./publish.js";
import {
  PUBLISHED_REVIEW_LATEST_ALIAS_ROOT,
  type LoadedPublishedReviewManifest
} from "./publish-index.js";

export interface RefreshedPublishedReviewAlias {
  sceneId: string;
  aliasPath: string;
  sourcePublishedPath: string;
  reviewUrl: string;
}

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

export async function refreshPublishedReviewLatestAliases(
  rootDirectory: string,
  loadedManifests: LoadedPublishedReviewManifest[]
): Promise<RefreshedPublishedReviewAlias[]> {
  const aliasRootDirectory = join(rootDirectory, PUBLISHED_REVIEW_LATEST_ALIAS_ROOT);
  await rm(aliasRootDirectory, { recursive: true, force: true });

  const latestByScene = new Map<string, LoadedPublishedReviewManifest>();
  const sortedByCreatedAt = [...loadedManifests].sort((left, right) =>
    right.manifest.createdAt.localeCompare(left.manifest.createdAt)
  );

  for (const entry of sortedByCreatedAt) {
    if (!latestByScene.has(entry.manifest.scene.id)) {
      latestByScene.set(entry.manifest.scene.id, entry);
    }
  }

  const refreshedAliases: RefreshedPublishedReviewAlias[] = [];

  for (const entry of latestByScene.values()) {
    const aliasSegment = encodeURIComponent(entry.manifest.scene.id);
    const aliasPath = join(PUBLISHED_REVIEW_LATEST_ALIAS_ROOT, aliasSegment);
    const aliasDirectory = join(rootDirectory, aliasPath);
    const sourceDirectory = join(rootDirectory, entry.publishedPath);
    const publishedRootBasePath = inferPublishedRootBasePath(entry);
    const reviewAppPath = inferReviewAppPath(entry.manifest.urls.review);

    await mkdir(aliasDirectory, { recursive: true });

    await copyFile(
      join(sourceDirectory, entry.manifest.files.artifact),
      join(aliasDirectory, entry.manifest.files.artifact)
    );
    await copyFile(
      join(sourceDirectory, entry.manifest.files.reviewBundle),
      join(aliasDirectory, entry.manifest.files.reviewBundle)
    );
    await copyFile(
      join(sourceDirectory, entry.manifest.files.markdownReport),
      join(aliasDirectory, entry.manifest.files.markdownReport)
    );
    await copyFile(
      join(sourceDirectory, entry.manifest.files.researchExport),
      join(aliasDirectory, entry.manifest.files.researchExport)
    );

    const aliasBasePath = buildPublishedAssetUrl(publishedRootBasePath, toSitePath(aliasPath));
    const aliasArtifactUrl = buildPublishedAssetUrl(aliasBasePath, entry.manifest.files.artifact);
    const aliasReviewBundleUrl = buildPublishedAssetUrl(
      aliasBasePath,
      entry.manifest.files.reviewBundle
    );
    const aliasMarkdownReportUrl = buildPublishedAssetUrl(
      aliasBasePath,
      entry.manifest.files.markdownReport
    );
    const aliasResearchExportUrl = buildPublishedAssetUrl(
      aliasBasePath,
      entry.manifest.files.researchExport
    );
    const aliasReviewUrl = buildReviewUrl(reviewAppPath, aliasReviewBundleUrl);
    const aliasManifest: PublishedReviewManifest = {
      ...entry.manifest,
      urls: {
        artifact: aliasArtifactUrl,
        reviewBundle: aliasReviewBundleUrl,
        markdownReport: aliasMarkdownReportUrl,
        researchExport: aliasResearchExportUrl,
        review: aliasReviewUrl
      }
    };

    await writeFile(
      join(aliasDirectory, entry.manifest.files.manifest),
      `${JSON.stringify(aliasManifest, null, 2)}\n`,
      "utf8"
    );
    await writeFile(
      join(aliasDirectory, entry.manifest.files.reviewUrl),
      `${aliasReviewUrl}\n`,
      "utf8"
    );

    refreshedAliases.push({
      sceneId: entry.manifest.scene.id,
      aliasPath: toSitePath(aliasPath),
      sourcePublishedPath: entry.publishedPath,
      reviewUrl: aliasReviewUrl
    });
  }

  return refreshedAliases.sort((left, right) => left.sceneId.localeCompare(right.sceneId));
}

async function findReviewManifestPaths(rootDirectory: string): Promise<string[]> {
  const manifestPaths: string[] = [];
  const entries = await readdir(rootDirectory, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = join(rootDirectory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === PUBLISHED_REVIEW_LATEST_ALIAS_ROOT) {
        continue;
      }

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

function inferPublishedRootBasePath(entry: LoadedPublishedReviewManifest): string {
  const expectedSuffix = `/${toSitePath(entry.publishedPath)}/${entry.manifest.files.artifact}`.replaceAll(
    /\/+/gu,
    "/"
  );

  if (entry.manifest.urls.artifact.endsWith(expectedSuffix)) {
    const rootBasePath = entry.manifest.urls.artifact.slice(
      0,
      entry.manifest.urls.artifact.length - expectedSuffix.length
    );
    return rootBasePath.length > 0 ? rootBasePath : "/";
  }

  const rootArtifactPath = `/${entry.manifest.files.artifact}`;
  if (entry.manifest.urls.artifact.endsWith(rootArtifactPath)) {
    const rootBasePath = entry.manifest.urls.artifact.slice(
      0,
      entry.manifest.urls.artifact.length - rootArtifactPath.length
    );
    return rootBasePath.length > 0 ? rootBasePath : "/";
  }

  throw new Error(`Unable to infer published root base path from ${entry.manifest.urls.artifact}.`);
}

function inferReviewAppPath(reviewUrl: string): string {
  const [reviewAppPath] = reviewUrl.split("?");
  if (!reviewAppPath || reviewAppPath.length === 0) {
    throw new Error(`Unable to infer review app path from ${reviewUrl}.`);
  }

  return reviewAppPath;
}

function toSitePath(value: string): string {
  return value.replaceAll("\\", "/");
}
