---
summary: >-
  The checks read pipeline files as YAML, through one module. A fault no longer passes because of how the file is written.
---

Issue served: trivoallan/ontrack-engineering#336

## Why

The checks guessed a workflow's YAML from its indentation. A form they did
not know read as nothing to report: `on: { pull_request: {} }` without
`concurrency` passed ADR-0030. Grype named in a comment passed ADR-0019.
What counts as a scan had four definitions, which disagreed.

## What Changes

- `checks/pipelines.ts` reads GitHub Actions workflows and `.gitlab-ci.yml`
  once, and gives the checks triggers, jobs and scans.
- A file the forge would refuse makes the check fail, naming the place.
- A scan has one definition, for both forges: an action, or a command that
  runs a scanner.
- The package takes `yaml` 2.9.1 as a second runtime dependency.
- No trait key changes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: how pipeline files are read, what a scan is, and the runtime dependencies.

## Impact

`checks/ontrack-engineering-check.ts`, a new module and its tests. Some
repositories that passed will fail, on faults they already had.
