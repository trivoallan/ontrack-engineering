# Changelog

## [0.17.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.16.0...v0.17.0) (2027-01-02)


### Features

* **adr:** bound the work in progress in a new ADR-0034 ([#358](https://github.com/trivoallan/ontrack-engineering/issues/358)) ([e876402](https://github.com/trivoallan/ontrack-engineering/commit/e8764020228bdcdb6aa84a800810a3ac59b64cb9)), refs [#268](https://github.com/trivoallan/ontrack-engineering/issues/268)
* **adr:** declare signal labels and sorting labels ([#354](https://github.com/trivoallan/ontrack-engineering/issues/354)) ([6509fda](https://github.com/trivoallan/ontrack-engineering/commit/6509fdaa13cfce8b810abe3d816aa456d31f503b)), refs [#330](https://github.com/trivoallan/ontrack-engineering/issues/330)
* **adr:** declare the domain and the requirements of each ADR ([#360](https://github.com/trivoallan/ontrack-engineering/issues/360)) ([60a08da](https://github.com/trivoallan/ontrack-engineering/commit/60a08da10053d2adfa953cf0ee1342149117735e)), refs [#343](https://github.com/trivoallan/ontrack-engineering/issues/343) [#367](https://github.com/trivoallan/ontrack-engineering/issues/367)
* **adr:** declare the release cadence in ADR-0012 ([#355](https://github.com/trivoallan/ontrack-engineering/issues/355)) ([9158226](https://github.com/trivoallan/ontrack-engineering/commit/915822608a70797f3aba69bb4f2318aae374155a)), refs [#302](https://github.com/trivoallan/ontrack-engineering/issues/302)
* **adr:** let five trait keys hold one value per path ([#346](https://github.com/trivoallan/ontrack-engineering/issues/346)) ([243de26](https://github.com/trivoallan/ontrack-engineering/commit/243de26ed8b2fd06893d5f208e2418501fe2a32b)), refs [#312](https://github.com/trivoallan/ontrack-engineering/issues/312)
* **adr:** say what a suggested skill binds an agent to ([#357](https://github.com/trivoallan/ontrack-engineering/issues/357)) ([09d4802](https://github.com/trivoallan/ontrack-engineering/commit/09d48022858c8fe5b79f6bbf8e05ec187364fc3a)), refs [#345](https://github.com/trivoallan/ontrack-engineering/issues/345)
* **checks:** block an ADR over its reading budget ([#366](https://github.com/trivoallan/ontrack-engineering/issues/366)) ([38f67a5](https://github.com/trivoallan/ontrack-engineering/commit/38f67a52cdbd53cd4428672fbb201eb58306b7f1))


### Bug Fixes

* **checks:** accept every path where Renovate reads its configuration ([#350](https://github.com/trivoallan/ontrack-engineering/issues/350)) ([4dda355](https://github.com/trivoallan/ontrack-engineering/commit/4dda3553e84679ee51d618d242017572bff58529)), refs [#332](https://github.com/trivoallan/ontrack-engineering/issues/332)
* **checks:** read a quoted status in the ADR-0028 summary check ([#349](https://github.com/trivoallan/ontrack-engineering/issues/349)) ([bf09e27](https://github.com/trivoallan/ontrack-engineering/commit/bf09e27cb86bd2b0e337a707ceabf3afd3304c0b)), refs [#333](https://github.com/trivoallan/ontrack-engineering/issues/333)

## [0.16.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.15.0...v0.16.0) (2027-01-01)


### Features

* **adr:** CI cost control when CI is billed, in a new ADR-0032 ([#301](https://github.com/trivoallan/ontrack-engineering/issues/301)) ([0c3dfcb](https://github.com/trivoallan/ontrack-engineering/commit/0c3dfcb7f81afb404534db4ab9c2b2987ef197c1))
* **adr:** highlights name the last commit they cover, in ADR-0012 rev. 4 ([#308](https://github.com/trivoallan/ontrack-engineering/issues/308)) ([dd2f5ab](https://github.com/trivoallan/ontrack-engineering/commit/dd2f5abc33189bb3503e75cad5786656ee468fb9))
* **adr:** imposed reviews proven by a committed report, in a new ADR-0033 ([#305](https://github.com/trivoallan/ontrack-engineering/issues/305)) ([e681474](https://github.com/trivoallan/ontrack-engineering/commit/e681474d43b359b566f8aa70269e37c33db3e220))
* **adr:** reviews skip drafts and re-review fix-ups incrementally (ADR-0033) ([#310](https://github.com/trivoallan/ontrack-engineering/issues/310)) ([b4fa55c](https://github.com/trivoallan/ontrack-engineering/commit/b4fa55c91fa1b854a37b65f6dca9b5c830e4135f))
* **checks:** read the rulings from ONTRACK_TRAITS instead of the ADR files ([#307](https://github.com/trivoallan/ontrack-engineering/issues/307)) ([f39c0f6](https://github.com/trivoallan/ontrack-engineering/commit/f39c0f6a00ba37009702626dc48b0123c90b816b))


### Bug Fixes

* **checks:** accept the wording Dependabot gives its commits ([#340](https://github.com/trivoallan/ontrack-engineering/issues/340)) ([8d203cf](https://github.com/trivoallan/ontrack-engineering/commit/8d203cf63b6416939c15c4e8f6bade62a3bd9041))
* **checks:** ADR-0012 highlights, a deleted file and covers: as a commit id ([#320](https://github.com/trivoallan/ontrack-engineering/issues/320)) ([911ea32](https://github.com/trivoallan/ontrack-engineering/commit/911ea32f9784bdfc7e8ebdbbd767099522331a69))
* **checks:** read pipeline files as YAML, through one module ([#337](https://github.com/trivoallan/ontrack-engineering/issues/337)) ([905cb37](https://github.com/trivoallan/ontrack-engineering/commit/905cb37c11a243ef85662dc9cfdd537ed30c54d2))
* **checks:** read the branch's history through one module ([#335](https://github.com/trivoallan/ontrack-engineering/issues/335)) ([4287e65](https://github.com/trivoallan/ontrack-engineering/commit/4287e65c4c9012405ab04848c0bef3b99198be47))
* **checks:** report every fault when a check cannot read a part ([#339](https://github.com/trivoallan/ontrack-engineering/issues/339)) ([129a23f](https://github.com/trivoallan/ontrack-engineering/commit/129a23f7be88bbea7c4beb6be7c2f3d340ab077e))

## [0.15.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.14.0...v0.15.0) (2026-12-12)


### Features

* **adr:** a reading-time budget for a track's own ADRs ([#263](https://github.com/trivoallan/ontrack-engineering/issues/263)) ([e18a1fa](https://github.com/trivoallan/ontrack-engineering/commit/e18a1fa4fdd655021b92822c0b920fa95dba202c)), closes [#256](https://github.com/trivoallan/ontrack-engineering/issues/256)
* **adr:** a summary up front for whoever rules, in ADR-0028 ([#284](https://github.com/trivoallan/ontrack-engineering/issues/284)) ([a80c897](https://github.com/trivoallan/ontrack-engineering/commit/a80c897da4fe0e712ad22f22851453becee74679))
* **adr:** a task runner as the common entry point, in a new ADR-0031 ([#288](https://github.com/trivoallan/ontrack-engineering/issues/288)) ([5a5055f](https://github.com/trivoallan/ontrack-engineering/commit/5a5055fb3f96d3ac47bde431d021d6e3743dd663)), closes [#287](https://github.com/trivoallan/ontrack-engineering/issues/287)
* **adr:** first-party cooldown exception backed by provenance in ADR-0020 ([#291](https://github.com/trivoallan/ontrack-engineering/issues/291)) ([05f6f01](https://github.com/trivoallan/ontrack-engineering/commit/05f6f012390fcae127059d652aa1f0c23fc0cbd6))
* **adr:** local track-freshness ADR, an import pull request on release, and catch-up to 0.13.1 ([#292](https://github.com/trivoallan/ontrack-engineering/issues/292)) ([346b31a](https://github.com/trivoallan/ontrack-engineering/commit/346b31a5f9e5260b97eb74bd4b06a1d96e8890c2))
* **adr:** pipeline optimization in a new ADR-0030 ([#286](https://github.com/trivoallan/ontrack-engineering/issues/286)) ([21f0389](https://github.com/trivoallan/ontrack-engineering/commit/21f038942b9d5b07832f86ecf38e0b6684f9518d))
* **adr:** reading load in a new ADR-0029, the budgets out of ADR-0028 ([#285](https://github.com/trivoallan/ontrack-engineering/issues/285)) ([0f3a2f7](https://github.com/trivoallan/ontrack-engineering/commit/0f3a2f7e276b8cd00585306685509c8ecf5e05b4))
* **adr:** sentence length and lists in ADR-0028 ([#282](https://github.com/trivoallan/ontrack-engineering/issues/282)) ([a8a557d](https://github.com/trivoallan/ontrack-engineering/commit/a8a557d2e633fa578a05626b20feef784ab30b10))
* **adr:** the ADR-0015 check runs betterleaks too ([#266](https://github.com/trivoallan/ontrack-engineering/issues/266)) ([ea627fc](https://github.com/trivoallan/ontrack-engineering/commit/ea627fc44e696e4c878cb698b21eab49ee4821f7))


### Bug Fixes

* **adr:** name the class of tool in ADR-0015, not a vendor ([#265](https://github.com/trivoallan/ontrack-engineering/issues/265)) ([6cb7e23](https://github.com/trivoallan/ontrack-engineering/commit/6cb7e23792e7f3f74d07adecb56f950ade775e9e))
* **checks:** follow a task that runs Vale in the ADR-0028 check ([#293](https://github.com/trivoallan/ontrack-engineering/issues/293)) ([035c35a](https://github.com/trivoallan/ontrack-engineering/commit/035c35a6d5db10f55b311a008cef623619db784f))

## [0.14.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.13.1...v0.14.0) (2026-12-10)


### Features

* **adr:** the ADR-0019 check reads that Grype scans development dependencies ([#261](https://github.com/trivoallan/ontrack-engineering/issues/261)) ([ea78d39](https://github.com/trivoallan/ontrack-engineering/commit/ea78d393cc6ec1f9ecf049ab40c2a66d98590307))


### Bug Fixes

* **checks:** count the words of tables in the reading-time budget ([#262](https://github.com/trivoallan/ontrack-engineering/issues/262)) ([cfe4907](https://github.com/trivoallan/ontrack-engineering/commit/cfe49072037550429243b80295d239cd847b74c1))
* **checks:** name the token to pass when GH_TOKEN cannot see the repository ([#259](https://github.com/trivoallan/ontrack-engineering/issues/259)) ([ed37e0a](https://github.com/trivoallan/ontrack-engineering/commit/ed37e0a55798ebbe38fc7bb6074fdc2b3ca5e184))

## [0.13.1](https://github.com/trivoallan/ontrack-engineering/compare/v0.13.0...v0.13.1) (2026-12-08)


### Bug Fixes

* **adr:** quote every instructions item so the frontmatter parses ([#253](https://github.com/trivoallan/ontrack-engineering/issues/253)) ([d26e90a](https://github.com/trivoallan/ontrack-engineering/commit/d26e90a6f7d99a26dc5c5a981756faab2599fb3e)), closes [#252](https://github.com/trivoallan/ontrack-engineering/issues/252)

## [0.13.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.12.2...v0.13.0) (2026-12-08)


### Features

* **adr:** keep vulnerabilities that are not yet public out of public writing ([#250](https://github.com/trivoallan/ontrack-engineering/issues/250)) ([76fc6fe](https://github.com/trivoallan/ontrack-engineering/commit/76fc6fe842b2a993fe28d141d42e12e359a47a0a))

## [0.12.2](https://github.com/trivoallan/ontrack-engineering/compare/v0.12.1...v0.12.2) (2026-12-07)


### Bug Fixes

* **checks:** measure .mdx pages in the docs reading budget ([#248](https://github.com/trivoallan/ontrack-engineering/issues/248)) ([3548610](https://github.com/trivoallan/ontrack-engineering/commit/3548610e611634a6193a74fab41f91ff165d9028)), closes [#247](https://github.com/trivoallan/ontrack-engineering/issues/247)

## [0.12.1](https://github.com/trivoallan/ontrack-engineering/compare/v0.12.0...v0.12.1) (2026-12-07)


### Bug Fixes

* **checks:** keep the archive out of the change reading budget ([#240](https://github.com/trivoallan/ontrack-engineering/issues/240)) ([54acc80](https://github.com/trivoallan/ontrack-engineering/commit/54acc80fd4caf2fd9303ecfbaca6ab0729e2293d))

## [0.12.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.11.0...v0.12.0) (2026-12-07)


### Features

* **adr:** a reading-time budget for agent-written documents ([#236](https://github.com/trivoallan/ontrack-engineering/issues/236)) ([d0f7c83](https://github.com/trivoallan/ontrack-engineering/commit/d0f7c8353311b6d3fc2036e6d287d7835e52c97d))


### Bug Fixes

* **checks:** write no Avoid style for a language with nothing to avoid ([#237](https://github.com/trivoallan/ontrack-engineering/issues/237)) ([20ea28f](https://github.com/trivoallan/ontrack-engineering/commit/20ea28fc9aa9bbb37ba4845b7ddefb79eb46ff2b))

## [0.11.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.10.0...v0.11.0) (2026-12-06)


### ⚠ BREAKING CHANGES

* **checks:** a repository whose imported ADRs still call `npx --no-install governance-check` must re-import them before upgrading.

### Features

* **adr:** instructions for agents in ADR-0015, ADR-0019, ADR-0020, ADR-0024 and ADR-0027 ([#217](https://github.com/trivoallan/ontrack-engineering/issues/217)) ([88230f5](https://github.com/trivoallan/ontrack-engineering/commit/88230f5b45b77d99502a209df6ef5bedf943e3b5))
* **adr:** instructions for agents in ADR-0022 ([#204](https://github.com/trivoallan/ontrack-engineering/issues/204)) ([ac66d50](https://github.com/trivoallan/ontrack-engineering/commit/ac66d50a71a9a132458496d74bb5595b357de207)), closes [#203](https://github.com/trivoallan/ontrack-engineering/issues/203)
* **adr:** let ADR-0001 hold for any namespace an adopter chooses ([#234](https://github.com/trivoallan/ontrack-engineering/issues/234)) ([b3366eb](https://github.com/trivoallan/ontrack-engineering/commit/b3366eb025fc5cea7d1f5a3091008bb686faf450)), closes [#144](https://github.com/trivoallan/ontrack-engineering/issues/144)
* **adr:** the ADR-0009 check reads the repository's merge settings ([#211](https://github.com/trivoallan/ontrack-engineering/issues/211)) ([96f2691](https://github.com/trivoallan/ontrack-engineering/commit/96f2691ef3ab2b5d99c972a4714375dfb63f6c41))
* **adr:** the ADR-0011 check reads the gate's setting ([#219](https://github.com/trivoallan/ontrack-engineering/issues/219)) ([d338981](https://github.com/trivoallan/ontrack-engineering/commit/d3389817ee3a7b31e81a49e0dedd48571ec1a1e6))
* **adr:** the ADR-0018 check reads "Allow auto-merge" ([#220](https://github.com/trivoallan/ontrack-engineering/issues/220)) ([472162e](https://github.com/trivoallan/ontrack-engineering/commit/472162e391d8735ced65a1a5c7cb0a23f4224c52)), closes [#210](https://github.com/trivoallan/ontrack-engineering/issues/210)
* **adr:** the ADR-0024 check reads the code scanning ruleset ([#221](https://github.com/trivoallan/ontrack-engineering/issues/221)) ([471c985](https://github.com/trivoallan/ontrack-engineering/commit/471c985bc4ef5b8959cc78a6f71eade36af5c091)), closes [#210](https://github.com/trivoallan/ontrack-engineering/issues/210)
* **checks:** remove the governance-check alias ([#233](https://github.com/trivoallan/ontrack-engineering/issues/233)) ([d52c95d](https://github.com/trivoallan/ontrack-engineering/commit/d52c95dd8c5e51f52b9a86bd1c34b364fd13358f)), closes [#129](https://github.com/trivoallan/ontrack-engineering/issues/129)
* **readme:** the track declares the ontrack-engineering namespace ([#235](https://github.com/trivoallan/ontrack-engineering/issues/235)) ([fe23447](https://github.com/trivoallan/ontrack-engineering/commit/fe23447e3b186a0ee9a083fabd0c7349368882d9))


### Bug Fixes

* **adr:** the checks pass in a new project on the recommended values ([#230](https://github.com/trivoallan/ontrack-engineering/issues/230)) ([b74ab17](https://github.com/trivoallan/ontrack-engineering/commit/b74ab175960927eee9f091d69689ec59da6b8095)), closes [#223](https://github.com/trivoallan/ontrack-engineering/issues/223) [#224](https://github.com/trivoallan/ontrack-engineering/issues/224)
* **adr:** the vulnerability scan reads development dependencies ([#231](https://github.com/trivoallan/ontrack-engineering/issues/231)) ([d0b2dbd](https://github.com/trivoallan/ontrack-engineering/commit/d0b2dbde8063e68b8d2d2a71d0320c1a3293b909)), closes [#229](https://github.com/trivoallan/ontrack-engineering/issues/229)
* **checks:** install mdschema's binary with no install script ([#225](https://github.com/trivoallan/ontrack-engineering/issues/225)) ([7a812d2](https://github.com/trivoallan/ontrack-engineering/commit/7a812d26758f3bbc356d52b399a62275b8281842)), closes [#197](https://github.com/trivoallan/ontrack-engineering/issues/197)

## [0.10.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.9.1...v0.10.0) (2026-12-02)


### Features

* **adr:** add ADR-0028 Writing, a glossary checked by Vale ([#196](https://github.com/trivoallan/ontrack-engineering/issues/196)) ([0168518](https://github.com/trivoallan/ontrack-engineering/commit/01685189d09126e659091780e89ca963c321bb34))
* **adr:** instructions for agents in ADR-0002 and ADR-0028 ([#202](https://github.com/trivoallan/ontrack-engineering/issues/202)) ([37b61d4](https://github.com/trivoallan/ontrack-engineering/commit/37b61d450ddba2fae958e6cb93e9c0a7bc5c5f07))
* **adr:** one Vale style per language in ADR-0028, with French calques and typography ([#200](https://github.com/trivoallan/ontrack-engineering/issues/200)) ([457339b](https://github.com/trivoallan/ontrack-engineering/commit/457339b75d040b815ca1f713b31e3cdb7f3c7de4))

## [0.9.1](https://github.com/trivoallan/ontrack-engineering/compare/v0.9.0...v0.9.1) (2026-11-30)


### Bug Fixes

* require a pull request and up-to-date branches on main ([#181](https://github.com/trivoallan/ontrack-engineering/issues/181)) ([aea321a](https://github.com/trivoallan/ontrack-engineering/commit/aea321a5df49a07e6cc2b85e86af00f6d01c5163))

## [0.9.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.8.2...v0.9.0) (2026-11-30)


### Features

* **adr:** say what ADR-0011, ADR-0022 and ADR-0026 mean on GitLab CE ([#177](https://github.com/trivoallan/ontrack-engineering/issues/177)) ([13bdd06](https://github.com/trivoallan/ontrack-engineering/commit/13bdd066c45765f99f33270598052393029608a6))
* **checks:** read forge.vendor and say what is not read on GitLab ([#176](https://github.com/trivoallan/ontrack-engineering/issues/176)) ([b3eac93](https://github.com/trivoallan/ontrack-engineering/commit/b3eac9352cb75ee87a76fef2213a1c32d2ead921))

## [0.8.2](https://github.com/trivoallan/ontrack-engineering/compare/v0.8.1...v0.8.2) (2026-11-30)


### Bug Fixes

* **checks:** print the mkdir the ADR-0001 git mv needs ([#173](https://github.com/trivoallan/ontrack-engineering/issues/173)) ([852a604](https://github.com/trivoallan/ontrack-engineering/commit/852a604c368edea8b455d250c9ac59266e17ca68))

## [0.8.1](https://github.com/trivoallan/ontrack-engineering/compare/v0.8.0...v0.8.1) (2026-11-30)


### Bug Fixes

* **checks:** fail the secret scan when its base is missing ([#169](https://github.com/trivoallan/ontrack-engineering/issues/169)) ([53369fc](https://github.com/trivoallan/ontrack-engineering/commit/53369fcd9528855f77a9e1c4fbc8f3079f9a50cc))
* **checks:** read the branch in GitLab CI and name GitHub Actions ([#168](https://github.com/trivoallan/ontrack-engineering/issues/168)) ([53a7a47](https://github.com/trivoallan/ontrack-engineering/commit/53a7a479ae9ceedc1707693d10590d76e20ed6ba))

## [0.8.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.7.0...v0.8.0) (2026-11-29)


### Features

* **adr:** put a repository's own ADRs in docs/adr/local/ ([#164](https://github.com/trivoallan/ontrack-engineering/issues/164)) ([b603abc](https://github.com/trivoallan/ontrack-engineering/commit/b603abc60020a9ffa59c57821f063c70606a2a37))

## [0.7.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.6.0...v0.7.0) (2026-11-26)


### ⚠ BREAKING CHANGES

* **adr:** three messages of ontrack-engineering-check change. "answer it there and remove it here" becomes "rule on it there and remove it here", "answer them and remove review.merge_by" becomes "rule on them and remove review.merge_by", and "none is an answer only when" becomes "none is a valid value only when".

### Features

* **adr:** ask in ADR-0011 what is tested before a change lands ([#155](https://github.com/trivoallan/ontrack-engineering/issues/155)) ([05734af](https://github.com/trivoallan/ontrack-engineering/commit/05734af5285d44890cf332dc8196ef04ea789c86))
* **adr:** ask in ADR-0027 how a repository provisions its infrastructure ([#156](https://github.com/trivoallan/ontrack-engineering/issues/156)) ([1baf658](https://github.com/trivoallan/ontrack-engineering/commit/1baf6581ea6d69b2ad4f5c1ebb6d84e92efa4973))
* **adr:** say convention where the ADRs said question, and no longer name surdesrails ([#146](https://github.com/trivoallan/ontrack-engineering/issues/146)) ([59402af](https://github.com/trivoallan/ontrack-engineering/commit/59402af61489eb5c432c5515f6dc0b31fea7e1e3))


### Bug Fixes

* add the ontrack-tracks keyword so the track appears in npm search ([#143](https://github.com/trivoallan/ontrack-engineering/issues/143)) ([712917d](https://github.com/trivoallan/ontrack-engineering/commit/712917db8ba112d366ba8bafc3e39037c06b6064)), closes [#141](https://github.com/trivoallan/ontrack-engineering/issues/141)
* **checks:** read a ruling from the ADR that supersedes it ([#158](https://github.com/trivoallan/ontrack-engineering/issues/158)) ([487ff63](https://github.com/trivoallan/ontrack-engineering/commit/487ff63f594eef92ee5c3d742494ed502069b7dd))
* name the track ontrack-engineering, not governance ([#139](https://github.com/trivoallan/ontrack-engineering/issues/139)) ([f56ac81](https://github.com/trivoallan/ontrack-engineering/commit/f56ac815295bca7cff9e4c2e2da01f4350bd6d19))

## [0.6.0](https://github.com/trivoallan/ontrack-engineering/compare/v0.5.1...v0.6.0) (2026-11-15)


### ⚠ BREAKING CHANGES

* **adr:** a repository that rules changes.framework openspec and left a complete change in openspec/changes/ fails its ADR-0016 check until it archives it.
* **adr:** agent.host became agent.hosts. The ADR-0017 and ADR-0022 checks fail on the old key until a repository writes
* **adr:** a repository whose docs.tool is not none must answer docs.channels, or its ADR-0008 check fails.
* **adr:** repositories that ruled ADR-0022 revision 1 or ADR-0011 revision 3 re-answer review.by and review.approvals.
* consumers point their alias at @trivoallan/ontrack-engineering; @trivoallan/ontrack-governance stays at 0.5.1, deprecated.

### Features

* **adr:** add ADR-0026 agent identity ([#130](https://github.com/trivoallan/ontrack-engineering/issues/130)) ([8fc23c5](https://github.com/trivoallan/ontrack-engineering/commit/8fc23c5096fdd4b4cccbe1baa63ae457cf3b4647))
* **adr:** archive a change in the pull request that completes it ([#138](https://github.com/trivoallan/ontrack-engineering/issues/138)) ([c24f79b](https://github.com/trivoallan/ontrack-engineering/commit/c24f79b7d34f9da5f3b14aa1b38c29e3a3da32c5))
* **adr:** ask docs.channels in ADR-0008 ([#132](https://github.com/trivoallan/ontrack-engineering/issues/132)) ([0ceac5c](https://github.com/trivoallan/ontrack-engineering/commit/0ceac5c70c310864d02ed770fe0ab4c9c2932fe8))
* **adr:** ask review.by and review.approvals in ADR-0022 ([#128](https://github.com/trivoallan/ontrack-engineering/issues/128)) ([39b1623](https://github.com/trivoallan/ontrack-engineering/commit/39b16230b94ace64ca21fa93ad6752a2e708980a))
* **adr:** cover GitHub Copilot CLI with agent.hosts copilot in ADR-0017 revision 3 ([#137](https://github.com/trivoallan/ontrack-engineering/issues/137)) ([9c9cd87](https://github.com/trivoallan/ontrack-engineering/commit/9c9cd873f0b49579cdd401ed15e1ac458c480f07))
* **adr:** cover opencode with agent.hosts in ADR-0017 revision 2 ([#135](https://github.com/trivoallan/ontrack-engineering/issues/135)) ([c832333](https://github.com/trivoallan/ontrack-engineering/commit/c83233303d2bd928144d127ebc43fa9fd2853ace))
* **checks:** rename the check command to ontrack-engineering-check ([#131](https://github.com/trivoallan/ontrack-engineering/issues/131)) ([6a45b49](https://github.com/trivoallan/ontrack-engineering/commit/6a45b49955b603a197fa0054ad12dcbd6dc1c323))
* **checks:** run pinned tools from mise and check ADR-0001 and ADR-0025 ([#123](https://github.com/trivoallan/ontrack-engineering/issues/123)) ([3f5781b](https://github.com/trivoallan/ontrack-engineering/commit/3f5781b73565132bad1cd03265fb00dcec9d127e))
* publish the package as @trivoallan/ontrack-engineering ([#125](https://github.com/trivoallan/ontrack-engineering/issues/125)) ([477ebf0](https://github.com/trivoallan/ontrack-engineering/commit/477ebf01bd1fe5d9ec6c22471ca4e02627a6a6d7))

## [0.5.1](https://github.com/trivoallan/governance/compare/v0.5.0...v0.5.1) (2026-11-15)


### Bug Fixes

* **checks:** read an ADR only in the package's own namespace ([#115](https://github.com/trivoallan/governance/issues/115)) ([1cb5705](https://github.com/trivoallan/governance/commit/1cb5705157c81d8cee566115d21b5521671c753a)), closes [#113](https://github.com/trivoallan/governance/issues/113)

## [0.5.0](https://github.com/trivoallan/governance/compare/v0.4.0...v0.5.0) (2026-11-15)


### Features

* **adr:** ask under which licence others may use the repository in ADR-0023 ([#95](https://github.com/trivoallan/governance/issues/95)) ([bc9295f](https://github.com/trivoallan/governance/commit/bc9295ff2c8805575df4b43b333e97ec38d70d46))
* **adr:** ask what analyses the repository's own code in ADR-0024 ([#97](https://github.com/trivoallan/governance/issues/97)) ([3449f94](https://github.com/trivoallan/governance/commit/3449f940385852b9a54e8bc88e682e4ade4651ae))
* **adr:** ask what comes with a version in ADR-0012 ([#76](https://github.com/trivoallan/governance/issues/76)) ([7961a59](https://github.com/trivoallan/governance/commit/7961a591067b8e641e76586f6ffda9f6bdcab3cc))
* **adr:** ask where tools outside the package manager are pinned in ADR-0025 ([c656baf](https://github.com/trivoallan/governance/commit/c656baf4b946612805a54deead41b07299ab6587))
* **adr:** ask who can accept a change in ADR-0011 revision 3 ([3e92fa1](https://github.com/trivoallan/governance/commit/3e92fa17dcb09e1052601bea2fd9b16458cd8c86))
* **adr:** ask who merges a pull request in ADR-0022 ([#87](https://github.com/trivoallan/governance/issues/87)) ([86bc387](https://github.com/trivoallan/governance/commit/86bc3871d251979e20c16fce7655c57eec356392))
* **adr:** audit the workflows with zizmor in ADR-0011 revision 2 ([#96](https://github.com/trivoallan/governance/issues/96)) ([8121d7d](https://github.com/trivoallan/governance/commit/8121d7d647d0913a3000a51a904a9780651148f0))
* **openspec:** summarise touched changes for the PR reviewer ([#90](https://github.com/trivoallan/governance/issues/90)) ([f829781](https://github.com/trivoallan/governance/commit/f829781b63823566b9e0a9153cf0950d65501285))


### Bug Fixes

* clear the zizmor findings on the repository's workflows ([#91](https://github.com/trivoallan/governance/issues/91)) ([a588569](https://github.com/trivoallan/governance/commit/a58856932eda3367f4b71d40e3f503ad9d8596a8))
* license the package under MIT-0 ([#86](https://github.com/trivoallan/governance/issues/86)) ([1109191](https://github.com/trivoallan/governance/commit/11091918cb8097c2a5ad448ce228081a8ffe2441))
* **openspec:** install the OpenSpec CLI so CI can summarise changes ([#99](https://github.com/trivoallan/governance/issues/99)) ([baf0674](https://github.com/trivoallan/governance/commit/baf06740787138090f6606691b2218bed10c6fe6))

## [0.4.0](https://github.com/trivoallan/governance/compare/v0.3.0...v0.4.0) (2026-11-14)


### Features

* **adr:** separate user documentation from architecture documentation ([#73](https://github.com/trivoallan/governance/issues/73)) ([0a92d25](https://github.com/trivoallan/governance/commit/0a92d25fe806caa15be6cb97d7df5df9c851d670)), closes [#71](https://github.com/trivoallan/governance/issues/71)
* **checks:** enforce ADR-0009 branch prefixes in the pull request gate ([#65](https://github.com/trivoallan/governance/issues/65)) ([a148a23](https://github.com/trivoallan/governance/commit/a148a23f600657774efaad172358609e80096c76))
* **checks:** exempt only the tool branches ADR-0012 and ADR-0018 name ([#74](https://github.com/trivoallan/governance/issues/74)) ([3f4d533](https://github.com/trivoallan/governance/commit/3f4d533a2c57902f163fde00406cab0395756df6))
* **checks:** fail npm test below ADR-0007's line coverage ([#64](https://github.com/trivoallan/governance/issues/64)) ([b8c11ee](https://github.com/trivoallan/governance/commit/b8c11ee4e7e5cdad0e84d3484f5ac7af0ae2aad6))
* **checks:** refuse commits carrying a secret with a gitleaks pre-commit hook ([#63](https://github.com/trivoallan/governance/issues/63)) ([c90f2c4](https://github.com/trivoallan/governance/commit/c90f2c45317113a7fcabf2cd2e8657bccc30d5c6))
* declare the ontrack-source keyword and list the questions ([#60](https://github.com/trivoallan/governance/issues/60)) ([53f28b0](https://github.com/trivoallan/governance/commit/53f28b079507112c8ef028e62373bfa18529fb59)), closes [#48](https://github.com/trivoallan/governance/issues/48)


### Bug Fixes

* **adr:** point ADR-0009 at ADR-0011 for forge and CI ([#70](https://github.com/trivoallan/governance/issues/70)) ([70e2a1b](https://github.com/trivoallan/governance/commit/70e2a1bd6f4bc4a4bce0a6b205ba2bf26f6f404c))
* **checks:** validate arguments and traits with zod ([#62](https://github.com/trivoallan/governance/issues/62)) ([e26b648](https://github.com/trivoallan/governance/commit/e26b648ebdd89f1d47a922688ece4a58bbe8bba8))

## [0.3.0](https://github.com/trivoallan/governance/compare/v0.2.0...v0.3.0) (2026-11-14)


### Features

* **adr:** open a change on explicit request in ADR-0016 ([#55](https://github.com/trivoallan/governance/issues/55)) ([991e4ae](https://github.com/trivoallan/governance/commit/991e4ae06006ff2c92c8b08dde3cced2fa467710))
* **checks:** write governance-check in TypeScript and ship it compiled ([#57](https://github.com/trivoallan/governance/issues/57)) ([650a03c](https://github.com/trivoallan/governance/commit/650a03c4c1e1fcedf8676532237e3ef1dbc75d08))

## [0.2.0](https://github.com/trivoallan/governance/compare/v0.1.0...v0.2.0) (2026-11-14)


### Features

* **adr:** add ADR-0015 secrets question ([#6](https://github.com/trivoallan/governance/issues/6)) ([b179a85](https://github.com/trivoallan/governance/commit/b179a85979a2b107a31523073352e119cf8e61d5))
* **adr:** add ADR-0016, the change framework question ([#7](https://github.com/trivoallan/governance/issues/7)) ([7d121bd](https://github.com/trivoallan/governance/commit/7d121bd0fd99d9a92b8dea411f28d0547e7496e1))
* **adr:** add ADR-0017 agent tooling and revise ADR-0001 ([#8](https://github.com/trivoallan/governance/issues/8)) ([a6bc67a](https://github.com/trivoallan/governance/commit/a6bc67a3738e889baac620cb1b8940b468b0229e))
* **adr:** add ADR-0018 dependencies ([#11](https://github.com/trivoallan/governance/issues/11)) ([24d141b](https://github.com/trivoallan/governance/commit/24d141bfe666f23f131a532d05c8679d648d5586))
* **adr:** add ADR-0021 build provenance ([#21](https://github.com/trivoallan/governance/issues/21)) ([c65d3b1](https://github.com/trivoallan/governance/commit/c65d3b126ce7f4077b5354df8c2406a60eef0967))
* **adr:** add batch 2 questions and split out arc42 ([#3](https://github.com/trivoallan/governance/issues/3)) ([bd3b133](https://github.com/trivoallan/governance/commit/bd3b133522f123398853823e323d08d46ab2a88b))
* **adr:** add batch 3 questions (forge, delivery, frontend, tracking) ([#4](https://github.com/trivoallan/governance/issues/4)) ([eb19263](https://github.com/trivoallan/governance/commit/eb19263cedc439e66e1358dab9e1dcdf5601552d))
* **adr:** ask about SBOMs and vulnerability scanning in ADR-0019 ([#18](https://github.com/trivoallan/governance/issues/18)) ([61f1981](https://github.com/trivoallan/governance/commit/61f1981eafaaa27ba7fdec0220951eba7d8d152b))
* **adr:** check branch names, secrets and changes on the branch ([#27](https://github.com/trivoallan/governance/issues/27)) ([ced28d8](https://github.com/trivoallan/governance/commit/ced28d87e642f5f19de0e6ce5b45556c5d8df143))
* **adr:** check the wiring of seven ADRs ([#25](https://github.com/trivoallan/governance/issues/25)) ([67ed204](https://github.com/trivoallan/governance/commit/67ed204082f212b9e3b89fcfca03ab6cbd7e0ee6))
* **adr:** ship ADRs as questions, adapted from surdesrails ([#2](https://github.com/trivoallan/governance/issues/2)) ([007529a](https://github.com/trivoallan/governance/commit/007529a5adae2a4ca754f4b8a75b3dd2d17d149f))
* **checks:** ship governance-check and the ADR-0006 check ([#14](https://github.com/trivoallan/governance/issues/14)) ([3128bb6](https://github.com/trivoallan/governance/commit/3128bb695a617a23e9c6c36fa02b6a996b3363bc))


### Bug Fixes

* **adr:** find Starlight and arc42 where repositories put them ([#29](https://github.com/trivoallan/governance/issues/29)) ([c392470](https://github.com/trivoallan/governance/commit/c39247011fc3425fdc51cf0bc88f6f69694a619e))
* publish as @trivoallan/ontrack-governance by trusted publishing ([#45](https://github.com/trivoallan/governance/issues/45)) ([b429900](https://github.com/trivoallan/governance/commit/b429900beb8e29bed9787e675531cc9e06aacb6a))
