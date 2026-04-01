## Why

Framekeep now has a private hosted GitHub repository, but the hosted workflow is still incomplete:

- only `main` is pushed
- there is no repository-native CI workflow
- the current private-repo plan does not allow branch protection or rulesets

The next narrow step is to make the hosted repo operational without widening the product scope.

## What Changes

- Add a GitHub Actions CI workflow for the existing Node-based verification path
- Document the hosted GitHub workflow and the current private-repo protection limitation
- Push the active local feature branches to the hosted private remote

## Impact

- Makes the hosted repository runnable and reviewable without local-only assumptions
- Preserves the current feature-branch/worktree workflow while CI runs on GitHub
- Makes the branch-protection limitation explicit until the account plan changes
