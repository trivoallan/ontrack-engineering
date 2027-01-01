---
title: ontrack-engineering 0.16.0
description: What 0.16.0 brings to a repository that imports the track, and what it must do.
covers: 8d203cf63b6416939c15c4e8f6bade62a3bd9041
---

**Two new conventions.**

- [ADR-0032, CI cost control](https://github.com/trivoallan/ontrack-engineering/blob/v0.16.0/adr/ADR-0032-ci-cost-control.md): when a repository pays for its CI, one merge no longer starts dozens of runs. Release and draft pull requests skip the heavy jobs, and dependency bots group their updates weekly. Scans never skip.
- [ADR-0033, reviews](https://github.com/trivoallan/ontrack-engineering/blob/v0.16.0/adr/ADR-0033-reviews.md): some reviews are due, not suggested. Each leaves a committed report that names the last commit it read. Recommended: a security review in each pull request. Drafts owe none, and a later pass reads only the new commits.

**Highlights can no longer miss a commit.** With ADR-0012 (delivery), they live in the repository and name the last commit they cover. The check lists the commits they miss.

**Dependabot pull requests pass the commit check.** On a branch Dependabot opens, the ADR-0006 (commits) check lints the type and the scope, not the case nor the length.

**The checks are stricter and say more.**

- They read workflows and `.gitlab-ci.yml` as YAML, so faults that passed can now fail. A file the forge would refuse fails too.
- They take the rulings from ontrack itself, so both agree on which ADR is in force.
- One run reports every fault, even when a part cannot be read.
- A git read that fails now fails the check, as in a clone too shallow.

### What you must do

- **Update `@trivoallan/ontrack` to 0.12.0 or later** first: the checks need it.
- **Rule ADR-0032 and ADR-0033**, new: `npx ontrack review`. If your CI is not billed, rule `none` for both keys of ADR-0032. If no review is due, rule `reviews: []`.
- **ADR-0012 (rev. 4):** nothing to rule. With `delivery.release_notes: highlights`, commit `docs/releases/v<version>/highlights.md` for your current version. Copy the text from the forge's release, and set `covers:` to the SHA of its tag's commit.
- **ADR-0006 (rev. 3):** nothing to rule.
- **If your default branch is not `main`**, run `git remote set-head origin --auto` where the checks run. Without it, they take `main` for the default branch.
- **Run `npx ontrack check`** and fix the faults it now finds in your pipelines.

Revised ADRs: ADR-0006 (rev. 3), ADR-0012 (rev. 4). New: ADR-0032, ADR-0033.
