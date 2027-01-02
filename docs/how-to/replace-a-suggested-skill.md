# Replace or ignore a suggested skill

A how-to for [ADR-0017, agent tooling](../../adr/ADR-0017-agent-tooling.md).
An ADR of this track may name skills in a `Suggested skills` line. This page
shows how your repository names another skill, or none.

You need nothing for a skill your repository does not enable: an agent leaves
it alone once ADR-0017 is accepted and `npx ontrack apply` has run.

## 1. Start the local ADR

Ask your agent to record the decision, for instance "use `my-commit-tools`
for commits, and ignore the architecture documentation skills". It runs this
command and follows the prompt it prints:

```bash
npx ontrack decide
```

The agent proposes the ADR, and writes it once you agree.

## 2. Check what it holds

The rules go in `instructions:`, because ontrack copies them into
`AGENTS.md`. This one replaces a skill and ignores others, in
`docs/adr/local/ADR-0001-suggested-skills.md`:

```yaml
---
adr: ADR-0001
slug: suggested-skills
title: Suggested skills
status: accepted
revision: 1
date: 2027-01-02
authors: [Your Name]
supersedes: []
instructions:
  - "For the commits ADR (ontrack-engineering/ADR-0006), use the `my-commit-tools` skill, not `commit`."
  - "Ignore the skills that the architecture documentation ADR (ontrack-engineering/ADR-0010) suggests."
---
```

- Name the ADR each instruction is about, and the skill to use.
- Leave `supersedes:` empty: the track's ADRs stay in force.
- Leave out `check:`: no command can verify these rules.

## 3. Enable the replacement

An instruction installs nothing. Add `my-commit-tools` the way ADR-0017 asks
for your host, pinned to a commit or an exact version.

## 4. Commit

The agent ran `npx ontrack apply` after writing the ADR. If you edited the ADR
since, run it again:

```bash
npx ontrack apply
```

`AGENTS.md` now holds your instructions next to those of ADR-0017. Commit it
with the local ADR.
