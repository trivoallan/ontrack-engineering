# Keep an agent from merging on GitHub

A how-to for [ADR-0022, review and merge](../../adr/ADR-0022-review-and-merge.md).
On GitLab, follow [its own page](keep-an-agent-from-merging-on-gitlab.md).

## Set the ruleset

On the default branch, require what the ADR's table asks, with exactly
`review.approvals` approvals. The check reads it in GitHub Actions, with the
job's token as `GH_TOKEN`. It reads rulesets, not classic branch protection. It cannot see the bypass list, which needs
admin rights.

## Deny the commands

The examples are for `review.by: maintainer`. With `peer`, keep only the
`gh pr review` entry: the agent needs the merge. With `agent`, the check only
reads that `review.approvals` is `0`.

**Claude Code**, in `.claude/settings.json`. The same entry under `allow` or
`ask` fails the check, which does not read `.claude/settings.local.json`:

```json
{
  "permissions": {
    "deny": ["Bash(gh pr merge:*)", "Bash(gh pr review:*)"]
  }
}
```

**opencode**, in `opencode.json`. The last rule that matches applies, so the
denies go **last**, after any broader `allow`:

```json
{
  "permissions": [
    { "action": "shell", "resource": "gh pr review *", "effect": "deny" },
    { "action": "shell", "resource": "gh pr merge *", "effect": "deny" }
  ]
}
```

The check joins `.opencode/opencode.json` after it, and replays the rules. It
refuses a missing rule, an `opencode.jsonc` or the V1 `permission` object. It reads neither
`policies` nor rules outside the repository.

**Copilot CLI** ignores `permissions`. A `PreToolUse` hook in
`.claude/settings.json` blocks the call by exiting `2`. Claude Code runs it too;
with both hosts, keep both:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "grep -q 'gh pr review' && { echo 'the agent never approves a pull request (ADR-0022)' >&2; exit 2; } || exit 0"
          },
          {
            "type": "command",
            "command": "grep -q 'gh pr merge' && { echo 'a person merges this pull request (ADR-0022)' >&2; exit 2; } || exit 0"
          }
        ]
      }
    ]
  }
}
```

The `matcher` must cover `Bash`, and a `permissions` entry alone fails. The check
does not run the hook: one that names the command without blocking it passes.

## Know what a deny is worth

It stops a mistake, not a workaround. Claude Code's documentation says deny
rules are not a security boundary.

| Command | Denies | Hook |
| --- | --- | --- |
| `cd x && gh pr merge 1` | blocked | blocked |
| `/usr/bin/gh pr merge 1` | passes | blocked |
| `gh api` on the review or merge endpoint, or a push | passes | passes |

The ruleset closes the merge. Nothing else closes an approval made with a
teammate's token, through the API included.

With no agent host ruled in
[ADR-0017, agent tooling](../../adr/ADR-0017-agent-tooling.md), the check looks
for no deny. Old keys fail: `review.merge_by`, and ADR-0017's `agent.host`.
