# adr-format Specification

## Purpose
Defines the shape every ADR shipped by ontrack-engineering follows, so that a
consuming repository can rule on it and ontrack can compare its revision.

## Requirements

### Requirement: File naming and numbering
Every ADR SHALL live in `adr/` as `ADR-NNNN-slug.md`, where `NNNN` is a
four-digit number and `slug` is the kebab-case value of its `slug:` key.
Once every batch of the catalog is shipped, numbers SHALL form a gapless
sequence starting at `0001`. While batches are still landing, a number may be
missing; a shipped number SHALL NOT be reused or renumbered.

#### Scenario: Name matches frontmatter
- **WHEN** a file `adr/ADR-0006-commits.md` is read
- **THEN** its frontmatter has `adr: ADR-0006` and `slug: commits`

#### Scenario: No gap in numbering
- **WHEN** the files in `adr/` are listed by number after the last batch
- **THEN** every number from `0001` to the highest present appears exactly once

### Requirement: Frontmatter keys
Every ADR SHALL carry the keys `adr`, `slug`, `title`, `status`, `revision`,
`date`, `authors` and `supersedes`. A convention SHALL also carry a
`traits:` block. `revision` SHALL be a positive integer.

#### Scenario: Complete frontmatter
- **WHEN** an ADR's frontmatter is parsed
- **THEN** all eight keys are present and `revision` is an integer of 1 or more

### Requirement: Nygard sections in English
Every ADR body SHALL be written in English and SHALL contain, in this order,
the sections `## Status`, `## Context`, `## Decision`, `## Consequences`
(with `### Positive`, `### Negative` and `### Neutral`),
`## Alternatives Considered` and `## References`.

#### Scenario: Section order
- **WHEN** the headings of an ADR are listed
- **THEN** they match the order above, with no MADR heading such as `## Considered Options` or `## Decision Outcome`

### Requirement: Conventions ship proposed
Every ADR except ADR-0001 SHALL ship with `status: proposed`, an empty
`date:`, `authors: []`, and every key under `traits:` left without a value.
Its Decision section SHALL state the value ontrack-engineering recommends for each
trait with its reasons, and SHALL say when ontrack-engineering has no value to
recommend.

#### Scenario: Shipped unruled
- **WHEN** a convention is read straight from ontrack-engineering
- **THEN** its status is `proposed` and no trait has a value

#### Scenario: Recommendation is reasoned
- **WHEN** the Decision section of a convention is read
- **THEN** each trait has either a recommended value with its reason or an explicit statement that ontrack-engineering recommends none

### Requirement: How-to-rule block
Every convention SHALL include, inside its Decision section, a block that
starts with the sentence `Everything below disappears when you rule`. In the
same paragraph, the block SHALL point to ADR-0001 for the steps to rule.
After that, it SHALL hold only what is specific to that convention, such as
what its check reads or how to wire its tool. It SHALL NOT repeat:
- the generic steps;
- the example of a filled frontmatter;
- the note that ontrack-engineering weighed the Alternatives without
  knowing the repository's context.

A convention's Status section SHALL NOT hold the "What is this file?"
note. ADR-0001 SHALL NOT contain this block.

#### Scenario: Block present on a shipped convention
- **WHEN** a convention is read straight from ontrack-engineering
- **THEN** its Decision section contains the sentence `Everything below disappears when you rule` and a link to ADR-0001

#### Scenario: Block absent once ruled
- **WHEN** a consuming repository has ruled on a convention
- **THEN** the sentence `Everything below disappears when you rule` no longer appears in the file

#### Scenario: Generic steps not repeated
- **WHEN** the catalog's conventions are read after this change
- **THEN** none holds "How to rule: five steps" or "What is this file?"

### Requirement: Ruling lifecycle
A convention SHALL be ruled `accepted` or `rejected`. A `rejected` ADR
SHALL have no `traits:` block and SHALL say what stands in for the decision.
Once a repository has ruled an ADR `accepted` or `rejected`, the body of
that repository's copy SHALL NOT change; only `status` and the `check:` line
may change, and reopening the decision SHALL take a new ADR that lists it in
`supersedes:`. This freeze applies to a repository's ruling. ontrack-engineering
SHALL change the ADRs it ships, ADR-0001 included, only through `revision`.

