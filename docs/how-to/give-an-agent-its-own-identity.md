# Give an agent its own identity on GitHub

A how-to for [ADR-0026, agent identity](../../adr/ADR-0026-agent-identity.md),
ruled `own`. On GitLab, follow
[the GitLab page](give-an-agent-its-own-identity-on-gitlab.md).

## Pick a GitHub App or a machine account

| | GitHub App | Machine account |
| --- | --- | --- |
| Shows as | `your-app[bot]` | a user of its own |
| Token | expires after one hour; a local session needs a helper to mint it from the App's private key | a fine-grained personal access token, long-lived, scoped to the repository |
| Commits | verified when made through the API without a custom author; a local `git push` is unsigned unless the agent signs | unsigned unless the account signs |
| Terms | none beyond creating the App | one free machine account beside your own; a person answers for it |
| Setup | create the App, install it, keep its private key | create the account and its 2FA, invite it with the write role, keep its token |

The machine account is simpler from a local session. The App leaves
no token behind.

## Set the ruleset

Take the `peer` ruleset of
[ADR-0022, review and merge](../../adr/ADR-0022-review-and-merge.md). Add
the **repository admin role** to its bypass list, beside Dependabot, in the
mode **"For pull requests only"**. Stay the only admin. Your own pull
requests then merge without an approval nobody can give. Direct pushes to the default branch stay
refused. The agent's identity is not a bypass actor.

With `own` and `review.by: maintainer`, the agent is recorded apart, but
only the deny on `gh pr merge` holds its merge back. That buys attribution,
not enforcement.

## Keep your credentials out of reach

On every host, run the agent where your credentials do not exist: a
container, another OS user or a cloud session. Hand it its own token, for
example as `GH_TOKEN`.

**Claude Code.** Its sandbox keeps your credential files out of shell
commands. Permission rules keep them out of its Read tool. A `Read(...)` deny rule does both, as it is merged
into the sandbox. A `sandbox.filesystem.denyRead` entry does not stop the
Read tool. In `.claude/settings.json`, beside the denies of ADR-0022 (review
and merge):

```json
{
  "permissions": {
    "deny": ["Read(~/.config/gh/**)", "Read(~/.ssh/**)"]
  }
}
```

On macOS, `gh` keeps its token in the system keyring by default, where no
file rule reaches it.

**opencode.** Shell commands run without a sandbox, so a permission rule
does not stop them from reading a file. Run it elsewhere, as above.

**Copilot CLI.** It does not read `permissions`, and no sandbox is verified
for it. Run it elsewhere too.
