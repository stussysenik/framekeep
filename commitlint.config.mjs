const scopes = [
  "adapter",
  "artifact",
  "baseline",
  "build",
  "ci",
  "cli",
  "corpus",
  "demo",
  "docs",
  "openspec",
  "proof",
  "release",
  "repo",
  "research",
  "review"
];

export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [2, "always", scopes],
    "scope-case": [2, "always", "kebab-case"],
    "header-max-length": [2, "always", 100]
  },
  helpUrl: "docs/release-workflow.md"
};