#### Scenario: Rejected without traits
- **WHEN** a consuming repository rules an ADR `rejected`
- **THEN** the file has no `traits:` block and its Decision section names what stands in for the decision

#### Scenario: Superseded, not rewritten
- **WHEN** an accepted decision is reopened
- **THEN** a new ADR lists the old one in `supersedes:` and the old file's body is unchanged

#### Scenario: ontrack-engineering revises a shipped accepted ADR
- **WHEN** ontrack-engineering changes what ADR-0001 says
- **THEN** ADR-0001's `revision` goes up by one and no superseding ADR is written

#### Scenario: Check line copied into a ruled ADR
- **WHEN** a repository that ruled ADR-0006 before ontrack-engineering added its `check:` line runs `ontrack apply`
- **THEN** `apply` reports ADR-0006 `synced`, its copy gains the `check:` line, nothing else in the file changes, and the ADR stays ruled

### Requirement: Revision tracks the convention
`revision` SHALL increase by one when, and only when, the convention an ADR
carries changes: a trait is added, removed or renamed, an enum value changes,
or the recommended value changes. Wording, typo and link fixes SHALL NOT
change `revision`, and neither SHALL adding, changing or removing a
`Suggested skills` line, adding, changing or removing a `check:` line, or
changing the scripts a `check:` line calls. Those scripts follow the version
of ontrack-engineering's package.

#### Scenario: Typo fix
- **WHEN** a typo is fixed in a shipped ADR
- **THEN** its `revision` is unchanged and `ontrack plan` reports it `unchanged`

#### Scenario: New trait
- **WHEN** a trait is added to a shipped ADR
- **THEN** its `revision` goes up by one and `ontrack plan` reports it `revised`

#### Scenario: Suggested skill renamed
- **WHEN** the plugin named in an ADR's `Suggested skills` line is renamed and the line is updated
- **THEN** that ADR's `revision` is unchanged and `ontrack plan` reports it `unchanged`

#### Scenario: Check line added
- **WHEN** ontrack-engineering adds a `check:` line to ADR-0006 and a repository whose copy is up to date runs `ontrack plan`
- **THEN** ADR-0006's `revision` is unchanged, `ontrack plan` reports it `check` and shows the line that would come, and `ontrack apply` writes that line

### Requirement: Schema check
`adr/.mdschema.yml` SHALL check that a ruled ADR carries its ruling:
`status` is `accepted` or `rejected`, `date` is set, no trait key that is
present is empty, the sections above are present, and the sentence
`Everything below disappears when you rule` is gone. It checks the
consuming repository's ruled ADRs, through `ontrack-engineering-check ADR-0001`, so a
convention as ontrack-engineering ships it SHALL fail it; ADR-0001 SHALL pass it.
The keys that accept one value per path SHALL have no `type` and no `enum` in
it: `ontrack-engineering-check ADR-0001` validates them, empty ones included.

#### Scenario: Ruled file passes
- **WHEN** `mdschema check --schema adr/.mdschema.yml` runs on a ruled ADR with every trait filled
- **THEN** it reports no error

#### Scenario: Half-ruled file is named
- **WHEN** a consuming repository sets `status: accepted` but leaves a trait empty
- **THEN** the check reports that file and the empty key

#### Scenario: Shipped convention fails
- **WHEN** the schema is applied to a convention straight from ontrack-engineering
- **THEN** it reports the `proposed` status and the empty traits

### Requirement: Suggested skills line
An ADR MAY name, in its References section, the Claude Code skills that help
carry out its decision, on one line that starts with `Suggested skills:` and
names each skill as `plugin@marketplace` with the skill's name. A line SHALL
name only skills whose plugin and marketplace exist; an ADR with no fitting
skill SHALL carry no such line. The line is advice, not a trait.

#### Scenario: Line names an existing plugin
- **WHEN** ADR-0010's References are read
- **THEN** its `Suggested skills` line names `arc42-toolkit@arc42-toolkit`

#### Scenario: No invented skill
- **WHEN** an ADR has no skill whose plugin and marketplace can be confirmed
- **THEN** its References carry no `Suggested skills` line

### Requirement: Check line
An ADR MAY carry, at column zero of its frontmatter, a `check:` key holding
one shell command that `ontrack check` runs once a repository has ruled the
ADR `accepted`. A `check:` line shipped by ontrack-engineering SHALL call
`npx --no-install ontrack-engineering-check <ADR number>`, so that no package is fetched
from a registry, and SHALL be ruling-independent: the command reads the
traits, and the ADR's text is not changed by the value a repository rules.
`adr/.mdschema.yml` SHALL accept an ADR that carries a `check:` key.

