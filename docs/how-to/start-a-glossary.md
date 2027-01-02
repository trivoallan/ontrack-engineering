# Start a glossary

A how-to for [ADR-0028, writing](../../adr/ADR-0028-writing.md). Copy the
table below to the path `writing.glossary` names, then add and remove rows.

| english | french | avoid french | definition |
| --- | --- | --- | --- |
| commit | commit | | a recorded change in the history |
| epic | epic | épopée, épopées | a group of issues that share a goal |
| fork | fork | bifurcation, bifurcations | a copy of a repository under another owner |
| gate | gate | contrôle d'approbation, contrôles d'approbation, contrôle de déploiement | a required check a change passes before it goes further |
| merge request | merge request | requête de fusion, requêtes de fusion, demande de fusion, demandes de fusion | GitLab's pull request |
| push | push | poussée, poussées | sending commits to a remote |
| snippet | snippet | extrait de code, extraits de code | a piece of code shared on its own |
| webhook | webhook | crochet Web, crochets Web | a call the forge makes when an event happens |
| address an issue | résoudre un problème | adresser un problème | |
| make sense | avoir du sens | faire du sens | |
| put the emphasis on | mettre l'accent sur | mettre l'emphase sur, mettre l’emphase sur | |
| focus on | se concentrer sur | mettre le focus sur | |
| assume that | présumer que | assumer que | |
| capitalize on | tirer parti de | capitaliser sur | |
| be in charge of | être chargé de | être en charge de, est en charge de, sont en charge de | |
| update | mettre à jour | mettre à date, mis à date | |
| to date | jusqu'à présent | jusqu'à date, jusqu’à date | |
| align with | aligner sur | aligner avec, aligné avec | |
| legacy code | code hérité | code legacy | |

## Write an entry

- **A term kept in English** holds the same value in every language column.
- **A row may hold a phrase:** a calque, avoided in one language, with its
  replacement.
- **A definition** says in one sentence what the term is. Why it was chosen
  goes in the pull request that adds it.
- **Each form is matched literally**, so an inflected form is one more form.
- **Leave out single common words** (« porte », « contrôle »,
  « validation »). They are right in too many sentences for a blocking check.

## Find more entries

The [CNCF glossary](https://glossary.cncf.io/) and the
[Kubernetes glossary](https://kubernetes.io/docs/reference/glossary/) exist
in English and French. The English page gives the term. The French page's
title is a candidate for `avoid french`.

The forge terms above avoid the forms of GitLab's French interface. The
calques are flagged by LanguageTool or Grammalecte. ADR-0028's References
link them.

Then [wire Vale](check-prose-with-vale.md).
