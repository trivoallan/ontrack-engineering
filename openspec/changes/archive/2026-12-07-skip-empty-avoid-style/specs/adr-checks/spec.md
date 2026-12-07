# Spec Delta

## MODIFIED Requirements

### Requirement: Glossary generator
The package SHALL ship `ontrack-engineering-glossary <glossary path>`,
which reads the glossary at the path given (the value ADR-0028 rules in
`writing.glossary`) and, for each language column, writes the files of a Vale style
`.vale/styles/Glossary<Language>/`, the language name with its first
letter in capitals:
- `Avoid.yml`, a Vale `substitution` rule, level `error`, case-insensitive, mapping each form of that language's `avoid <language>` column, escaped since Vale reads swap keys as regular expressions, to the row's value in that language's column, written only when that language has at least one form to avoid: Vale refuses a `substitution` rule with no swap;
- `Typography.yml`, when the package holds typography rules for that language: an `existence` rule, level `error`.

The package SHALL hold typography rules for French only, in one table that
maps a language to its rules, so that adding a language adds an entry and
no code. For French, the rule SHALL flag a straight double quote and the
English quotes `“` and `”` in prose; a letter directly followed by `;`,
`:`, `!` or `?` and then a space or the end of the line; and a `«` not
followed by a space or a `»` not preceded by one. A plain space and a
no-break space (U+00A0, U+202F) SHALL both count as a space. It SHALL NOT
flag a time (`10:30`), a ratio (`16:9`), a URL (`https://`), or anything
Vale treats as code.

Its output SHALL depend only on the glossary's content, so that running it
twice writes the same bytes. It SHALL refuse the glossary faults the
ADR-0028 check refuses, and write nothing then. It SHALL NOT delete files:
the check reports stale ones. It SHALL be shipped as JavaScript under the
same terms as `ontrack-engineering-check`.

#### Scenario: A term kept in English
- **WHEN** a row has `gate` in its `english` and `french` columns and `contrôle d'approbation` under `avoid french`
- **THEN** `GlossaryFrench/Avoid.yml` maps `contrôle d'approbation` to `gate`, and `GlossaryEnglish/Avoid.yml` does not mention it

#### Scenario: A term translated
- **WHEN** a row has `container` in `english`, `conteneur` in `french`, and `containeur` under `avoid french`
- **THEN** `GlossaryFrench/Avoid.yml` maps `containeur` to `conteneur`

#### Scenario: A calque
- **WHEN** a row has `address an issue` in `english`, `résoudre un problème` in `french`, and `adresser un problème` under `avoid french`
- **THEN** `GlossaryFrench/Avoid.yml` maps `adresser un problème` to `résoudre un problème`

#### Scenario: Typography for French only
- **WHEN** the glossary has `english` and `french` columns
- **THEN** the generator writes `GlossaryFrench/Typography.yml` and no `GlossaryEnglish/Typography.yml`

#### Scenario: French typography
- **WHEN** Vale lints, with `GlossaryFrench`, a French file holding `Attention: le "gate" bloque!`, `à 10:30`, `https://example.org` and `` `a:b` ``
- **THEN** it reports the colon after `Attention`, both straight quotes and the `!`, and nothing else

#### Scenario: Stable output
- **WHEN** the generator runs twice on the same glossary
- **THEN** both runs write the same bytes

#### Scenario: Faulty glossary
- **WHEN** the glossary has a plain `avoid` column
- **THEN** the generator exits non-zero and writes no file

#### Scenario: A language with nothing to avoid
- **WHEN** the glossary has `english`, `french` and `avoid french` columns and no `avoid english` column
- **THEN** the generator writes `GlossaryFrench/Avoid.yml` and `GlossaryFrench/Typography.yml`, and nothing under `GlossaryEnglish/`

### Requirement: ADR-0028 check
`ontrack-engineering-check ADR-0028` SHALL apply its `writing.glossary`
row and, unless the value is `none`, SHALL also verify the Vale wiring. One
run SHALL report every fault.
- It SHALL read the glossary and fail, naming the line, when the file holds no table; when the table has no language column, has a plain `avoid` column, or has an `avoid <language>` column with no `<language>` column; when a form listed under `avoid <language>` is also a value of the `<language>` column in any row, or is listed twice under the same `avoid <language>`; or when a row lists forms under `avoid <language>` and leaves its `<language>` cell empty.
- It SHALL compute the files the generator writes from that glossary and fail when one of them is not tracked or differs from it, saying to run `ontrack-engineering-glossary`, and when a file is tracked under a `.vale/styles/Glossary*/` directory that the generator would not write, saying to delete it.
- It SHALL fail when `.vale.ini` is not tracked or does not name the style of the documentation language: the `Glossary<Language>` style of ADR-0002's `localization.language.documentation`, or of `localization.language.default` when that key is empty, read as another ADR's ruling. When ADR-0002's ruling does not count, it SHALL say so and require `.vale.ini` to name at least one `Glossary<Language>` style the generator writes. It SHALL fail when the documentation language has no column in the glossary. When the generator writes no file for the documentation language's style, it SHALL say that language has nothing to check and not require `.vale.ini` to name that style; when it writes no file at all, it SHALL not require `.vale.ini` to name any.
- It SHALL fail when no workflow uses `vale-cli/vale-action` or `errata-ai/vale-action` with `fail_on_error: true` (the action passes on errors by default) or runs `vale` itself. When ADR-0011 rules `forge.vendor: gitlab`, it SHALL look for `vale` in `.gitlab-ci.yml` instead.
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
