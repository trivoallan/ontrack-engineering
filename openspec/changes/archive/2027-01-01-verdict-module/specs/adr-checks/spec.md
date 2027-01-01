## ADDED Requirements

### Requirement: One verdict per check
A check SHALL report every point it read, every point it could not read, and every fault, and one place SHALL turn them into the exit code: `1` when a point is at fault, else `78` when a point it needs was not read, else `0`. Faults SHALL go to standard error, and the rest to standard output. In the ADR-0009, ADR-0011, ADR-0016 and ADR-0030 checks, a part that cannot go on SHALL be a fault and SHALL NOT hide those of the other parts. When the only faults are those a tool printed, the check SHALL exit with that tool's code, save `78`, which becomes `1`.

#### Scenario: The branch rules cannot be read
- **WHEN** `GITHUB_ACTIONS` is `true`, `GITHUB_REPOSITORY` is not set, a workflow has a `paths:` filter and one of its jobs has no `timeout-minutes`
- **THEN** the ADR-0030 check exits `1`, and standard error holds both the missing timeout and why the rules were not read

#### Scenario: A fault and a point not read
- **WHEN** a check finds a fault and a point it needs but cannot read
- **THEN** it exits `1`, not `78`
