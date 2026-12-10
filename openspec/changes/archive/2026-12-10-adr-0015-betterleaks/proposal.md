## Why

Gitleaks takes no new features since May 2026, only security fixes; its
author develops Betterleaks as its successor. For a secret scanner, new
rules are the features: a frozen rule set misses new key formats without
failing. A repository that rules `secrets.guard: betterleaks` today gets
`nothing to check` from the ADR-0015 check, so nothing in CI catches a
commit whose hook was skipped.

Betterleaks 1.10.1 takes the same commands (`git --pre-commit --staged
--redact`, `git --log-opts=… --redact --verbose --no-banner`) and finds
the same leaks. Unlike gitleaks, it exits non-zero on a range git cannot
read.

## What Changes

- With `secrets.guard: betterleaks`, the ADR-0015 check runs
  `betterleaks git` with the arguments it gives gitleaks, taken from mise
  or `PATH` as any pinned tool.
- ADR-0015 says the check runs either tool, and moves to revision 3. The
  recommended value stays `gitleaks`. The keys are unchanged.

Out of scope: changing the recommendation, and this repository's own guard.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: the ADR-0015 check runs betterleaks too.
- `adr-catalog`: ADR-0015 names betterleaks, at revision 3.

## Impact

`checks/ontrack-engineering-check.ts` and its tests,
`adr/ADR-0015-secrets.md`. A repository that rules `betterleaks` gets a
check that scans its branch instead of passing.
