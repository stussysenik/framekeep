import { resolve } from "node:path";

import { defineConfig, searchForWorkspaceRoot } from "vite";

const demoRoot = __dirname;
const projectRoot = resolve(demoRoot, "../..");

export default defineConfig({
  root: demoRoot,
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
