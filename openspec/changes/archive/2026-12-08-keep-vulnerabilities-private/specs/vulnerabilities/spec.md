## ADDED Requirements

### Requirement: Vulnerabilities are reported privately
The repository SHALL have a `SECURITY.md` at its root that tells a
reporter to use GitHub's private vulnerability reporting and not a public
issue, and private vulnerability reporting SHALL be enabled.

#### Scenario: A reporter looks for the channel
- **WHEN** someone opens the repository's security policy
- **THEN** it names private vulnerability reporting as the channel and asks for no public issue

#### Scenario: Setting read
- **WHEN** `gh api repos/trivoallan/ontrack-engineering/private-vulnerability-reporting` runs
- **THEN** it returns `{"enabled":true}`
