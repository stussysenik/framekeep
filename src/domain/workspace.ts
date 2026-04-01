export interface FramekeepWorkspaceConfig {
  schemaVersion: "framekeep.workspace.v1";
  inputRoot: string;
  artifactsDir?: string;
  baselinePath?: string;
  manifestPath?: string;
  publishRoot?: string;
  publishBasePath?: string;
  reviewAppPath?: string;
  rootLabel?: string;
  includeCaptureSummary?: boolean;
}

export function isFramekeepWorkspaceConfig(value: unknown): value is FramekeepWorkspaceConfig {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { schemaVersion?: unknown }).schemaVersion === "framekeep.workspace.v1" &&
    typeof (value as { inputRoot?: unknown }).inputRoot === "string" &&
    (!("artifactsDir" in value) || typeof (value as { artifactsDir?: unknown }).artifactsDir === "string") &&
    (!("baselinePath" in value) || typeof (value as { baselinePath?: unknown }).baselinePath === "string") &&
    (!("manifestPath" in value) || typeof (value as { manifestPath?: unknown }).manifestPath === "string") &&
    (!("publishRoot" in value) || typeof (value as { publishRoot?: unknown }).publishRoot === "string") &&
    (!("publishBasePath" in value) || typeof (value as { publishBasePath?: unknown }).publishBasePath === "string") &&
    (!("reviewAppPath" in value) || typeof (value as { reviewAppPath?: unknown }).reviewAppPath === "string") &&
    (!("rootLabel" in value) || typeof (value as { rootLabel?: unknown }).rootLabel === "string") &&
    (!("includeCaptureSummary" in value) ||
      typeof (value as { includeCaptureSummary?: unknown }).includeCaptureSummary === "boolean")
  );
}

export function validateFramekeepWorkspaceConfig(config: FramekeepWorkspaceConfig): void {
  if (config.inputRoot.trim().length === 0) {
    throw new Error("Workspace config inputRoot must not be empty.");
  }

  if (config.publishRoot && !config.publishBasePath) {
    throw new Error("Workspace config publishRoot requires publishBasePath.");
  }

  if (config.publishBasePath && !config.publishRoot) {
    throw new Error("Workspace config publishBasePath requires publishRoot.");
  }

  if (config.reviewAppPath && !config.publishRoot) {
    throw new Error("Workspace config reviewAppPath requires publishRoot.");
  }

  if (config.rootLabel && !config.publishRoot) {
    throw new Error("Workspace config rootLabel requires publishRoot.");
  }

  if (config.includeCaptureSummary && !config.publishRoot) {
    throw new Error("Workspace config includeCaptureSummary requires publishRoot.");
  }
}
