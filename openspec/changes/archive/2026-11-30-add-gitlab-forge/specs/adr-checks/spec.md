# Spec Delta

## ADDED Requirements

### Requirement: Checks on a GitLab forge
The checks SHALL read `forge.vendor` from the repository's ADR-0011, in a
copy read as a ruling. An absent key, or no such copy, SHALL read as
`github`. When the key is present and is neither `github` nor `gitlab`,
the ADR-0011 check SHALL fail and name both values.

With `gitlab`:
- ADR-0011 `forge.gate: blocking` or `informative` SHALL require a tracked `.gitlab-ci.yml` at the root, and SHALL print that "Pipelines must succeed" is not verified;
- ADR-0011 `forge.audit: zizmor` SHALL fail and say zizmor reads GitHub Actions workflows only;
- ADR-0011 `forge.integration: queue` SHALL fail and say merge trains are not in Community Edition;
- ADR-0011 `forge.integration: up-to-date` or `none` SHALL print that the merge settings and triggers are not read on GitLab, `up-to-date` still requiring `forge.gate: blocking`;
- the ADR-0022 deny part SHALL require `glab mr approve` and, with `maintainer`, `glab mr merge` and its alias `glab mr accept`, in place of the `gh` commands;
- the ADR-0022 ruleset part SHALL print that protected branches are not read on GitLab, and SHALL NOT call `gh`;
- a row that reads only files under `.github/` (ADR-0012, ADR-0018, ADR-0021, ADR-0024) SHALL print `<number>: <trait> is <value>, not measured on GitLab, not checked`, and SHALL NOT fail.

No line printed with `gitlab` SHALL say that a forge setting was found.

#### Scenario: Vendor absent
- **WHEN** an accepted ADR-0011 has no `forge.vendor`
- **THEN** every check behaves as with `github`

#### Scenario: Unknown vendor
- **WHEN** ADR-0011 holds `forge.vendor: gitea`
- **THEN** the ADR-0011 check exits non-zero and names `github` and `gitlab`

#### Scenario: Gate on GitLab
- **WHEN** `forge.vendor` is `gitlab`, `forge.gate` is `blocking` and `.gitlab-ci.yml` is tracked
- **THEN** the gate passes and the output says "Pipelines must succeed" is not verified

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

## MODIFIED Requirements

### Requirement: ADR-0009 check
`governance-check ADR-0009` SHALL check one branch name. The name SHALL be
the value of `--branch <name>` when given, else the first that is set and not
empty of `GITHUB_HEAD_REF`, `CI_MERGE_REQUEST_SOURCE_BRANCH_NAME` and
`CI_COMMIT_BRANCH`, else the repository's current branch. When there is no
name, or the name is the default branch (the branch `origin/HEAD` points to,
or `main` or `master` when `origin/HEAD` is not set), the check SHALL print
that there is nothing to check and exit `0`. When the name starts with the prefix of a tool the repository's ADRs
rule, the check SHALL print that it is a tool branch with nothing to check and exit `0`.
A tool is ruled when ADR-0012 `delivery.release_tool` or ADR-0018
`dependencies.updater` names it, in a copy read as a ruling, and its prefix is `release-please--` for
`release-please`, `releaser-pleaser--` for `releaser-pleaser`, `dependabot/`
for `dependabot` and `renovate/` for `renovate`. An ADR that is missing,
not accepted, superseded, whose key is empty, or that names another tool, SHALL exempt nothing, and the
failure SHALL say why the branch is not exempt. Otherwise the
name SHALL be `<prefix>/<description>`, where `<prefix>` is one of
`branching.prefixes` and `<description>` is lower-case words of letters and
digits joined by single hyphens; the check SHALL exit `0` when it is, and
non-zero otherwise, naming the allowed prefixes and the form. When
`branching.prefixes` is absent, empty, or not a list, the check SHALL exit
non-zero and say it is not set. `branching.model` and `branching.merge`
SHALL NOT be checked.

#### Scenario: Conforming branch
- **WHEN** `branching.prefixes` is `[feat, fix, docs]` and the branch is `feat/schema-port`
- **THEN** the check exits `0`

#### Scenario: Prefix outside the list
- **WHEN** `branching.prefixes` is `[feat, fix, docs]` and the branch is `chore/bump`
- **THEN** the check exits non-zero and its output names `feat, fix, docs`

