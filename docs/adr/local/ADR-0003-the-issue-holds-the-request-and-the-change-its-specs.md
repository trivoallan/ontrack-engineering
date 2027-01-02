---
adr: ADR-0003
slug: the-issue-holds-the-request-and-the-change-its-specs
title: The issue holds the request, and the change its specs
summary: >-
  A change holds its spec deltas and its tasks. The issue says what is wanted
  and why, so the change has no proposal and no design.
status: accepted
revision: 1
date: 2027-01-02
authors: [Tristan Rivoallan]
supersedes: [trivoallan/ADR-0016]
check: npx --no-install ontrack-engineering-check ADR-0016
traits:
  changes:
    framework: openspec
    schema: specs-and-tasks
---

# The issue holds the request, and the change its specs

## Status

Accepted

## Context

[ADR-0016, changes](../trivoallan/ADR-0016-changes.md) ruled the `spec-driven`
schema here. Each change then holds a proposal, a design when it needs one, its
spec deltas and its tasks.

Issues now carry what is wanted and why before any change opens. The proposal
says it a second time.

ontrack tried a change without proposal or design, then adopted it for all its
changes, in
[its ADR-0043, what a change holds](https://github.com/trivoallan/ontrack/blob/main/docs/adr/local/ADR-0043-the-issue-holds-the-request-and-the-change-its-specs.md).
The maintainer wants both repositories to work the same way.

## Decision

`changes.framework` stays `openspec`. `changes.schema` becomes
`specs-and-tasks`, in `openspec/schemas/specs-and-tasks/`. The folder comes
from ontrack, at commit `2412f94`, with one change: the place of the
`Issue served` line, below.

- **The issue holds the request**: what is wanted, and why.
- **The change holds its spec deltas and its `tasks.md`.** The tasks open with
  the choices the issue left open. Without an issue, they open with the reason
  for the change.
- **A durable decision about this repository gets a local ADR**, through
  `ontrack decide`, before the tasks are written. The ADRs in `adr/` stay what
  they are: the catalog this repository ships.
- **The `Issue served` line** of
  [ADR-0014, work tracking](../trivoallan/ADR-0014-work-tracking.md) starts
  `tasks.md`. ADR-0016 places it in the first artifact, here the spec deltas,
  but OpenSpec warns of any text above their first heading.

The rest of ADR-0016 still holds: when a change opens, when it is archived, and
its three rules on schemas. What the catalog recommends to its adopters does not
change.

## Consequences

### Positive

- The reason for a change is written once.
- Both repositories follow the same path, from the issue to the pull request.

### Negative

- The reason lives on GitHub, outside the repository. A reader of an archived
  change follows its `Issue served` line.
- The schema is copied in two repositories. An edit in one is carried to the
  other by hand.
- The summary budget of ADR-0028 reads `proposal.md`, so it measures nothing in
  a new change.

### Neutral

- This repository departs from the schema it recommends, `spec-driven`, which
  takes an adopter one step to install.

## Alternatives Considered

### Keep `spec-driven`

Nothing to copy, and the schema the catalog recommends. Each change repeats its
issue, and the two repositories differ.

### Recommend `specs-and-tasks` in the catalog

An adopter may not write issues first, and would have a schema to copy.

## References

- [ADR-0016, changes](../trivoallan/ADR-0016-changes.md): the decision this one supersedes.
