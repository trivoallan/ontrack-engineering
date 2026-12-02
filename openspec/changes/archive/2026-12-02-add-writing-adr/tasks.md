# Tasks

## 1. Facts and schema

- [x] 1.1 Confirm against Vale's documentation the `substitution` rule fields (`extends`, `swap`, `ignorecase`, `level`, `message`), the `StylesPath` / `BasedOnStyles` lines of `.vale.ini`, and the action name `errata-ai/vale-action`; verify each sentence ADR-0028 will state has a source, and drop any that does not
- [x] 1.2 Pick the starting glossary's `avoid` forms from GitLab's `locale/fr/gitlab.po` (merge request, commit, fork, push, webhook, epic, snippet, gate; issue and tag dropped: "ticket" and "étiquette" are ordinary French), keeping only forms that are not common French outside a forge context; verify each with a count of its occurrences in the `.po` file
- [x] 1.3 Add `traits.writing.glossary` (string) and `traits.writing.loanwords` (enum `keep`, `translate`), optional, under an `# ADR-0028` comment in `adr/.mdschema.yml`; verify a ruled sample passes and one with `loanwords: sometimes` fails

## 2. ADR-0028

- [x] 2.1 Write `adr/ADR-0028-writing.md` on the catalog's template, as short as ADR-0027 or shorter: `proposed`, `revision: 1`, two empty keys, the `check:` line, the context opening on what an agent does while the keys are empty, the glossary format, the three fixed rules, the recommendation table with the cost of `keep`, the starting glossary, the arc42 section 12 link, the how-to-rule block (generator command, `.vale.ini`, workflow, Vale pinned under ADR-0025, what the check looks for), Suggested skills, and the key table under References with "Original to ontrack-engineering"; verify the schema fails it only on what every unruled ADR fails on
- [x] 2.2 Write its Alternatives Considered (Vale file as the glossary, a check of sentence style, translating every term), each with its cost; verify each scenario of the `adr-catalog` delta can be read in the file
- [x] 2.3 Add at most one link to ADR-0028 in ADR-0002, ADR-0008 and ADR-0010 (section 12 links to the glossary); verify `checks/adr-revisions.test.ts` passes with their `revision` unchanged

## 3. Glossary module and generator

- [x] 3.1 Write failing tests for the parser and renderer (`checks/glossary.test.ts`): kept term, translated term, stable output, missing table, missing `avoid` column, contradictory rows; verify they fail for the expected reason
- [x] 3.2 Write `checks/glossary.ts` (parse, render) and `checks/ontrack-engineering-glossary.ts` (reads the glossary path given as argument, writes `.vale/styles/Glossary/Avoid.yml`, writes nothing on a fault); verify the tests pass
- [x] 3.3 Add the `ontrack-engineering-glossary` bin and its `dist/` files to `package.json`; verify `npm pack --dry-run` lists them and no `.ts` file

## 4. Check

- [x] 4.1 Write failing tests in `checks/ontrack-engineering-check.test.ts` for each scenario of the `adr-checks` delta (glossary row, ruled and wired, rule out of date, Vale not in CI, contradictory glossary, `none`, several faults); verify they fail for the expected reason
- [x] 4.2 Add the ADR-0028 row and the dedicated check, and register it; verify `npm test` passes with coverage at or above 90
- [x] 4.3 Run `npm run build`; in a temporary repository ruled like the "Ruled and wired" scenario, run `node dist/ontrack-engineering-glossary.js` then `node dist/ontrack-engineering-check.js ADR-0028`, and verify it exits `0`; then run `vale` on a file holding "requête de fusion" and verify it reports an error

## 5. README

- [x] 5.1 In `README.md`, state 28 decisions and the new check count, link ADR-0028 in the list, and add it to the "Decisions & docs" row with what is verified (glossary, generated rule in sync, Vale in a workflow) and what is not (commit messages, pull requests, sentence style); verify `checks/readme.test.ts` passes

## 6. Close

- [x] 6.1 Run `openspec validate add-writing-adr --strict` and `npm test`; verify both pass
- [x] 6.2 Open the issue this change serves and write its number in proposal.md, rename the branch to `feat/add-writing-adr`, archive this change, and open the pull request; verify its diff holds ADR-0028, the schema lines, the glossary module, generator, check and tests, `package.json`, the README, at most three links in other ADRs, and the archived change, and nothing else
