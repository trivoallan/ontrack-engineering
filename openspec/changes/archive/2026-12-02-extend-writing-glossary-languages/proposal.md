# Proposal

Issue served: trivoallan/ontrack-engineering#199.

## Why

ADR-0028 (trivoallan/ontrack-engineering#196) checks words, and its glossary
has a single `avoid` column whose replacement is every language value of the
row joined with " or ". That works for a forge term kept in English, and
breaks as soon as the avoided form belongs to one language: a French calque
such as "adresser un problème" would be "corrected" to "address an issue or
traiter un problème", and the rule would also run on English files. Teams
writing French also report the two faults words cannot catch: phrasing
calqued on English, and English typography (straight quotes, no space before
`:`). The calques that are fixed phrases, and the typography, can be checked;
both are specific to one language.

## What Changes

- The glossary's `avoid` column becomes one `avoid <language>` column per
  language that has forms to avoid (`avoid french`). A form listed there is
  replaced by the row's value in that language's column only. The plain
  `avoid` column is refused.
- The generator writes one Vale style per language column,
  `.vale/styles/Glossary<Language>/` (`GlossaryFrench`, `GlossaryEnglish`):
  `Avoid.yml` from that language's avoid column, and `Typography.yml` when
  the package knows that language's typography. It knows French only:
  guillemets « » instead of straight or English quotes, and a space before
  `;`, `:`, `!` and `?`. Adding a language is one entry in a table in the
  code.
- `.vale.ini` names the style of the documentation language that ADR-0002
  rules (`documentation`, else `default`); a repository that writes in two
  languages gives each its own section.
- The ADR-0028 check follows: per-language faults, every generated file
  tracked and in step, no stale `Glossary*` file, and `.vale.ini` naming the
  documentation language's style.
- The starting glossary in ADR-0028 gains an `avoid french` column (the
  forge rows move there) and about ten multi-word French calques of
  English, with their French replacement. Single words with a legitimate
  French meaning stay out, as before.
- ADR-0028 suggests two optional local hooks, with Vale pinned in mise
  (ADR-0025): `pre-commit` on the staged files, and `commit-msg` on the
  message with the style of ADR-0002's commit language, which is the only
  place a commit message meets Vale. Both can be skipped, so CI stays the
  gate and the check does not look for them.
- ADR-0028 keeps `revision: 1`: it is not released yet. If a release ships
  it before this change lands, the revision becomes 2.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: ADR-0028's glossary format (avoid per language), its
  starting glossary (calques), and what it says about typography.
- `adr-checks`: the ADR-0028 check and the glossary generator (one style per
  language, the typography rule, `.vale.ini` naming the documentation
  language's style).

## Impact

- `adr/ADR-0028-writing.md`, `README.md` (the Decisions & docs row).
- `checks/glossary.ts`, `checks/ontrack-engineering-glossary.ts`,
  `checks/ontrack-engineering-check.ts` and their tests.
- Repositories that already generated `.vale/styles/Glossary/Avoid.yml`:
  none, since ADR-0028 is unreleased.
