# Spec Delta

## ADDED Requirements

### Requirement: ADR-0011 revision 6 asks which forge
ADR-0011 SHALL ask `forge.vendor`, with the values `github` and `gitlab`,
and SHALL say that an absent key reads as `github`. It SHALL say that
`gitlab` covers self-managed Community Edition only, and that `rejected`
remains the ruling for any other forge. Its five pipeline rules SHALL apply
on both forges, each stated in the terms of the forge where they differ.

With `gitlab`, its Decision SHALL fix:
1. `forge.gate: blocking` means "Pipelines must succeed" is on and "Skipped pipelines are considered successful" is off;
2. `forge.integration: up-to-date` means the merge method is fast-forward or semi-linear, and automatic rebase before merge is off, since it does not rerun the pipeline;
3. `forge.integration: queue` is not available, since merge trains are a paid feature;
4. `forge.audit: zizmor` is not available, since zizmor reads GitHub Actions workflows;
5. deploy variables are protected, so a branch an agent pushes does not receive them.

Every statement about a GitLab feature SHALL carry the GitLab version and
date it was measured on. ADR-0011 SHALL be at `revision: 6`, with a
`Revision 6:` entry that says a GitHub repository has nothing to rule on,
and that a repository that
ruled it `rejected` because its forge is GitLab may rule it again.

#### Scenario: GitHub inheritor
- **WHEN** `ontrack plan` reports ADR-0011 `revised` to 6 in a repository on GitHub
- **THEN** its `Revision 6:` entry says nothing needs a new ruling

#### Scenario: GitLab repository that rejected it
- **WHEN** a repository on GitLab ruled ADR-0011 `rejected` at revision 5, and `ontrack plan` reports it `revised`
- **THEN** the `Revision 6:` entry tells it that it may rule again with `forge.vendor: gitlab`

#### Scenario: Schema accepts the key
- **WHEN** a ruled ADR-0011 holds `forge.vendor: gitlab`
- **THEN** the schema accepts it, refuses any value other than `github` or `gitlab`, and accepts an ADR without the key

#### Scenario: Portable rules kept
- **WHEN** a repository on GitLab rules `forge.vendor: gitlab`
- **THEN** ADR-0011's five pipeline rules apply to it

### Requirement: ADR-0022 on GitLab
ADR-0022 SHALL say that, with `forge.vendor: gitlab`:
- "Allowed to push and merge" on the default branch is set so that nobody pushes to it, and "Allowed to merge" is Maintainers;
- with `maintainer`, the agent's Developer role makes GitLab refuse its merge, which ADR-0026's `own` requires;
- with `peer`, Community Edition does not require approvals, so the approval is a convention nothing enforces;
- the deny entries for each host name `glab mr approve` and, with `maintainer`, `glab mr merge` and its alias `glab mr accept`, in place of the `gh` commands.

It SHALL be at `revision: 4`, with a `Revision 4:` entry that says a
GitHub repository has nothing to rule on, and that a repository that
ruled it `rejected` because its forge is GitLab may rule it again.

#### Scenario: Peer on Community Edition
- **WHEN** a repository with `forge.vendor: gitlab` reads what `review.by: peer` gives it
- **THEN** ADR-0022 says that GitLab enforces no approval there

#### Scenario: Denies on GitLab
- **WHEN** a repository with `forge.vendor: gitlab` and `review.by: maintainer` reads the entries for `claude-code`
- **THEN** they deny `glab mr approve`, `glab mr merge` and `glab mr accept`

### Requirement: ADR-0026 on GitLab
With `forge.vendor: gitlab`, ADR-0026 SHALL recommend `own` with ADR-0022
`review.by: maintainer` and `review.approvals: 0`, and SHALL say why the
recommendation differs from GitHub's: Community Edition requires no
approval, so the role is the only thing that refuses the agent's merge. It
SHALL fix that:
1. the agent acts under a project access token with the Developer role, never Maintainer;
2. the maintainer's token, `glab` session and SSH key are out of reach of the session that runs the agent, without which the role protects nothing;
3. the agent merges nothing, and the maintainer's merge is the review.

