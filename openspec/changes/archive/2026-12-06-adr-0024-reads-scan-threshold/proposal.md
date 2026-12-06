# Proposal

Issue served: trivoallan/ontrack-engineering#210.

## Why

ADR-0024 says CodeQL blocks through the ruleset rule "Require code scanning
results" at `fail_on`, yet its check reads no ruleset. The rule changes in
the forge's interface, with no pull request.

## What Changes

- With `codeql` and a `fail_on` other than `none`, in GitHub Actions, the
  ADR-0024 check reads the default branch's rules and fails unless a
  `code_scanning` rule requires CodeQL at the threshold `fail_on` maps to.
- ADR-0024 moves to revision 3; the keys are unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-checks`: the ADR-0024 check reads the code scanning ruleset.

## Impact

- `checks/ontrack-engineering-check.ts`, its tests.
- `adr/ADR-0024-code-scanning.md`.
