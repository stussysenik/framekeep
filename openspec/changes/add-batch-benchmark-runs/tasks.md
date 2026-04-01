## 1. Batch Model

- [x] 1.1 Define a typed batch layout helper for per-input artifact and publish paths
- [x] 1.2 Add a recursive input scanner for `*.input.json` files

## 2. CLI Workflow

- [x] 2.1 Add a `framekeep batch-run` command that processes each discovered input
- [x] 2.2 Reuse the publish workflow per input when publish roots are configured
- [x] 2.3 Refresh the published review index after batch publishing
- [x] 2.4 Return a non-zero exit code when any batch item fails

## 3. Validation

- [x] 3.1 Add unit coverage for batch path planning
- [x] 3.2 Add CLI coverage for multi-input batch runs
- [x] 3.3 Document the batch operator workflow
- [x] 3.4 Validate the OpenSpec change strictly
