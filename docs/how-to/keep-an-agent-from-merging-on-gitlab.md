# Keep an agent from merging on GitLab

A how-to for [ADR-0022, review and merge](../../adr/ADR-0022-review-and-merge.md),
with `forge.vendor: gitlab`. Measured on GitLab CE 19.6.2 on 2026-11-30, with
glab 1.86.0.

## Protect the default branch

| Setting | Value |
| --- | --- |
| "Allowed to push and merge" | No one |
| "Allowed to merge" | Maintainers |

**With `maintainer`,** GitLab then refuses the merge of an agent that holds the
Developer role. That needs `own` in
[ADR-0026, agent identity](../../adr/ADR-0026-agent-identity.md).

**With `peer`,** Community Edition enforces no approval: it is a convention.

## Deny the commands

The role closes the merge; the deny guards against a mistake. With `peer`, keep
only the `glab mr approve` entry.

**Claude Code**, in `.claude/settings.json`:

```json
{
  "permissions": {
    "deny": ["Bash(glab mr merge:*)", "Bash(glab mr accept:*)", "Bash(glab mr approve:*)"]
  }
}
```

**opencode**, last in `permissions` of `opencode.json`:

```json
{
  "permissions": [
    { "action": "shell", "resource": "glab mr approve *", "effect": "deny" },
    { "action": "shell", "resource": "glab mr merge *", "effect": "deny" },
    { "action": "shell", "resource": "glab mr accept *", "effect": "deny" }
  ]
}
```

**Copilot CLI**: take the hooks of
[the GitHub page](keep-an-agent-from-merging.md), on `glab mr approve`,
`glab mr merge` and `glab mr accept`.

## What the check reads

It looks for these denies, and `gh` denies do not count. It calls no GitLab
API. So it says that the protected branches are not read, and that the agent's
role is not verified.
