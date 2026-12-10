## Why

ADR-0019 ships no check, so `ontrack check` reports it as `unchecked`.
Rule 2 says the scan runs on pull requests and on a schedule, and reads
the development dependencies, which Syft leaves out of a lockfile by
default. A repository can follow the ruling on paper and miss it in CI:
in one repository, `anchore/scan-action` with `path: .` skipped every
`dev: true` entry of `package-lock.json`, so a critical advisory that
`npm audit` reported never reached Grype, and the job stayed green (#257).

## What Changes

- ADR-0019 ships `check: npx --no-install ontrack-engineering-check ADR-0019`
  and moves to revision 5. The keys are unchanged.
- With `vulnerabilities.scanner: grype`, the check reads the workflows and
  fails unless one that runs Grype (`anchore/scan-action`, or `grype` on a
  command line) is triggered by `pull_request`, one by `schedule`, and each
  that runs Grype sets `SYFT_JAVASCRIPT_INCLUDE_DEV_DEPENDENCIES` to `true`,
  unless a tracked Syft configuration sets
  `javascript.include-dev-dependencies: true`.
- With another scanner, or with ADR-0011 `forge.vendor: gitlab`, it says so
  and passes.
- This repository's CI runs the check.

Out of scope: rule 3 (`--only-fixed`) and the `fail_on` / `forge.gate`
combination of rule 1.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: an ADR-0019 check.
- `adr-catalog`: ADR-0019 ships its check, at revision 5.

## Impact

`checks/ontrack-engineering-check.ts` and its tests,
`adr/ADR-0019-vulnerabilities.md`, `.github/workflows/ci.yml`. A repository
that adds the `check:` line and scans only runtime dependencies gets a
failing check that names the variable to set.
