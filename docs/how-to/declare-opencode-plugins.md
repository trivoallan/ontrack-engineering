# Declare opencode plugins

A how-to for [ADR-0017, agent tooling](../../adr/ADR-0017-agent-tooling.md),
with `opencode` in `agent.hosts`.

## Write the configuration

Commit `opencode.json` at the root. Add `.opencode/opencode.json` only when
the repository needs one. opencode also accepts `opencode.jsonc`, but the
check of ADR-0022 (review and merge) reads only `opencode.json`.

```json
{
  "plugins": [
    "opencode-acme-plugin@1.2.0",
    "@acme/opencode-plugin@0.4.1"
  ]
}
```

The versions are examples: write the ones you reviewed.

## Pin each plugin

An entry is an npm package at an exact version, or a Git specification ending
in a full 40-character commit hash. A range, a tag or a bare name is
forbidden: opencode checks those for updates at startup.

To update a plugin, change its version or its hash in a pull request.

opencode installs the plugins on startup. Contributors have nothing to run.

## Add a local plugin or a skill

- **A local plugin** goes under `.opencode/plugins/`, committed.
- **A vendored skill** goes under `.claude/skills/<name>/`, which opencode
  reads. One copy then serves Claude Code too.
- **A skill only opencode uses** goes under `.opencode/skills/`.
- **A skill OpenSpec generates** is linked from `.claude/skills/`, which opencode
  reads. Set it up as in
  [skills that OpenSpec generates](declare-claude-code-plugins.md#skills-that-openspec-generates).

Each is reviewed like code.