#### Scenario: Description not in kebab case
- **WHEN** the branch is `feat/Schema_Port`
- **THEN** the check exits non-zero

#### Scenario: Pull request in CI
- **WHEN** the checkout is detached and `GITHUB_HEAD_REF` is `fix/dead-link`
- **THEN** the check reads `fix/dead-link`

#### Scenario: Explicit branch
- **WHEN** the check runs with `--branch docs/readme`
- **THEN** it checks `docs/readme`, whatever the current branch

#### Scenario: Default branch
- **WHEN** `origin/HEAD` points to `origin/main` and the current branch is `main`
- **THEN** the check prints `ADR-0009: main is the default branch, nothing to check` and exits `0`

#### Scenario: Tool branch exempt when its tool is ruled
- **WHEN** ADR-0012 is accepted with `delivery.release_tool: release-please` and the branch is `release-please--branches--main`
- **THEN** the check prints that it is a tool branch with nothing to check and exits `0`

#### Scenario: Release tool branch
- **WHEN** ADR-0012 is accepted with `delivery.release_tool: release-please` and `GITHUB_HEAD_REF` is `release-please--branches--main--components--ontrack-governance`
- **THEN** the check prints that it is a tool branch with nothing to check and exits `0`

#### Scenario: Update tool branch
- **WHEN** ADR-0018 is accepted with `dependencies.updater: dependabot` and the branch is `dependabot/npm_and_yarn/zod-4.1.0`
- **THEN** the check exits `0`

#### Scenario: Tool branch refused without its ADR
- **WHEN** the repository has no ADR-0018 and the branch is `dependabot/npm_and_yarn/zod-4.1.0`
- **THEN** the check exits non-zero and says no ADR-0018 rules `dependencies.updater`

#### Scenario: Tool branch refused when another tool is ruled
- **WHEN** ADR-0018 is accepted with `dependencies.updater: renovate` and the branch is `dependabot/npm_and_yarn/zod-4.1.0`
- **THEN** the check exits non-zero and says `dependencies.updater` is not `dependabot`

#### Scenario: Tool branch refused when its ADR is superseded
- **WHEN** ADR-0018 says `dependencies.updater: dependabot`, an accepted local ADR supersedes it, and the branch is `dependabot/npm_and_yarn/zod-4.1.0`
- **THEN** the check exits non-zero and names the ADR that supersedes ADR-0018

#### Scenario: Tool prefix needs its separator
- **WHEN** `branching.prefixes` is `[feat]` and the branch is `dependabot-tweaks`
- **THEN** the check exits non-zero

#### Scenario: Prefixes not set
- **WHEN** `branching.prefixes` has no value
- **THEN** the check exits non-zero and standard error says `branching.prefixes` is not set

#### Scenario: Merge request pipeline in GitLab
- **WHEN** the checkout is detached and `CI_MERGE_REQUEST_SOURCE_BRANCH_NAME` is `oops`
- **THEN** the check reads `oops` and exits non-zero

#### Scenario: Branch pipeline in GitLab
- **WHEN** the checkout is detached and `CI_COMMIT_BRANCH` is `fix/dead-link`
- **THEN** the check reads `fix/dead-link` and exits `0`

### Requirement: ADR-0022 check
`governance-check ADR-0022` SHALL read `review.by` and `review.approvals`
from ADR-0022, and `agent.hosts` from the repository's copy of ADR-0017.
- When ADR-0022 still holds `review.merge_by`, it SHALL exit non-zero and say the key was replaced by `review.by`.
- When `review.by` or `review.approvals` is absent or empty, it SHALL exit non-zero and say which one is not set.
- When `review.approvals` is not a whole number of `0` or more, it SHALL exit non-zero and say so.
- With `maintainer` or `agent`, it SHALL exit non-zero unless `review.approvals` is `0`. With `peer`, it SHALL exit non-zero unless `review.approvals` is `1` or more. In both cases the message SHALL name both values.
- When `review.by` is `agent` and `review.approvals` is `0`, it SHALL print that there is nothing to check and exit `0`.

When `review.by` is `maintainer` or `peer`, it SHALL run two parts and
report both. It SHALL exit `0` only when neither fails.

