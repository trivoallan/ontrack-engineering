# Spec Delta

## MODIFIED Requirements

### Requirement: README says what each domain gains and what is verified
The README SHALL hold a table with one row for each of these domains, in
this alphabetical order: Agents, Architecture, Code, Decisions & docs,
Delivery, Supply chain, Workflow. Each row SHALL say what a repository
gains and what `ontrack-engineering-check` verifies for that domain. It SHALL state
as verified only what `ontrack-engineering-check` actually checks, and SHALL say
plainly when nothing is checked. The Architecture row SHALL link to arc42,
C4 and LikeC4. The Agents row SHALL say that ontrack writes the accepted
rules into a managed block of `AGENTS.md`. After the table, the README
SHALL state that checks confirm the wiring is present but not that it is
right, and that a repository may reject any convention that does not fit it.

#### Scenario: A domain with no check
- **WHEN** no ADR of a row's domain has a check
- **THEN** the row names no check, and says that nothing is verified

#### Scenario: Code row
- **WHEN** the Code row is read
- **THEN** it says that a scan workflow sending its SARIF to code scanning or to an artifact is verified, and that the threshold is not

#### Scenario: A verified claim
- **WHEN** a row says `ontrack-engineering-check` verifies something
- **THEN** `ontrack-engineering-check` has a check, run against that domain's ADRs, that verifies it

#### Scenario: Row order
- **WHEN** the table's rows are read from top to bottom
- **THEN** their domains are in alphabetical order
