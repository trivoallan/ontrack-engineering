---
summary: >-
  In this repository, an ADR of the track over its reading budget fails CI.
  The ADR-0029 check accepts a rule enabled at `error`, as well as `YES`.
---

# Block an ADR over its reading budget

Issue served: trivoallan/ontrack-engineering#344 (shorten the track's ADRs)

## Why

Every ADR of the track now fits its reading budget. The Vale rules only warn,
so the next edit can go over it again without anyone noticing.

The ADR-0029 (reading load) check refuses a stricter setting. It looks for the
rule set to `YES`, and a rule set to `error` counts as not enabled.

## What Changes

- The ADR-0029 check accepts `error` as well as `YES`. ADR-0028's older budgets
  share the code, so its check does too.
- `.vale.ini` sets the three reading-load rules to `error` on `adr/`.

Repositories that import the track keep their warnings. So do this repository's
own documentation and changes. `revision:` stays as it is.

## Capabilities

### Modified Capabilities
- `adr-checks`: what counts as enabling a reading-load rule.
- `repo-tooling`: an ADR over its budget fails the lint.

## Impact

- `checks/ontrack-engineering-check.ts` and its tests, `.vale.ini`, and the
  how-to page on Vale.
