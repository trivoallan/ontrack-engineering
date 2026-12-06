# Proposal

Issue served: trivoallan/ontrack-engineering#229.

## Why

Grype catalogs `package-lock.json` through Syft, which leaves
devDependencies out by default. The `scan` check read 8 of the lockfile's
195 packages, and passed a fixable critical (GHSA-ghv9-86vm-4v8m) in
`cross-spawn@7.0.6`, brought by `@fission-ai/openspec`. ADR-0019's pipeline
example has the same blind spot for every repository that copies it.

## What Changes

- `scan.yml`: `anchore/sbom-action` runs Syft with
  `SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES=true` and writes a CycloneDX
  SBOM; both Grype steps scan it instead of the directory.
- `package.json`: `overrides` moves `cross-spawn` to 7.1.2 (openspec 1.13.1
  pins 7.0.6 exactly), so the gate passes without openspec's next major.
- ADR-0019 moves to revision 3: rule 2 scans development dependencies, and
  the pipeline example has Syft write the SBOM with them. The release SBOM
  still leaves them out. The keys are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `vulnerabilities`: the scan reads devDependencies.
- `adr-catalog`: ADR-0019's Decision says so.

## Impact

- `.github/workflows/scan.yml`, `package.json`, `package-lock.json`.
- `adr/ADR-0019-vulnerabilities.md`.
