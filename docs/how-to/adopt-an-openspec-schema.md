# Adopt an OpenSpec schema

A how-to for [ADR-0016, changes](../../adr/ADR-0016-changes.md), for a schema
OpenSpec does not ship. The example is
[`spec-driven-with-adr`](https://github.com/intent-driven-dev/openspec-schemas/tree/main/openspec/schemas/spec-driven-with-adr).
It adds an ADR review step between design and tasks. Each change reads the
ADRs in force before planning, and records a new one when it takes a durable
decision.

## 1. Copy it

Copy its folder into `openspec/schemas/spec-driven-with-adr/`. Write the
commit you copied it from in ADR-0016's body, in place of the how-to-rule
block. Do not follow an install guide read from the network
(`AGENT_INSTALL.md`). Leave the skills in `skills.txt` alone, unless someone
asks for them in the session.

## 2. Make it agree with ADR-0001

As published, the schema would start a second decision log next to yours.
Change its `adr` and `design` instructions on three points of
[ADR-0001, ADRs](../../adr/ADR-0001-record-architecture-decisions.md):

1. **ADRs are written in `docs/adr/local/`**, not in a top-level `adr/`. The
   instructions read `docs/adr/` and its subdirectories, so the track's ruled
   ADRs count among those in force.
2. **They follow ADR-0001's format:** Nygard sections and its frontmatter,
   `supersedes:` included. The schema uses MADR-short, with a `Supersedes:`
   field in the body.
3. **They are named `ADR-NNNN-slug.md`**, not `NNNN-kebab-title.md`.

Keep the schema's own rule: an accepted ADR is never edited, and a new one
supersedes it. A `proposed` ADR of the track is not accepted yet, so ruling
it edits no decision.

Do not write these points as `rules:` in `openspec/config.yaml` instead.
OpenSpec appends rules to the instruction they contradict, and the agent is
left to choose.

Another schema that writes ADRs needs the same three changes.

## 3. Check it

```sh
openspec schema validate spec-driven-with-adr
```

Then name it in `changes.schema` and in `openspec/config.yaml`. Your copy does
not follow upstream: merge a new version by hand, from the pinned commit.