#### Scenario: Shipped check line
- **WHEN** ADR-0006's frontmatter is read straight from ontrack-engineering
- **THEN** it holds `check: npx --no-install ontrack-engineering-check ADR-0006`

#### Scenario: Schema accepts the key
- **WHEN** `mdschema check --schema adr/.mdschema.yml` runs on a ruled ADR-0006 that keeps its `check:` line
- **THEN** it reports no error about `check`

### Requirement: Revisions list
Every ADR ontrack-engineering ships with a `revision` above 1 SHALL end with a
paragraph that starts with `**Revisions.**`, followed by one list item per
revision from 2 up to the current one, in increasing order. Each item
SHALL start with `Revision N:`. It SHALL say what changed in the convention
and what a repository that already ruled must rule on again, or say that it
has nothing to rule on again. An ADR at revision 1 SHALL carry no such list.
The list SHALL sit after the References section's content, so a
repository's ruled copy keeps it. ADR-0001 SHALL say that a repository
reads this list when `ontrack plan` reports an ADR `revised`. `npm test`
SHALL fail when a shipped ADR's `revision` and its list disagree.

#### Scenario: Revision without its entry
- **WHEN** a shipped ADR has `revision: 3` and its Revisions list holds only `Revision 2:`
- **THEN** `npm test` fails and names that ADR and the missing revision 3

#### Scenario: Entry for a revision that does not exist
- **WHEN** a shipped ADR has `revision: 2` and its Revisions list holds `Revision 3:`
- **THEN** `npm test` fails and names that ADR

#### Scenario: First revision
- **WHEN** a shipped ADR has `revision: 1`
- **THEN** it carries no Revisions list and `npm test` passes

#### Scenario: Consumer reads what to rule on again
- **WHEN** `ontrack plan` reports ADR-0012 `revised` from revision 2 to 3
- **THEN** ADR-0012's `Revision 3:` entry names `delivery.release_notes` as the one key to rule on

### Requirement: ADR-0001 holds the ruling steps
ADR-0001 SHALL hold the steps to rule on a convention, once for the
whole catalog:
1. write each key's value, or remove the whole `traits:` block to rule
   `rejected`;
2. set `status`;
3. fill `date` and `authors`, without email addresses;
4. rewrite the Consequences for the ruling;
5. last, delete the how-to-rule block, in the same commit as the other
   steps, and write in its place the reason for each departure from the
   recommendation, or one line saying the recommendation is adopted.

It SHALL show one filled frontmatter as the example. It SHALL say that the
Alternatives were weighed without knowing the repository's context. It
SHALL NOT quote the marker sentence.

ADR-0001 SHALL be at `revision: 7`. Its `Revision 7:` entry SHALL say that
the steps moved here from each convention, that no key changed, and that
there is nothing to rule on again.

#### Scenario: Steps in one place
- **WHEN** an adopter rules a convention after this change
- **THEN** the convention's how-to-rule block sends it to ADR-0001, and ADR-0001 lists the five steps

#### Scenario: Revised, nothing to rule
- **WHEN** a repository whose ADR-0001 is at revision 6 runs `ontrack plan`
- **THEN** ADR-0001 is reported `revised`, and its Revision 7 entry says there is nothing to rule on again

#### Scenario: Schema unaffected
- **WHEN** `ontrack-engineering-check ADR-0001` runs on ADR-0001 after this change
- **THEN** it passes, because ADR-0001 does not contain the marker sentence

### Requirement: One value per path
A trait key that an ADR declares as accepting it SHALL hold either one value
or a map from paths to values. A path SHALL be a directory written from the
repository's root, ending with `/`, with no glob and no `.`, `..` or empty
segment. The longest path that holds a file SHALL give that file's value. An
optional `default` entry SHALL give the value of every file no path holds;
without it, nothing is decided for those files. The map SHALL name at least
one path. ADR-0001's rule 10 SHALL describe this form, and one of its
`instructions:` SHALL tell agents how to read it. When a directory moves, its
path in a ruled ADR MAY follow.