**Deny part.** The commands to deny are `gh pr review`, and with
`maintainer` also `gh pr merge`.
- When ADR-0017 is missing, not accepted, or superseded, or `agent.hosts` is absent or `[]`, the deny part SHALL print that it has no deny to check and give the reason.
- When the accepted ADR-0017 still holds its revision 1 key `agent.host`, the deny part SHALL fail and say that `agent.host` became `agent.hosts` in ADR-0017 revision 2.
- Otherwise it SHALL check each host in `agent.hosts`, report each command on each host, and fail when one fails. A host value it does not know SHALL be reported as having no deny to check.

For `claude-code`, it SHALL read the tracked `.claude/settings.json`. That
file's `permissions.deny` array SHALL hold, for each command, an entry that
starts with `Bash(` followed by the command. It SHALL fail, naming the file,
when that file is not tracked, is not valid JSON, or lacks a required entry.
An entry under `permissions.allow` or `permissions.ask` SHALL NOT satisfy it,
and `.claude/settings.local.json` SHALL NOT be read.

For `copilot`, it SHALL read the tracked `.claude/settings.json`. That
file's `hooks.PreToolUse` array SHALL hold, for each command, an entry whose
`matcher` is absent, empty, `*`, or a pattern that matches `Bash`, and whose
`hooks` array holds an item with `type: "command"` and a `command` that
contains the command. It SHALL fail, naming the file, when that file is not
tracked, is not valid JSON, or lacks a required hook, and the failure SHALL
say that Copilot CLI ignores `permissions.deny`. A `permissions` entry SHALL
NOT satisfy it, `.claude/settings.local.json` SHALL NOT be read, and the
hook SHALL NOT be run.

For `opencode`, it SHALL read the tracked `opencode.json` and
`.opencode/opencode.json`, in that order, and join their `permissions`
arrays in that order:
- A rule SHALL apply when its `action`, read as a pattern, matches `shell`, and its `resource`, read as a pattern, matches the command. In a pattern, `*` matches any run of characters, `?` matches one character, and the pattern matches the whole value. A pattern ending in ` *` also matches the command without arguments.
- A command passes only when, for the command alone and for the command followed by ` 1`, the last rule that applies has `effect: deny`.
- No applicable rule, or a last applicable rule of `allow` or `ask`, SHALL fail. The failure SHALL name the rule that decides, or say that none applies.
- A tracked `opencode.jsonc` or `.opencode/opencode.jsonc` SHALL fail, and say that the check reads only `opencode.json`.
- A file holding the V1 key `permission` SHALL fail, and say to convert it to the V2 `permissions` array.
- A file that is not valid JSON or not a JSON object, or whose `permissions` is not an array, SHALL fail and name the file. When no opencode file is tracked, the failure SHALL name both paths.
- `policies` SHALL NOT be read.

**Ruleset part.**
- Outside GitHub Actions, it SHALL print `ADR-0022: ruleset not read outside GitHub Actions` and SHALL NOT fail.
- In GitHub Actions, it SHALL read through `gh api` the rules active on the repository's default branch, as GitHub reports them. It SHALL fail, naming what is missing, unless the merged `pull_request` rules require:
  - a pull request, with exactly `review.approvals` required approvals;
  - with `peer`, also stale reviews dismissed on push and approval of the most recent push.
- It SHALL fail and say so when `gh` is missing or the rules cannot be read.
- It SHALL NOT read the bypass list, and SHALL say in its output that the bypass list is not verified.

When ADR-0011 rules `forge.vendor: gitlab`, the requirement "Checks on a
GitLab forge" applies in place of what this one says of GitHub.

#### Scenario: Merge denied
- **WHEN** `review.by` is `maintainer`, `hosts` is `[claude-code]`, the tracked `.claude/settings.json` has `"deny": ["Bash(gh pr merge:*)", "Bash(gh pr review:*)"]` under `permissions`, and the check runs outside CI
- **THEN** the check names both entries, prints `ADR-0022: ruleset not read outside GitHub Actions`, and exits `0`

#### Scenario: Maintainer without the review deny
- **WHEN** `review.by` is `maintainer`, `hosts` is `[claude-code]`, and `permissions.deny` holds only `Bash(gh pr merge:*)`
- **THEN** the check exits non-zero and says `permissions.deny` has no `Bash(gh pr review` entry

#### Scenario: Peer needs no merge deny
- **WHEN** `review.by` is `peer`, `hosts` is `[claude-code]`, and `permissions.deny` holds only `Bash(gh pr review:*)`
- **THEN** the deny part passes

