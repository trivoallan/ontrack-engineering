# Set up the pipeline gate on GitHub

A how-to for [ADR-0011, forge and CI](../../adr/ADR-0011-forge-and-ci.md). On
GitLab, follow [its own page](set-up-the-pipeline-gate-on-gitlab.md).

## Make the gate block

With `blocking` or `informative`, commit at least one workflow. With
`blocking`, add a ruleset on the default branch that requires
the pipeline's checks. The setting changes in GitHub's interface, with no pull
request. So the check reads it in GitHub Actions, and fails when no status
check is required. Give its step the job's token; read access is enough:

```yaml
env:
  GH_TOKEN: ${{ github.token }}
```

Outside GitHub Actions, the check says it did not read the ruleset.

## Audit the workflows

With `forge.audit: zizmor`, run `zizmorcore/zizmor-action` on every pull
request, pinned by SHA. Its online audits run only there.

To silence a finding, write its reason inline. A `zizmor.yml` does not
silence:

```yaml
on: pull_request_target # zizmor: ignore[dangerous-triggers] reason here
```

The check runs `zizmor --offline --no-config` on the committed workflows, and
fails on any other finding. It takes zizmor from mise when
[ADR-0025, tools](../../adr/ADR-0025-tools.md) rules it, from the `PATH`
otherwise, never from `node_modules/.bin`. It prints its version.

## Test what merges

**With `queue`:**

1. Run on `merge_group` every workflow behind a required check, and every one
   that uploads code scanning results. Stages `test`, `scan` and `audit` are
   among them.
2. Add a `merge_queue` rule to the ruleset. Its method follows
   `branching.merge`: `SQUASH`, `MERGE` or `REBASE`. Group with `ALLGREEN`.
3. Keep GitHub's other defaults, or say in your ADR which you change.

The check reads the triggers everywhere. In GitHub Actions only, it reads the
rule's method and grouping, and that each required check named after a committed
job runs on `merge_group`. It reads triggers line by line: a `merge_group` in a form it
does not know counts as absent, and the message names the file.

**With `up-to-date`,** make the required checks strict, with "Require branches
to be up to date before merging". The check reads it in GitHub Actions only.

**With `none`,** run one workflow on pushes to the default branch, so that a
broken branch is at least seen. The check looks for it.

## When the check refuses a value

| What it finds | What to do |
| --- | --- |
| an empty key, or an unknown `forge.vendor` | write a value |
| `queue` or `up-to-date` without `blocking` | rule `forge.gate: blocking` |
| `forge.review`, from revision 3 | delete it: it is now `review.by`, in ADR-0022 (review and merge) |