It SHALL be at `revision: 2`, with a `Revision 2:` entry that says a GitHub
repository has nothing to rule on.

#### Scenario: Agent at a green merge request
- **WHEN** a repository rules `forge.vendor: gitlab`, `agent.identity: own` and `review.by: maintainer`, and the agent's merge request is green
- **THEN** ADR-0026 says GitLab refuses the agent's merge and a Maintainer merges

#### Scenario: Agent holds the maintainer's credentials
- **WHEN** a repository on GitLab rules `agent.identity: maintainer`
- **THEN** ADR-0026 says nothing on the forge keeps the agent from merging

## MODIFIED Requirements

### Requirement: Adapted traits
The remaining ADRs among ADR-0003 to ADR-0014 SHALL ask their traits as follows:
- ADR-0003 SHALL ask `architecture.pattern` only, recommending `hexagonal`.
- ADR-0010 SHALL ask `architecture.document` (`arc42`, `elsewhere`, `none`),
  recommending `arc42` as a `docs/architecture/arc42/` directory with one
  file per section, and `architecture.model` (a named architecture-as-code
  tool or `none`), recommending `likec4` in `docs/architecture/model/`, and
  `architecture.diagrams` (`mermaid`, `plantuml`, `none`) for diagrams the
  model does not cover, recommending `mermaid`. It SHALL NOT point to a template, since ontrack-engineering ships none.
- ADR-0004 SHALL ask `languages.main.name`, recommending Python or
  TypeScript, without reasoning that relies on a team's existing skills.
- ADR-0008 SHALL ask `docs.tool`, `docs.root` and `docs.audience`,
  recommending `starlight` (with its `docs` collection pointed at `docs/`)
  and `public`, with a `docs.tool` enum of `starlight`, `docusaurus`,
  `mkdocs` and `none`, and an
  `audience` enum of `single-user`, `team` and `public`.
- ADR-0011 SHALL ask `forge.gate`, from revision 2 `forge.audit`, and from
  revision 6 `forge.vendor` (`github`, `gitlab`), an absent `forge.vendor`
  reading as `github`.
- ADR-0012 SHALL ask `delivery.target` (`container`, `platform`, `package`,
  `none`), plus `delivery.environments`,
  `delivery.release_tool` (recommended `release-please`), `delivery.registry`
  and `deployment.manifests`.
- ADR-0013 SHALL ask `frontend.framework` as a free string, recommending
  `astro`, with no WCS theme trait.
- ADR-0014 SHALL ask `tracking.tool` (`github-issues`,
  `gitlab-issues`, `linear`, `jira`, `none`), recommending `github-issues`
  on GitHub and `gitlab-issues` on GitLab, and `tracking.project`, not a Jira
  project key, and SHALL place its `Issue served` line in the first
  artefact of a change as ADR-0016 defines it.
- ADR-0016 SHALL ask `changes.framework` (`openspec`, `none`), recommending
  `openspec`, and `changes.schema` (a name `openspec schema validate`
  accepts, or `none`), recommending `spec-driven-with-adr` copied and
  adjusted so that its ADRs follow ADR-0001.

#### Scenario: Architecture split in two
- **WHEN** the `traits:` blocks of ADR-0003 and ADR-0010 are read
- **THEN** ADR-0003 has only `architecture.pattern` and ADR-0010 has `architecture.document`, `architecture.model` and `architecture.diagrams`

#### Scenario: No enterprise vocabulary
- **WHEN** the shipped ADRs are searched for `aresis`, `wcs`, `caas` or `paas` as trait keys or enum values
- **THEN** none is found

#### Scenario: GitHub assumed
- **WHEN** the `traits:` block of ADR-0011 is read as shipped
- **THEN** it contains `forge.vendor`, `forge.gate`, `forge.audit` and `forge.integration`, all empty