#### Scenario: Merge only asked
- **WHEN** `review.by` is `maintainer` and the `Bash(gh pr merge` entry sits under `permissions.ask` and not under `permissions.deny`
- **THEN** the check exits non-zero and says `permissions.deny` has no `Bash(gh pr merge` entry

#### Scenario: Review only asked
- **WHEN** the `Bash(gh pr review` entry sits under `permissions.ask` and not under `permissions.deny`
- **THEN** the check exits non-zero and says `permissions.deny` has no `Bash(gh pr review` entry

#### Scenario: No agent host
- **WHEN** `review.by` is `maintainer`, ADR-0017 rules `agent.hosts: []`, and the check runs outside CI
- **THEN** the check prints `ADR-0022: review.by is maintainer, but ADR-0017 agent.hosts is empty, no deny to check` and exits `0`

#### Scenario: Agent host not ruled yet
- **WHEN** `review.by` is `maintainer` and ADR-0017 is `proposed` with `agent.hosts: [claude-code]` already written
- **THEN** the deny part prints that ADR-0017 is not accepted, no deny to check

#### Scenario: Agent merges
- **WHEN** `review.by` is `agent` and `review.approvals` is `0`
- **THEN** the check prints `ADR-0022: review.by is agent, nothing to check` and exits `0`

#### Scenario: Leftover merge_by
- **WHEN** ADR-0022 holds `review.merge_by: person`
- **THEN** the check exits non-zero and says `review.merge_by` was replaced by `review.by`

#### Scenario: Settings not committed
- **WHEN** `review.by` is `maintainer`, `hosts` is `[claude-code]`, and `.claude/settings.json` exists but is not tracked
- **THEN** the check exits non-zero and names `.claude/settings.json`

#### Scenario: Peer ruleset complete in CI
- **WHEN** `review.by` is `peer`, `review.approvals` is `1`, the check runs in GitHub Actions, and the default branch's rules hold a `pull_request` rule requiring one approval, dismissing stale reviews and requiring approval of the last push
- **THEN** the ruleset part passes and the output says the bypass list is not verified

#### Scenario: Peer ruleset without last-push approval
- **WHEN** `review.by` is `peer`, the check runs in GitHub Actions, and the `pull_request` rule does not require approval of the most recent push
- **THEN** the check exits non-zero and names the missing setting

#### Scenario: No pull request rule in CI
- **WHEN** `review.by` is `maintainer`, the check runs in GitHub Actions, and the default branch has no active `pull_request` rule
- **THEN** the check exits non-zero and says no ruleset requires a pull request on the default branch

#### Scenario: Maintainer ruleset asks for an approval
- **WHEN** `review.by` is `maintainer`, the check runs in GitHub Actions, and the `pull_request` rule requires one approval
- **THEN** the check exits non-zero and says the maintainer cannot approve their own pull request

#### Scenario: Ruleset count differs from the ADR
- **WHEN** `review.by` is `peer`, `review.approvals` is `2`, the check runs in GitHub Actions, and the `pull_request` rule requires one approval
- **THEN** the check exits non-zero and says the ruleset requires 1 approval where `review.approvals` rules 2

#### Scenario: Peer with zero approvals
- **WHEN** `review.by` is `peer` and `review.approvals` is `0`
- **THEN** the check exits non-zero and says `peer` needs `review.approvals` of 1 or more

#### Scenario: Maintainer with approvals
- **WHEN** `review.by` is `maintainer` and `review.approvals` is `1`
- **THEN** the check exits non-zero and says `maintainer` needs `review.approvals: 0`

#### Scenario: Approvals not a number
- **WHEN** `review.approvals` is `two`
- **THEN** the check exits non-zero and says `review.approvals` is not a whole number

#### Scenario: Rules unreadable in CI
- **WHEN** the check runs in GitHub Actions and `gh api` fails
- **THEN** the check exits non-zero and shows `gh`'s error

#### Scenario: Revision 1 key in ADR-0017
- **WHEN** `review.by` is `maintainer` and the accepted ADR-0017 has `agent.host: claude-code`
- **THEN** the check exits non-zero and says `agent.host` became `agent.hosts` in ADR-0017 revision 2

#### Scenario: opencode denies review and merge
- **WHEN** `review.by` is `maintainer`, `hosts` is `[opencode]`, and the tracked `opencode.json` has the rules `{ "action": "shell", "resource": "gh pr merge *", "effect": "deny" }` and the same for `gh pr review *`
- **THEN** the deny part passes and names both rules

