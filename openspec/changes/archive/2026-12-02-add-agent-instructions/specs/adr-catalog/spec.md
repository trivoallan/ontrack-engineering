## ADDED Requirements

### Requirement: Instructions for agents
ADR-0002 and ADR-0028 SHALL hold an `instructions:` list in their
frontmatter, each item one sentence for a coding agent that names the
trait keys it depends on and never quotes a value:
- ADR-0002: write each medium in the language its `localization.language` key rules (`default` when that key is empty), from the first draft, and do not write English to translate it;
- ADR-0028: write the term of the glossary at `writing.glossary`, never a form from the `avoid <language>` column of the language being written, in documentation, code comments, commit messages and pull requests;
- ADR-0028: for a technical term the glossary lacks, follow `writing.loanwords`, and propose an entry in a pull request, which a person accepts.

Adding them SHALL NOT change either ADR's `revision`. A test SHALL fail
when an instruction of any ADR names, in backticks, a dotted key under the
ADR's trait group that its `traits:` block does not hold.

#### Scenario: ADR-0002's instruction
- **WHEN** ADR-0002's frontmatter is read
- **THEN** its `instructions:` list names `localization.language`, says to write from the first draft, and says not to translate

#### Scenario: ADR-0028's instructions
- **WHEN** ADR-0028's frontmatter is read
- **THEN** its `instructions:` list names `writing.glossary` and `writing.loanwords`

#### Scenario: Revision unchanged
- **WHEN** ADR-0002 and ADR-0028 are read after this change
- **THEN** their `revision` is the one before it

#### Scenario: Instruction naming a missing key
- **WHEN** an instruction names `writing.vocabulary` and ADR-0028's traits hold only `writing.glossary` and `writing.loanwords`
- **THEN** the test fails and names the key
