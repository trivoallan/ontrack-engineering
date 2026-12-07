# Proposal

## Why

An agent that pins an action by commit SHA, as ADR-0011 rule 3 asks, can
take the SHA from memory. A SHA from memory is either an old release or one
that does not exist, and a made-up SHA fails at the first `uses:`, in CI.

Correction, measured after the change was written: the first ablation was
said to show invented SHAs. That was wrong. Checked with `git ls-remote`,
all 60 pins of its 10 CI runs are real commits of the tag in their comment.
A second run (Opus 5.5, 5 runs per arm) kept every tool call. Without the
instruction, 4 of 5 agents read the SHAs with `git ls-remote`. The fifth
pinned from memory: real SHAs, but of 2024 releases (`actions/checkout`
v4.2.2). With the instruction, 5 of 5 read them, and 4 of 5 pinned the
latest release. The instruction makes reading the source the rule. It does
not fix wrong SHAs, because none were seen.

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
