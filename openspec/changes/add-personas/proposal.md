---
summary: >-
  A new ADR-0034, Personas, makes a project name who it serves in one file, at least one, and a check reads that file.
---

## Why

ontrack frames a project, yet no ADR asks who it is for. Without a named person, "the users" stay abstract and a change has no one to be judged against.

## What Changes

- ADR-0034 "Personas", with `personas.file` (recommended `docs/personas.md`) and `personas.minimum` (recommended `1`).
- A check that fails when the file is missing, lies outside the repository, or holds fewer `##` headings than `personas.minimum`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `adr-catalog`: ADR-0034 joins the catalog.
- `adr-checks`: an ADR-0034 check.

## Impact

`adr/ADR-0034-personas.md`, `adr/.mdschema.yml`, `checks/ontrack-engineering-check.ts`, its tests, `README.md`.
