import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig, searchForWorkspaceRoot } from "vite";

const appRoot = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(appRoot, "../..");

export default defineConfig({
  root: appRoot,
  publicDir: false,
  server: {
    fs: {
      allow: [searchForWorkspaceRoot(projectRoot), projectRoot]
    }
  },
  build: {
    outDir: "dist",
    emptyOutDir: true
  }
});
