## ADDED Requirements

### Requirement: ADR-0014 labels check
`ontrack-engineering-check ADR-0014` SHALL compare `tracking.signals` and `tracking.labels` with the
labels of `tracking.project`, and SHALL NOT write to the forge.

- With both lists `[]`, it SHALL pass. With a key absent, as in a ruling taken at revision 2, it SHALL pass and say what to rule on. An empty key SHALL fail.
- It SHALL fail, before reading the forge, on an entry without `name` or `means`, a `means` over 100 characters, or a name declared twice, in one list or across the two, whatever its case.
- With `tracking.tool` at `linear`, `jira` or `none`, it SHALL read nothing and exit `78`.
- With `github-issues`, it SHALL read the labels with `gh` in GitHub Actions, and match names whatever their case. With `gitlab-issues`, it SHALL read them with `curl` and `GITLAB_TOKEN` in GitLab CI, parent groups' labels included.
- It SHALL fail when a declared label is missing or its description differs from `means`, and print the `gh` or `glab` command that fixes it. For a GitLab label inherited from a parent group, it SHALL say to change it there instead.
- It SHALL exit `78`, and say why, when the labels cannot be read: outside the forge's CI, without the tool or the token, or when the API fails.
- It SHALL NOT report a label of the forge that is not declared.

#### Scenario: Labels match
- **WHEN** `tracking.signals` declares `ontrack`, `tracking.labels` is `[]`, and the repository holds it with `means` as its description
- **THEN** the check exits `0` and names no other label

#### Scenario: Missing label
- **WHEN** a declared label is not in the repository
- **THEN** the check exits `1`, prints a `gh label create` command with its name and description, and runs no such command

#### Scenario: Another description
- **WHEN** a declared label has no description on GitHub
- **THEN** the check exits `1` and prints a `gh label edit` command

#### Scenario: Imported before revision 3
- **WHEN** ADR-0014's ruling holds neither `tracking.signals` nor `tracking.labels`
- **THEN** the check exits `0` and says to rule each key

#### Scenario: One label in both lists
- **WHEN** `ontrack` is in `tracking.signals` and in `tracking.labels`
- **THEN** the check exits `1` and names the list that already holds it

#### Scenario: Forge not read
- **WHEN** the check runs outside GitHub Actions with `github-issues`, or `gh api` fails
- **THEN** it exits `78` and says the labels are not read

#### Scenario: Another tracker
- **WHEN** `tracking.tool` is `jira` and a label is declared
- **THEN** the check exits `78` and calls neither `gh` nor `curl`

## MODIFIED Requirements

### Requirement: Checks on a GitLab forge
The checks SHALL read `forge.vendor` from the repository's ADR-0011, in a
copy read as a ruling. An absent key, or no such copy, SHALL read as
`github`. When the key is present and is neither `github` nor `gitlab`,
the ADR-0011 check SHALL fail and name both values.

With `gitlab`:
- ADR-0011 `forge.gate: blocking` or `informative` SHALL require a tracked `.gitlab-ci.yml` at the root. With `blocking`, the check SHALL read "Pipelines must succeed" as the requirement "ADR-0011 gate check" says;
- ADR-0011 `forge.audit: zizmor` SHALL fail and say zizmor reads GitHub Actions workflows only;
- ADR-0011 `forge.integration: queue` SHALL fail and say merge trains are not in Community Edition;
- ADR-0011 `forge.integration: up-to-date` or `none` SHALL print that the merge settings and triggers are not read on GitLab, `up-to-date` still requiring `forge.gate: blocking`;
- the ADR-0022 deny part SHALL require `glab mr approve` and, with `maintainer`, `glab mr merge` and its alias `glab mr accept`, in place of the `gh` commands;
- the ADR-0022 ruleset part SHALL print that protected branches are not read on GitLab, and SHALL NOT call `gh`;
- a row that reads only files under `.github/` (ADR-0012, ADR-0018, ADR-0021, ADR-0024) SHALL print `<number>: <trait> is <value>, not measured on GitLab, not checked`, and SHALL NOT fail.

No line printed with `gitlab` SHALL say that a forge setting was found,
except the settings read through the GitLab API with `GITLAB_TOKEN` (ADR-0009's
merge settings, ADR-0011's "Pipelines must succeed", ADR-0014's labels).

#### Scenario: Vendor absent
- **WHEN** an accepted ADR-0011 has no `forge.vendor`
- **THEN** every check behaves as with `github`

#### Scenario: Unknown vendor
- **WHEN** ADR-0011 holds `forge.vendor: gitea`
- **THEN** the ADR-0011 check exits non-zero and names `github` and `gitlab`

#### Scenario: Gate on GitLab
- **WHEN** `forge.vendor` is `gitlab`, `forge.gate` is `blocking` and `.gitlab-ci.yml` is tracked
- **THEN** the gate passes and, outside GitLab CI, the output says the merge checks are not read

#### Scenario: No pipeline file on GitLab
- **WHEN** `forge.vendor` is `gitlab`, `forge.gate` is `blocking` and no `.gitlab-ci.yml` is tracked
- **THEN** the ADR-0011 check exits non-zero and names `.gitlab-ci.yml`

#### Scenario: Queue on GitLab
- **WHEN** `forge.vendor` is `gitlab` and `forge.integration` is `queue`
- **THEN** the ADR-0011 check exits non-zero

#### Scenario: zizmor on GitLab
- **WHEN** `forge.vendor` is `gitlab` and `forge.audit` is `zizmor`
- **THEN** the ADR-0011 check exits non-zero and does not run zizmor

#### Scenario: gh denies do not count on GitLab
- **WHEN** `forge.vendor` is `gitlab`, `review.by` is `maintainer`, and the settings deny only `gh pr review` and `gh pr merge`
- **THEN** the ADR-0022 check exits non-zero and names `glab mr approve`, `glab mr merge` and `glab mr accept`

#### Scenario: Alias left open
- **WHEN** `forge.vendor` is `gitlab`, `review.by` is `maintainer`, and the settings deny `glab mr approve` and `glab mr merge` only
- **THEN** the ADR-0022 check exits non-zero and names `glab mr accept`

#### Scenario: Unmeasured row
- **WHEN** `forge.vendor` is `gitlab` and ADR-0024 rules `code_scanning.tool: semgrep`
- **THEN** the output says `not measured on GitLab, not checked` and the check exits `0`

#### Scenario: Row that holds on any forge
- **WHEN** `forge.vendor` is `gitlab`, ADR-0018 rules `dependencies.updater: renovate` and no Renovate file is tracked
- **THEN** the ADR-0018 check exits non-zero

#### Scenario: ADR-0011 rejected
- **WHEN** ADR-0011 is `rejected`
- **THEN** the checks read the vendor as `github`, and in GitLab CI the ADR-0022 check prints `ruleset not read outside GitHub Actions`
