# Design

## Context

See proposal.md for why. The checks live in one TypeScript file,
`checks/ontrack-engineering-check.ts`, compiled by `tsc` to `dist/`. A
wiring row checks that a file is tracked; a dedicated function adds what a
row cannot say (ADR-0027's state-file refusal is the model). The package
has two runtime dependencies (`zod`, `@jackchuka/mdschema`) and the
`adr-checks` spec forbids a third.

## Goals / Non-Goals

**Goals:**
- One glossary a person reads and edits, and a blocking check derived from it.
- The ADR stays short: two keys, three rules, one starting table.

**Non-Goals:**
- Checking sentence style, readability or density: no rule is reliable
  enough to block a pull request. Skills cover it.
- Checking commit messages and pull request bodies.
- Importing external glossaries automatically.

## Decisions

**The glossary is Markdown, the Vale rule is generated.** A Vale
substitution file could itself be the glossary, with no generator, but it
holds no definition and no language columns, and the reader the proposal
names is a person. Generating keeps one source a person reads. The cost is
a generator and a sync check.

**The generator and the check share one parser.** Both live in
`checks/`: a `glossary.ts` module exports the parser and the rule
renderer, the check imports them, and a small entry point
`checks/ontrack-engineering-glossary.ts` writes the file. `tsc` already
compiles every file under `checks/`; `package.json` gains one `bin` entry
and the new `dist/` files in `files`. No dependency is added: the table is
parsed line by line, like `readTraits` reads frontmatter, and the YAML is
written as text.

Alternative: a `--write` flag on `ontrack-engineering-check`. Rejected:
the `adr-checks` spec says a check never writes to the repository.

**The sync check compares bytes.** The check renders the expected rule and
compares it to the tracked file. Rendering is deterministic: rows in
glossary order, terms in cell order, double-quoted YAML scalars.

**Swap target joins the row's distinct values.** A term ruled `keep` has
one distinct value, so the message names it. A translated term has two,
and the message offers both (`container or conteneur`): the avoided form
says nothing of which language the sentence is in. Vale's
`ignorecase: true` matches capitalised forms.

**The Vale wiring is checked in the dedicated function, not by rows.** A
row maps one key to one file pattern; `writing.glossary` needs four
(glossary, generated rule, `.vale.ini`, a workflow). Only the glossary path
is a row, so it reads like every other path key.

**Vale is not added to the ADR-0025 pins.** `PINNED` lists traits whose
value names a binary the checks run. No key of ADR-0028 names Vale, and
the check does not run it. ADR-0028 tells the repository to pin Vale under
ADR-0025, which then checks it like any tool `mise.toml` declares.

**The starting glossary is a table inside ADR-0028.** A separate seed file
under `adr/` would be copied by ontrack as if it were a decision. The
table is ten rows; the repository copies it to `writing.glossary`.

**arc42's glossary points to the repository's glossary.** ADR-0010 makes
`12-glossary.md` one of arc42's twelve files. Using it as
`writing.glossary` would make the recommendation depend on ADR-0010's
ruling, and ADR-0008 advises keeping `architecture/` off a public site, so
the glossary would not be published. ADR-0028 keeps `docs/glossary.md` for
every repository and has section 12 hold a link to it. The ADR-0010 check
only looks for the file, so a link-only section passes. Cost: section 12
no longer holds its terms itself.

## Risks / Trade-offs

- [A swap term is a common French word: "contrôle" and "validation" are
  correct in many sentences, and "porte" also means "carries"] → The
  starting glossary lists only forms that are wrong in a forge context
  *and* rare outside it, mostly GitLab's multi-word forms ("contrôle
  d'approbation", "requête de fusion"). The single words "porte",
  "contrôle" and "validation" are left out, and the ADR says why. A team
  adds them if its texts allow.
- [Vale also reads English texts, where a French `avoid` term may be an
  English word] → The starting `avoid` terms are French forms that are not
  English words; the ADR says to scope Vale's globs in `.vale.ini` when
  that no longer holds.
- [The sync check fails on every glossary edit made without the
  generator] → The failure message gives the command.

## Migration Plan

New ADR, `proposed`: importing repositories see it on their next update and
rule it. Nothing to roll back in existing rulings.
