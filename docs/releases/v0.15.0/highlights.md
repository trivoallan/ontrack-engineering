---
title: ontrack-engineering 0.15.0
description: What 0.15.0 brings to a repository that imports the track, and what it must do.
---

**Three new conventions.**

- [ADR-0029, reading load](https://github.com/trivoallan/ontrack-engineering/blob/v0.15.0/adr/ADR-0029-reading-load.md): every text an agent writes has a reading budget, met by moving text to its layer. References name their subject, and inline code stays sparse. Vale warns on files. The budgets move here from ADR-0028.
- [ADR-0030, pipeline optimization](https://github.com/trivoallan/ontrack-engineering/blob/v0.15.0/adr/ADR-0030-pipeline-optimization.md): an agent speeds up CI by skipping jobs, never the pipeline a merge waits for. It caches only in untrusted jobs. Every job has a timeout, and a new push cancels the superseded run.
- [ADR-0031, task runner](https://github.com/trivoallan/ontrack-engineering/blob/v0.15.0/adr/ADR-0031-task-runner.md): one task runner is the entry point for a repository's commands, with five names every repository answers: `setup`, `test`, `lint`, `build`, `check`. Recommended: mise tasks.

**ADR-0028 asks for shorter texts.** One idea per sentence, a list for three or more parallel items, and a threshold per language (recommended 25 words) that Vale warns past. Every ADR and change proposal opens on a `summary:` that states the decision first (recommended 40 words). A track's own ADRs get their own reading budget.

**Your own packages skip the cooldown.** ADR-0020 adds `admission.first_party`: a package whose provenance attestation names a listed repository may skip the three-day wait, by name. The new ADR-0020 check reads the attestation of every package `.npmrc` excludes, and asks for `npm audit signatures` in CI.

**Fixes.** The ADR-0015 check runs `betterleaks` when `secrets.guard` names it. The ADR-0028 check follows a task that runs Vale (`mise run lint`, `npm run lint`).

### What you must do

- **Rule ADR-0029, ADR-0030 and ADR-0031**, new: `npx ontrack review`.
- **ADR-0028 (rev. 7):** rule `writing.sentence_length` and `writing.summary`. Then commit the Vale rule and the `.vale.ini` lines `ontrack check` prints. Until you rule them, the check skips them. Give ADR-0029's `reading.budget` the values you gave `writing.reading_time`.
- **ADR-0020 (rev. 2):** rule `admission.first_party`: `none`, or the repositories you publish from. Add its `check:` line.
- **ADR-0017 (rev. 4):** nothing to rule. Run `openspec update` once your OpenSpec pin reaches 2.x.

Revised ADRs: ADR-0015 (rev. 3), ADR-0017 (rev. 4), ADR-0020 (rev. 2), ADR-0028 (rev. 4 to 7). New: ADR-0029, ADR-0030, ADR-0031.