#### Scenario: GitLab issues accepted
- **WHEN** a ruled ADR-0014 holds `tracking.tool: gitlab-issues` and `tracking.project: group/subgroup/project`
- **THEN** the schema accepts it, and ADR-0014 gives `group/subgroup/project#123` as the form of a reference

### Requirement: ADR-0011 revision 5 asks what is tested before a change lands
ADR-0011 SHALL ask a third key, `forge.integration`, which says what is
tested before a pull request lands on the default branch. Its values are:
- `queue`: a merge queue tests each pull request on top of the ones ahead of it;
- `up-to-date`: a pull request must contain the tip of the default branch before it merges;
- `none`: nothing is tested beyond the pull request's own run.

Its key table SHALL recommend `queue` for a repository owned by an
organization and `up-to-date` otherwise. It SHALL give the reason: GitHub
offers merge queues only to public repositories owned by an organization,
and to private ones on GitHub Enterprise Cloud. It SHALL state:
- that two pull requests, each green, can leave the default branch red when neither is tested on top of the other;
- that `queue` and `up-to-date` each make the default branch's content exactly what a pipeline ran on;
- that `up-to-date` costs a new run of every open pull request each time one merges, a cost that grows with the number of pull requests open in parallel, which a queue avoids;
- that `queue` and `up-to-date` require `forge.gate: blocking`.

Its Decision SHALL fix, with `queue`:
1. every workflow that reports a check the default branch requires also runs on `merge_group`, and so does every workflow that uploads code scanning results;
2. the default branch's ruleset holds a `merge_queue` rule whose `merge_method` follows ADR-0009's `branching.merge` (`squash` gives `SQUASH`, `merge-commit` gives `MERGE`, `rebase` gives `REBASE`), with `grouping_strategy: ALLGREEN`, so that a pull request whose own checks fail never lands;
3. the other parameters of the rule are left at GitHub's defaults, and a repository that changes them says so in its ADR;
4. `gh pr merge` adds a pull request to the queue, so ADR-0022's `review.by` governs adding a pull request to the queue exactly as it governs merging one.

With `up-to-date`:
1. the required status checks rule of the default branch's ruleset is strict;
2. the agent may bring its own pull request's branch up to date with the default branch, since that is a push and not a merge, and says when the checks are green again.

With `none`, a workflow SHALL run on pushes to the default branch, so that a
default branch broken by two pull requests is at least seen, unless
`forge.gate` is `none` and there is no pipeline.

ADR-0011's stage table SHALL say that, with `queue`, the `test`, `scan` and
`audit` stages also run on `merge_group`. Rule 1, deploy only from the
default branch, SHALL be unchanged: a merge group runs on a temporary
branch, not on the default branch. ADR-0011 SHALL hold
a `Revision 5:` entry. That entry SHALL say that `forge.integration` is a new
key, give its values and its recommendation, and say that nothing else
needs a new ruling. Its Alternatives Considered SHALL weigh each of the
three values. Its how-to-rule block SHALL say what the check reads for
`forge.integration`, and that it reads the ruleset only in CI. The filled
frontmatter example SHALL include the key.

#### Scenario: Revision 5
- **WHEN** ADR-0011 is read straight from ontrack-engineering
- **THEN** its `traits:` block holds an empty `forge.integration`, with `status: proposed` and `revision: 5` or later

#### Scenario: Consumer reads what to rule on
- **WHEN** `ontrack plan` reports ADR-0011 `revised` from revision 4 to 5
- **THEN** its `Revision 5:` entry names `forge.integration` as the one key to rule on

#### Scenario: Repository owned by a user
- **WHEN** a repository owned by a user account reads the key table
- **THEN** the recommendation it can apply is `up-to-date`, and the table says why `queue` is not available to it

#### Scenario: Merge method follows branching
- **WHEN** a repository rules `forge.integration: queue` and ADR-0009's `branching.merge: squash`
- **THEN** ADR-0011 tells it to set the `merge_queue` rule's `merge_method` to `SQUASH`

