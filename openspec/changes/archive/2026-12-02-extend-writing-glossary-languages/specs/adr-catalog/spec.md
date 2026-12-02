## MODIFIED Requirements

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
3. Vale rules generated from the glossary, one style per language, run in CI and block the pull request; for a language whose typography the package knows, the style also checks it.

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
- **THEN** it holds exactly `writing.glossary` and `writing.loanwords`, both empty, with `revision: 1`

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
