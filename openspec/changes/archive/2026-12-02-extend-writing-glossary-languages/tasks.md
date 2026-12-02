# Tasks

## 1. Facts

- [x] 1.1 In a scratch directory, write a French `Typography.yml` (`existence`, `raw`, `nonword: true`, explicit U+00A0 and U+202F, lookahead and lookbehind) and run Vale 3.29.0 on the "French typography" scenario's text; verify it reports exactly the alerts the scenario lists, and adjust the patterns until it does
- [x] 1.2 Pick the starting calques from LanguageTool's French `CAT_CALQUES` and Grammalecte's rules (design.md lists the candidates), each multi-word, with its replacement; verify none is a single word with a legitimate French meaning and each has a source line to cite
- [x] 1.3 In the same scratch directory, write the `commit-msg` hook (strip `#` lines, pipe the message to `vale --ext=.md` with a config naming `GlossaryFrench`) and the `pre-commit` hook (Vale on staged Markdown files); commit a message holding "adresser un problème" and a git comment line; verify the hook refuses it, reports nothing from the comment line, and that a clean message passes

## 2. Glossary module and generator

- [x] 2.1 Rewrite the tests in `checks/glossary.test.ts` for `avoid <language>` columns: kept term, translated term, calque, form avoided in one language and used in another, plain `avoid` refused, `avoid german` with no `german` column, empty language cell, per-language twice and contradiction, one style per language column, French typography only, stable output; verify they fail for the expected reason
- [x] 2.2 Change `checks/glossary.ts` to parse per-language avoid columns and return the files to write (path to content), with the typography table; change the generator to write them all; verify the tests pass

## 3. Check

- [x] 3.1 Rewrite the ADR-0028 tests in `checks/ontrack-engineering-check.test.ts` for each scenario of the `adr-checks` delta (ruled and wired with ADR-0002 `default: french`, rule out of date, stale style, `.vale.ini` naming another language, ADR-0002 not ruled, plain avoid column, contradictory, same form in two languages, several faults); verify they fail for the expected reason
- [x] 3.2 Change the check: compare every generated file, list stale `.vale/styles/Glossary*/` files, read ADR-0002's documentation language as another ADR's ruling, require `.vale.ini` to name its style; verify `npm test` passes with coverage at or above 90

## 4. ADR-0028 and README

- [x] 4.1 Update `adr/ADR-0028-writing.md`: the `avoid <language>` columns, rules 1 and 3, the French typography and how to turn its rule off in `.vale.ini`, `.vale.ini` naming the documentation language's style (one section per language), the starting glossary with `avoid french` and the calques, their sources under References, the `definition` column as one sentence saying what the term is (a Diátaxis reference page), the two optional hooks from task 1.3 with Vale pinned in mise and the note that CI is the gate, placed above the "Everything below disappears" line as ADR-0015 places its gitleaks hook, `revision: 1` kept; verify each scenario of the `adr-catalog` delta can be read in the file and the ADR is no longer than before by more than the calques' rows
- [x] 4.2 Update the README's "Decisions & docs" row to mention French typography and calques; verify `checks/readme.test.ts` passes

## 5. Close

- [x] 5.1 Run `npm run build`; in a temporary repository with ADR-0002 `default: french` and the ADR's starting glossary, run the generator, the check, and Vale on a French file holding a calque, a typography fault and an English quote of `library`; verify the check exits `0` and Vale reports the calque and the typography fault only
- [x] 5.2 Run `openspec validate extend-writing-glossary-languages --strict` and `npm test`; verify both pass
- [x] 5.3 Open the issue this change serves and write its number in proposal.md, archive this change, and open the pull request against `main` once trivoallan/ontrack-engineering#196 is merged (rebase otherwise); verify its diff holds only this change's files