#### Scenario: Maintainer and queue
- **WHEN** a repository rules `forge.integration: queue` and ADR-0022's `review.by: maintainer`, and an agent's pull request is green
- **THEN** ADR-0011 and ADR-0022 together tell the agent not to add the pull request to the queue, since `gh pr merge` is a merge

#### Scenario: Agent behind the default branch
- **WHEN** a repository rules `forge.integration: up-to-date` and an agent's green pull request is behind the default branch
- **THEN** ADR-0011 lets the agent update the branch and tells it to report the new result, not to merge

#### Scenario: Schema accepts the key
- **WHEN** a ruled ADR-0011 holds `forge.integration: queue`
- **THEN** the schema in `adr/.mdschema.yml` accepts it and refuses any value other than `queue`, `up-to-date` or `none`

### Requirement: ADR-0022 asks where the review happens
ADR-0022 "Review and merge" SHALL ask two traits, `review.by` and
`review.approvals`. `review.by` says where the review a person does
happens. Its values are:
- `maintainer`: the merge of the one person who keeps the repository is the review;
- `peer`: the approval of the latest push by an account other than the one that opened the pull request is the review;
- `agent`: no person reviews.

It SHALL recommend `maintainer` and say that `peer` is the value once
another account can approve. It SHALL say that `agent` is acceptable for a
repository nobody depends on, when the ADR's text gives the reason.

`review.approvals` SHALL hold the number of approvals the default branch's
ruleset requires, as a whole number:
- `0` with `maintainer` and with `agent`, because a maintainer cannot approve their own pull request and the agent never approves;
- `1` or more with `peer`, recommending `1`.

ADR-0022 SHALL say that this number is the repository's own choice, and
that it changes nothing the agent does. Its Context SHALL NOT assume the size of the repository's team. ADR-0022 SHALL
hold a `Revision 2:` entry. That entry SHALL say that
`review.merge_by` and ADR-0011's `forge.review` are replaced by
`review.by` and `review.approvals`, and SHALL give the mapping:
- `forge.review: author` with `merge_by: person` becomes `maintainer` with `approvals: 0`;
- `forge.review: peer` becomes `peer` with the number of approvals the ruleset already requires, at least `1`;
- `merge_by: agent` becomes `agent` with `approvals: 0`.

Its Decision SHALL fix these rules:
1. whatever the value, the agent opens the pull request ready for review, says when its checks are green, and never approves a pull request, its own or another's, under any account;
2. with `maintainer`, the agent merges nothing: not with `gh pr merge`, not with `--auto`, not through the API, not by pushing to the default branch;
3. with `peer`, the agent may merge once GitHub accepts the merge, and never by working around the ruleset;
4. with `agent`, the agent merges once the checks are green;
5. a bot that a workflow runs under another ADR's ruling is not an agent session, and ADR-0018's automerge is that exception;
6. a review the agent runs is advice and never stands in for the person's merge or approval.

It SHALL describe the ruleset on the default branch that each value needs:
- `maintainer`: a pull request is required, with zero approvals;
- `peer`: `review.approvals` approvals, stale approvals dismissed on push, and the most recent push approved;
- `agent`: a pull request is required, with zero approvals.

For every value, the bypass list SHALL be empty, except the Dependabot
bypass ADR-0018 names under `peer`. It SHALL state what `maintainer` leaves
beside each value of ADR-0011's `forge.gate`:
- with `none`, no control but the maintainer's reading;
- with `blocking`, the pipeline and that reading;
- with `informative`, the maintainer alone decides on a red.

It SHALL name `CODEOWNERS` as outside its convention. For each host of
ADR-0017's `agent.hosts`, it SHALL show the deny entries each value needs:
- for `claude-code`, the `.claude/settings.json` entries;
- for `copilot`, the `PreToolUse` hook in `.claude/settings.json`: one
  entry matching the `Bash` tool, holding a command hook per command that
  exits `2` with a message on standard error when the tool input contains
  `gh pr review` and, with `maintainer`, `gh pr merge`; and that Copilot
  CLI ignores the `claude-code` deny entries, while Claude Code honours the
  hook too;
