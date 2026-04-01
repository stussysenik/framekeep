## Context

Framekeep was initialized and developed locally first. The repository now exists on GitHub as a private remote, but hosted automation still lags behind the repo's actual workflow.

The useful hosted minimum is:

- push the active branches
- run Node-based verification on GitHub Actions
- document why branch protection is not enabled on this private repo today

## Goals / Non-Goals

**Goals:**

- add one reliable hosted CI workflow
- keep the workflow aligned with the repo's real commands
- document the current hosted governance state accurately

**Non-Goals:**

- redesigning the release process
- requiring GitHub-only contribution workflows
- adding browser end-to-end infrastructure or deployment jobs
- pretending branch protection is configured when the GitHub plan blocks it

## Decisions

### Decision 1: Use the existing repo commands directly

**Choice**: Run the existing `npm` verification commands in GitHub Actions rather than introducing CI-only scripts first.

**Rationale**: The hosted workflow should reflect the local workflow the repo already trusts.

### Decision 2: Keep CI limited to stock-runner Node tasks

**Choice**: The workflow will run TypeScript checks, tests, builds, browser-surface builds, and the checked workspace operator path.

**Rationale**: These commands already run on local machines without extra native setup. The Common Lisp path is useful, but it is not required for the minimum hosted CI slice.

### Decision 3: Document the private-repo branch-protection limitation

**Choice**: Record that GitHub branch protection and rulesets are currently unavailable on this private repository under the active account plan.

**Rationale**: The repository should state the real hosted posture instead of implying protections that are not actually enforced.
