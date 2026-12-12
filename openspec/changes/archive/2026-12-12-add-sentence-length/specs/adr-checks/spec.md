## ADDED Requirements

### Requirement: ADR-0028 sentence-length check
`ontrack-engineering-check ADR-0028` SHALL read every `writing.sentence_length.<language>` key. When none is present, as in an ADR imported before revision 5, it SHALL say there is nothing to check until the repository rules it, and not fail. For each key:
- empty, it SHALL fail and name the key; neither a positive integer nor `none`, it SHALL fail and name the key and value; `none`, it SHALL say there is nothing to check;
- a number N, it SHALL fail when `.vale/styles/SentenceLength/<Language>.yml` is not tracked or differs from the rule the package writes for N: a Vale `occurrence` rule, level `warning`, `scope: sentence`, `max: N`, whose token counts a word as the reading-time rule does; it SHALL print that content;
- a number, it SHALL fail when no `.vale.ini` section sets `SentenceLength.<Language> = YES`, and print a section to add; it SHALL NOT require particular sections;
- it SHALL fail when `.vale.ini` sets `MinAlertLevel = error`, which hides the warnings.

The check SHALL NOT run Vale, and MUST NOT create, modify or delete any file.

#### Scenario: Language wired
- **WHEN** ADR-0028 rules `english: 25` and `french: none`, the repository tracks `SentenceLength/English.yml` as the package writes it for 25, and `.vale.ini` enables it in `[adr/*.md]` with `MinAlertLevel = warning`
- **THEN** the check does not fail on `sentence_length`

#### Scenario: Rule missing
- **WHEN** ADR-0028 rules `french: 25` and `SentenceLength/French.yml` is not tracked
- **THEN** the check exits non-zero and prints the rule's content

#### Scenario: Imported before revision 5
- **WHEN** ADR-0028's `traits:` block holds no `sentence_length` key
- **THEN** the check says there is nothing to check until the repository rules it, and does not fail on it
