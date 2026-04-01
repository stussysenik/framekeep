## Why

Framekeep is now a real git repository, but it still lacks a disciplined release and commit workflow. If contributors start using feature branches and worktrees without a shared commit convention, the history will not support automated release notes or predictable versioning.

## What Changes

- Add a release-governance workflow based on conventional commits
- Add `semantic-release` configuration for the `main` release branch
- Add local commit-message linting and git-hook setup for contributors
- Document the branch, worktree, and release workflow for daily use

## Impact

- Makes feature-branch and worktree use safer and easier to review
- Gives Framekeep a release-ready commit history instead of ad hoc messages
- Keeps release automation narrow: commit inference and changelog generation first, remote publishing later
