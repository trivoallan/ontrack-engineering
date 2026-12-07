# Spec Delta

## ADDED Requirements

### Requirement: Instructions for agents on ADR-0011
ADR-0011 SHALL hold one instruction: take the commit SHA an action is
pinned to from the action's repository (`git ls-remote`, the dereferenced
`^{}` line for an annotated tag), never from memory. When the SHA cannot
be read, the agent SHALL leave the pin out and say which pins are missing,
rather than write a SHA it has not read. Adding the instruction SHALL NOT
change ADR-0011's `revision`.

#### Scenario: Pin read from the source
- **WHEN** ADR-0011's frontmatter is read
- **THEN** its `instructions:` list names `git ls-remote`, `^{}` and "never from memory"

#### Scenario: Offline agent
- **WHEN** an agent writing a workflow cannot reach the action's repository
- **THEN** the instruction has it say which pins are missing instead of writing a SHA it has not read

#### Scenario: Revision unchanged
- **WHEN** ADR-0011 is read after this change
- **THEN** its `revision` is 7
