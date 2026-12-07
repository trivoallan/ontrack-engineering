# Spec Delta

## ADDED Requirements

### Requirement: ADR-0028 reading-time check
`ontrack-engineering-check ADR-0028` SHALL read `writing.reading_time`.
It SHALL report every fault in one run, as the glossary part of the
check already does. For `adr` and `change`, when the value is a number N:
- it SHALL fail when `.vale/styles/ReadingTime/<Type>.yml` (`Adr.yml`, `Change.yml`) is not tracked, or differs from the rule the package writes for N: a Vale `metric` rule, level `warning`, formula `words / 200`, condition `> N`, whose message gives the reading time and the budget;
- it SHALL fail when `.vale.ini` has no section for the files the budget covers that enables that rule: `[docs/adr/local/*.md]` for `adr`, `[openspec/changes/*/*.md]` for `change`;
- it SHALL fail when `.vale.ini` sets `MinAlertLevel` above `warning`, which would hide the rule;
- on each of these faults, it SHALL print the exact file content or `.vale.ini` lines to write.

With `none`, it SHALL say that the budget has nothing to check. For
`change`, when ADR-0016 does not rule `changes.framework: openspec`, it
SHALL say that `change` has no files to check, and not fail. For
`pull_request`, it SHALL say that pull request bodies are not checked.

An empty `writing.reading_time` key, or a value that is neither a positive
integer nor `none`, SHALL fail and name the key. When `writing.glossary` is
`none` and a budget is a number, the check SHALL still verify that budget.
The check SHALL NOT run Vale, and MUST NOT create, modify or delete any
file.

#### Scenario: Budget wired
- **WHEN** ADR-0028 rules `adr: 3`, and the repository tracks `.vale/styles/ReadingTime/Adr.yml` as the package writes it for 3, and a `.vale.ini` with `MinAlertLevel = warning` and a `[docs/adr/local/*.md]` section enabling `ReadingTime.Adr`
- **THEN** the check does not fail on `adr`

#### Scenario: Rule missing
- **WHEN** ADR-0028 rules `adr: 3` and `.vale/styles/ReadingTime/Adr.yml` is not tracked
- **THEN** the check exits non-zero and prints the rule's content

#### Scenario: Budget changed, rule not
- **WHEN** ADR-0028 rules `adr: 4` and the tracked rule's condition is `> 3`
- **THEN** the check exits non-zero and prints the rule for 4

#### Scenario: Warnings hidden
- **WHEN** the rules are tracked and `.vale.ini` keeps `MinAlertLevel = error`
- **THEN** the check exits non-zero and says to set `MinAlertLevel = warning`

#### Scenario: No change framework
- **WHEN** ADR-0028 rules `change: 2` and ADR-0016 rules `changes.framework: none`
- **THEN** the check says `change` has no files to check and does not fail on it

#### Scenario: Empty key
- **WHEN** ADR-0028 is `accepted` with `writing.reading_time.adr` empty
- **THEN** the check exits non-zero and names `writing.reading_time.adr`

#### Scenario: No glossary, a budget
- **WHEN** ADR-0028 rules `glossary: none` and `adr: 3`
- **THEN** the check verifies the `adr` rule and its `.vale.ini` section
