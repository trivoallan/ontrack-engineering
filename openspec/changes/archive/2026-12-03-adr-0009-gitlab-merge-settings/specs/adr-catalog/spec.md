## MODIFIED Requirements

### Requirement: ADR-0009, ADR-0015 and ADR-0016 ship their check
ADR-0009, ADR-0015 and ADR-0016 SHALL each ship with
`check: npx --no-install ontrack-engineering-check <number>`, at their current
`revision`. Each how-to-rule block SHALL say that the line runs once the ADR
is `accepted`, what the check runs for each value, which tool it needs
installed, and what it does not check: for ADR-0009, that in GitHub Actions
it reads the repository's merge settings against `branching.merge` and
`branching.model` and needs `GH_TOKEN`, not outside it; that on GitLab it
reads them in GitLab CI with a `GITLAB_TOKEN` the project provides, and not
without it; that a tool branch (`release-please--…`, `releaser-pleaser--…`,
`dependabot/…`, `renovate/…`) has nothing to check only when ADR-0012 or ADR-0018
names its tool, so ADR-0012 and ADR-0018 are to be ruled with or before it, and that
`--branch <name>` may be appended; for ADR-0015, `secrets.storage`, that
`--from <ref>` may be appended, and that a local hook skipped with
`--no-verify` is what this check catches in CI; for ADR-0016, that it also
runs `openspec validate --all`.

#### Scenario: Check line without a revision bump
- **WHEN** ADR-0015 is read straight from ontrack-engineering after this change
- **THEN** it holds `check: npx --no-install ontrack-engineering-check ADR-0015` and its `revision` is `1`

#### Scenario: How-to-rule names the tool
- **WHEN** ADR-0015's how-to-rule block is read
- **THEN** it says the check runs `gitleaks` on the branch's commits and that `gitleaks` must be installed where it runs

#### Scenario: Unchecked keys named
- **WHEN** ADR-0009's how-to-rule block is read
- **THEN** it says the merge settings are not read outside CI, nor on GitLab without `GITLAB_TOKEN`

#### Scenario: Merge settings named
- **WHEN** ADR-0009's how-to-rule block is read
- **THEN** it says the check reads the repository's merge settings in GitHub Actions, that the step needs `GH_TOKEN`, and its `revision` is `2`

#### Scenario: Tool branches named
- **WHEN** ADR-0009's how-to-rule block is read
- **THEN** it says a branch starting with `release-please--`, `releaser-pleaser--`, `dependabot/` or `renovate/` has nothing to check only when ADR-0012 `delivery.release_tool` or ADR-0018 `dependencies.updater` names that tool, and tells the reader to rule those ADRs with or before it
