## ADDED Requirements

### Requirement: ADR-0028 puts the answer first
ADR-0028 SHALL be at revision 6 and hold `writing.summary.adr`, `writing.summary.change` and `writing.summary.track` in its `traits:` block. Its Decision SHALL fix a fifth rule: an ADR and a change proposal open on a `summary:` in their frontmatter, whose first sentence states the decision or the change. Its recommendation table SHALL recommend `40` for `adr` and `change`, and `track` empty to take the value of `adr`. It SHALL say that a ruled ADR may keep no summary, and that no instruction carries the rule. Every ADR the package ships SHALL hold a `summary:` of at most 40 words, and `.mdschema.yml` SHALL allow the field.

#### Scenario: Keys and summaries
- **WHEN** ADR-0028's `traits:` block and the package's ADRs are read
- **THEN** ADR-0028 holds the three `writing.summary` keys at `revision: 6`, and each ADR has a `summary:` within 40 words
