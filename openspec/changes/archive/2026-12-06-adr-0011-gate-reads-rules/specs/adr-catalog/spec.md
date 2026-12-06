## MODIFIED Requirements

### Requirement: Wiring ADRs ship their check
ADR-0008, ADR-0010, ADR-0011, ADR-0012, ADR-0018, ADR-0021 and ADR-0024
SHALL
each ship with `check: npx --no-install ontrack-engineering-check <number>`, at their
current `revision`. Each how-to-rule block SHALL say that the line runs once
the ADR is `accepted`, which files the check looks for, that it checks
presence only, and that a value it has no row for passes with "nothing to
check". ADR-0011's SHALL add, from revision 7, that with `forge.gate: blocking`
the check reads in CI the setting that makes the pipeline required (a
ruleset requiring a status check on GitHub, "Pipelines must succeed" on
GitLab), and, from revision 2, that with
`forge.audit: zizmor` the check also runs zizmor on the workflows, so for
that key it checks content, not presence.

#### Scenario: Check line without a revision bump
- **WHEN** ADR-0018 is read straight from ontrack-engineering after this change
- **THEN** it holds `check: npx --no-install ontrack-engineering-check ADR-0018` and its `revision` is `1`

#### Scenario: How-to-rule names the files
- **WHEN** ADR-0018's how-to-rule block is read
- **THEN** it names `.github/dependabot.yml` for `dependabot` and says that `none` has nothing to check

#### Scenario: Gate setting named
- **WHEN** ADR-0011's how-to-rule block is read
- **THEN** it says that with `blocking` the check reads the ruleset in GitHub Actions, and its `revision` is `7`
