# Forge and CI: what the tools catch

Measurements behind [ADR-0011](../../adr/ADR-0011-forge-and-ci.md), forge
and continuous integration.

**What the tools do not catch**, measured with actionlint v1.7.12:

- **Not flagged:** a movable action tag (`@v5`), `echo ${{ secrets.X }}`, a
  bare `env`, `curl -u user:pass`, and `pull_request_target`.
- **Flagged:** direct interpolation of `github.event.pull_request.title` in
  `run:`.
- **Flagging is not enforcing:** you run it by hand, and it refuses no merge.

Measured with zizmor 1.32.0, offline, without configuration:

- **Flagged:** a movable action tag, GitHub's own included (`unpinned-uses`),
  `pull_request_target` (`dangerous-triggers`), the pull request title in
  `run:` (`template-injection`), a checkout that keeps its credentials
  (`artipacked`), and `contents: write` at workflow level when the workflow
  has several jobs (`excessive-permissions`).
- **Not flagged:** `echo ${{ secrets.X }}`, a bare `env`, `curl -u
  user:pass`, and workflow-level `contents: write` in a single-job
  workflow. Rule 4 stays with review, as does rule 1.

**Checking rule 1 by hand.** Run
`grep -rn --include='*.yml' --include='*.yaml' 'environment:' .github/workflows/`,
then check that each hit is bound to the default branch through `on:` and
`if:`. This is a floor, not a guarantee:

- It misses a deploy with no `environment:`, a branch condition set
  elsewhere, environment protections and rulesets.
- A job that publishes Pages, for example, is a false positive.

**Sources.** GitHub: [managing a merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue), [rules for rulesets](https://docs.github.com/en/rest/repos/rules), [code scanning and `merge_group`](https://docs.github.com/en/code-security/code-scanning/creating-an-advanced-setup-for-code-scanning/customizing-your-advanced-setup-for-code-scanning), read on 2026-11-21. zizmor: [audits](https://docs.zizmor.sh/audits/), [usage and ignores](https://docs.zizmor.sh/usage/), [configuration](https://docs.zizmor.sh/configuration/), [zizmorcore/zizmor-action](https://github.com/zizmorcore/zizmor-action). CodeQL's `actions` language, measured on ontrack-engineering's workflows on 2026-11-15: its 17 queries reported nothing where zizmor found five issues. What GitHub does not document: what the `code_scanning` rule evaluates inside a queue; ontrack-engineering has not observed it.
