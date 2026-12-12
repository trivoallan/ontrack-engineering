---
summary: >-
  A new ADR-0029, Reading load, takes ADR-0028's reading budgets, adds budgets for issues and comments, and warns on bare references and dense inline code.
---

## Why

Agents write a lot, and a person reads all of it. ADR-0028 sets budgets nobody acts on, issues and comments have none, and density is not measured. ADR-0028 itself runs seven times its budget (#274, step 1).

## What Changes

- ADR-0029 "Reading load": the layers, `<details>` folding for texts with no file, references that name their subject, and a rule written once. Keys `reading.budget.{adr,change,docs,pull_request,track,issue,comment}` and `reading.code_spans`, recommended 2, 2, 2, 1, empty, 2, 1 and 5.
- Two Vale rules at warning, printed by the check: `ReadingLoad/References.yml` (a link whose text is a bare ADR or issue number, a bare `#123`) and `ReadingLoad/CodeSpans.yml` (spans per 100 words of prose).
- ADR-0028 revision 7 drops `writing.reading_time`, its instruction and its layers. Its check still verifies a ruling that holds them.
- This repository enables the density rules on the track's ADRs. The editing-pass skill and blocking are later steps.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0029 joins the catalog; ADR-0028 moves to revision 7.
- `adr-checks`: an ADR-0029 check; the ADR-0028 check accepts a ruling without `writing.reading_time`.

## Impact

`checks/reading-load.ts` (new, shipped in `dist/`), `checks/ontrack-engineering-check.ts`, tests, `adr/ADR-0028-writing.md`, `adr/ADR-0029-reading-load.md`, `adr/.mdschema.yml`, `README.md`, `.vale.ini`, `.vale/styles/ReadingLoad/`. A repository that ruled ADR-0028's budgets rules ADR-0029 with the same values.
