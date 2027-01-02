---
adr: ADR-0008
slug: documentation
title: Documentation
summary: >-
  Rule where documentation lives, which tool builds it and which version
  the site shows. Recommended: Starlight under docs/, written for the
  public.
status: proposed
revision: 3
date:
authors: []
supersedes: []
domain: Decisions & docs
requires: [ADR-0001]
check: npx --no-install ontrack-engineering-check ADR-0008
traits:
  docs:
    tool:
    root:
    audience:
    channels:
---

# Documentation

## Status

Proposed

## Context

Unruled, an agent that writes a page guesses where to put it, and what it may
say. It may publish an internal URL in a page the world reads. Nor does it
know which version the site shows. A site built from the default branch
describes features no release has.

This ADR governs the **user documentation** only: guides, tutorials,
references. The architecture document is
[ADR-0010, architecture documentation](ADR-0010-architecture-documentation.md)'s.

## Decision

Pages follow [Diátaxis](https://diataxis.fr/) and the Google developer
documentation style.

**What ontrack-engineering recommends, and why.**

| Key | Recommended value | Reason |
| --- | --- | --- |
| `docs.tool` | `starlight` | the fastest build measured (see the References). Navigation comes from the directory tree, and search is built in |
| `docs.root` | `docs/` | nothing to guess, and one site can also serve the ADRs |
| `docs.audience` | `public` | a page read more widely than it was written for cannot be unpublished. The reverse is never wrong |
| `docs.channels` | `[release, main]` for a package, `[main]` when every merge reaches users | the site's root shows what users run |

**The audience decides what an agent may write in a page.** What passes at
`team` does not pass at `public`: a customer name, an internal URL, a
person's address. Nothing catches it afterwards.

**Channels are the versions the site publishes:** `release`, the latest
release, and `main`, the default branch.

1. **`release` is served at the root** when listed, otherwise `main` is. The
   other goes under `next/`.
2. **Before a first release**, `main` is at the root, and `next/` does not
   exist.
3. **One workflow deploys the site, and every run rebuilds every channel.** Each
   deploy replaces the whole site.
4. **Each channel builds from its own checkout of its own commit.**
5. **With both channels, the pages of `main` carry a banner** to the released
   documentation.
6. **An agent writes a feature's pages in the pull request that adds the
   feature**, whatever has been released.

With `docs.tool: none`, leave `docs.channels` out. How to:
[build the site with Starlight](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/build-the-docs-with-starlight.md),
[publish two versions](https://github.com/trivoallan/ontrack-engineering/blob/main/docs/how-to/publish-two-docs-versions.md).

Everything below disappears when you rule, from this sentence up to the
Consequences heading, which stays. To rule, follow the steps in
[ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md).

**The `check:` line stays.** Once this ADR is `accepted`, `ontrack check`
verifies that the files your keys imply are committed, not what they say.

## Consequences

### Positive

- An agent knows where a page goes and never has to edit a table of
  contents.
- A reader of the site's root reads the version they installed, and a
  feature's pages ship with the feature.
- A full build stays in seconds, and search works without an external
  service.
- With `public`, an agent never writes an internal URL, a customer name or
  an infrastructure detail into a page.

### Negative

- `starlight` is a Node.js site to install, build and keep up to date,
  even in a repository that has no other JavaScript.
- Reading `docs/` and rendering Mermaid both take configuration Starlight
  does not ship by default, and Mermaid goes through a third-party
  integration.
- `public` forbids the raw notes and internal details that a private
  repository's documentation could usefully hold.
- `[release, main]` doubles the site's build, and the default branch must
  know how to build under another base path.

### Neutral

- The language of the documentation is decided by
  [ADR-0002, localization](ADR-0002-localization.md), not here.

## Alternatives Considered

### Starlight

A generated site on Astro, automatic navigation. Recommended, for the
reasons above.

### Docusaurus

A generated site on React, automatic navigation. It reads `docs/` by
default and renders Mermaid through an official theme (which also needs
`@mermaid-js/layout-elk` installed). Its versioning copies the pages per
version, which `docs.channels` does not need (see below). Its default build was the
slowest measured, about seven times Starlight's; with `future.faster` and
`future.v4` turned on it comes within about 25 % of Starlight. LikeC4 views
need `likec4 codegen webcomponent` before every build. A sound value:
turn `future.faster` on if you choose it.

### MkDocs

A generated site in Python, for a repository with no Node.js at all.

### A generated site, hand-kept navigation

More control over order, and one more file to update with every page.

### No site

Pages are read on the forge. A tenable value, frequent for a repository
with no outside readers; write `docs.tool: none`.

### Versioned copies

A copy of the pages per version, as Docusaurus's `versioned_docs/`.
Refused: an agent finds the same page several times and edits the wrong
copy, or fixes one and forgets the others. Building each channel from its
own commit keeps `docs/` in one place.

### Channels derived from ADR-0012

Publish `release` when `delivery.environments` deploys on tags, `main` when
it deploys on merge. Refused: what a reader of the documentation should see
is not what a user receives. A package deployed only on tags may still want
its default branch readable.

### One enum value

`docs.channels: release | main | both`. Simpler to read, but a later
value, such as older majors kept online, would turn it into a list and
break every ruling. The list takes that value without breaking any.

## References

- Suggested skills: `write-for-humans` from `docs-hygiene@melodic-software`.
- Build times measured on 2026-11-14, Apple M1 Pro, Node 22, three cold
  builds each (outputs and caches removed). The site held 302 Markdown
  pages, 30 of them with a Mermaid diagram, and one page with a LikeC4 view. The medians:
  - Docusaurus 3.10.2 default: 57.6 s, of which 1.5 s of LikeC4 code generation.
  - Docusaurus 3.10.2 with `future.faster`: 10.4 s, of which 1.6 s.
  - Starlight 0.43.1 on Astro 7.4: 7.6 s, the Pagefind index included.

  The development server was not measured.
- [ADR-0001, ADRs](ADR-0001-record-architecture-decisions.md): how ontrack-engineering ADRs are ruled on.
- [Diátaxis](https://diataxis.fr/) and the [Google developer documentation style guide](https://developers.google.com/style).

**The keys.**

| Key | What it holds | Allowed values |
| --- | --- | --- |
| `docs.tool` | what generates the site, if there is one | `starlight`, `docusaurus`, `mkdocs`, `none` |
| `docs.root` | the directory the pages live in | a path, for example `docs/` |
| `docs.audience` | how far this documentation reaches | `single-user`, `team`, `public`, as "Who reads" says below |
| `docs.channels` | which versions of the pages the site publishes | a list of `release`, `main`, or both, each at most once; absent when `docs.tool` is `none` |

**Who reads**, from the narrowest audience to the widest:

| Value | Who reads |
| --- | --- |
| `single-user` | one person, the one who opens the repository. A raw note belongs there |
| `team` | the people who maintain this repository |
| `public` | anyone. An agent never writes an internal URL, a customer name or an infrastructure detail |

ontrack-engineering's repositories are public, hence its recommendation. For a
private repository, a narrower value is legitimate. Nothing checks it: review
does.

**What the check reads.** Any other value has nothing to check, and passes.

| Key | Value | What must be committed |
| --- | --- | --- |
| `docs.tool` | `starlight` | a `package.json`, in any folder, that names `@astrojs/starlight` |
| | `docusaurus` | a `docusaurus.config.js`, `.mjs` or `.ts`, in any folder |
| | `mkdocs` | a `mkdocs.yml`, in any folder |
| `docs.root` | a path | at least one file under it |
| `docs.channels` | `release` | a workflow with `actions/deploy-pages` that runs on a push of tags |
| | `main` | one that runs on a push to the default branch: `origin/HEAD`, or `main` |

It fails when the channels are missing with a site, or present without one. A
site deployed by another action has its triggers not checked.

**Look at the repository before you rule.** Does a site already exist? Where do
the pages live? Only the audience is decided by reading this file.

**What these keys do not cover:**

- the Diátaxis quadrants, observed once the repository has pages. Each page is
  classified when it is written;
- the prose style, the language, and the words, which are
  [ADR-0028, writing](ADR-0028-writing.md)'s;
- the ADRs and the architecture document. `docs/adr/` does not move with the
  root.

**`rejected` means you keep no user documentation**, whatever ADR-0010 rules. It
does not mean that you refuse Diátaxis.

**`docs.tool`, `docs.root` and `docs.audience` are required, and so is
`docs.channels` unless `docs.tool` is `none`**: an empty key is not a
value. The value is
written in this file and nowhere else; whoever needs it links here. See
ADR-0001 for the check command.

**Revisions.** What changed in the convention at each revision, and what
a repository that already ruled must rule on again.

- Revision 2: the ADR governs the user documentation only; the architecture document and the ADRs are ADR-0010's, and no path moves with `docs.root` any more. Keys and values are unchanged, but the scope of `docs.root` and `docs.audience` narrowed: check that your values still hold for the user documentation alone.
- Revision 3: adds `docs.channels`, the versions of the pages the site publishes. A repository whose `docs.tool` is not `none` must rule on it. Its deploy workflow must run on the pushes the value names. With `docs.tool: none`, there is nothing to rule on.
