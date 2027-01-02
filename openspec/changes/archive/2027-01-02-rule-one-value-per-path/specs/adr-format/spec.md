## ADDED Requirements

### Requirement: One value per path
A trait key that an ADR declares as accepting it SHALL hold either one value
or a map from paths to values. A path SHALL be a directory written from the
repository's root, ending with `/`, with no glob and no `.`, `..` or empty
segment. The longest path that holds a file SHALL give that file's value. An
optional `default` entry SHALL give the value of every file no path holds;
without it, nothing is decided for those files. The map SHALL name at least
one path. ADR-0001's rule 10 SHALL describe this form, and one of its
`instructions:` SHALL tell agents how to read it. When a directory moves, its
path in a ruled ADR MAY follow.

#### Scenario: Two parts
- **WHEN** ADR-0003 rules `architecture.pattern` with `backend/: hexagonal` and `frontend/: layered`
- **THEN** the pattern of `backend/src/a.py` is `hexagonal`, and nothing is decided for `scripts/b.sh`

#### Scenario: Nested paths
- **WHEN** a key holds `backend/` and `backend/web/`
- **THEN** `backend/web/c.ts` takes the value of `backend/web/`

## MODIFIED Requirements

### Requirement: Schema check
`adr/.mdschema.yml` SHALL check that a ruled ADR carries its ruling:
`status` is `accepted` or `rejected`, `date` is set, no trait key that is
present is empty, the sections above are present, and the sentence
`Everything below disappears when you rule` is gone. It checks the
consuming repository's ruled ADRs, through `ontrack-engineering-check ADR-0001`, so a
convention as ontrack-engineering ships it SHALL fail it; ADR-0001 SHALL pass it.
The keys that accept one value per path SHALL have no `type` and no `enum` in
it: `ontrack-engineering-check ADR-0001` validates them, empty ones included.

#### Scenario: Ruled file passes
- **WHEN** `mdschema check --schema adr/.mdschema.yml` runs on a ruled ADR with every trait filled
- **THEN** it reports no error

#### Scenario: Half-ruled file is named
- **WHEN** a consuming repository sets `status: accepted` but leaves a trait empty
- **THEN** the check reports that file and the empty key

#### Scenario: Shipped convention fails
- **WHEN** the schema is applied to a convention straight from ontrack-engineering
- **THEN** it reports the `proposed` status and the empty traits
