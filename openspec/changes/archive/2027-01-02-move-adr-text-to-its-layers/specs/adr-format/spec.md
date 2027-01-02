## ADDED Requirements

### Requirement: Where an ADR's text lives
Any spec that asks an ADR, its Decision or its how-to-rule block to say
something SHALL be satisfied when one of these layers says it:
- the ADR's Context or Decision;
- the ADR's text after its References;
- a page under `docs/how-to/` or `docs/evidence/` that the ADR links by its address on the ontrack-engineering repository;
- the output of the ADR's check, for what the check reads.

These SHALL NOT leave the ADR's Decision: its numbered rules, and the
recommended value of each key with its reason. These SHALL NOT leave the ADR:
its keys with their allowed values, what `rejected` means, and its Revisions
list.

#### Scenario: A procedure moves to a how-to page
- **WHEN** `adr-catalog` asks ADR-0028 to show a `commit-msg` hook, and the hook is in a how-to page that ADR-0028 links
- **THEN** the requirement is met

#### Scenario: A page nobody can reach
- **WHEN** a statement asked of an ADR is only in a page the ADR does not link
- **THEN** the requirement is not met

### Requirement: Moving text changes no convention
Moving text between layers SHALL NOT change a key, a recommended value, a
numbered rule or an instruction, nor raise `revision`.

#### Scenario: A rule stays
- **WHEN** an ADR is shortened
- **THEN** its Decision still holds each of its numbered rules, and `ontrack plan` reports it unchanged in every repository that imports it
