## ADDED Requirements

### Requirement: ADR-0029 reading-load check
`ontrack-engineering-check ADR-0029` SHALL check `reading.budget` as the ADR-0028 reading-time check checks `writing.reading_time`, with the same rules, sections and messages under the `reading.budget` names. `issue` and `comment` SHALL be read like `pull_request`: a number or `none`, never checked against a file. It SHALL also fail when `.vale/styles/ReadingLoad/References.yml` is not tracked or differs from the rule the package writes, or when `reading.code_spans` is a number N and `.vale/styles/ReadingLoad/CodeSpans.yml` differs from the rule for N; and when no `.vale.ini` section enables either rule, or `MinAlertLevel` is `error`. It SHALL print what to write. An empty `reading.code_spans`, or a value neither a positive integer nor `none`, SHALL fail and name the key.

#### Scenario: Wired
- **WHEN** ADR-0029 rules `adr: 2` and `code_spans: 5`, and the repository tracks `ReadingTime/Adr.yml`, `ReadingLoad/References.yml` and `ReadingLoad/CodeSpans.yml` as the package writes them, enabled in a `.vale.ini` section
- **THEN** the check passes

#### Scenario: Density rule missing
- **WHEN** `ReadingLoad/References.yml` is not tracked
- **THEN** the check exits non-zero and prints the rule

### Requirement: ADR-0028 after revision 7
When an ADR-0028 ruling holds no `writing.reading_time` key, its check SHALL say the budgets are ADR-0029's and not fail on them. A ruling that holds them SHALL still be checked as before.

#### Scenario: Budgets moved
- **WHEN** ADR-0028's `traits:` block holds no `reading_time` key
- **THEN** the check says the reading budgets are ADR-0029's, and does not fail on them
