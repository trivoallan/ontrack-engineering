# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: ADR-0011 and ADR-0022 fit the ADR budget once ruled`
- TO: `### Requirement: ADR-0011 and ADR-0022 hold at most 600 words once ruled`

## MODIFIED Requirements

### Requirement: ADR-0028 revision 2 asks a reading budget
ADR-0028 SHALL be at `revision: 2`, with a `Revision 2:` entry that names
`writing.reading_time` as the key to rule on and says nothing else needs
a ruling. It SHALL recommend `adr: 2`, `change: 2`, `docs: 2` and `pull_request: 1`,
and SHALL say that a minute is 200 words, a rate chosen for a reader who
reads English as a second language.

It SHALL say what each budget covers:
- `adr`: each of the repository's own ADRs (`docs/adr/local/`), not the imported ones, which the repository cannot edit;
- `change`: each `proposal.md`, `design.md` and `tasks.md` of a change in progress under `openspec/changes/`, not its spec deltas and not the archive;
- `docs`: each Markdown page under the documentation root ADR-0008 rules (`docs.root`), except the ADRs under `docs/adr/`, which `adr` covers or the repository cannot edit;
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
- **THEN** it recommends `2`, `2`, `2` and `1` minutes for `adr`, `change`, `docs` and `pull_request`, and says a minute is 200 words

#### Scenario: Imported ADRs left out
- **WHEN** an adopter rules `adr: 3` and an imported ADR under `docs/adr/<namespace>/` holds 2,000 words
- **THEN** nothing reports that ADR

#### Scenario: A document over budget
- **WHEN** an agent's draft of an ADR goes over its budget
- **THEN** ADR-0028's instruction has it move the reference, how-to and evidence content to their layer, not shorten every sentence

#### Scenario: Pull request bodies
- **WHEN** ADR-0028 is read
- **THEN** it says pull request bodies are covered by the instruction and not checked

#### Scenario: Documentation pages
- **WHEN** an adopter rules `docs.root: docs` in ADR-0008 and `docs: 2`, and a how-to page under `docs/how-to/` holds 600 words
- **THEN** Vale warns on that page, and not on the imported ADRs under `docs/adr/`

### Requirement: ADR-0011 and ADR-0022 hold at most 600 words once ruled
ADR-0011 and ADR-0022 SHALL each hold at most 600 words once ruled. This
is not ADR-0028's `adr` budget, which covers an adopter's own ADRs: a
catalog convention also carries its alternatives and recommendations. A test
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
