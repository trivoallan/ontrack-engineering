## ADDED Requirements

### Requirement: The track's ADRs stay within their reading budget
`.vale.ini` SHALL set `ReadingTime.Track`, `ReadingLoad.References` and
`ReadingLoad.CodeSpans` to `error` on `adr/*.md`, so that `mise run lint` fails
on an ADR that breaks one. On this repository's other files, they SHALL NOT
fail it.

#### Scenario: ADR over its budget
- **WHEN** the Context and Decision of an ADR in `adr/` run past 400 words
- **THEN** `mise run lint` exits non-zero and names the file

#### Scenario: Page over its budget
- **WHEN** a page under `docs/` runs past its budget
- **THEN** `mise run lint` warns and exits `0`
