## MODIFIED Requirements

### Requirement: Shipped ADRs
ontrack-engineering SHALL ship exactly these ADRs:

| ADR | slug | status as shipped |
|---|---|---|
| ADR-0001 | record-architecture-decisions | accepted |
| ADR-0002 | localization | proposed |
| ADR-0003 | architecture | proposed |
| ADR-0004 | languages | proposed |
| ADR-0005 | validation | proposed |
| ADR-0006 | commits | proposed |
| ADR-0007 | tests | proposed |
| ADR-0008 | documentation | proposed |
| ADR-0009 | branching | proposed |
| ADR-0010 | architecture-documentation | proposed |
| ADR-0011 | forge-and-ci | proposed |
| ADR-0012 | delivery | proposed |
| ADR-0013 | frontend | proposed |
| ADR-0014 | work-tracking | proposed |
| ADR-0015 | secrets | proposed |
| ADR-0016 | changes | proposed |
| ADR-0017 | agent-tooling | proposed |
| ADR-0018 | dependencies | proposed |
| ADR-0019 | vulnerabilities | proposed |
| ADR-0020 | adding-dependencies | proposed |
| ADR-0021 | build-provenance | proposed |
| ADR-0022 | review-and-merge | proposed |
| ADR-0023 | license | proposed |
| ADR-0024 | code-scanning | proposed |
| ADR-0025 | tools | proposed |
| ADR-0026 | agent-identity | proposed |
| ADR-0027 | infrastructure | proposed |
| ADR-0028 | writing | proposed |
| ADR-0029 | reading-load | proposed |

#### Scenario: Catalog matches the directory
- **WHEN** the `ADR-*.md` files in `adr/` are listed once all batches are done
- **THEN** they are exactly the twenty-nine files in the table, with the slugs shown

#### Scenario: No other track is named
- **WHEN** `adr/` is searched for the name of the track these ADRs were first adapted from, or for one of its decision numbers
- **THEN** none is found

## ADDED Requirements

### Requirement: ADR-0029 rules the reading load
ADR-0029 SHALL ship `proposed`, at revision 1, with `check: npx --no-install ontrack-engineering-check ADR-0029`, a `summary:`, and the keys `reading.budget.adr`, `change`, `docs`, `pull_request`, `track`, `issue`, `comment` and `reading.code_spans`. It SHALL recommend 2, 2, 2, 1, empty (the value of `adr`), 2, 1 and 5. Its Decision SHALL fix that a budget is met by moving text to its layer; that a file moves its surplus out and a text with no file folds it in a `<details>` block; that a reference names its subject; and that a rule is written once. It SHALL hold two instructions, and say the rules warn until a later revision.

#### Scenario: Keys
- **WHEN** ADR-0029's `traits:` block is read
- **THEN** it holds the seven `reading.budget` keys and `reading.code_spans`, all empty

### Requirement: ADR-0028 hands its budgets to ADR-0029
ADR-0028 SHALL be at revision 7, with no `writing.reading_time` key, no reading-time instruction, and a sentence that names ADR-0029 for how long a document may be. Its Revisions entry SHALL tell a repository to give `reading.budget` the values of `writing.reading_time`.

#### Scenario: Budgets moved
- **WHEN** ADR-0028's `traits:` block is read
- **THEN** it holds no `reading_time` key and its `revision` is `7`
