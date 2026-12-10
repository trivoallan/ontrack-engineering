## ADDED Requirements

### Requirement: ADR-0028 budgets a track's ADRs
ADR-0028 SHALL be at revision 4 and hold `writing.reading_time.track` in
its `traits:` block. Its recommendation table SHALL recommend leaving it
empty, which takes the value of `adr`, and SHALL say it covers each ADR
of a track the repository publishes, counting only `## Context` and
`## Decision`. Its keys paragraph SHALL name `track` as the one
`reading_time` key that may be empty. Its Revisions entry SHALL say
nothing is to be ruled on again.

#### Scenario: Key and default
- **WHEN** ADR-0028's `traits:` block and recommendation table are read
- **THEN** they hold `writing.reading_time.track`, recommended empty to take the value of `adr`, and its `revision` is `4`
