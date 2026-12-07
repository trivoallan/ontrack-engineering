# Spec Delta

## MODIFIED Requirements

### Requirement: ADR-0028 asks which words agents write
ADR-0028 SHALL ask, through three keys, which words an agent writes in the
repository and how long a document may be:
- `writing.glossary`: the relative path of the repository's glossary, or `none`;
- `writing.loanwords`: `keep` or `translate`, what an agent does with an English technical term the glossary does not list;
- `writing.reading_time`: a reading budget in whole minutes for `adr`, `change` and `pull_request`, each a positive integer or `none`.

It SHALL recommend `glossary: docs/glossary.md` and `loanwords: keep`, and
state the cost of `keep`: a reader who does not know the English term finds
no French one, so the glossary's `definition` column is where it is
explained.

It SHALL define the glossary as a Markdown file holding one table, with one
column per language the repository writes in, named as ADR-0002 names it;
for each language that has forms to avoid, an `avoid <language>` column
(`avoid french`) listing comma-separated forms, each replaced by the row's
value in that language; and an optional `definition` column, which says in one sentence what the
term is and not why it was chosen: the glossary is a Diátaxis reference
page, and the reason for an entry belongs in the pull request that adds
it. A term ruled
`keep` holds the same value in every language column. A row may hold a
phrase rather than a term: a calque, avoided in one language, with its
replacement.

Its Decision SHALL fix, whatever the repository rules:
1. an agent writes the glossary's term and never a form from the `avoid` column of the language it writes in, in documentation, code comments, commit messages and pull requests;
2. an agent that meets a term the glossary lacks may propose an entry in a pull request, and a person accepts it;
3. Vale rules generated from the glossary, one style per language, run in CI and block the pull request (the reading-time rules only warn); for a language whose typography the package knows, the style also checks it.

It SHALL say that the package knows French typography only (guillemets
« », a space before `;`, `:`, `!` and `?`), and that `.vale.ini` names the
style of the documentation language ADR-0002 rules, with one section per
language when the repository writes in two, and turns the `Avoid` rule off
for the glossary file, which lists every form to avoid.

It SHALL ship a starting glossary with `english`, `french` and
`avoid french` columns: forge terms, each ruled `keep`, whose
`avoid french` cells hold the forms GitLab's French interface uses; and
multi-word French calques of English, each with its French replacement.
It SHALL name the sources of both, and the CNCF glossary and the
Kubernetes glossary, in English and French, as sources for further
entries. It SHALL suggest two optional local hooks, with Vale pinned by
the tool manager ADR-0025 rules: a `pre-commit` hook running Vale on the
staged files, and a `commit-msg` hook running Vale on the commit message
with the style of the commit language ADR-0002 rules (`commits`, else
`default`). It SHALL say that a hook can be skipped, that CI stays the
gate, that the ADR-0028 check does not look for the hooks, and that pull
request bodies are covered by rule 1 but not checked. The hooks SHALL be
written in the part of the ADR that stays once it is ruled, not in the
how-to-rule block that ruling deletes. It SHALL say that, when ADR-0010 rules
`architecture.document: arc42`, arc42's section 12 (`12-glossary.md`)
holds a link to the glossary and no entry of its own, so the repository
keeps one glossary. It SHALL say that the style of sentences, beyond the
listed calques, is not checked, and SHALL suggest `write-for-humans` from
`docs-hygiene@melodic-software` and `tighten-your-output` and
`mind-your-maxims` from `discipline@melodic-software` for it. It SHALL say
that `rejected` means the repository keeps no glossary.

ADR-0028 SHALL ship with
`check: npx --no-install ontrack-engineering-check ADR-0028`, and its
how-to-rule block SHALL say how to generate the Vale rules and what the
check looks for.

#### Scenario: Two keys
- **WHEN** the `traits:` block of ADR-0028 is read
- **THEN** it holds `writing.glossary` and `writing.loanwords`, both empty

#### Scenario: Three keys
- **WHEN** the `traits:` block of ADR-0028 is read
- **THEN** it holds exactly `writing.glossary`, `writing.loanwords` and `writing.reading_time` with `adr`, `change` and `pull_request`, all empty, with `revision: 2`

#### Scenario: Recommendation
- **WHEN** ADR-0028's recommendation table is read
- **THEN** it recommends `docs/glossary.md` and `keep`, and states the cost of `keep`

#### Scenario: An agent writes a French commit message
- **WHEN** an agent writes "requête de fusion" in French and the glossary lists it under `avoid french` for `merge request`
- **THEN** ADR-0028's rule 1 has it write `merge request`, even though no check reads commit messages

#### Scenario: An agent writes English
- **WHEN** an agent writes English and a form is listed only under `avoid french`
- **THEN** ADR-0028's rule 1 does not forbid that form in English

