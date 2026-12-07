# Spec Delta

## MODIFIED Requirements

### Requirement: How-to-rule block
Every convention SHALL include, inside its Decision section, a block that
starts with the sentence `Everything below disappears when you rule`. In the
same paragraph, the block SHALL point to ADR-0001 for the steps to rule.
After that, it SHALL hold only what is specific to that convention, such as
what its check reads or how to wire its tool. It SHALL NOT repeat:
- the generic steps;
- the example of a filled frontmatter;
- the note that ontrack-engineering weighed the Alternatives without
  knowing the repository's context.

A convention's Status section SHALL NOT hold the "What is this file?"
note. ADR-0001 SHALL NOT contain this block.

#### Scenario: Block present on a shipped convention
- **WHEN** a convention is read straight from ontrack-engineering
- **THEN** its Decision section contains the sentence `Everything below disappears when you rule` and a link to ADR-0001

#### Scenario: Block absent once ruled
- **WHEN** a consuming repository has ruled on a convention
- **THEN** the sentence `Everything below disappears when you rule` no longer appears in the file

#### Scenario: Generic steps not repeated
- **WHEN** the catalog's conventions are read after this change
- **THEN** none holds "How to rule: five steps" or "What is this file?"

## ADDED Requirements

### Requirement: ADR-0001 holds the ruling steps
ADR-0001 SHALL hold the steps to rule on a convention, once for the
whole catalog:
1. write each key's value, or remove the whole `traits:` block to rule
   `rejected`;
2. set `status`;
3. fill `date` and `authors`, without email addresses;
4. rewrite the Consequences for the ruling;
5. last, delete the how-to-rule block, in the same commit as the other
   steps, and write in its place the reason for each departure from the
   recommendation, or one line saying the recommendation is adopted.

It SHALL show one filled frontmatter as the example. It SHALL say that the
Alternatives were weighed without knowing the repository's context. It
SHALL NOT quote the marker sentence.

ADR-0001 SHALL be at `revision: 7`. Its `Revision 7:` entry SHALL say that
the steps moved here from each convention, that no key changed, and that
there is nothing to rule on again.

#### Scenario: Steps in one place
- **WHEN** an adopter rules a convention after this change
- **THEN** the convention's how-to-rule block sends it to ADR-0001, and ADR-0001 lists the five steps

#### Scenario: Revised, nothing to rule
- **WHEN** a repository whose ADR-0001 is at revision 6 runs `ontrack plan`
- **THEN** ADR-0001 is reported `revised`, and its Revision 7 entry says there is nothing to rule on again

#### Scenario: Schema unaffected
- **WHEN** `ontrack-engineering-check ADR-0001` runs on ADR-0001 after this change
- **THEN** it passes, because ADR-0001 does not contain the marker sentence
