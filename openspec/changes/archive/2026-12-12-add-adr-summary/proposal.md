---
summary: >-
  ADR-0028 revision 6 asks every ADR and change proposal to open on a summary of 40 words at most. The check blocks when it is missing or too long.
---

## Why

The person who rules an ADR reads it to answer one question: do I accept this? Today the answer comes late, after the Context, often after a table. A `proposal.md` has the same reader and the same problem (#272).

## What Changes

- A fifth fixed rule in ADR-0028: an ADR and a change proposal open on a `summary:` in their frontmatter. Its first sentence states the decision or the change; a second, optional, gives the main reason.
- A key `writing.summary`, under `adr`, `change` and `track`, a number of words or `none`, recommended 40. `track` left empty takes `adr`.
- The check fails on a file in scope with no summary, or one over budget, and prints what to write. A ruled local ADR, frozen by ADR-0001 rule 4, may keep none. An ADR-0028 imported before revision 6 is skipped.
- ADR-0001's rule 3 example and the shipped `.mdschema.yml` allow `summary:`.
- Each of the track's 28 ADRs gets a summary. This proposal has one too.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0028 holds `writing.summary`, at revision 6, and every shipped ADR has a summary.
- `adr-checks`: the ADR-0028 check verifies summaries.

## Impact

`checks/glossary.ts`, `checks/ontrack-engineering-check.ts`, their tests, `adr/*.md` and `adr/.mdschema.yml`.
