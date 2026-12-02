# Spec Delta

## MODIFIED Requirements

### Requirement: Shipped ADRs
ontrack-engineering SHALL ship exactly these ADRs:

| ADR | slug | status as shipped |
|---|---|---|
| ADR-0001 | record-architecture-decisions | accepted |
| ADR-0002 | localization | proposed |
| ADR-0003 | architecture | proposed |
| ADR-0004 | languages | proposed |
| ADR-0005 | validation | proposed |
| ADR-0006 | commits | proposed |
| ADR-0007 | tests | proposed |
| ADR-0008 | documentation | proposed |
| ADR-0009 | branching | proposed |
| ADR-0010 | architecture-documentation | proposed |
| ADR-0011 | forge-and-ci | proposed |
| ADR-0012 | delivery | proposed |
| ADR-0013 | frontend | proposed |
| ADR-0014 | work-tracking | proposed |
| ADR-0015 | secrets | proposed |
| ADR-0016 | changes | proposed |
| ADR-0017 | agent-tooling | proposed |
| ADR-0018 | dependencies | proposed |
| ADR-0019 | vulnerabilities | proposed |
| ADR-0020 | adding-dependencies | proposed |
| ADR-0021 | build-provenance | proposed |
| ADR-0022 | review-and-merge | proposed |
| ADR-0023 | license | proposed |
| ADR-0024 | code-scanning | proposed |
| ADR-0025 | tools | proposed |
| ADR-0026 | agent-identity | proposed |
| ADR-0027 | infrastructure | proposed |
| ADR-0028 | writing | proposed |

#### Scenario: Catalog matches the directory
- **WHEN** the `ADR-*.md` files in `adr/` are listed once all batches are done
- **THEN** they are exactly the twenty-eight files in the table, with the slugs shown

#### Scenario: No other track is named
- **WHEN** `adr/` is searched for the name of the track these ADRs were first adapted from, or for one of its decision numbers
- **THEN** none is found


## ADDED Requirements

### Requirement: ADR-0028 asks which words agents write
ADR-0028 SHALL ask, through two keys, which words an agent writes in the
repository:
- `writing.glossary`: the relative path of the repository's glossary, or `none`;
- `writing.loanwords`: `keep` or `translate`, what an agent does with an English technical term the glossary does not list.

It SHALL recommend `glossary: docs/glossary.md` and `loanwords: keep`, and
state the cost of `keep`: a reader who does not know the English term finds
no French one, so the glossary's `definition` column is where it is
explained.

It SHALL define the glossary as a Markdown file holding one table, with one
column per language the repository writes in, named as ADR-0002 names it,
an `avoid` column listing comma-separated terms, and an optional
`definition` column. A term ruled `keep` holds the same value in every
language column.

Its Decision SHALL fix, whatever the repository rules:
1. an agent writes the glossary's term and never a term from its `avoid` column, in documentation, code comments, commit messages and pull requests;
2. an agent that meets a term the glossary lacks may propose an entry in a pull request, and a person accepts it;
3. a Vale substitution rule generated from the `avoid` column runs in CI and blocks the pull request.

It SHALL ship a starting glossary of forge terms, each ruled `keep`, whose
`avoid` cells hold the forms GitLab's French interface uses, and SHALL name
the CNCF glossary and the Kubernetes glossary, in English and French, as
sources for further entries. It SHALL say that commit messages and pull
request bodies are covered by rule 1 but not checked. It SHALL say that,
when ADR-0010 rules `architecture.document: arc42`, arc42's section 12
(`12-glossary.md`) holds a link to the glossary and no entry of its own,
so the repository keeps one glossary. It SHALL say that the
style of sentences is not checked, and SHALL suggest `write-for-humans`
from `docs-hygiene@melodic-software` and `tighten-your-output` and
`mind-your-maxims` from `discipline@melodic-software` for it. It SHALL say
that `rejected` means the repository keeps no glossary.

ADR-0028 SHALL ship with
`check: npx --no-install ontrack-engineering-check ADR-0028`, and its
how-to-rule block SHALL say how to generate the Vale rule and what the
check looks for.

#### Scenario: Two keys
- **WHEN** the `traits:` block of ADR-0028 is read
- **THEN** it holds exactly `writing.glossary` and `writing.loanwords`, both empty, with `revision: 1`

#### Scenario: Recommendation
- **WHEN** ADR-0028's recommendation table is read
- **THEN** it recommends `docs/glossary.md` and `keep`, and states the cost of `keep`

#### Scenario: An agent writes a French commit message
- **WHEN** an agent writes "requête de fusion" and the glossary lists it under `avoid` for `merge request`
- **THEN** ADR-0028's rule 1 has it write `merge request`, even though no check reads commit messages

#### Scenario: A term the glossary lacks
- **WHEN** an agent meets a technical term the glossary does not list
- **THEN** ADR-0028 has it follow `writing.loanwords`, and lets it propose an entry in a pull request

#### Scenario: Starting glossary
- **WHEN** ADR-0028's starting glossary is read
- **THEN** it lists at least gate, merge request, fork and webhook, each with the same value in every language column and a non-empty `avoid` cell, and no `avoid` cell holds a single common French word such as `porte`, `contrôle` or `validation`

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