#### Scenario: opencode peer needs only the review deny
- **WHEN** `review.by` is `peer`, `hosts` is `[opencode]`, and `opencode.json` denies only `gh pr review *`
- **THEN** the deny part passes

#### Scenario: A later allow defeats the deny
- **WHEN** the same `opencode.json` adds `{ "action": "*", "resource": "*", "effect": "allow" }` after the deny rules
- **THEN** the check exits non-zero and names the `allow` rule as the one that decides

#### Scenario: A deny for one flag only
- **WHEN** `review.by` is `peer` and `opencode.json` denies only `gh pr review * --approve`
- **THEN** the check exits non-zero and says no rule denies `gh pr review`

#### Scenario: .opencode config overrides the root
- **WHEN** `opencode.json` denies both commands and the tracked `.opencode/opencode.json` allows `gh *`
- **THEN** the check exits non-zero

#### Scenario: V1 permission object
- **WHEN** the tracked `opencode.json` has `"permission": { "bash": { "gh pr review *": "deny" } }`
- **THEN** the check exits non-zero and says to convert `permission` to the V2 `permissions` array

#### Scenario: One host of two fails
- **WHEN** `hosts` is `[claude-code, opencode]`, `.claude/settings.json` denies both commands, and the tracked `opencode.json` has no `permissions`
- **THEN** the check exits non-zero, reports the `claude-code` entries as passing, and names `opencode.json` as failing

#### Scenario: Copilot hooks block review and merge
- **WHEN** `review.by` is `maintainer`, `hosts` is `[copilot]`, and the tracked `.claude/settings.json` has, under `hooks.PreToolUse`, a `Bash` entry whose command hooks contain `gh pr review` and `gh pr merge`
- **THEN** the deny part passes and names the `Bash` matcher for both commands

#### Scenario: Copilot with deny entries only
- **WHEN** `review.by` is `maintainer`, `hosts` is `[copilot]`, and `.claude/settings.json` holds both commands under `permissions.deny` and no hook
- **THEN** the check exits non-zero, says `hooks.PreToolUse` has no `gh pr review` hook on Bash, and says Copilot CLI ignores `permissions.deny`

#### Scenario: Copilot peer needs only the review hook
- **WHEN** `review.by` is `peer`, `hosts` is `[copilot]`, and the only hook contains `gh pr review`
- **THEN** the deny part passes

#### Scenario: Copilot hook on another tool
- **WHEN** `hosts` is `[copilot]` and the only hooks containing the commands sit under a `matcher` of `Edit`
- **THEN** the check exits non-zero

#### Scenario: Claude Code and Copilot together
- **WHEN** `review.by` is `maintainer`, `hosts` is `[claude-code, copilot]`, and `.claude/settings.json` holds both deny entries and both hooks
- **THEN** the deny part passes and reports the deny entries for `claude-code` and the hooks for `copilot`

### Requirement: ADR-0011 integration check
`ontrack-engineering-check ADR-0011` SHALL read `forge.integration` after
`forge.gate` and `forge.audit`, and SHALL report all three before it
exits. It SHALL exit non-zero when any of them fails.
- When `forge.integration` is absent or empty, it SHALL fail and say the key is not set.
- When it is `queue` or `up-to-date` and `forge.gate` is not `blocking`, it SHALL fail and say the value requires `forge.gate: blocking`.
- With `queue`, it SHALL fail when no tracked workflow under `.github/workflows/` runs on `merge_group`. It SHALL also fail when a tracked workflow that uses `github/codeql-action/upload-sarif` or `github/codeql-action/analyze` does not run on `merge_group`, and name that workflow.
- With `none`, it SHALL fail when no tracked workflow runs on `push` to the default branch, or on `push` with no branch filter. With `forge.gate: none`, there is no pipeline, and it SHALL print that there is nothing to check.
- With `up-to-date`, nothing in the repository is checked outside the ruleset.

Inside GitHub Actions, it SHALL read the default branch's rules through
`gh api`, in the same way the ADR-0022 check does:
- with `queue`, it SHALL fail when no `merge_queue` rule applies, when its `merge_method` does not match ADR-0009's `branching.merge` as ADR-0011 maps it, or when its `grouping_strategy` is not `ALLGREEN`. It SHALL also fail when a required status check is the name of a job, or of a job's `name:`, in a tracked workflow that does not run on `merge_group`, and name both;
- with `up-to-date`, it SHALL fail when no `required_status_checks` rule applies, or when none of them is strict;
- with `none`, it SHALL read no rule.

