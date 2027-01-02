---
adr: ADR-0012
slug: delivery
title: Delivery
summary: >-
  Rule what the repository ships, how and when a version goes out, and where
  it is deployed. Recommended: release-please, with release notes written for
  consumers, at the cadence you choose.
status: proposed
revision: 6
date:
authors: []
supersedes: []
domain: Delivery
requires: [ADR-0001, ADR-0006]
check: npx --no-install ontrack-engineering-check ADR-0012
instructions:
  - "With `delivery.release_notes: highlights`, commit `docs/releases/v<version>/highlights.md` before the release pull request merges. Read every commit after its `covers:`, then move `covers:` to the last one read."
  - "When you finish a change, say when it will ship once merged, from `delivery.cadence` and `delivery.train`. Never merge a release pull request to respect a date (ADR-0022, review and merge)."
traits:
  delivery:
    target:
    environments:
    release_tool:
    cadence:
    train:
    release_notes:
    registry:
  deployment:
    manifests:
---

# Delivery

## Status

Proposed

## Context

While these keys are empty, an agent finishing a change does not know what
merging does. It may reach users, or only the default branch. A wrong guess
reaches outsiders.

**Releasing and deploying are two acts.** Releasing makes a named version,
with its changelog and notes. Deploying puts something in service. A
library releases and never deploys. Provisioning is
[ADR-0027, infrastructure](ADR-0027-infrastructure.md)'s.

## Decision

**What ontrack-engineering recommends, and why.** What each value means is
under "The values", after the References.

| Key | Recommended value | Reason |
| --- | --- | --- |
| `delivery.target` | *none: the agent asks* | only this repository knows what it ships |
| `delivery.environments` | staging on `merge`, production on `tag` | a named version in production gives a rollback its target. **The list is asked, never guessed** |
| `delivery.release_tool` | `release-please` | on GitHub, the most widely used tool that turns Conventional Commits into versions |
| `delivery.cadence` | *none: the agent asks* | it depends on who waits for your releases |
| `delivery.train` | *none: the agent asks* | with `train`, the day is your own |
| `delivery.release_notes` | `highlights` | a changelog lists commits for a maintainer. Highlights tell a consumer what the release brings and what to do |
| `delivery.registry` | *a form*: `ghcr.io/<owner>` | needed with `container`; no other account to open |
| `deployment.manifests` | *a form*: a relative path or a URL | only this repository knows where its manifests live |

**The agent stops and asks** when `deployment.manifests` is neither form, or
names a directory that does not exist. It writes nothing.

**A change is done in its own pull request.** Its last tasks are:

1. **Once a pipeline file exists**, check that it passes on the pull
   request, even when there is no deploy job.
2. **Update the documentation the change makes false**, in the same pull
   request. Not in a later one, and not at release time.

With OpenSpec, it is also archived there
([ADR-0016, changes](ADR-0016-changes.md)).

What a check can verify belongs in a check; review covers the rest. Only the
highlights wait for the release. How to write them, and
how to version before 1.0.0:
[prepare a release](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/prepare-a-release.md).

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check`
reads that your keys agree, and that the files they imply are committed.
"What the check reads", after the References, names them.

## Consequences

### Positive

- An agent knows what a merge puts in service and what makes a version,
  without asking at every change.
- An agent can tell a person when a merged change reaches users.
- Production runs named versions, so a rollback has a target and a
  changelog.
- The pipeline's jobs follow from these keys (ADR-0011), so they are not
  invented.

### Negative

- Deploying production on `tag` adds a step after every merge that should
  ship.
- Nothing notices a train that leaves late, or not at all.
- `release-please` ties version history to commit messages: a badly typed
  merge message produces a wrong version (see ADR-0006 on `commitlint`).

### Neutral

- Some repositories do not deploy themselves: `platform` with the platform's
  own Git integration, or GitOps elsewhere. There, what happens after the
  merge is outside this repository, and is not checked here.

## Alternatives Considered

### Deploy on tag

What runs has a name. One more step, and a rollback has a target.

### Deploy on merge

The merge is enough, and the delay is minimal. What runs becomes a SHA
nobody remembers, and a rollback has no obvious target.

### Deploy by hand

Someone decides and runs it. Honest for a repository that ships rarely; the
cost is that the act is written nowhere.

### `releaser-pleaser`

It covers GitHub and GitLab
alike, and it is proven on GitHub Actions. ontrack-engineering assumes GitHub only, where
`release-please` is the more widely used choice. A repository already on
`releaser-pleaser` has no reason to migrate.

## References

- Suggested skills: `deploy-checklist` from `engineering@knowledge-work-plugins`; `verification-before-completion` from `superpowers@superpowers-marketplace`, for the last tasks of a change; `deliver-release-notes` from `pm-skills@product-on-purpose`, for the highlights.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [ADR-0033, reviews](ADR-0033-reviews.md): the reviews a release owes, such as devex.
- [ADR-0022, review and merge](ADR-0022-review-and-merge.md): who merges the release pull request.
- [release-please](https://github.com/googleapis/release-please) and [Semantic Versioning](https://semver.org/).

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `delivery.target` | what leaves the repository, or [one per path](ADR-0001-record-architecture-decisions.md) (rule 10) | `container`, `platform`, `package`, `none` |
| `delivery.environments` | the environments a version goes through, in order, each with its trigger | a list of `{ name, trigger }`, `trigger` being `tag`, `merge` or `manual`; `[]` for a repository that deploys nothing |
| `delivery.release_tool` | what makes a version and its changelog | `release-please`, `releaser-pleaser`, another tool, `manual` or `none` |
| `delivery.cadence` | when a version goes out | `continuous`, `train`, `on-demand`, or `none` with `delivery.release_tool: none` |
| `delivery.train` | the train's rhythm, in words | a text such as `every other Tuesday`, or `none` when the cadence is not `train` |
| `delivery.release_notes` | what comes with a version | `changelog`, `highlights` or `none` |
| `delivery.registry` | where images are pushed | an address, or `none` |
| `deployment.manifests` | where the deployment manifests live | a relative path, a URL with a scheme, or `none` |

**The values.**

| Key | Value | What it means |
| --- | --- | --- |
| `delivery.target` | `container` | an image is built and pushed to `delivery.registry`; manifests describe how it runs |
| | `platform` | a platform builds and runs the code (Vercel, Fly.io, Cloudflare Pages…). The agent writes its declaration: no manifests, no image job |
| | `package` | a package is published (npm, PyPI…). Its one environment is the registry, triggered on `tag` |
| | `none` | nothing is deployed, where `deployment.manifests: none` may also mean "deploys without manifests" |
| `deployment.manifests` | a relative path | the manifests are here, and the pipeline applies them, with one deploy job per environment |
| | a URL with its scheme (`https://`, `ssh://`, `git@host:path`) | without a scheme, `forge.example.test/group/repo` would read as a relative path. The manifests live in another repository. The pipeline proposes a change there, and merging it deploys (GitOps). An environment's trigger is then the proposal's |
| | `none` | nothing is applied |
| `delivery.release_tool` | `manual` | versions are made by hand: number, changelog, tag. A repository that publishes a package rules this, never `none` |
| | `none` | there are no versions. `delivery.cadence` and `delivery.release_notes` are then `none` too |
| `delivery.cadence` | `continuous` | each merge that changes the version is released. It fits when users want each change at once |
| | `train` | changes wait for the day `delivery.train` names, when a person releases them. It fits when others need to know when a change ships |
| | `on-demand` | a person releases when they judge it useful. It fits a repository that changes rarely, or follows an outside event |
| `delivery.release_notes` | `changelog` | the generated changelog alone. Nothing is done when a release is made |
| | `highlights` | the changelog, headed by a short text for readers. In a repository that ships ADRs, it names every ADR the release revises |

