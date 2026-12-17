## ADDED Requirements

### Requirement: ADR-0034 personas check
`ontrack-engineering-check ADR-0034` SHALL read `personas.file` and `personas.minimum`, and fail when the file is not inside the repository, does not exist, or holds fewer lines starting with `## ` than the minimum. It SHALL fail when `personas.minimum` is not a whole number of 1 or more.

#### Scenario: Missing file
- **WHEN** `personas.file` is `docs/personas.md` and no such file exists
- **THEN** the check exits non-zero and names the file

#### Scenario: Enough personas
- **WHEN** the file holds as many `##` headings as the minimum
- **THEN** the check passes
