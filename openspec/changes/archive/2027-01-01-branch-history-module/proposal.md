---
summary: >-
  The checks read the branch's history through one module. A report's `covers:` is always a SHA, and a git read that fails fails the check.
---

Issue served: trivoallan/ontrack-engineering#334

## Why

Seven checks asked git their own way, and the copies drifted. ADR-0033
accepted `covers: HEAD`, so a review report never went stale, while
ADR-0012 refused it. Two checks took `master` for a default branch, two
did not. A git command that failed read as an empty answer.

## What Changes

- `checks/branch-history.ts` answers four questions: which branch this is,
  where it starts, what a version holds, and what came after a report.
- ADR-0033 refuses a `covers:` that is not a commit SHA, as ADR-0012 does.
- Without `origin/HEAD`, the default branch is `main` for every check.
  ADR-0009 says how to set `origin/HEAD` when it refuses another name.
- A git read that fails makes the check fail, with git's own message.
- No trait key changes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: the default branch of ADR-0009, the `covers:` of ADR-0033, and what a failed git read does.

## Impact

`checks/ontrack-engineering-check.ts`, a new module and its tests, the text
of ADR-0033 and its how-to. The package ships one more compiled file.
