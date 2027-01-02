# Declare Claude Code plugins

A how-to for [ADR-0017, agent tooling](../../adr/ADR-0017-agent-tooling.md),
with `claude-code` or `copilot` in `agent.hosts`. With opencode, follow
[its own page](declare-opencode-plugins.md).

## 1. Write the marketplace

Commit `marketplace/.claude-plugin/marketplace.json`, with one entry per
plugin. Its name is neither an upstream marketplace's nor a reserved one. The
SHAs are examples: write the commits you reviewed, in full.

```json
{
  "name": "your-repo-tools",
  "owner": { "name": "Your Name" },
  "plugins": [
    {
      "name": "arc42-toolkit",
      "source": {
        "source": "github",
        "repo": "MSiccDev/arc42-toolkit",
        "sha": "0123456789abcdef0123456789abcdef01234567"
      }
    },
    {
      "name": "docs-hygiene",
      "source": {
        "source": "git-subdir",
        "url": "melodic-software/claude-code-plugins",
        "path": "plugins/docs-hygiene",
        "sha": "89abcdef0123456789abcdef0123456789abcdef"
      }
    }
  ]
}
```

A source is `github` with `repo`, or `url` with a git URL. For a plugin inside
a larger repository, it is `git-subdir`.

## 2. Turn the plugins on

In `.claude/settings.json`:

```json
{
  "extraKnownMarketplaces": {
    "your-repo-tools": {
      "source": { "source": "directory", "path": "./marketplace" }
    }
  },
  "enabledPlugins": {
    "arc42-toolkit@your-repo-tools": true,
    "docs-hygiene@your-repo-tools": true
  }
}
```

## 3. Each contributor installs them

**With Claude Code,** `enabledPlugins` installs nothing. Accept the workspace
trust dialog, then run once per plugin:

```bash
claude plugin install <plugin>@<marketplace> --scope project
```

Until then, `/plugin` reports the plugin as enabled but not installed.

Two enabled plugins with one name conflict. If you have the plugin from its
upstream marketplace, turn that copy off in your untracked
`.claude/settings.local.json`: `"<plugin>@<upstream>": false`.

Every worktree shares the main checkout's `marketplace/`. Neither the
marketplace nor vendored skills load in cloud sessions.

**With Copilot CLI,** trust the folder: it is then under `trustedFolders` in
`~/.copilot/config.json`. Copilot installs each enabled plugin by itself, at
its pinned commit. Outside a trusted folder, it reads neither the plugins nor
the hooks.

Keep `enabledPlugins` and `extraKnownMarketplaces` out of
`.github/copilot/settings.json`, which wins over Claude Code's file. Copilot
does not read `permissions`: write a `PreToolUse` hook in `.claude/settings.json`, as
[ADR-0022, review and merge](../../adr/ADR-0022-review-and-merge.md) shows.

## Skills that OpenSpec generates

OpenSpec writes one copy under `.agents/skills/<name>/`, and links it from
`.claude/skills/<name>/`. Commit both, with `skillsScope: project` in
`openspec/config.yaml`. Run `openspec update` to regenerate them, at the
version `package.json` pins.
