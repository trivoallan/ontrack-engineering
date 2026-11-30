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
measurements. Section 2 of tasks.md runs on a real instance before section 3
starts. If the agent's Developer token merges, pushes to the default branch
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
- [The documentation is not the instance] → the section 2 gate.
- [Repository admins and the maintainer's account still bypass everything]
  → ADR-0026 says so, as it does for GitHub's bypass list.
- [`--from origin/HEAD` may not resolve in GitLab's shallow clone, which
  ADR-0006 and ADR-0015 use] → measured in 2.4; documented, or fixed in its
  own change.
- [One repository ruled by this catalog's author proves the fit, not the
  demand] → the 2026-12-30 removal date.

## Migration Plan

1. Release the honesty fix (section 1).
2. Measure, then release sections 3 and 4.
3. Rollback: remove `forge.vendor`. A repository that ruled `gitlab` would
   then rule ADR-0011 `rejected`, as today.