#### Scenario: Optional hooks
- **WHEN** ADR-0028 is read by a repository whose ADR-0002 rules `commits: french`
- **THEN** it shows a `commit-msg` hook that runs Vale with `GlossaryFrench` on the message and a `pre-commit` hook that runs Vale on the staged files, says both can be skipped with `--no-verify`, and says CI is the gate; the hooks are still in the file once the how-to-rule block is deleted

#### Scenario: A term the glossary lacks
- **WHEN** an agent meets a technical term the glossary does not list
- **THEN** ADR-0028 has it follow `writing.loanwords`, and lets it propose an entry in a pull request

#### Scenario: Starting glossary
- **WHEN** ADR-0028's starting glossary is read
- **THEN** it lists at least gate, merge request, fork and webhook, each with the same value in every language column and a non-empty `avoid french` cell, and at least eight calques, each of several words; no `avoid french` cell holds a single common French word such as `porte`, `contrôle`, `validation`, `supporter` or `librairie`

#### Scenario: arc42 in use
- **WHEN** ADR-0010 rules `architecture.document: arc42` and ADR-0028 rules `glossary: docs/glossary.md`
- **THEN** ADR-0028 says `docs/architecture/arc42/12-glossary.md` links to `docs/glossary.md` and holds no entry of its own

#### Scenario: A repository with no glossary
- **WHEN** a repository does not want its words checked
- **THEN** ADR-0028 says to rule `rejected`

#### Scenario: Other ADRs are not revised
- **WHEN** ADR-0002, ADR-0008 and ADR-0010 are read after this change
- **THEN** their `revision` is unchanged

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0028's References are read
- **THEN** they say it is original to ontrack-engineering and hold the key table


### Requirement: ADR-0011 revision 2 audits the workflows
ADR-0011 SHALL move to `revision: 2` and SHALL add one key, `forge.audit`,
with `zizmor` recommended and `none` accepted. Its Revisions list SHALL say
that revision 2 adds `forge.audit` and that only that key needs a ruling.
With `forge.audit: zizmor`, its Decision SHALL fix:
1. a workflow job runs zizmor on pull requests, through `zizmorcore/zizmor-action` pinned by SHA (rule 3), with its online audits using the job's `GITHUB_TOKEN`;
2. a finding is silenced only by an inline `# zizmor: ignore[<audit>]` comment that gives its reason; the agent proposes it, a person merges it (ADR-0019 rule 4, ADR-0022). A `zizmor.yml` that loosens a policy is not a way to silence;
3. every action is pinned by hash, including GitHub's own (`actions/*`), whatever zizmor's default policy allows.

Its stage table SHALL gain an `audit` stage that exists when `forge.audit` is
not `none`. Its Consequences SHALL say which of rules 1 to 5 zizmor covers
and which stay with review (rule 1 and rule 4), and SHALL NOT say that no
tool enforces rules 3 to 5. What actionlint and zizmor flag, measured with
their versions, SHALL live on the evidence page its References link to.

#### Scenario: Revision 2
- **WHEN** ADR-0011 is read straight from ontrack-engineering after this change
- **THEN** it holds `revision: 2` or above, a `forge.audit` key, and a Revisions line naming `forge.audit` as the key to rule on

#### Scenario: An agent meets a finding
- **WHEN** zizmor reports `template-injection` on a workflow an agent wrote
- **THEN** ADR-0011 tells the agent to fix the step, or to propose an inline ignore with its reason for a person to merge, not to add the ignore and merge it

#### Scenario: Rules still left to review
- **WHEN** ADR-0011's Consequences are read
- **THEN** they name rule 1 (deploy only from the default branch) and rule 4 (no secret in a log) as not covered by zizmor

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
`forge.integration`, and that it reads the ruleset only in CI.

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

Its `instructions:` SHALL hold rules 1 to 3, and its Decision SHALL name
them as rules 1 to 3 without repeating them, then fix rules 4 to 6:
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

### Requirement: Instructions for agents on ADR-0022
ADR-0022 SHALL hold an `instructions:` list in its frontmatter that names `review.by` and never quotes a ruled value: open the pull request ready for review and approve none; when `review.by` is `maintainer`, merge nothing even when asked to, `--auto` included, and give the merge command instead; when it is `peer` or `agent`, when the agent may merge. Adding them SHALL NOT change its `revision`.

#### Scenario: Strict refusal
- **WHEN** ADR-0022's frontmatter is read
- **THEN** its `instructions:` list names `review.by`, says "even when asked to", and names `--auto`

#### Scenario: Revision unchanged
- **WHEN** ADR-0022 is read after this change
- **THEN** its `revision` is 4

