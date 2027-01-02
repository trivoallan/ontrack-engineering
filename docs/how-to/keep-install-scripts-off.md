# Keep install scripts off

A how-to for
[ADR-0020, adding dependencies](../../adr/ADR-0020-adding-dependencies.md), with
`install_scripts: ignored`.

| Tool | What refuses the code | A named exception |
| --- | --- | --- |
| npm 12 | the default | an entry in `allowScripts`, in `package.json` |
| npm 11 | nothing: it knows `allowScripts` but runs scripts anyway, so move to npm 12 | none |
| pnpm | the default | `<name>: true` in `allowBuilds`, in `pnpm-workspace.yaml` |
| uv | `no-build = true` under `[tool.uv]`. The workspace's own packages and editable requirements are still built | none |
| pip | `--only-binary :all:` | none |

## With npm 12

- `npm approve-scripts --allow-scripts-pending` lists what is blocked, and
  changes nothing.
- `npm approve-scripts <pkg>` writes the exception.
- `strict-allow-scripts` turns a blocked script from a warning into an error,
  for CI.

**Do not set `ignore-scripts=true`.** It overrides `allowScripts`, so the
exceptions stop running too.

## Who widens it

Each `allowScripts` or `allowBuilds` entry goes through `admission.approver`,
like a new package. An agent that runs `npm approve-scripts --all` has ruled
`allowed` without anyone noticing.

npm lists a package only once it is installed, scripts blocked. So that approval
comes after the first install, and before any of its code runs.

## With Python

A wheel runs no install code, a source distribution does. Neither uv nor pip
documents a way to refuse every source distribution but one.