#### Scenario: Two parts
- **WHEN** ADR-0003 rules `architecture.pattern` with `backend/: hexagonal` and `frontend/: layered`
- **THEN** the pattern of `backend/src/a.py` is `hexagonal`, and nothing is decided for `scripts/b.sh`

#### Scenario: Nested paths
- **WHEN** a key holds `backend/` and `backend/web/`
- **THEN** `backend/web/c.ts` takes the value of `backend/web/`

### Requirement: What a ruling keeps
Step 5 of the ruling steps in ADR-0001 SHALL say that nothing is deleted from
the Consequences heading to the end of the file. It SHALL name what follows the
References as part of what stays: the table of keys, what the check sees, the
paragraph on `rejected` and the Revisions list.

#### Scenario: What follows the References
- **WHEN** an adopter rules ADR-0031 by following step 5
- **THEN** its table of keys and its paragraph on `rejected` are still in the file

### Requirement: Domain of an ADR
Every ADR SHALL carry one `domain:` in its frontmatter: the name of the row
that lists it in the README's table of domains, written the same way.
Changing it SHALL NOT change `revision`.

#### Scenario: ADR without a domain
- **WHEN** a shipped ADR has no `domain:` in its frontmatter
- **THEN** `npm test` exits non-zero and names the file

#### Scenario: Import of one domain
- **WHEN** an empty repository subscribes to `Code` with ontrack 0.14.0 or later, and runs `ontrack apply`
- **THEN** it holds the ADRs of `Code`, those they require and ADR-0001, and no other

### Requirement: Requirements of an ADR
An ADR SHALL list another under `requires:`, as `[ADR-NNNN]`, only when its
text presumes the other's ruling. That is so when its premise or one of its
rules does not hold without that ruling, or when it asks for the other to be
ruled. It SHALL NOT list an ADR it only points to or sets apart from its
scope. Nor SHALL it list one that only gives the reason of a recommendation,
or that a value it does not recommend needs. Changing the list SHALL NOT change `revision`.

Every ADR but ADR-0001 SHALL list ADR-0001, whose steps it is ruled by.
`ontrack apply` always imports ADR-0001, but `ontrack add` brings only what an
ADR requires. ADR-0001 SHALL carry no `requires:`.

#### Scenario: A value ruled elsewhere
- **WHEN** ADR-0024 (code scanning) forbids a blocking scan without ADR-0011's `forge.gate: blocking`
- **THEN** ADR-0024 carries `requires: [ADR-0001, ADR-0011]`

#### Scenario: A pointer
- **WHEN** ADR-0003 (software architecture) says that ADR-0010 rules how the architecture is documented
- **THEN** ADR-0003 does not list ADR-0010 under `requires:`

#### Scenario: One ADR added alone
- **WHEN** a repository that holds no ADR of the track runs `ontrack add ontrack-engineering ADR-0006`
- **THEN** it holds ADR-0006 and ADR-0001, and the link to the ruling steps works

#### Scenario: Unknown requirement
- **WHEN** an ADR requires itself or an identifier no ADR of the track has, or does not require ADR-0001
- **THEN** `npm test` exits non-zero and names the file

### Requirement: Where an ADR's text lives
Any spec that asks an ADR, its Decision or its how-to-rule block to say
something SHALL be satisfied when one of these layers says it:
- the ADR's Context or Decision;
- the ADR's text after its References;
- a page under `docs/how-to/` or `docs/evidence/` that the ADR links by its address on the ontrack-engineering repository;
- the output of the ADR's check, for what the check reads.

These SHALL NOT leave the ADR's Decision: its numbered rules, and the
recommended value of each key with its reason. These SHALL NOT leave the ADR:
its keys with their allowed values, what `rejected` means, and its Revisions
list.

#### Scenario: A procedure moves to a how-to page
- **WHEN** `adr-catalog` asks ADR-0028 to show a `commit-msg` hook, and the hook is in a how-to page that ADR-0028 links
- **THEN** the requirement is met

#### Scenario: A page nobody can reach
- **WHEN** a statement asked of an ADR is only in a page the ADR does not link
- **THEN** the requirement is not met

### Requirement: Moving text changes no convention
Moving text between layers SHALL NOT change a key, a recommended value, a
numbered rule or an instruction, nor raise `revision`.

#### Scenario: A rule stays
- **WHEN** an ADR is shortened
- **THEN** its Decision still holds each of its numbered rules, and `ontrack plan` reports it unchanged in every repository that imports it