- for `opencode`, the `shell` deny rules for `gh pr review *` and, with
  `maintainer`, `gh pr merge *`, placed last in the `permissions` array of
  `opencode.json`, since opencode applies the last rule that matches.

ADR-0022 SHALL hold a `Revision 3:` entry, which SHALL say that
the denies are required on each host of `agent.hosts`, and that the keys are
unchanged. It SHALL keep
`check: npx --no-install governance-check ADR-0022`. Its how-to-rule block
SHALL say:
- what the check reads;
- that the check verifies the ruleset only in CI;
- that the check cannot see the bypass list.

ADR-0018 SHALL state that, with `review.by: peer`, Dependabot is the one
actor in the ruleset's bypass list, so its automerge passes the approval
rule, and that this is the exception ADR-0022 allows. ADR-0018's
`revision` SHALL NOT change.

#### Scenario: Two traits, revision 2
- **WHEN** ADR-0022's frontmatter is read as shipped
- **THEN** its `traits:` block holds exactly `review.by` and `review.approvals`, both with empty values, with `status: proposed` and `revision: 4`

#### Scenario: Approvals follow where the review happens
- **WHEN** ADR-0022's Decision is read
- **THEN** it says `review.approvals` is `0` with `maintainer` and `agent`, and at least `1` with `peer`

#### Scenario: Team asks for two approvals
- **WHEN** a team rules `review.by: peer` and `review.approvals: 2`
- **THEN** ADR-0022's ruleset for `peer` requires two approvals, and the agent's rules are the same as with `1`

#### Scenario: Consumer reads what to rule on again
- **WHEN** `ontrack plan` reports ADR-0022 `revised` from revision 1 to 2
- **THEN** its `Revision 2:` entry names `review.by` as the key to rule on and maps the old values to the new ones

#### Scenario: Agent never approves
- **WHEN** an agent in a repository that rules `review.by: peer` is asked to approve a colleague's pull request
- **THEN** ADR-0022's Decision forbids it, whatever account the agent runs under

#### Scenario: Agent at a green pull request, maintainer
- **WHEN** an agent reads `review.by: maintainer` and its pull request's checks are green
- **THEN** ADR-0022 tells it to say so and stop, not to merge or enable auto-merge

#### Scenario: Agent at an approved pull request, peer
- **WHEN** an agent reads `review.by: peer`, its pull request's checks are green and another account approved its latest push
- **THEN** ADR-0022 lets it merge

#### Scenario: Push after approval
- **WHEN** an agent pushes a commit to a pull request that another account approved, in a repository that rules `review.by: peer`
- **THEN** ADR-0022's ruleset dismisses the approval, and the agent may not merge until the new push is approved

#### Scenario: Dependabot under peer
- **WHEN** ADR-0018 rules `automerge: patch` and ADR-0022 rules `review.by: peer`
- **THEN** both ADRs name Dependabot as the one bypass actor, and neither contradicts the other

#### Scenario: Schema accepts the key
- **WHEN** a ruled ADR-0022 holds `review.by: peer`
- **THEN** the schema in `adr/.mdschema.yml` accepts it and refuses any value other than `maintainer`, `peer` or `agent`. A leftover `review.merge_by` is refused by the ADR-0022 check, since the schema tolerates keys it does not list

#### Scenario: Schema types the approvals
- **WHEN** a ruled ADR-0022 holds `review.approvals: two`
- **THEN** the schema in `adr/.mdschema.yml` refuses it, because the value is not a number

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0022's References are read
- **THEN** they say it is original to ontrack-engineering and hold the key table

#### Scenario: opencode denies shown
- **WHEN** ADR-0022's Decision is read by a repository whose `agent.hosts` holds `opencode`
- **THEN** it shows the `shell` deny rules for `gh pr review *` and `gh pr merge *`, and says that they go last in `permissions`

#### Scenario: Copilot hooks shown
- **WHEN** ADR-0022's Decision is read by a repository whose `agent.hosts` holds `copilot`
- **THEN** it shows the `PreToolUse` hook with a `gh pr review` command hook and, with `maintainer`, a `gh pr merge` one, and says Copilot CLI ignores `permissions.deny`

