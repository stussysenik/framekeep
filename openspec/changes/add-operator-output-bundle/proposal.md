## Why

Framekeep's daily workflow still makes operators run multiple commands after a single benchmark capture just to get the review artifacts they actually need. The canonical JSON artifact should stay primary, but the CLI should be able to emit the markdown operator report and the Common Lisp research export from the same run when requested.

## What Changes

- Add optional bundled operator outputs to the `run` command
- Allow a benchmark run to emit a linked markdown report without a second command
- Allow a benchmark run to emit a linked Lisp-readable research export without a second command
- Keep the canonical benchmark artifact JSON unchanged and primary

## Impact

- Makes the local and CI workflow closer to a one-command operator path
- Preserves JSON artifacts as the canonical benchmark record
- Reduces friction between capture, review, and research export
