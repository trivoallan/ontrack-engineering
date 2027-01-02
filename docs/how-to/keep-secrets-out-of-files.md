# Keep secrets out of files

A how-to for [ADR-0015, secrets](../../adr/ADR-0015-secrets.md).

## With `storage: keychain`

[direnv](https://direnv.net/) loads the environment from the macOS keychain.
Store the value once. The command prompts for it, so it never enters your
history:

```bash
security add-generic-password -a "$USER" -s openai-api-key -w
```

Then write `.envrc`. You can commit it: it holds the reference, not the value.

```bash
export OPENAI_API_KEY="$(security find-generic-password -s openai-api-key -w)"
```

## With another secret manager

Any one that resolves references gives the same property. When your
organization provides one, use it. These work on other platforms, or across
machines:

| Value | How it resolves references |
| --- | --- |
| `1password` | `op run --env-file=.env`, with `op://vault/item/field` values |
| `sops` | an encrypted file, decrypted with `sops exec-env` |

## With `guard: gitleaks`

Install a pre-commit hook that runs:

```bash
gitleaks git --pre-commit --staged --redact
```

`betterleaks` takes the same command. gitleaks' author develops it since
gitleaks stopped taking new rules.
