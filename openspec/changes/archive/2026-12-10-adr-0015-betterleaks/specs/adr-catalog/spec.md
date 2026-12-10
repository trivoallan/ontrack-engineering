## ADDED Requirements

### Requirement: ADR-0015 names betterleaks
ADR-0015's how-to-rule block SHALL say that the check runs `gitleaks` or
`betterleaks`, whichever `secrets.guard` names, with the same command, and
that the hook command is the same for both. The recommended value of
`secrets.guard` SHALL stay `gitleaks`. ADR-0015 SHALL be at `revision` 3,
with a Revisions entry saying the keys are unchanged.

#### Scenario: Betterleaks named
- **WHEN** ADR-0015 is read straight from ontrack-engineering after this change
- **THEN** its how-to-rule block names `betterleaks`, its recommended `secrets.guard` is `gitleaks`, and its `revision` is `3`
