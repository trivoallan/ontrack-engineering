# Design

## Context

See proposal.md for motivation. Three facts constrain the design.

- A check exits `0` or not. ontrack has no "not verified" state, so a check
  that cannot read something can only say so in its output.
- The schema refuses an empty trait key and accepts an absent one.
- GitLab's documentation, read on 2026-11-30, not yet measured on an
  instance:

| Feature | Self-managed CE |
| --- | --- |
| Pipelines must succeed | page badge lists Free |
| Fast-forward and semi-linear merge, which need an up-to-date branch | page badge lists Free |
| Merge trains | Premium |
| Required approvals | Premium; Free approvals are optional |
| Protected branches by role | page badge lists Free |
| Project access tokens | any licence, on self-managed |
| Protected branches API with `CI_JOB_TOKEN` | not among the endpoints listed |
| Automatic rebase before merge (19.2) | does not rerun the pipeline |
| zizmor on `.gitlab-ci.yml` | no mention found in its documentation |

Sources: docs.gitlab.com pages on auto-merge, merge methods, merge trains,
approvals, protected branches, job tokens and project access tokens, and
docs.zizmor.sh.

## Measurements

Measured on 2026-11-30 on a disposable GitLab CE 19.6.2 (revision
`1d622aeef06`, `enterprise: false`, arm64) and gitlab-runner 19.6.1, shell
executor, both local containers. Not measured on any other version, on the
real instance, or through the web interface: every attempt is an API call or
a `git push`. Setup: `main` with push "No one" and merge "Maintainers",
fast-forward, pipelines must succeed, skipped pipelines not successful, one
project access token with the Developer role (`api`, `write_repository`) and
one with the Maintainer role as the control.

**With the Developer token (task 2.2):**

| Attempt | Result |
| --- | --- |
| Merge its own green merge request | refused, `401 Unauthorized` |
| Same with `auto_merge` | refused, `401 Unauthorized` |
| `/merge` quick action | refused, `Could not apply merge command.` |
| Commit on `main` through the API | refused, `403 Forbidden - You are not allowed to push into this branch` |
| `git push` to `main` | refused, `GitLab: You are not allowed to push code to protected branches on this project.` |
| Force push to `main`, deletion of `main` | refused by `git push` (exit 1) |
| Remove, change or add a branch protection | refused, `403 Forbidden` |
| Change the project's merge settings | refused, `403 Forbidden` |
| Create a Maintainer project access token | refused, `User does not have permission to create project access token` |
| Raise its own role | refused, `403 Forbidden` |
| Rebase its own merge request | accepted; `main` is not changed |
| Approve its own merge request | **accepted**, so an approval on CE proves nothing |
| Read the branch protections | accepted |
| Control: the Maintainer token merges the same merge request | merged |

**Merge checks, with the Maintainer token (task 2.3):**

| Case | Result |
| --- | --- |
| Red pipeline | refused, `ci_must_pass` |
| Skipped pipeline (`[skip ci]`) | refused, `ci_must_pass` |
| Skipped pipeline, with skipped counted as successful | `mergeable` |
| No pipeline, `.gitlab-ci.yml` deleted in the merge request | refused, `ci_must_pass` |
| The Developer rebases with `skip_ci`, under fast-forward | refused, `ci_must_pass` |
| Branch behind its target, fast-forward and semi-linear | refused, `need_rebase` |
| Same with automatic rebase on, both methods | **merged, no new pipeline**; under fast-forward, no pipeline ever ran on the commit that landed |
| Merge trains | endpoint `404`, setting not returned |
| Approval settings and rules, project and merge request | `404` |

**In a job, on an unprotected branch:**

| Fact | Result |
| --- | --- |
| `CI_MERGE_REQUEST_SOURCE_BRANCH_NAME` | set in a merge request pipeline |
| `CI_COMMIT_BRANCH` | set in a branch pipeline, empty in a merge request pipeline |
| `git branch --show-current` | empty in both |
| `origin/HEAD` | absent in both, in a full clone: the cause is not a shallow one |
| Protected variable, unprotected variable | not given, given |
| `CI_JOB_TOKEN` on protected branches, on the project, on a merge request | `404`, `404`, `200` |

**A missing `origin/HEAD` makes the ADR-0015 check pass without scanning.**
Reproduced outside GitLab, with gitleaks 8.30.1 and a committed private key:
the check exits `0` when its base does not exist ("0 commits scanned"), and
`1` with `--from HEAD~1`. `commitlint`, run directly with a missing base,
exits `1`. Fixed in its own pull request, #169: the check now fails, and names
`--from`.

**Naming the base is not enough in a GitLab job.** `origin/main` is absent
there too: the job holds only the branch it tests. Measured on 2026-11-30 in
a local clone of that shape, not in a job: `--from origin/main` alone fails,
`git remote set-head origin -a` alone fails, and after
`git fetch origin main:refs/remotes/origin/main` either one works and the
committed key is found.

## Cold import (task 2.4)

Catalog 0.8.1 in a private repository on a self-managed GitLab 19.3.6, on
2026-11-30: a merge request pipeline and a branch pipeline, shallow clone,
detached checkout, Kubernetes executor. Both gave the same result for every
check. 12 conventions are ruled `accepted`, 15 `rejected`. The repository is
ruled by this catalog's author, so this shows the fit, not the demand.

