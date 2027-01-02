---
summary: >-
  A new ADR-0034, Work in progress, bounds the pull requests that wait on a person, three by default, and their size, 400 changed lines. A check fails those beyond the limit, and a larger one without a written reason.
---

Issue served: trivoallan/ontrack-engineering#268

## Why

An agent opens pull requests faster than a person reviews them, and a
reviewer facing ten of them is no control. On 2027-01-02, ontrack
and ontrack-engineering held 467 pull requests. Of these, 55 were opened while
three others or more were open. Of the last 60 merged, 21 changed more than 400
lines.

## What Changes

- ADR-0034 "Work in progress", with `wip.open_prs` (recommended `3`) and
  `wip.pr_size` (recommended `400`), each a positive whole number or `none`.
- Two instructions for agents: open nothing at the limit, and split a change
  over the size or write `Oversized: <reason>`.
- A check, on GitHub and GitLab. It ranks the ready pull requests by number,
  and reads the size from git.

Out of scope: ruling the ADR here and in ontrack, closing or merging anything
automatically, and limits per author.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0034 joins the catalog.
- `adr-checks`: an ADR-0034 check.

## Impact

`adr/ADR-0034-work-in-progress.md`, `adr/.mdschema.yml`,
`checks/ontrack-engineering-check.ts`, `checks/branch-history.ts`, their tests
and `README.md`. The ADR-0014 (work tracking) check reads its lists through the same helpers,
with no change in behaviour.
