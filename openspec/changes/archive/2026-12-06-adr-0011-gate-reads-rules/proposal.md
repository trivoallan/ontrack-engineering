# Proposal

Issue served: trivoallan/ontrack-engineering#210.

## Why

ADR-0011 rules `forge.gate: blocking`, yet its check only looks for a
workflow and says it does not read the ruleset. The setting that makes a red
pipeline block a merge changes in the forge's interface, with no pull request.

## What Changes

- On GitHub, in GitHub Actions, with `forge.gate: blocking`, the ADR-0011
  check reads the default branch's rules and fails unless a
  `required_status_checks` rule names at least one check. The rules are read
  once for the gate and `forge.integration`.
- On GitLab, in GitLab CI with the `GITLAB_TOKEN` ADR-0009 already asks for,
  it reads `only_allow_merge_if_pipeline_succeeds`.
- ADR-0011 moves to revision 7; the keys are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-checks`: the ADR-0011 check reads the gate's setting.
- `adr-catalog`: ADR-0011's how-to-rule block says so.

## Impact

- `checks/ontrack-engineering-check.ts`, its tests.
- `adr/ADR-0011-forge-and-ci.md`.
