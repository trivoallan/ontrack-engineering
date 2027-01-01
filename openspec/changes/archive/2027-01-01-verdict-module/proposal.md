---
summary: >-
  A check tells a verdict what it found. One place prints it and picks the exit code, so a failed read no longer hides faults.
---

Issue served: trivoallan/ontrack-engineering#338

## Why

Each of the 25 checks printed its own lines and returned a number. Each
decided alone when to stop. In GitHub Actions, when the branch rules could
not be read, ADR-0030 and ADR-0011 left out faults they could report.

## What Changes

- `checks/verdict.ts` takes facts, gaps, unread points and faults. It prints
  them and picks `0`, `1` or `78`.
- A part that cannot go on is a fault, and the next parts still run.
- A tool that exits `78` makes the check fail. ontrack read it as unchecked.
- No trait key and no `check:` line changes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-checks`: how what a check found becomes its exit code.

## Impact

`checks/ontrack-engineering-check.ts`, a new module and its tests. One run
can show more faults than before.
