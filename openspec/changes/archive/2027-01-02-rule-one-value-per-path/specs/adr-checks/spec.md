## ADDED Requirements

### Requirement: ADR-0001 check of the values per path
With `record-architecture-decisions.format: nygard`,
`ontrack-engineering-check ADR-0001` SHALL validate, in each ruled copy, the
keys that accept one value per path, whether they hold one value or a map. It
SHALL exit non-zero, naming the ADR, the key and the path when there is one, on
an empty value, a list, a value outside the key's closed set, a map that names
no path, a path not written as rule 10 asks, and a path that holds no tracked
file. An absent key SHALL pass. A path of a superseded copy SHALL NOT need a
tracked file. The check SHALL NOT judge whether the files under a path follow
its value.

#### Scenario: Two parts pass
- **WHEN** ADR-0003 rules `backend/: hexagonal` and `frontend/: layered`, and both directories hold a tracked file
- **THEN** the check exits `0`

#### Scenario: A directory is gone
- **WHEN** ADR-0003 rules `gone/: layered` and no tracked file is under `gone/`
- **THEN** the check exits non-zero and names `ADR-0003`, `architecture.pattern` and `gone/`

#### Scenario: Empty coverage target
- **WHEN** ADR-0007 is `accepted` and `tests.coverage_target` is empty
- **THEN** the check exits non-zero and says `tests.coverage_target` is not set

### Requirement: ADR-0012 check of a target per path
When `delivery.target` holds a map, the ADR-0012 check SHALL apply the row of
each entry's value to the files that entry covers: those whose longest listed
path it is, or, for `default`, those no path holds. It SHALL print one line per
entry, and exit non-zero when an entry is empty or its row fails.

#### Scenario: Image under its path
- **WHEN** `delivery.target` holds `backend/: container` and `frontend/: platform`, and `backend/Dockerfile` is tracked
- **THEN** the check names `backend/Dockerfile` and does not fail on `delivery.target`

#### Scenario: Image elsewhere
- **WHEN** `delivery.target` holds `backend/: container` and the only `Dockerfile` is at the root
- **THEN** the check exits non-zero and names `backend/`

## MODIFIED Requirements

### Requirement: The rulings come from ONTRACK_TRAITS
A check SHALL read every trait it acts on, its own ADR's and another ADR's,
from `ONTRACK_TRAITS`, the JSON object `ontrack check` passes to each
command (ontrack ADR-0037). It MUST NOT parse a traits block nor follow
`supersedes:` itself. One exception: the ADR-0001 check judges the repository's
copies of this package's ADRs, so it reads the values of the keys that accept
one value per path from each copy. A number, a boolean or null SHALL be read as text,
null as empty; a nested map SHALL be read as dotted keys
(`language.default`). A value that is not a JSON object SHALL make the
check exit `1` and say to run it through `npx ontrack check`.

#### Scenario: The handed rulings win over the files
- **WHEN** ADR-0006's copy rules `commits.tool: commitlint` and `ONTRACK_TRAITS` is `{"commits":{"tool":"none"}}`
- **THEN** the check prints that `commits.tool` is `none`, with nothing to check, and exits `0`

#### Scenario: A number read as text
- **WHEN** `ONTRACK_TRAITS` holds `"review":{"by":"agent","approvals":0}`
- **THEN** the ADR-0022 check reads `review.approvals` as `0` and accepts it

#### Scenario: Not a JSON object
- **WHEN** `ONTRACK_TRAITS` is `[]`
- **THEN** the check exits `1` and says to run it through `npx ontrack check`
