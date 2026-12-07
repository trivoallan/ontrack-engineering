# Proposal

## Why

An ablation run on 2026-12-07 (40 runs, Opus 5.5) found the problem.
Agents told to add a workflow followed ADR-0011 rule 3 and pinned every
action by commit SHA. Most of those SHAs were invented: of the versions
the agents named, only `actions/checkout` v7.0.1 exists. In 8 runs out of
10, the agent did not say that its pins were unverified. A made-up SHA
fails at the first `uses:`, in CI.

## What Changes

- ADR-0011 gains its first instruction: read the SHA from the action's
  repository, never from memory, and say so when it cannot be read.
- No `revision` change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `adr-catalog`: ADR-0011 holds an instruction on where a pin comes from.

## Impact

`adr/ADR-0011-forge-and-ci.md` (frontmatter only). Adopters receive the
instruction in AGENTS.md on their next `ontrack apply`.
