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
or that a value it does not recommend needs. Changing the list SHALL NOT change `revision`.

Every ADR but ADR-0001 SHALL list ADR-0001, whose steps it is ruled by.
`ontrack apply` always imports ADR-0001, but `ontrack add` brings only what an
ADR requires. ADR-0001 SHALL carry no `requires:`.

#### Scenario: A value ruled elsewhere
- **WHEN** ADR-0024 (code scanning) forbids a blocking scan without ADR-0011's `forge.gate: blocking`
- **THEN** ADR-0024 carries `requires: [ADR-0001, ADR-0011]`

#### Scenario: A pointer
- **WHEN** ADR-0003 (software architecture) says that ADR-0010 rules how the architecture is documented
- **THEN** ADR-0003 does not list ADR-0010 under `requires:`

#### Scenario: One ADR added alone
- **WHEN** a repository that holds no ADR of the track runs `ontrack add ontrack-engineering ADR-0006`
- **THEN** it holds ADR-0006 and ADR-0001, and the link to the ruling steps works

#### Scenario: Unknown requirement
- **WHEN** an ADR requires itself or an identifier no ADR of the track has, or does not require ADR-0001
- **THEN** `npm test` exits non-zero and names the file
