## ADDED Requirements

### Requirement: ADR-0028 rules sentence length
ADR-0028 SHALL be at revision 5 and hold `writing.sentence_length.english` and `writing.sentence_length.french` in its `traits:` block. Its Decision SHALL fix a fourth rule: one idea per sentence; three or more parallel items, or a sequence of steps, make a list; the reasoning stays in prose. Its recommendation table SHALL recommend `25` for both languages, citing GOV.UK and *Rédiger… simplement*. It SHALL hold three instructions: the glossary and loanwords merged into one, the sentence rule naming `writing.sentence_length`, and the reading-time budget. It SHALL say that the rule warns and that a later revision blocks, and that lists are not checked. Its Revisions entry SHALL say to rule on `writing.sentence_length`.

#### Scenario: Keys and recommendation
- **WHEN** ADR-0028's `traits:` block and recommendation table are read
- **THEN** they hold `writing.sentence_length.english` and `.french`, both recommended `25`, and its `revision` is `5`

#### Scenario: Three instructions
- **WHEN** ADR-0028's `instructions:` are read
- **THEN** there are three, and one names `writing.sentence_length`
