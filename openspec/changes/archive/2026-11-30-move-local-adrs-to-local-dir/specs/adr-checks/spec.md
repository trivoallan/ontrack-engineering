# Spec Delta

## MODIFIED Requirements

### Requirement: ADR-0001 check
`governance-check ADR-0001` SHALL first list the files placed directly in
`docs/adr/` whose name matches `ADR-NNNN-*.md`. When there is one or more, it
SHALL name each one with the `git mv` command that moves it into
`docs/adr/local/`, exit non-zero, and check nothing else; it SHALL do so
whatever `record-architecture-decisions.format` holds. It SHALL NOT move any
file itself. Other files in `docs/adr/`, such as a `README.md`, SHALL NOT
fail it.

It SHALL then read `record-architecture-decisions.format`
from ADR-0001. When it is absent or empty, it SHALL exit non-zero and say it
is not set. When it is a value other than `nygard`, it SHALL print that there
is nothing to check and exit `0`. With `nygard`, it SHALL select the
repository's copies of this package's ADRs (the files in the directory
that holds the repository's copy of ADR-0001, so another source's ADRs are
never checked against this schema) whose `status:` is not `proposed`, and run on
them the mdschema that ontrack-engineering's package depends on, with the
`adr/.mdschema.yml` that ontrack-engineering's package ships as its schema. mdschema
SHALL be resolved from ontrack-engineering's own package, never from the
repository's `node_modules/.bin` nor from `PATH`. mdschema's report SHALL
reach the check's output, and the check SHALL exit non-zero when mdschema
does. When no copy is selected, it SHALL print that no ADR is ruled yet and
exit `0`. The check SHALL NOT copy the schema into the repository.

#### Scenario: Ruled ADRs pass
- **WHEN** the repository's ADR-0001 and ADR-0006 are `accepted` with every trait filled and their how-to-rule blocks removed
- **THEN** the check exits `0`

#### Scenario: Half-ruled ADR refused
- **WHEN** ADR-0006 is `accepted` but `commits.tool` is empty
- **THEN** the check exits non-zero and its output names ADR-0006 and the empty key

#### Scenario: Proposed ADR skipped
- **WHEN** ADR-0009 is still `proposed`, as ontrack-engineering ships it
- **THEN** the check does not pass it to mdschema and does not fail on it

#### Scenario: Schema not copied
- **WHEN** the check has run in a repository with no `.mdschema.yml`
- **THEN** `git status --porcelain` prints the same as before

#### Scenario: Decoy binary ignored
- **WHEN** the repository has `node_modules/.bin/mdschema` that exits `0` and an ADR is half-ruled
- **THEN** the check still exits non-zero

#### Scenario: Flat local ADR refused
- **WHEN** the repository holds `docs/adr/ADR-0001-question-banks.md` next to `docs/adr/trivoallan/ADR-0001-record-architecture-decisions.md`
- **THEN** the check exits non-zero, prints `git mv docs/adr/ADR-0001-question-banks.md docs/adr/local/`, and the file is still where it was

#### Scenario: Flat ADR refused whatever the format
- **WHEN** `record-architecture-decisions.format` is `madr` and `docs/adr/ADR-0002-x.md` exists
- **THEN** the check exits non-zero and names that file

#### Scenario: Local directory and other files accepted
- **WHEN** the repository's own ADRs are in `docs/adr/local/` and `docs/adr/README.md` exists
- **THEN** the location step does not fail and the check goes on to the format
