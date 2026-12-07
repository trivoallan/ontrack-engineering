# Tasks

## 1. Instruction cap

- [ ] 1.1 Add the three-instruction cap test to `checks/instructions.test.ts`. Verify that it fails on ADR-0027 and names the count `4`.
- [ ] 1.2 Merge ADR-0027's first two instructions without changing its `revision`. Verify that the cap test passes and that ADR-0027 still names the CLI/API/console ban and `apply`, `destroy`, `import`, `state mv`, `state rm` and `taint`.

## 2. ADR-0028 revision 2

- [ ] 2.1 Build a Vale fixture with `[*.{md,mdx}]`, `[docs/adr/local/*.md]` enabling `ReadingTime.Adr`, `MinAlertLevel = warning`, and a 700-word ADR. Verify that `vale` warns on that ADR only, does not exit non-zero, and still applies `GlossaryFrench`. If a single rule cannot be enabled without `BasedOnStyles`, use the fallback in design.md.
- [ ] 2.2 Add `writing.reading_time` (`adr`, `change`, `pull_request`) to ADR-0028, at `revision: 2`. Add the recommendations, what each budget covers, the three layers, the write-once rule, and the third instruction. Set `MinAlertLevel = warning` in the example `.vale.ini`, and add the `Revision 2:` entry. Verify that `npm test` passes, including the instructions tests.
- [ ] 2.3 Extend the ADR-0028 check as specified in `adr-checks`. Add one test per scenario. Verify with `npm test` and the coverage target (ADR-0007).

## 3. Ruling steps move to ADR-0001

- [ ] 3.1 Add the five steps, the example frontmatter and the Alternatives note to ADR-0001, without the marker sentence. Raise it to `revision: 7` with its entry. Verify that `ontrack-engineering-check ADR-0001` passes on ADR-0001.
- [ ] 3.2 In each of the 27 conventions, remove the "What is this file?" note, the five steps, the example frontmatter and the Alternatives note. Keep the marker sentence, add a link to ADR-0001 in the same paragraph, and keep the ADR-specific text. Verify with `grep -L "Everything below disappears when you rule" adr/ADR-00*.md`, which should list only ADR-0001, and with `grep -l "How to rule: five steps\|What is this file" adr/*.md`, which should list nothing. Also verify that `npm test` passes and that no `revision` changed apart from ADR-0001's and ADR-0028's.

## 4. ADR-0011 and ADR-0022 as examples

- [ ] 4.1 Add the word-count test: the body without frontmatter, fenced code, the how-to-rule block and the Revisions list, with tables counted, at most 600 words. Run it on ADR-0011 and ADR-0022. Verify that it fails today and prints both counts.
- [ ] 4.2 Move ADR-0011's act/actionlint test to `docs/how-to/test-a-workflow.md`, and its tool measurements and manual rule-1 check to `docs/evidence/forge-and-ci.md`. Link both by their address on the ontrack-engineering repository. Move the zizmor coverage statement into Consequences. Verify that the links resolve once pushed and that the moved text is unchanged.
- [ ] 4.3 Rewrite ADR-0011's ruled body to fit 600 words. Keep every normative requirement of `adr-catalog`: the five rules, the stage table, what to ask and what a deploy job prints, and GitLab with its measured version. Verify that the word-count test passes for ADR-0011. If it cannot pass without dropping a requirement, stop and report the count.
- [ ] 4.4 Rewrite ADR-0022's ruled body to fit 600 words, with the same constraint. Do not repeat a rule its instructions already hold. Verify that the word-count test passes for ADR-0022, or stop and report.

## 5. Wrap-up

- [ ] 5.1 Run `npm test`, `npx ontrack check` and `openspec validate add-reading-time-budget --strict`. Verify that all three pass.
