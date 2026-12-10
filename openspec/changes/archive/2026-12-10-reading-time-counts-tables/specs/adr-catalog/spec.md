## ADDED Requirements

### Requirement: ADR-0028 counts tables in the reading time
ADR-0028 SHALL be at revision 3. Its how-to-rule block SHALL say that each
reading-time rule is a Vale `script` rule that reads the raw file, so that
table cells count, and its Revisions entry SHALL say that the keys are
unchanged and that the rules are replaced with what the check prints.

#### Scenario: Script rule named
- **WHEN** ADR-0028's how-to-rule block is read
- **THEN** it names a Vale `script` rule, says table cells count, and its `revision` is `3`
