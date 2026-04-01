import { readFile } from "node:fs/promises";

import {
  isFramekeepWorkspaceConfig,
  validateFramekeepWorkspaceConfig,
  type FramekeepWorkspaceConfig
} from "./workspace.js";

export async function loadFramekeepWorkspaceConfig(
  filePath: string
): Promise<FramekeepWorkspaceConfig> {
  const raw = await readFile(filePath, "utf8");
  const parsed = JSON.parse(raw) as unknown;

  if (!isFramekeepWorkspaceConfig(parsed)) {
    throw new Error(`Invalid Framekeep workspace config at ${filePath}.`);
  }

  validateFramekeepWorkspaceConfig(parsed);
  return parsed;
}
