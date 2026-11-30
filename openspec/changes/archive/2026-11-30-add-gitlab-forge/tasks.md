# Tasks

## 1. Honest checks (its own pull request and release)

- [x] 1.1 In `checks/ontrack-engineering-check.test.ts`, add the two GitLab scenarios of "ADR-0009 check" and change the expected ruleset message of ADR-0011 and ADR-0022 to `outside GitHub Actions`. Verify: `npm test` shows them failing.
- [x] 1.2 In `checks/ontrack-engineering-check.ts`, read `CI_MERGE_REQUEST_SOURCE_BRANCH_NAME` then `CI_COMMIT_BRANCH` after `GITHUB_HEAD_REF` in `branching()`, and fix the message in `branchRules()`. Update the same words in `adr/ADR-0011-forge-and-ci.md` and `adr/ADR-0022-review-and-merge.md`, and the reading order in `adr/ADR-0009-branching.md`, without a revision. Verify: `npm test` passes, and `grep -rn "outside CI" checks adr` prints only lines that do not describe the ruleset read.

## 2. Measure on a disposable CE (gate for section 3)

- [x] 2.1 On a disposable local CE, create a project access token with the Developer role for the agent and one with the Maintainer role as the control, set push to No one and merge to Maintainers on the default branch, turn "Pipelines must succeed" on and "Skipped pipelines are considered successful" off. Verify: the API returns these settings.
- [x] 2.2 With the Developer token, try to merge a green merge request, push to the default branch, and change a branch protection; merge the same merge request with the Maintainer token. Verify: three refusals and one merge, with GitLab's version, the date and the exact messages recorded in design.md. **If one attempt succeeds, stop: the role-based design is wrong and this change is revised.**
- [x] 2.3 On the same project, confirm that a red pipeline and a skipped one each refuse the merge, that fast-forward refuses a branch behind its target, and whether CE shows merge trains and required approvals. Verify: each result recorded in design.md.
- [x] 2.4 In a throwaway branch of the real repository, import the catalog as it is, and give each ADR one verdict: holds, lies, blocks or missing. Run every shipped check in its pipeline, ADR-0006 and ADR-0015 included, for `origin/HEAD` in a shallow clone. Verify: a table of verdicts in design.md, without the repository's name; a verdict that contradicts the specs updates them before section 3. Accepted exceptions (2026-11-30): the checks of the ADRs it ruled `rejected` did not run, ADR-0015 included, whose remedy is measured in a local clone; ADR-0016 is not concluded, `openspec` being absent from the image.

## 3. Vendor in the checks

- [x] 3.1 Add tests for each scenario of "Checks on a GitLab forge". Verify: `npm test` shows them failing.
- [x] 3.2 Read the vendor with the existing cross-ADR ruling reader, and branch on it in the ADR-0011 check, the ADR-0022 check and the wiring rows. Verify: `npm test` passes, the GitHub tests of section 1 unchanged, and coverage stays at or above `tests.coverage_target`.
- [x] 3.3 In `adr/.mdschema.yml`, add `traits.forge.vendor` (`github`, `gitlab`, optional) and `gitlab-issues` to `traits.tracking.tool`. Verify: a test refuses `forge.vendor: gitea`, and accepts an ADR-0011 without the key.

## 4. ADR text

- [x] 4.1 `adr/ADR-0011-forge-and-ci.md`: `forge.vendor`, the GitLab rules with their measurements, the how-to-rule and its example, the alternatives, `revision: 6` and its entry. Verify: the revision 6 scenarios of the spec hold, and `npm test` passes.
- [x] 4.2 `adr/ADR-0022-review-and-merge.md`: the GitLab settings, the `glab` denies for the three hosts, `revision: 4` and its entry. Verify: the "ADR-0022 on GitLab" scenarios hold.
- [x] 4.3 `adr/ADR-0026-agent-identity.md`: the GitLab recommendation, its reason and its three rules, `revision: 2` and its entry. Verify: the "ADR-0026 on GitLab" scenarios hold.
- [x] 4.4 `adr/ADR-0014-work-tracking.md`: `gitlab-issues` and the reference form, `revision: 2` and its entry. Verify: the "GitLab issues accepted" scenario holds.
- [x] 4.5 In `adr/ADR-0018`, `ADR-0021` and `ADR-0024`, and in `adr/ADR-0012` for `release-please`, say in one line of the how-to-rule block that the row is not measured on GitLab. Verify: `git diff` touches no `revision:` line there.

## 5. Wrap-up

- [x] 5.1 Run `openspec validate add-gitlab-forge --strict` and `npm test`. Verify: both exit `0`.
- [x] 5.2 Replay the three refusals of 2.2 on a real instance: **waived by decision on 2026-11-30, not done.** In its place, say in `adr/ADR-0011`, `ADR-0022` and `ADR-0026` that only a disposable instance was measured, and give in ADR-0026 the trial a repository runs before relying on the role. Verify: the three texts say so, without a revision, and design.md records the waiver.
- [x] 5.3 After the release, run `npx ontrack apply` here, then `npx ontrack check`. Verify: no ADR fails and this repository rules `forge.vendor: github` when it rules ADR-0011 again (with the key absent, 0.9.0 gave the same results, seen in a clone on 2026-11-30).
- [x] 5.4 On 2026-12-30, read whether a GitLab repository has imported the catalog with `forge.vendor: gitlab`. Verify: the answer is recorded in the served issue, with a change that removes the key if it is no. Answered early, on 2026-11-30: yes. The private repository of the cold import runs 0.9.0 and has ruled `forge.vendor: gitlab`, as the person who rules it reports; the key stays. That person is this catalog's author, so it is a use and not an outside adoption.
