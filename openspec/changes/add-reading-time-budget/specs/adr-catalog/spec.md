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