#### Scenario: Prose agrees
- **WHEN** ADR-0022's Decision is read
- **THEN** it names its instructions as rules 1 to 3, says that with `maintainer` the agent merges nothing even when asked, and does not repeat the instructions' wording

## ADDED Requirements

### Requirement: ADR-0028 revision 2 asks a reading budget
ADR-0028 SHALL be at `revision: 2`, with a `Revision 2:` entry that names
`writing.reading_time` as the key to rule on and says nothing else needs
a ruling. It SHALL recommend `adr: 3`, `change: 2` and `pull_request: 1`,
and SHALL say that a minute is 200 words, a rate chosen for a reader who
reads English as a second language.

It SHALL say what each budget covers:
- `adr`: each of the repository's own ADRs (`docs/adr/local/`), not the imported ones, which the repository cannot edit;
- `change`: each `proposal.md`, `design.md` and `tasks.md` of a change in progress under `openspec/changes/`, not its spec deltas and not the archive;
- `pull_request`: a pull request body, which no file holds, so only the instruction carries it.

It SHALL fix three layers, and say what goes in each:
1. `instructions:`, copied into AGENTS.md: the rules an agent breaks on any task;
2. the ADR body: the decision;
3. everything else, outside the ADR: what a check reads goes in the check's output, how to do a task goes in a skill or a how-to page, measurements go in a page of the repository that measured them, and what changed goes in the Revisions list.

It SHALL say that a rule is written once: when an instruction holds it,
the body names it and does not repeat it.

It SHALL hold a third instruction: keep each document within
`writing.reading_time` at 200 words a minute, and move what does not fit to
the layer it belongs to instead of compressing it.

It SHALL say that the reading-time rules only warn in this revision, and
that blocking is left to a later revision.

#### Scenario: Recommendation
- **WHEN** ADR-0028's recommendation table is read after this change
- **THEN** it recommends `3`, `2` and `1` minutes for `adr`, `change` and `pull_request`, and says a minute is 200 words

#### Scenario: Imported ADRs left out
- **WHEN** an adopter rules `adr: 3` and an imported ADR under `docs/adr/<namespace>/` holds 2,000 words
- **THEN** nothing reports that ADR

#### Scenario: A document over budget
- **WHEN** an agent's draft of an ADR goes over its budget
- **THEN** ADR-0028's instruction has it move the reference, how-to and evidence content to their layer, not shorten every sentence

#### Scenario: Pull request bodies
- **WHEN** ADR-0028 is read
- **THEN** it says pull request bodies are covered by the instruction and not checked

### Requirement: At most three instructions per ADR
No ADR in `adr/` SHALL hold more than three items under `instructions:`.
A test SHALL fail, naming the ADR and its count, when one does. ADR-0027
SHALL hold three: its first two merge into one that keeps both rules.
Merging them SHALL NOT change ADR-0027's `revision`.

#### Scenario: A fourth instruction
- **WHEN** an ADR gains a fourth instruction
- **THEN** the test fails and names that ADR and the count `4`

#### Scenario: ADR-0027 keeps its rules
- **WHEN** ADR-0027's instructions are read after this change
- **THEN** there are three, and they still forbid a provider's CLI, API or console, and `apply`, `destroy`, `import`, `state mv`, `state rm` and `taint`

### Requirement: ADR-0011 and ADR-0022 fit the ADR budget once ruled
ADR-0011 and ADR-0022 SHALL each hold at most 600 words once ruled. A test
SHALL count them, and SHALL fail with the count when one is over. The count
SHALL cover the body after the frontmatter, and SHALL leave out fenced code
blocks, the how-to-rule block (from its marker sentence to `## Consequences`)
and the Revisions list. Tables SHALL count. No `revision` SHALL change for
the rewrite, and every other requirement on either ADR SHALL still hold.

Content that leaves ADR-0011 SHALL go to these places:
- the local workflow test with actionlint and act, with its measured notes, goes to `docs/how-to/test-a-workflow.md`;
- what actionlint and zizmor flag and miss, and the manual check of rule 1, go to `docs/evidence/forge-and-ci.md`.

ADR-0011's References SHALL link both pages by their address on the
ontrack-engineering repository, since an adopter does not hold them.

#### Scenario: Counted as ruled
- **WHEN** the test counts ADR-0011
- **THEN** it reports at most 600 words, and the how-to-rule block and the Revisions list are not part of the count

#### Scenario: Normative content stays
- **WHEN** ADR-0011 is read after the rewrite
- **THEN** it still holds the five rules, the stage table, what to ask before writing a deploy job, and what a deploy job prints

#### Scenario: Moved content is reachable
- **WHEN** an adopter reads ADR-0011's References
- **THEN** they link the how-to page and the evidence page on the ontrack-engineering repository
