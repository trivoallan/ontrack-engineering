## ADDED Requirements

### Requirement: A reading-load rule may block
The ADR-0028 and ADR-0029 checks SHALL count a `ReadingTime` or `ReadingLoad`
rule as enabled in a `.vale.ini` section when the section sets it to `YES` or to
`error`. Any other value SHALL count as not enabled.

#### Scenario: Rule at error
- **WHEN** ADR-0029 rules `adr: 2`, and `.vale.ini` sets `ReadingTime.Adr`, `ReadingLoad.References` and `ReadingLoad.CodeSpans` to `error` in `[docs/adr/local/*.md]`
- **THEN** the check passes

#### Scenario: Rule turned off
- **WHEN** the same section sets the rules to `NO`
- **THEN** the check exits non-zero and prints what to write
