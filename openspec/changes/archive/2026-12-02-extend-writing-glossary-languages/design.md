# Design

## Context

`checks/glossary.ts` parses one table and renders one substitution rule at
`.vale/styles/Glossary/Avoid.yml`; the generator writes it and the ADR-0028
check compares bytes. ADR-0028 is not released, so the format can change
without a migration. This change branches from `feat/add-writing-adr`
(trivoallan/ontrack-engineering#196) and lands after it.

## Goals / Non-Goals

**Goals:**
- A form avoided in one language is replaced by that language's value, and
  only files in that language are checked for it.
- Typography is per language, known for French, and adding a language is
  data, not code.

**Non-Goals:**
- Telling the language of a file from its content. The language comes from
  `.vale.ini`, which the repository writes per glob.
- Calques that are not fixed phrases (sentence structure, a pronoun far
  from its noun). Left to the instruction trivoallan/ontrack#252 proposes
  and to the suggested skills.
- Typography for a repository with `writing.glossary: none`.

## Decisions

**Avoid columns named `avoid <language>`.** Each column says which language
its forms are avoided in, so the replacement is that language's cell and
the rule goes to that language's style. Alternatives: keep one `avoid`
column with a language prefix per form (`fr:adresser un problème`), which
hides the language inside cells; or keep the plain column as "every
language", which brings back the joined " or " target the proposal calls
wrong. The plain `avoid` column is refused with a message naming the new
form, since no repository has ruled it yet.

**One Vale style per language column, `Glossary<Language>`.** A style is
what `.vale.ini` enables per glob, so a style per language lets a
repository writing `docs/en/` and `docs/fr/` give each section its own.
Rules inside one shared style would all run on every file. Every language
column gets its style, with an `Avoid.yml` that swaps nothing when the
language has no avoid column, so the set of generated files follows from
the columns alone and the check can name stale ones.

**Typography as a table in `checks/glossary.ts`**, from language to a list
of `existence` patterns with their messages. French only:
- a letter, then `;`, `:`, `!` or `?`, then whitespace or the end of the
  line (`raw` with `nonword: true`, since `tokens` adds word boundaries);
- `«` not followed by a space, `»` not preceded by one;
- `"`, `“` and `”` in prose.

A space is any of ` `, U+00A0 and U+202F, written explicitly: Vale's
regexp2 engine in RE2 mode does not count U+00A0 as `\s`. Requiring a
plain or no-break space, and not a no-break one, is a choice: agents and
editors rarely type invisible characters, and a blocking check that forces
them would mostly produce noise. Vale skips code, link destinations and
bare URLs, so times, ratios and URLs only need the "letter before" guard.

**The documentation language from ADR-0002, read as another ADR's
ruling.** `documentation`, else `default`. When ADR-0002 does not count,
the check falls back to "some `Glossary*` style is named", so a repository
that rejected ADR-0002 still gets a useful check.

**Starting calques: multi-word, from LanguageTool's French `CAT_CALQUES`
and Grammalecte, cited and not copied.** Candidates: adresser un problème,
faire du sens, mettre l'emphase sur, mettre le focus sur, assumer que,
capitaliser sur, être en charge de, mettre à date, jusqu'à date, aligner
avec, code legacy. "Faire sens" is left out: Grammalecte accepts it. Each
inflected form a team meets is a further row, since swap keys stay
literal.

**Optional hooks, suggested and not checked.** As ADR-0015 does for
gitleaks, ADR-0028 shows the hooks and the check ignores them:
`--no-verify` skips a hook, so requiring one would check what anyone can
bypass. The `pre-commit` hook lints the files on disk, not the staged
blobs, which is enough for early feedback. The `commit-msg` hook is the
gain: no CI job reads commit messages. It pipes the message to Vale on
standard input with a small config naming the commit language's style,
since `.vale.ini` sections match documentation paths, not the message
file.

**Generator does not delete.** It writes the expected files; the check
lists stale `Glossary*` files. Deleting files a person committed is a
choice the person makes.

## Risks / Trade-offs

- [Straight quotes are common in French drafts that quote English terms] →
  the message says to use « » or backticks for a term; a team that finds it
  noisy disables `GlossaryFrench.Typography` in `.vale.ini`, which ADR-0028
  says.
- [A colon after a word in English text inside a French file
  (`Note: ...`)] → flagged; that text is French typography's job in a
  French file.
- [`être en charge de` also matches inside a longer correct phrase] → none
  found in the sources; the phrase is kept literal, not a regular
  expression.
- [Git comment lines (`# Please enter…`) in the message file] → the
  hook strips lines starting with `#` before Vale reads it; task 1.3
  checks it.
- [A Conventional Commits subject (`fix(adr): …`) has a colon with no
  space before it, which French typography flags] → the hook strips that
  prefix from the first line before Vale reads it (found in task 1.3).
- [Vale lints the glossary itself, and its `avoid` cells are every form
  the Avoid rule flags] → the `.vale.ini` ADR-0028 shows turns
  `Glossary<Language>.Avoid` off for the glossary file (found in task
  5.1; the same holds for trivoallan/ontrack-engineering#196's single
  style).
- [`regexp2` escapes untested on Vale 3.29.0] → task 1.1 runs them before
  anything else.
