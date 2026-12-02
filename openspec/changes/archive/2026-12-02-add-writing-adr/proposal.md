# Proposal

Issue served: trivoallan/ontrack-engineering#195.

## Why

Teams in an inheriting repository that works in French report two faults in
what agents write there. The prose is dense and calqued on English: one
sentence a reader called unreadable was "La versionner rend relisible en
merge request ce que votre dépôt fait tourner". And agents frenchify the
terms the team says in English: "gate" becomes "porte", "contrôle" or
"validation", "merge request" becomes "requête de fusion".

The second fault has a known source. GitLab's French interface
(`locale/fr/gitlab.po`, checked on 2026-12-02) translates merge request as
"requête de fusion" and "demande de fusion", fork as "bifurcation", webhook
as "crochet Web", epic as "épopée", and both commit and gate as
"validation". These are the forms agents produce. Each one can be listed,
and a listed term can be checked.

No shipped ADR asks for this. ADR-0002 rules which language each medium is
written in, not which words. ADR-0008 names a prose style guide for the user
documentation only. A rule that only lives in prose does not stop an agent,
and nothing checks one.

## What Changes

- Add **ADR-0028 "Writing"**, original to ontrack-engineering. It asks two
  keys:
  - `writing.glossary`: the relative path of the repository's glossary, a
    Markdown table with one column per language, an `avoid` column and an
    optional `definition` column; `none` when there is no glossary;
  - `writing.loanwords`: `keep` or `translate`, what an agent does with an
    English technical term the glossary does not list.
- It recommends `glossary: docs/glossary.md` and `loanwords: keep`.
- Its Decision fixes, whatever the repository rules:
  1. an agent uses the glossary's term and never a term from its `avoid`
     column, in documentation, comments, commit messages and pull requests;
  2. an agent that meets a term the glossary lacks may propose an entry in a
     pull request, and a person accepts it;
  3. the glossary is checked by [Vale](https://vale.sh/) in CI, blocking,
     through a substitution rule generated from the `avoid` column.
- It ships a starting glossary of forge terms (gate, merge request, fork,
  push, webhook, epic, snippet, commit), each ruled `keep`, with the forms
  GitLab's French interface uses as `avoid`, except single common French
  words ("validation" for commit is left to the team). It names the CNCF
  glossary (English and French) and the Kubernetes glossary as sources for
  further entries.
- With arc42 (ADR-0010), section 12 `12-glossary.md` links to the
  glossary and holds no entry, so the repository keeps one glossary.
- It suggests the skills `write-for-humans` (`docs-hygiene@melodic-software`)
  and `tighten-your-output` and `mind-your-maxims`
  (`discipline@melodic-software`) for sentence-level prose, which no check
  measures.
- The package gains `ontrack-engineering-glossary`, which writes the Vale
  rule from the glossary.
- ADR-0028 ships with a check that verifies the wiring: the glossary is
  tracked, the generated rule is tracked and matches the glossary, and a
  workflow runs Vale.
- `rejected` means the repository keeps no glossary and lets agents pick
  their words.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: the catalog gains ADR-0028 and its two keys.
- `adr-checks`: wiring rows for ADR-0028, a check that the Vale rule
  matches the glossary, and the generator that writes it.

The README changes (counts, link, "Decisions & docs" row) follow from the
existing `readme` requirements, which do not change.

## Impact

- `adr/ADR-0028-writing.md`: new. Importing repositories see it as a new
  convention to rule on.
- `adr/.mdschema.yml`: two keys.
- `checks/ontrack-engineering-check.ts` and its test: the rows and the
  sync check; a new entry point for the generator, its test, and
  `package.json` (`bin`, `files`).
- `README.md`: counts (28 decisions), one link, the "Decisions & docs" row.
- ADR-0002, ADR-0008 and ADR-0010 are not revised. Each gets at most one link to
  ADR-0028, so their `revision:` does not move.
- Commit messages and pull request bodies are covered by rule 1 but not
  checked: Vale reads tracked files only.
- ontrack-engineering rules ADR-0028 itself only after a release ships it.
