# Set up the pipeline gate on GitLab

A how-to for [ADR-0011, forge and CI](../../adr/ADR-0011-forge-and-ci.md),
with `forge.vendor: gitlab`: self-managed Community Edition. Measured on
GitLab CE 19.6.2 on 2026-11-30.

## Set the project

| Ruled | Setting |
| --- | --- |
| `forge.gate: blocking` | "Pipelines must succeed" on, and "Skipped pipelines are considered successful" off |
| `forge.integration: up-to-date` | a fast-forward or semi-linear merge, with automatic rebase off: it does not run the pipeline again |

Protect the deploy variables, so a branch an agent pushes does not receive
them.

Two values are not available, and the check refuses them:

- `forge.integration: queue`, since merge trains are a paid feature;
- `forge.audit: zizmor`, since zizmor reads GitHub Actions workflows.

## Let the check read the setting

With `blocking` or `informative`, the check wants a committed `.gitlab-ci.yml`
at the root.

With `blocking`, in GitLab CI, it also reads that "Pipelines must succeed" is
on. It needs a `GITLAB_TOKEN` variable: a project access token with
`read_api`, as [ADR-0009, branching](../../adr/ADR-0009-branching.md)
describes. Without the token, or outside GitLab CI, it does not read the
setting.

It reads no other setting, because the job's token does not give access to the
protected branches. With `up-to-date` and `none`, it says that the merge
settings and the triggers are not read. `up-to-date` still requires
`blocking`.
