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

## Hosted GitHub

- Hosted remote: `github`
- Repository: `https://github.com/stussysenik/framekeep`
- Visibility: private

GitHub Actions now runs the hosted Node-based verification path on pushes and pull requests:

- `npm run check`
- `npm test`
- `npm run build`
- `npm run demo:typecheck`
- `npm run review:typecheck`
- `npm run demo:build`
- `npm run review:build`
- `npm run workspace:run`

## Branch Protection Limitation

The current GitHub account plan does not allow branch protection or repository rulesets on this private repository.

That means:

- `main` is not GitHub-protected today
- the repository relies on feature branches, worktrees, conventional commits, and Actions CI for discipline
- if the account plan changes later, branch protection should be enabled for `main` immediately

This limitation is hosted-governance only. It does not change the local release workflow or the repo's expectation that changes land through reviewed, validated feature branches.

## Semantic Release Notes

- `semantic-release` can only publish when the repository is connected to a real remote.
- GitHub hosting now exists, but a later release setup will still need the appropriate token for package publication.
- Framekeep already includes `release.config.mjs`, `commitlint.config.mjs`, and a repo-local `commit-msg` hook so the local workflow stays compatible with that future setup.
- Use `npm run release:dry-run` on `main` to preview the next release without publishing.

Useful local checks:

```bash
npm run commitlint:last
npm run release:dry-run
```

## Practical Rule

Keep release commits boring and reviewable. If a change does not affect users, docs, CI, or packaging, it usually does not need a release-oriented commit on its own.