### Requirement: ADR-0026 asks under whose identity the agent acts
ADR-0026 "Agent identity" SHALL ask, for a repository kept by one person with
a coding agent, under whose forge identity the agent acts, through one trait,
`agent.identity`, with the values `maintainer` and `own`. On GitHub the
recommended value SHALL be `maintainer`. What `own` means on GitLab is the
requirement "ADR-0026 on GitLab"; the rest of this requirement is GitHub's. It SHALL say that `own` is the stronger value and when it
is worth its setup: when the history must tell the agent from the person, or
when the person's review must be an approval GitHub enforces. When the
repository rules `own`, its Decision SHALL fix four rules:
1. the agent acts under its own GitHub identity, a GitHub App or a machine account with the write role, and its commits, pushes, pull requests and comments are recorded under it;
2. its credentials are kept apart: the session that runs the agent reaches the agent's token and not the maintainer's `gh` session or SSH key, and the token is stored as ADR-0015 says secrets are;
3. ADR-0022 is ruled `review.by: peer` with `review.approvals: 1`: the maintainer's approval of the agent's latest push is the review, and the agent merges once GitHub accepts the merge;
4. a `Co-Authored-By` trailer labels a commit and is not an identity.

It SHALL say that the ruleset is ADR-0022's `peer` ruleset, with the
repository admin role added to its bypass list in the mode "For pull requests
only", so the maintainer's own pull requests merge without an approval nobody
can give, and SHALL state that this bypass also lets the maintainer merge the
agent's pull request unapproved. It SHALL say that `own` with
`review.by: maintainer` records the agent apart but leaves the merge held by
the deny entry alone. It SHALL compare a GitHub App and a machine account by
what each costs to set up and to keep. It SHALL ship without a `check:` line,
and SHALL say that the identity and the token's isolation are not verified,
and that ADR-0022's check reads the ruleset's approvals but not its bypass
list. Its Alternatives Considered SHALL hold, each with its cost:
`maintainer`; the agent approving the maintainer's pull requests; every change
going through the agent; a `Co-Authored-By` trailer alone; `CODEOWNERS` with a
required code owner review.

ADR-0022 SHALL link ADR-0026 where it says an agent's act cannot be told
apart, SHALL name the repository admin role under ADR-0026's `own` beside
Dependabot in its bypass list, and its alternative "One required approval for
a single maintainer" SHALL say that ADR-0026 makes it workable. ADR-0018
SHALL name the same exception where it says no other actor goes in the bypass
list. Neither SHALL change `revision:`.

#### Scenario: One trait
- **WHEN** ADR-0026's frontmatter is read as shipped
- **THEN** it holds `agent.identity` with an empty value, `status: proposed`, `revision: 2` and no `check:` line

#### Scenario: Agent at a green pull request with its own identity
- **WHEN** a repository rules `agent.identity: own` and `review.by: peer`, and the agent's pull request is green but unapproved
- **THEN** ADR-0026 says GitHub refuses the merge until the maintainer approves the latest push, and that the agent merges after

#### Scenario: The maintainer's own pull request
- **WHEN** the maintainer opens a pull request without the agent, under `agent.identity: own`
- **THEN** ADR-0026 says the maintainer merges it as the bypass actor, and states that this bypass also lets the maintainer merge the agent's pull request unapproved

#### Scenario: Bypass list read the same way everywhere
- **WHEN** ADR-0018, ADR-0022 and ADR-0026 are read for who sits in the bypass list under `peer`
- **THEN** all three name Dependabot, and the repository admin role only under `agent.identity: own`

#### Scenario: CODEOWNERS left out
- **WHEN** ADR-0026's Alternatives Considered are read
- **THEN** `CODEOWNERS` is there, with the reason it adds no enforcement while the maintainer is the only account that approves

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0026's References are read
- **THEN** they say it is original to ontrack-engineering and hold the key table
