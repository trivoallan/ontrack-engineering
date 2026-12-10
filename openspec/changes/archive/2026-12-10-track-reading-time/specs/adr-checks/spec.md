## MODIFIED Requirements

### Requirement: ADR-0028 reading-time check
`ontrack-engineering-check ADR-0028` SHALL read `writing.reading_time`.
It SHALL report every fault in one run, as the glossary part of the
check already does. For `adr`, `change`, `docs` and `track`, when the value is a number N:
- it SHALL fail when `.vale/styles/ReadingTime/<Type>.yml` (`Adr.yml`, `Change.yml`, `Docs.yml`, `Track.yml`) is not tracked, or differs from the rule the package writes for N: a Vale `script` rule, level `warning`, `scope: raw`, that counts the words of the file outside its frontmatter, fenced code, HTML comments and link targets, table cells included, and warns past N × 200 words with a message that gives the reading time and the budget; for `track`, the same rule counts only the lines under `## Context` and `## Decision`, up to the next `## ` heading, and its message names them;
- it SHALL fail when `.vale.ini` has no section for the files the budget covers that enables that rule: `[docs/adr/local/*.md]` for `adr`, `[openspec/changes/*/{proposal,design,tasks}.md]` for `change`, `[<docs.root>/**/*.{md,mdx}]` for `docs`, or `[<docs.root>/**/*.md]` when the documentation root tracks no `.mdx` file, `[<ontrack.adr>/*.md]` for `track`;
- for `docs`, when `docs/adr/` lies under the documentation root, it SHALL fail when `.vale.ini` has no `[docs/adr/*/*.md]` section setting `ReadingTime.Docs = NO`, which keeps the ADRs out of the documentation budget;
- for `change`, it SHALL fail when `.vale.ini` has no `[openspec/changes/archive/**/*.md]` section setting `ReadingTime.Change = NO`: Vale's `*` crosses folders, so the archive matches the `change` section;
- it SHALL fail when `.vale.ini` sets `MinAlertLevel` above `warning`, which would hide the rule;
- on each of these faults, it SHALL print the exact file content or `.vale.ini` lines to write.

With `none`, it SHALL say that the budget has nothing to check. For
`change`, when ADR-0016 does not rule `changes.framework: openspec`, it
SHALL say that `change` has no files to check, and not fail. For
`docs`, when ADR-0008 rules no `docs.root`, it SHALL say that `docs` has
no files to check, and not fail. For
`pull_request`, it SHALL say that pull request bodies are not checked. For
`track`, when `package.json` names no `ontrack.adr` folder, it SHALL say
that `track` has no files to check, and not fail. A `track` key that is
absent or empty SHALL take the value of `adr`, and the check SHALL say so.

An empty `writing.reading_time` key other than `track`, or a value that is neither a positive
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

#### Scenario: Documentation budget wired
- **WHEN** ADR-0008 rules `docs.root: docs`, ADR-0028 rules `docs: 5`, `Docs.yml` is tracked as the package writes it for 5, and `.vale.ini` enables `ReadingTime.Docs` in `[docs/**/*.{md,mdx}]` and turns it off in `[docs/adr/*/*.md]`
- **THEN** the check does not fail on `docs`

#### Scenario: ADRs not left out
- **WHEN** ADR-0028 rules `docs: 5` with `docs.root: docs`, and `.vale.ini` has no `[docs/adr/*/*.md]` section
- **THEN** the check exits non-zero and prints the section that sets `ReadingTime.Docs = NO`

#### Scenario: No documentation root
- **WHEN** ADR-0028 rules `docs: 5` and ADR-0008 rules no `docs.root`
- **THEN** the check says `docs` has no files to check and does not fail on it

#### Scenario: Archive left in the change budget
- **WHEN** ADR-0028 rules `change: 2`, ADR-0016 rules `changes.framework: openspec`, and `.vale.ini` enables `ReadingTime.Change` with no `[openspec/changes/archive/**/*.md]` section setting it to `NO`
- **THEN** the check exits non-zero and prints that section

#### Scenario: MDX pages left out
- **WHEN** ADR-0028 rules `docs: 5` with `docs.root: docs`, the repository tracks `docs/tutorial.mdx`, and `.vale.ini` enables `ReadingTime.Docs` in `[docs/**/*.md]` only
- **THEN** the check exits non-zero and prints the `[docs/**/*.{md,mdx}]` section

#### Scenario: No MDX, old section
- **WHEN** ADR-0028 rules `docs: 5` with `docs.root: docs`, the repository tracks no `.mdx` file under `docs/`, and `.vale.ini` enables `ReadingTime.Docs` in `[docs/**/*.md]`
- **THEN** the check does not fail on `docs`

#### Scenario: Tables counted
- **WHEN** Vale runs the rule the package writes for 2 on a page whose only content is a table of 600 words
- **THEN** it warns `Reading time is 3.02 min, over the 2-minute budget.` or the time the page's words give

#### Scenario: Track takes the adr budget
- **WHEN** ADR-0028 rules `adr: 3` and leaves `track` empty, and `package.json` holds `"ontrack": { "adr": "adr" }`
- **THEN** the check expects `.vale/styles/ReadingTime/Track.yml` as the package writes it for 3 and an `[adr/*.md]` section enabling `ReadingTime.Track`

#### Scenario: Not a track
- **WHEN** ADR-0028 rules `adr: 3` and `package.json` names no `ontrack.adr` folder
- **THEN** the check says that `track` has no files to check, and does not fail on it

#### Scenario: Only the sections read to rule
- **WHEN** Vale runs the `track` rule for 2 on an ADR whose Context and Decision hold 300 words and whose Consequences hold 900
- **THEN** it does not warn
