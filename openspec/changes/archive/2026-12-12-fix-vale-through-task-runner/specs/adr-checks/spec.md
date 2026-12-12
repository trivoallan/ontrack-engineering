## MODIFIED Requirements

### Requirement: ADR-0028 check
`ontrack-engineering-check ADR-0028` SHALL apply its `writing.glossary`
row and, unless the value is `none`, SHALL also verify the Vale wiring. One
run SHALL report every fault.
- It SHALL read the glossary and fail, naming the line, when the file holds no table; when the table has no language column, has a plain `avoid` column, or has an `avoid <language>` column with no `<language>` column; when a form listed under `avoid <language>` is also a value of the `<language>` column in any row, or is listed twice under the same `avoid <language>`; or when a row lists forms under `avoid <language>` and leaves its `<language>` cell empty.
- It SHALL compute the files the generator writes from that glossary and fail when one of them is not tracked or differs from it, saying to run `ontrack-engineering-glossary`, and when a file is tracked under a `.vale/styles/Glossary*/` directory that the generator would not write, saying to delete it.
- It SHALL fail when `.vale.ini` is not tracked or does not name the style of the documentation language: the `Glossary<Language>` style of ADR-0002's `localization.language.documentation`, or of `localization.language.default` when that key is empty, read as another ADR's ruling. When ADR-0002's ruling does not count, it SHALL say so and require `.vale.ini` to name at least one `Glossary<Language>` style the generator writes. It SHALL fail when the documentation language has no column in the glossary. When the generator writes no file for the documentation language's style, it SHALL say that language has nothing to check and not require `.vale.ini` to name that style; when it writes no file at all, it SHALL not require `.vale.ini` to name any.
- It SHALL fail when no workflow uses `vale-cli/vale-action` or `errata-ai/vale-action` with `fail_on_error: true` (the action passes on errors by default) or runs `vale` itself, directly or through a task: a step `mise run <task>` whose task in the tracked `mise.toml` has a `run` command starting with `vale`, or `npm|pnpm|yarn run <task>` whose `package.json` script starts with `vale`. When ADR-0011 rules `forge.vendor: gitlab`, it SHALL look for `vale` in `.gitlab-ci.yml` instead.
- It SHALL print that commit messages and pull request bodies are not checked.

The check SHALL NOT run Vale on the repository's prose: CI does. It MUST
NOT create, modify or delete any file in the repository.

#### Scenario: Ruled and wired
- **WHEN** ADR-0028 has `glossary: docs/glossary.md`, ADR-0002 rules `default: french`, and the repository tracks the glossary, the generated `GlossaryFrench` files, a `.vale.ini` naming `GlossaryFrench`, and a workflow using `vale-cli/vale-action` with `fail_on_error: true`
- **THEN** the check exits `0`, and says commit messages and pull request bodies are not checked

#### Scenario: Rule out of date
- **WHEN** an entry was added to the glossary and the generator was not run again
- **THEN** the check exits non-zero and says to run `ontrack-engineering-glossary`

#### Scenario: Stale style
- **WHEN** the glossary lost its `german` column and `.vale/styles/GlossaryGerman/Avoid.yml` is still tracked
- **THEN** the check exits non-zero and says to delete that file

#### Scenario: .vale.ini names another language
- **WHEN** ADR-0002 rules `documentation: french` and `.vale.ini` names only `GlossaryEnglish`
- **THEN** the check exits non-zero and names `GlossaryFrench`

#### Scenario: ADR-0002 not ruled
- **WHEN** ADR-0002 is `proposed` and `.vale.ini` names `GlossaryFrench`, which the generator writes
- **THEN** the check says ADR-0002 is not accepted and does not fail on `.vale.ini`

#### Scenario: Plain avoid column
- **WHEN** the glossary's table has an `avoid` column
- **THEN** the check exits non-zero, names the line, and says to name the language, as in `avoid french`

#### Scenario: Vale not in CI
- **WHEN** the glossary and the generated rules are tracked but no workflow runs Vale
- **THEN** the check exits non-zero

#### Scenario: Vale action that does not fail
- **WHEN** the only workflow running Vale uses `vale-cli/vale-action` without `fail_on_error: true`
- **THEN** the check exits non-zero

#### Scenario: Contradictory glossary
- **WHEN** one row has `gate` in its `french` column and another lists `gate` under `avoid french`
- **THEN** the check exits non-zero and names both lines

#### Scenario: Same form, two languages
- **WHEN** one row has `library` in its `english` column and another lists `library` under `avoid french`
- **THEN** the check does not fail on it: the form is avoided in French only

#### Scenario: No glossary
- **WHEN** ADR-0028 has `writing.glossary: none`
- **THEN** the check exits `0` and says `writing.glossary` has nothing to check

#### Scenario: Several faults in one run
- **WHEN** a rule is out of date and `.vale.ini` is not tracked
- **THEN** the check exits non-zero and its output holds both faults

#### Scenario: Documentation language with nothing to avoid
- **WHEN** ADR-0002 rules `default: english`, the glossary has an `english` column and no `avoid english` column, and `.vale.ini` names no Glossary style
- **THEN** the check says English has nothing to check and does not fail on `.vale.ini`

#### Scenario: Vale through a task
- **WHEN** the only workflow running Vale runs `mise run lint`, and `mise.toml` defines `[tasks.lint]` with `run = "vale $(git ls-files '*.md')"`
- **THEN** the check says that workflow runs Vale and does not fail on it