When ADR-0009 is not accepted, or does not rule `branching.merge`, the
check SHALL say that it did not compare the merge method, and SHALL NOT
fail on it. Outside GitHub Actions, it SHALL print
`ADR-0011: ruleset not read outside GitHub Actions`. When `gh` fails or returns rules
that are not JSON, it SHALL fail and say why.

When ADR-0011 rules `forge.vendor: gitlab`, the requirement "Checks on a
GitLab forge" applies in place of what this one says of GitHub.

#### Scenario: Key not set
- **WHEN** `forge.integration` is empty in an accepted ADR-0011
- **THEN** the check exits non-zero and says `forge.integration` is not set, and still reports `forge.gate` and `forge.audit`

#### Scenario: Queue without a gate
- **WHEN** `forge.gate` is `informative` and `forge.integration` is `queue`
- **THEN** the check exits non-zero and says `queue` requires `forge.gate: blocking`

#### Scenario: Queue with no merge_group workflow
- **WHEN** `forge.integration` is `queue` and no tracked workflow lists `merge_group` under `on:`
- **THEN** the check exits non-zero and says a queue would wait for checks that never run

#### Scenario: CodeQL left out of the queue
- **WHEN** `forge.integration` is `queue` and `codeql.yml` runs `github/codeql-action/analyze` on `pull_request` only
- **THEN** the check exits non-zero and names `codeql.yml`

#### Scenario: None with a push workflow
- **WHEN** `forge.integration` is `none` and a tracked workflow runs on `push` to `main`, the default branch
- **THEN** the check passes `forge.integration`

#### Scenario: None without a push workflow
- **WHEN** `forge.integration` is `none` and every tracked workflow runs on `pull_request` only
- **THEN** the check exits non-zero and says a broken default branch would go unseen

#### Scenario: None with no pipeline
- **WHEN** `forge.gate` is `none` and `forge.integration` is `none`
- **THEN** the check says there is no pipeline and nothing to check for `forge.integration`

#### Scenario: Queue ruleset complete in CI
- **WHEN** the check runs in GitHub Actions with `forge.integration: queue` and `branching.merge: squash`, and the rules hold a `merge_queue` rule with `SQUASH` and `ALLGREEN`, and every workflow that reports a required check runs on `merge_group`
- **THEN** the check passes `forge.integration`

#### Scenario: Queue merges another way in CI
- **WHEN** the check runs in GitHub Actions with `branching.merge: squash` and the `merge_queue` rule's `merge_method` is `MERGE`
- **THEN** the check exits non-zero and names both values

#### Scenario: HEADGREEN refused in CI
- **WHEN** the check runs in GitHub Actions and the `merge_queue` rule's `grouping_strategy` is `HEADGREEN`
- **THEN** the check exits non-zero and says a failing pull request could land

#### Scenario: Required check without merge_group in CI
- **WHEN** the check runs in GitHub Actions with `queue`, the rules require the `test` check, and the workflow holding job `test` runs on `pull_request` only
- **THEN** the check exits non-zero and names `test` and that workflow

#### Scenario: Up-to-date not strict in CI
- **WHEN** the check runs in GitHub Actions with `forge.integration: up-to-date` and the `required_status_checks` rule has `strict_required_status_checks_policy: false`
- **THEN** the check exits non-zero and says the branch need not be up to date

#### Scenario: Outside CI
- **WHEN** the check runs outside GitHub Actions with `forge.integration: up-to-date`
- **THEN** it prints `ADR-0011: ruleset not read outside GitHub Actions` and passes `forge.integration`

### Requirement: ADR-0011 audit check
`governance-check ADR-0011` SHALL evaluate `forge.gate` as its wiring row
does, then read `forge.audit`.
- When `forge.audit` is absent or empty, it SHALL exit non-zero and say it is not set.
- When it is `none` or another value, it SHALL print that there is nothing to check for `forge.audit`.
- When it is `zizmor` and no workflow is tracked, it SHALL print that there is no workflow to audit.
- Otherwise it SHALL run `zizmor --offline` on the tracked workflows without loading any configuration, so zizmor's defaults, which require hash pinning for every action, apply in place of any `zizmor.yml` the repository holds. It SHALL print the zizmor version it ran, and SHALL fail when zizmor reports a finding that no inline ignore comment covers.
- When zizmor is not installed, it SHALL exit non-zero and say so, naming the trait.