| ADR | In the pipeline | Verdict |
| --- | --- | --- |
| 0001, 0009, 0023 | pass, having read something | holds |
| 0010, 0012, 0025 | pass, and name the keys with nothing to check | holds |
| 0002, 0004, 0014, 0026 | accepted, no check | holds, not verified |
| 0006 | fails without its base, passes after `git fetch` and `--from` | holds, with the remedy |
| 0016 | fails: `openspec` is not in the job's image | not concluded |
| 0011, 0022, 0024 | rejected because they assume GitHub | blocks |
| 0005, 0007, 0015, 0017, 0018, 0019, 0020, 0027 | rejected, "not in place" | not caused by GitLab |
| 0003, 0008, 0013, 0021 | rejected, does not apply | not caused by GitLab |

No check lies. Missing: a local ADR rewrites part of ADR-0011's rules
(pinned images, pull secret), and ADR-0011's rejection records that an agent
cannot know whether a red pipeline blocks the merge, which is what
`forge.gate` rules. ADR-0026 is accepted as `maintainer`, and records that
nothing technical keeps an agent from merging.

What it does not show:

- ADR-0015 is rejected, so its check did not run in this pipeline.
- The edition, CE or EE, does not appear in the job.
- No evidence for `gitlab-issues`: this repository tracks its work elsewhere.
  It stays in scope by decision, unmeasured.
- The three refusals were not replayed on it.

**A rejected ADR can be ruled again.** Measured with ontrack 0.7.0: when the
track's `revision` rises, `ontrack plan` reports a `rejected` copy as
`revised`, and `ontrack review` asks to rule it again, starting from the
track's new text. So a GitLab repository needs no superseding ADR, but the
Revisions entry has to tell it that it is concerned.

## Waiver: no replay on a real instance

Task 5.2 asked to replay the three refusals on a real instance before the
release. The person who holds one cannot run it. Waived on 2026-11-30, by
decision, and not because it was found unnecessary: **the refusals are
measured on a disposable CE 19.6.2 only**. The real GitLab 19.3.6 of the cold
import ran the checks, and tried no refusal.

What stands in for it: ADR-0011, ADR-0022 and ADR-0026 say what instance was
measured, and ADR-0026 gives the trial a repository runs before it relies on
the role. The risk kept: an instance, a version or a group setting where the
Developer role can merge.

## Goals / Non-Goals

**Goals:**
- An agent on a GitLab CE repository knows what it may merge, and the forge
  refuses the rest.
- No GitHub inheritor has to edit a file.
- No check claims to have read what it did not.

**Non-Goals:**
- The same strength on both forges. The ADRs state the difference.
- Parsing `.gitlab-ci.yml`.

## Decisions

**Measure before writing the ADR text.** ADR text in this catalog cites
measurements. Section 2 of tasks.md runs on a disposable CE before section 3
starts. The replay of the refusals on a real instance, first asked before
the release, is waived (see below). If the agent's Developer token merges, pushes to the default branch
or changes a protection, work stops: the role-based design is wrong.

**One key, absent means `github`.** Asking every inheritor to add
`vendor: github` would break their ADR-0011 check for no gain. An unknown
value still fails. Alternative: detect `.gitlab-ci.yml` or the remote.
Rejected, because a mirror has both and the ruling belongs to the repository.

**The role holds the merge, not the approval.** On GitHub, `own` with
`review.by: maintainer` only records the agent apart, because its write role
can merge. On CE, a Developer cannot merge into a branch whose "Allowed to
merge" is Maintainers. The same pair of traits is thus the strongest one
available. `review.by: peer` stays allowed and is stated as not enforced.
Alternative: refuse `peer` on GitLab. Rejected: a team may hold to it, and
the ADR only has to say that CE does not.

**The role protects only if the credentials are apart.** Both credentials
living in the agent's session makes every setting decorative, so ADR-0026
rule 2 applies unchanged, and the token is a project access token with the
Developer role. An agent that pushes also runs jobs, so deploy variables
are protected ones.

**No API read.** Reading protections in CI needs a second stored token. The
check says it did not read them.

**Combinations that cannot hold fail, unmeasured ones do not.** `queue` and
`zizmor` fail on GitLab, since the ruling names something that does not
exist there. Rows that read GitHub-only files print a line and pass:
failing would push the repository to rule `rejected` for lack of our work.

**A conditional, not a forge interface.** Two forges and few branch points
do not pay for an abstraction. The vendor is read the way the check already
reads another ADR's ruling.

## Risks / Trade-offs

- [Exit `0` on an unmeasured check shows as `pass` in ontrack] → the output
  line says so. A third state belongs in ontrack, and is not in this change.
- [The documentation is not the instance] → the section 2 gate, on a
  disposable CE. No other instance is measured: see the waiver.
- [Repository admins and the maintainer's account still bypass everything]
  → ADR-0026 says so, as it does for GitHub's bypass list.
- [`origin/HEAD` does not exist in a GitLab job, and ADR-0006 and ADR-0015
  use it as their base] → measured. #169 fixed ADR-0015, which
  passed without scanning. The job must fetch the default branch, then pass
  `--from` or set `origin/HEAD`. ADR-0015's own text names `--from` without
  the fetch, and is corrected in its own change. ADR-0006 was not run there.
- [One repository ruled by this catalog's author proves the fit, not the
  demand] → the 2026-12-30 removal date.

## Migration Plan

1. Release the honesty fix (section 1).
2. Measure, then release sections 3 and 4.
3. Rollback: remove `forge.vendor`. A repository that ruled `gitlab` would
   then rule ADR-0011 `rejected`, as today.
