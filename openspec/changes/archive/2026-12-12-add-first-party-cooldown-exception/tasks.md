## 1. ADR

- [x] 1.1 Move ADR-0020 to revision 2: `admission.first_party`, the exception to rule 2, its mechanisms per tool, the recommendation, a Revisions entry
- [x] 1.2 Give ADR-0020 a `check:` line and name the exception in its second instruction

## 2. Check

- [x] 2.1 Read `.npmrc`'s `min-release-age-exclude` entries and the versions `package-lock.json` installs under those names, aliases included
- [x] 2.2 Read each version's SLSA provenance from the registry and compare its repository with `admission.first_party`
- [x] 2.3 Require a workflow that runs `npm audit signatures` when `.npmrc` excludes a package
- [x] 2.4 Cover no exclusion, an unruled key, a listed and an unlisted repository, an owner pattern, no provenance, `none`, an invalid value, no audit, and an exclusion nothing installs
