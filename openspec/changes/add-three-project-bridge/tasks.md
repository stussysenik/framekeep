## 1. Capture Export Surface

- [x] 1.1 Define a canonical serialized benchmark input export
- [x] 1.2 Add shared file-descriptor helpers for input, artifact, and research exports
- [x] 1.3 Expose the bridge through `framekeep/three`

## 2. Demonstration And Adoption

- [x] 2.1 Update the demo app to use the shared export helpers
- [x] 2.2 Add a demo path for downloading the canonical benchmark input file
- [x] 2.3 Document how exported input files flow into batch and workspace runs

## 3. Verification

- [x] 3.1 Add tests for export serialization and file naming
- [x] 3.2 Add a CLI round-trip test proving exported input files work without translation
- [x] 3.3 Validate the OpenSpec change strictly
