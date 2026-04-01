# Release Workflow

Framekeep uses conventional commits so `semantic-release` can infer version bumps and release notes from commit history.

## Branch Model

- `main` is the release branch.
- Feature branches should be short-lived and named by intent, for example:
  - `feat/operator-output-bundle`
  - `fix/corpus-loader`
  - `chore/docs-release-workflow`

Install the repo-local hooks once per clone:

```bash
npm install
npm run hooks:install
```

## Commit Style

Use conventional commit messages:

- `feat:` new user-facing capability
- `fix:` bug fix
- `perf:` measurable performance improvement
- `docs:` documentation only
- `test:` test-only change
- `refactor:` behavior-preserving code change
- `chore:` maintenance or tooling
- `build:` build and packaging changes
- `ci:` CI configuration

Recommended scopes for this repo:

- `cli`
- `artifact`
- `proof`
- `review`
- `demo`
- `corpus`
- `research`
- `adapter`
- `baseline`
- `openspec`
- `docs`
- `build`
- `ci`

Examples:

```text
feat(cli): bundle report and research outputs from run
fix(adapter): keep browser bundles free of node fs imports
docs(openspec): explain daily operator workflow
```

## Worktrees

Use worktrees when you need to batch or layer work without disturbing the main checkout.

```bash
git worktree add ../framekeep-release main
git worktree add ../framekeep-openspec -b feat/operator-output-bundle main
```

Typical flow:

1. Create a feature branch from `main`.
2. Work in the worktree for that branch.
3. Keep commits small and conventionally named.
4. Merge back to `main` once validation passes.

## Semantic Release Notes

- `semantic-release` can only publish when the repository is connected to a real remote.
- A later release setup will need the appropriate token for the hosting provider and package registry.
- Framekeep already includes `release.config.mjs`, `commitlint.config.mjs`, and a repo-local `commit-msg` hook so the local workflow stays compatible with that future setup.
- Use `npm run release:dry-run` on `main` to preview the next release without publishing.

Useful local checks:

```bash
npm run commitlint:last
npm run release:dry-run
```

## Practical Rule

Keep release commits boring and reviewable. If a change does not affect users, docs, CI, or packaging, it usually does not need a release-oriented commit on its own.
