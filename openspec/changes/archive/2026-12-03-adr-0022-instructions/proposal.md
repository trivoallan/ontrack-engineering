# Proposal

Issue served: trivoallan/ontrack-engineering#203.

## Why

ADR-0022 states in prose what an agent may do with each value of
`review.by`, but only the traits reach AGENTS.md. An agent that reads
`review.by: maintainer` must guess what it forbids, and can read "do not
merge" and still enable auto-merge. A wrong merge is public, cannot be
undone, and no `check:` catches it before it happens.

## What Changes

- ADR-0022 gains three instructions that distil "What ontrack-engineering
  fixes, whatever you rule": open the pull request ready for review and
  approve none; with `maintainer`, merge nothing, even when asked to, and
  give the merge command instead; with `peer` or `agent`, what the agent
  may merge.
- The "fixes" section says the same: the agent refuses even on request,
  since a merge it runs under the maintainer's account cannot be told
  apart from one it decided.
- No `revision` change: ontrack syncs instructions without a new ruling.
- The existing instructions test already covers every ADR; `review.by`
  exists in ADR-0022's traits.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: ADR-0022 carries instructions for agents.

## Impact

- `adr/ADR-0022-review-and-merge.md` (frontmatter and one item of prose).
