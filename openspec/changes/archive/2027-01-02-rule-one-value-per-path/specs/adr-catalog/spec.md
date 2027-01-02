## ADDED Requirements

### Requirement: Keys that accept one value per path
`architecture.pattern` (ADR-0003), `languages.main.name` (ADR-0004),
`validation.boundary` (ADR-0005), `tests.coverage_target` (ADR-0007) and
`delivery.target` (ADR-0012) SHALL accept one value per path, and the table of
keys of each ADR SHALL say so. No other key SHALL accept it. ADR-0011's `image`
stage and ADR-0021 SHALL apply as soon as one path of `delivery.target` holds
a value they name.

#### Scenario: A ruling taken before
- **WHEN** a repository ruled ADR-0003 `hexagonal` at revision 1 and runs `ontrack plan`
- **THEN** ADR-0003 is reported `carried`

#### Scenario: One path ships an image
- **WHEN** `delivery.target` holds `backend/: container` and `frontend/: platform`
- **THEN** ADR-0011's `image` stage exists, and ADR-0021 applies
