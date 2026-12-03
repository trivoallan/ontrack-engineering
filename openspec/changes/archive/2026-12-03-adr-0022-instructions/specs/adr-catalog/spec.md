## ADDED Requirements

### Requirement: Instructions for agents on ADR-0022
ADR-0022 SHALL hold an `instructions:` list in its frontmatter that names `review.by` and never quotes a ruled value: open the pull request ready for review and approve none; when `review.by` is `maintainer`, merge nothing even when asked to, `--auto` included, and give the merge command instead; when it is `peer` or `agent`, when the agent may merge. Adding them SHALL NOT change its `revision`.

#### Scenario: Strict refusal
- **WHEN** ADR-0022's frontmatter is read
- **THEN** its `instructions:` list names `review.by`, says "even when asked to", and names `--auto`

#### Scenario: Revision unchanged
- **WHEN** ADR-0022 is read after this change
- **THEN** its `revision` is 4

#### Scenario: Prose agrees
- **WHEN** the list under "What ontrack-engineering fixes, whatever you rule" in ADR-0022 is read
- **THEN** it says that with `maintainer` the agent merges nothing even when the maintainer asks it to, and gives the merge command instead
