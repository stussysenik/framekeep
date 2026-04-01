## Context

Framekeep now has enough implementation surface that local branches, worktrees, and release notes matter. The repository should support a clean non-interactive workflow before more contributors or design-partner work pile onto the history.

## Goals / Non-Goals

**Goals:**

- use conventional commits so release intent is machine-readable
- configure `semantic-release` around the `main` branch
- give contributors a local hook path for commit-message validation
- document the repo-specific branch and worktree workflow

**Non-Goals:**

- publishing to npm or a hosting provider yet
- adding a full CI provider workflow in this slice
- forcing an elaborate branch policy beyond `main` plus short-lived feature branches

## Decisions

### Decision 1: Release inference first, publishing later

**Choice**: Configure `semantic-release` for commit analysis and changelog generation now, while deferring provider tokens and publishing automation.

**Rationale**: The team needs disciplined history immediately; hosted release delivery can wait until a real remote exists.

### Decision 2: Hook setup stays explicit

**Choice**: Provide a repo script that configures `core.hooksPath` to a checked-in hook directory.

**Rationale**: This keeps the setup transparent and avoids hidden local git behavior.

### Decision 3: Keep scopes advisory, not bureaucratic

**Choice**: Document recommended repo scopes and enforce conventional commits without overfitting the history to a rigid scope taxonomy.

**Rationale**: The repo is still young; hard scope enforcement would create more churn than leverage.

## Risks / Trade-offs

- `semantic-release` dry-runs still need a real git remote path. Mitigation: support a local bare remote now and document hosted publishing as a later step.
- Hook setup is one extra onboarding step. Mitigation: add a single repo script and document it in the workflow guide.
- Release tooling can drift from real usage. Mitigation: tie it to commit linting, changelog generation, and a documented branch model.