The check SHALL exit non-zero when either key fails, and SHALL report both.

When ADR-0011 rules `forge.vendor: gitlab`, the requirement "Checks on a
GitLab forge" applies in place of what this one says of GitHub.

#### Scenario: Clean workflows
- **WHEN** `forge.gate` is `blocking`, `forge.audit` is `zizmor`, and every tracked workflow pins its actions by SHA with job-level write permissions
- **THEN** the check exits `0` and prints the zizmor version

#### Scenario: Tag pin refused
- **WHEN** `forge.audit` is `zizmor` and a workflow uses `actions/checkout@v4`
- **THEN** the check exits non-zero and its output names `unpinned-uses`

#### Scenario: Repository config ignored
- **WHEN** the repository's `zizmor.yml` disables `unpinned-uses` and a workflow uses a tag
- **THEN** the check still exits non-zero

#### Scenario: Inline ignore honoured
- **WHEN** the only finding carries `# zizmor: ignore[template-injection]` on its line
- **THEN** the check exits `0`

#### Scenario: Audit none
- **WHEN** `forge.audit` is `none`
- **THEN** the output says `forge.audit` has nothing to check, and the exit code follows `forge.gate` alone

#### Scenario: zizmor missing
- **WHEN** `forge.audit` is `zizmor` and zizmor is not on the `PATH`
- **THEN** the check exits non-zero and says zizmor is not installed

### Requirement: Wiring rows
ontrack-engineering SHALL ship these rows. Workflows are the tracked files matching
`.github/workflows/*.yml` or `.github/workflows/*.yaml`.

| ADR | Trait = value | Kind | What must be tracked |
| --- | --- | --- | --- |
| ADR-0008 | `docs.tool = starlight` | contains | a `package.json`, in any folder, holds `@astrojs/starlight` |
| ADR-0008 | `docs.tool = docusaurus` | exists | `docusaurus.config.js`, `.mjs` or `.ts`, in any folder |
| ADR-0008 | `docs.tool = mkdocs` | exists | `mkdocs.yml`, in any folder |
| ADR-0008 | `docs.root = <path>` | path | a file under that path |
| ADR-0010 | `architecture.document = arc42` | exists | for each of `01` to `12`, a file `docs/architecture/arc42/<NN>-*.md` or `docs/architecture/arc42/<NN>-*.mdx` |
| ADR-0010 | `architecture.model = likec4` | exists | a file ending in `.c4` or `.likec4` |
| ADR-0011 | `forge.gate = blocking` or `informative` | exists | a workflow |
| ADR-0012 | `delivery.release_tool = release-please` | contains | a workflow holds `googleapis/release-please-action` |
| ADR-0012 | `delivery.target = container` | exists | a file named `Dockerfile` or `Containerfile` |
| ADR-0012 | `deployment.manifests = <relative path>` | path | a file under that path |
| ADR-0018 | `dependencies.updater = dependabot` | exists | `.github/dependabot.yml` or `.github/dependabot.yaml` |
| ADR-0018 | `dependencies.updater = renovate` | exists | `renovate.json`, `renovate.json5`, `.renovaterc`, `.renovaterc.json`, `.github/renovate.json` or `.github/renovate.json5` |
| ADR-0018 | `dependencies.automerge = patch` or `minor`, when `dependencies.updater` is `dependabot` | contains | a workflow holds `dependabot/fetch-metadata` |
| ADR-0021 | `supply_chain.build_level = 1`, `2` or `3` | contains | a workflow holds `actions/attest-build-provenance`, `--provenance` or `pypa/gh-action-pypi-publish` |
| ADR-0024 | `code_scanning.tool = codeql` | contains | a workflow holds `github/codeql-action/analyze` |
| ADR-0024 | `code_scanning.tool = <any other value but none>` | contains all | one workflow holds the value, and `github/codeql-action/upload-sarif` or `actions/upload-artifact` (ADR-0024 rule 2: the SARIF goes to code scanning, or stays a job artifact where the plan does not allow the upload) |
| ADR-0027 | `infrastructure.source = <relative path>` | path | a file under that path |
| ADR-0027 | `infrastructure.tool = terraform` or `opentofu` | exists | a file named `.terraform.lock.hcl`, in any folder |

