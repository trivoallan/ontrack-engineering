## ADDED Requirements

### Requirement: Domain of an ADR
Every ADR SHALL carry one `domain:` in its frontmatter: the name of the row
that lists it in the README's table of domains, written the same way.
Changing it SHALL NOT change `revision`.

#### Scenario: ADR without a domain
- **WHEN** a shipped ADR has no `domain:` in its frontmatter
- **THEN** `npm test` exits non-zero and names the file

#### Scenario: Import of one domain
- **WHEN** an empty repository subscribes to `Code` with ontrack 0.14.0 or later, and runs `ontrack apply`
- **THEN** it holds the ADRs of `Code`, those they require and ADR-0001, and no other

### Requirement: Requirements of an ADR
An ADR SHALL list another under `requires:`, as `[ADR-NNNN]`, only when its
text presumes the other's ruling. That is so when its premise or one of its
rules does not hold without that ruling, or when it asks for the other to be
ruled. It SHALL NOT list an ADR it only points to or sets apart from its
scope. Nor SHALL it list one that only gives the reason of a recommendation,
or that a value it does not recommend needs. An ADR that presumes none SHALL
carry no `requires:`. ADR-0001 SHALL
NOT be listed: it ships `accepted`, so ontrack always imports it. Changing the
list SHALL NOT change `revision`.

#### Scenario: A value ruled elsewhere
- **WHEN** ADR-0024 (code scanning) forbids a blocking scan without ADR-0011's `forge.gate: blocking`
- **THEN** ADR-0024 carries `requires: [ADR-0011]`

#### Scenario: A pointer
- **WHEN** ADR-0003 (software architecture) says that ADR-0010 rules how the architecture is documented
- **THEN** ADR-0003 carries no `requires:`

#### Scenario: Unknown requirement
- **WHEN** an ADR requires itself, ADR-0001, or an identifier no ADR of the track has
- **THEN** `npm test` exits non-zero and names the file and the entry
