import { join } from "node:path";

export interface BatchDiscoveredInput {
  absoluteInputPath: string;
  relativeInputPath: string;
}

export interface BatchRunTarget {
  inputPath: string;
  relativeInputPath: string;
  artifactOutputPath: string;
  publishDirectoryPath?: string;
  publishBasePath?: string;
}

export interface BuildBatchRunTargetsOptions {
  artifactsRoot: string;
  publishRoot?: string;
  publishBasePath?: string;
}

export function buildBatchRunTargets(
  inputs: BatchDiscoveredInput[],
  options: BuildBatchRunTargetsOptions
): BatchRunTarget[] {
  return inputs.map((input) => {
    const relativeStem = stripBenchmarkInputSuffix(input.relativeInputPath);
    return {
      inputPath: input.absoluteInputPath,
      relativeInputPath: input.relativeInputPath,
      artifactOutputPath: join(options.artifactsRoot, `${relativeStem}.artifact.json`),
      ...(options.publishRoot && options.publishBasePath
        ? {
            publishDirectoryPath: join(options.publishRoot, relativeStem),
            publishBasePath: joinPublishedBasePath(options.publishBasePath, relativeStem)
          }
        : {})
    };
  });
}

export function stripBenchmarkInputSuffix(relativeInputPath: string): string {
  if (!relativeInputPath.endsWith(".input.json")) {
    throw new Error(`Expected a benchmark input path ending in .input.json: ${relativeInputPath}`);
  }

  return relativeInputPath.slice(0, -".input.json".length);
}
function joinPublishedBasePath(root: string, relativeStem: string): string {
  const normalizedRoot = root.replace(/\/+$/u, "");
  const normalizedStem = relativeStem.replaceAll("\\", "/").replace(/^\/+/u, "");
  return `${normalizedRoot}/${normalizedStem}`;
}
