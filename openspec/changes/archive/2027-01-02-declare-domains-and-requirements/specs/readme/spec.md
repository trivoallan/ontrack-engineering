## ADDED Requirements

### Requirement: README says how to import some domains
The install section SHALL say that a repository can import some domains of
the table only, name the oldest ontrack version that does it, and link to
ontrack's page on on-demand import. It SHALL say what an older version does
instead.

#### Scenario: A visitor wants one domain
- **WHEN** a visitor reads the install section to import one domain
- **THEN** they find that it needs ontrack 0.14.0 or later, and a link to ontrack's page on on-demand import

## MODIFIED Requirements

### Requirement: README counts and links are tested
`npm test` SHALL fail when the number of decisions the README states, or
the number of checks it states, differs from the files under `adr/`. An ADR
counts as checked when it has a `check:` line in its frontmatter. `npm test`
SHALL also fail when an ADR file has no link from the README, and when the
table of domains does not list each ADR once, in the row its `domain:` names.

#### Scenario: A check line is added
- **WHEN** an ADR gains a `check:` line in its frontmatter and the README still states the old count
- **THEN** `npm test` exits non-zero and names both counts

#### Scenario: An example check line in a body
- **WHEN** an ADR has a `check:` line in its body but none in its frontmatter
- **THEN** that ADR does not count as checked

#### Scenario: An ADR is added
- **WHEN** a new `adr/ADR-*.md` file has no link from the README
- **THEN** `npm test` exits non-zero and names the file

#### Scenario: The table and an ADR disagree
- **WHEN** an ADR has `domain: Code` and the table lists its number under Workflow, or under no row
- **THEN** `npm test` exits non-zero and names the file, its domain and the row

#### Scenario: A number with no ADR
- **WHEN** the table lists a number no file under `adr/` has
- **THEN** `npm test` exits non-zero and names the number
