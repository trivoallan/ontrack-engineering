## MODIFIED Requirements

### Requirement: ADR-0020 asks who lets a new dependency in
ADR-0020 SHALL be at revision 2 and ask `admission.approver` (`person`,
`agent`), recommending `person`, `admission.install_scripts` (`ignored`,
`allowed`), recommending `ignored`, and `admission.first_party` (a list of
`https://github.com/<owner>/<repo>` or `https://github.com/<owner>/*`, or
`none`), recommending `none` or the repositories the repository publishes
from. It SHALL carry a `check:` line. Its Decision SHALL fix, whatever the repository
rules:
- the name of a new dependency comes from the package's own documentation
  or repository, and the registry entry matches that source;
- the version added was published at least three days earlier, as ADR-0018
  rule 2, except a package whose provenance attestation names a repository
  listed in `admission.first_party`, excluded from the cooldown by name,
  its dependencies still waiting, its signatures verified in CI with
  `npm audit signatures`;
- the pull request that adds a dependency declares its name, its version,
  why it is needed, and why the standard library or a few lines of code do
  not cover it;
- that declaration states whether the package carries registry signatures
  or a provenance attestation, without requiring either;
- the lockfile is committed and CI installs from it.
It SHALL state that with `admission.approver: person` the agent asks before
installing, not at review, because installing already runs the package's
install code unless `admission.install_scripts` is `ignored`.
For each fixed rule and for `admission.install_scripts`, it SHALL give the
mechanism for npm and for Python. For Python it SHALL name uv's mechanism,
and pip's where it differs, and it SHALL state that a wheel runs no install
code while a source distribution does, and that neither uv nor pip offers
a documented exception for one package, so under `ignored` a Python
package with no wheel for the platform is not admitted. It SHALL state that in Python the
name installed is the distribution name, never the import name.

#### Scenario: Two traits
- **WHEN** the `traits:` block of ADR-0020 is read
- **THEN** it holds exactly `admission.approver`, `admission.install_scripts` and `admission.first_party`

#### Scenario: Asking before installing
- **WHEN** an agent in a repository that ruled `admission.approver: person` needs a package not in its manifest
- **THEN** ADR-0020's Decision requires it to ask a person before running the install command

#### Scenario: Undeclared addition
- **WHEN** a pull request adds an entry to a dependency manifest without naming it, its version, its reason and why the standard library does not cover it
- **THEN** ADR-0020's Decision names that pull request as breaking a fixed rule

#### Scenario: Import name is not the distribution name
- **WHEN** a Python module does `import yaml` and the package is missing
- **THEN** ADR-0020's Decision requires the agent to install the distribution its documentation names, `PyYAML`, and not a package called `yaml`

#### Scenario: Install code off in a Python repository
- **WHEN** a Python repository rules `admission.install_scripts: ignored`
- **THEN** ADR-0020 shows how uv and pip refuse source distributions, and states that a package with no wheel for the platform is not admitted: the person picks another package, or the repository rules `allowed` and names the cost

#### Scenario: Provenance not required
- **WHEN** a package without a provenance attestation is admitted with its declaration
- **THEN** ADR-0020's Decision allows it

#### Scenario: Original to ontrack-engineering
- **WHEN** ADR-0020's References are read
- **THEN** they state that the ADR is original to ontrack-engineering

#### Scenario: First-party release
- **WHEN** a repository that lists `https://github.com/o/pkg` in `admission.first_party` installs `@o/pkg` the day it is published, and its provenance names that repository
- **THEN** ADR-0020's Decision allows it, with `@o/pkg` named in `.npmrc`'s `min-release-age-exclude`, and shows the pnpm and uv equivalents