A tool that does half the job, such as publishing without a changelog, still
counts: say "changelog by hand" under Consequences. `delivery.registry` is
not an environment: pushing an image puts nothing in service.

**Departures to declare in your own ADR:** calendar versioning, and manifest
sources kept here with the rendered output pushed elsewhere. Versions are
otherwise semantic. A feature gives a minor version, a fix or a performance
gain a patch, a breaking change a major.

**What the check reads.** Apart from the highlights, it checks that files are
there, not what they say. Any other allowed value has nothing to check, and
passes.

| Key | Value | What must hold |
| --- | --- | --- |
| `delivery.release_tool` | `release-please` | a workflow uses `googleapis/release-please-action`. Not measured on GitLab: the check says so, and passes |
| `delivery.target` | `container` | a `Dockerfile` or `Containerfile`; for a path, under that path |
| `deployment.manifests` | a relative path | at least one committed file under it |
| `delivery.cadence`, `delivery.train` | any | they agree with each other and with `delivery.release_tool`. Whether releases follow the rhythm is not verified |
| `delivery.release_notes` | `highlights` | the version's `highlights.md` is committed, and its `covers:` names a commit by its SHA. No changelog commit follows it, up to the version's tag, or `HEAD` while there is none. It exits 78 when no version can be read |

**What the check does not see.** It refuses an empty key, and an unknown
target or cadence. It does not read the train's
rhythm, nor an environment's trigger. It cannot tell a path from a URL for the
manifests: review does.

**`rejected` means nothing leaves the repository**: no service, no package,
no image, as in a documentation, schema or configuration repository. It is
not the same as deploying by hand, which is `manual`.

**All eight keys are required**: an empty key is not a value. This file
decides when, where and what is delivered; the rules a pipeline follows are
ADR-0011's. The value is written in this file and nowhere else; whoever
needs it links here. See ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: with `release-please` and a version below 1.0.0, `release-please-config.json` sets `"bump-minor-pre-major": true`. No key changed: if your repository is below 1.0.0, set the option.
- Revision 3: a new key, `delivery.release_notes` (`changelog`, `highlights` or `none`, recommended `highlights`), and a change's last tasks now include updating the documentation it makes false. Rule on `delivery.release_notes`; nothing else to rule on again.
- Revision 4: with `highlights`, the text lives in `docs/releases/v<version>/highlights.md`, before the release pull request merges, and names the last commit it covers in `covers:`. The check fails when a changelog commit follows it. No key changed. The check reads the version `package.json` carries now, so commit that version's highlights once. Copy them from the forge's release, and point `covers:` at the commit of its tag.
- Revision 5: `delivery.target` takes one value, or one per path. The check looks for the `Dockerfile` under each path at `container`. No key changed: rule again only if your repository's parts differ.
- Revision 6: two new keys. `delivery.cadence` says when a version goes out (`continuous`, `train`, `on-demand` or `none`), and `delivery.train` the train's rhythm, or `none`. Neither has a recommended value. An instruction asks the agent to say when a merged change will ship. Rule on both keys; until you do, the check passes and says so.