The arc42 row looks under `docs/architecture/arc42/` whatever ADR-0008's
`docs.root` says: the architecture document does not move with the user
documentation. A
`deployment.manifests` value holding `://` is a URL and has no row. The
ADR-0011 line SHALL say that the ruleset requiring the pipeline is not
verified. With `dependencies.updater: renovate`, `dependencies.automerge` has
no row. A `contains all` row passes only when a single file holds, for each
of its lists, one of that list's strings. `code_scanning.fail_on` has no row: the threshold lives in the
ruleset and the workflow, which the check does not read. `infrastructure.state`
and `infrastructure.apply` have no row: the backend and whoever applies are
outside the repository's tracked files.

When ADR-0011 rules `forge.vendor: gitlab`, the requirement "Checks on a
GitLab forge" applies in place of what this one says of GitHub.

#### Scenario: arc42 under another root
- **WHEN** ADR-0008 has `docs.root: site/` and ADR-0010 has `architecture.document: arc42`
- **THEN** the ADR-0010 check looks for the twelve files under `docs/architecture/arc42/`, not `site/architecture/arc42/`

#### Scenario: Gate states its ceiling
- **WHEN** ADR-0011 has `forge.gate: blocking` and the repository tracks `.github/workflows/ci.yml`
- **THEN** the check exits `0` and its line says the ruleset is not verified

#### Scenario: Manifests elsewhere
- **WHEN** ADR-0012 has `deployment.manifests: https://github.com/acme/deploy`
- **THEN** the output says `deployment.manifests` has nothing to check

#### Scenario: Provenance step present
- **WHEN** ADR-0021 has `supply_chain.build_level: 2` and a workflow runs `npm publish --provenance`
- **THEN** the check exits `0`

#### Scenario: Several traits in one ADR
- **WHEN** ADR-0012 has `delivery.release_tool: release-please` with no workflow holding it, and `delivery.target: none`
- **THEN** the check exits non-zero, and its output fails `delivery.release_tool` and says `delivery.target` has nothing to check

#### Scenario: arc42 sections in mdx
- **WHEN** ADR-0010 has `architecture.document: arc42` and the repository tracks the twelve sections under `docs/architecture/arc42/`, three of them as `.mdx`
- **THEN** the ADR-0010 check exits `0`

#### Scenario: Starlight site in a subfolder
- **WHEN** ADR-0008 has `docs.tool: starlight` and only `site/package.json` names `@astrojs/starlight`
- **THEN** the `docs.tool` row passes and names `site/package.json`

#### Scenario: CodeQL in advanced setup
- **WHEN** ADR-0024 has `code_scanning.tool: codeql` and a workflow uses `github/codeql-action/analyze@<sha>`
- **THEN** the check exits `0` and names that workflow

#### Scenario: CodeQL in default setup only
- **WHEN** ADR-0024 has `code_scanning.tool: codeql` and no workflow holds `github/codeql-action/analyze`
- **THEN** the check exits non-zero, even if default setup is on in the repository's settings

#### Scenario: Another tool uploads SARIF
- **WHEN** ADR-0024 has `code_scanning.tool: semgrep` and one workflow runs `semgrep ci --sarif` and `github/codeql-action/upload-sarif`
- **THEN** the check exits `0` and names that workflow

#### Scenario: Private repository keeps the SARIF
- **WHEN** ADR-0024 has `code_scanning.tool: semgrep` and one workflow runs `semgrep ci --sarif` and keeps the file with `actions/upload-artifact`
- **THEN** the check exits `0`

#### Scenario: Grype's upload does not count
- **WHEN** ADR-0024 has `code_scanning.tool: semgrep`, the only `upload-sarif` is in a workflow running Grype, and semgrep runs in another workflow
- **THEN** the check exits non-zero

#### Scenario: Provider lock file tracked
- **WHEN** ADR-0027 has `infrastructure.tool: opentofu` and the repository tracks `infrastructure/terraform/.terraform.lock.hcl`
- **THEN** the `infrastructure.tool` row passes and names that file

#### Scenario: Another provisioning tool
- **WHEN** ADR-0027 has `infrastructure.tool: pulumi`
- **THEN** the output says `infrastructure.tool` has nothing to check
