# Impose reviews

A how-to for [ADR-0033, reviews](../../adr/ADR-0033-reviews.md). It shows
how a review goes from a change to a report that `ontrack check` accepts.

## The path of a review

```mermaid
flowchart TD
    change["A commit touches an entry's paths"] --> at{"at?"}
    at -- "pr, draft" --> wait["No report yet: check with --draft"]
    wait -- "marked ready" --> prReport
    at -- pr --> prReport["docs/reviews/#lt;branch#gt;/#lt;kind#gt;.md"]
    at -- release --> relReport["docs/releases/v#lt;version#gt;/#lt;kind#gt;.md"]
    prReport --> sub["A fresh subagent runs the entry's skill"]
    relReport --> sub
    sub --> write["The report: covers: #lt;sha#gt;, then ## Findings"]
    write --> who{"review.by (ADR-0022)"}
    who -- agent --> agentFills["The subagent rules on each finding"]
    who -- "maintainer or peer" --> personFills["A person rules on each finding"]
    agentFills --> check{"ontrack check"}
    personFills --> check
    check -- "a later commit touches the paths" --> stale["Stale: review the commits since covers:"]
    stale --> sub
    check -- "report fresh" --> green["The check passes"]
```

Release and dependency bot branches owe no `pr` report: the vulnerability
scan of [ADR-0019](../../adr/ADR-0019-vulnerabilities.md) reads what a bot
bumps. A draft owes none either, until it is marked ready. Reports stay in
the repository after the merge, as the audit trail.

## 1. Rule the entries

In your copy of ADR-0033, list one entry per review. The recommended value
holds one entry:

```yaml
reviews:
  - kind: security
    at: pr
    paths: [src/, package-lock.json, .github/workflows/]
    skill: claude-security
    plugin: claude-security@claude-plugins-official
```

Add an entry for each other review you want. Prefer a skill from
Anthropic's marketplace, `claude-plugins-official`. `reviews: []` imposes
none.

## 2. Enable the plugins

With Claude Code ([ADR-0017, agent tooling](../../adr/ADR-0017-agent-tooling.md)),
enable each entry's plugin in `.claude/settings.json`:

```json
{
  "enabledPlugins": {
    "claude-security@claude-plugins-official": true
  }
}
```

## 3. Write a report

On branch `feat/login`, a change under `src/` calls for
`docs/reviews/feat-login/security.md`:

```markdown
---
covers: 4f2c1a9e7b3d5c8a1e6f0b2d4c7a9e1f3b5d7c9a
---

# Security review of feat/login

Scanned the diff of feat/login against main with claude-security.

## Findings

None.
```

`covers:` is the SHA of the last commit the review read, never a branch, a
tag or `HEAD`. Commit the report after it.
A finding is fixed in a pull request, moved to an issue, or none. A
security finding that is not public goes to the private channel, never
into the report ([ADR-0019, vulnerabilities](../../adr/ADR-0019-vulnerabilities.md)).

## 4. Keep it fresh

Push a fix-up on `src/`, and the check fails: the report is stale. Run the
review again on the commits since `covers:` only, add that pass above
`## Findings`, and move `covers:` to the new commit:

```markdown
## Pass 2

Scanned 4f2c1a9..b81d3e0 with claude-security: the fix-up to the session
cookie.
```

The report keeps one `## Findings` section, at the end, for every pass.

## 5. Skip the review on a draft

While the pull request is a draft, run the check with `--draft`:

```sh
npx --no-install ontrack-engineering-check ADR-0033 --draft
```

In CI, the check reads the forge's draft flag: `pull_request.draft` in the
GitHub event, `CI_MERGE_REQUEST_DRAFT` on GitLab. Mark the pull request
ready, and its first report is due: a full review of the branch.
