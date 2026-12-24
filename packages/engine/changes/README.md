# Change notes

A PR that owes an `ENGINE_VERSION` bump adds one file here instead of editing `version.ts` (#1807).
The note declares the bump class. The fold picks the number.

```
---
engine: minor
---
The changelog prose, which the fold writes into ../CHANGELOG.md. Write {{ENGINE_VERSION}}
where the number goes; the fold fills it in.
```

- **Name:** your branch name with `/` turned into `-`, for example `lane-merge-independence.md`.
- **`engine` — the bump-class policy:**
  - **`minor`** for any behavior change. Every bump before #1807 was one.
  - **`patch`** only when no committed artifact changes (`regen --check` clean before and after).
    `lint-emission-version.ts` refuses a patch note over a moved emission, and
    `lint-component-surface.ts` does not count one over a moved component surface.
  - **`major`** is refused while `ENGINE_VERSION` is below 1.0, by the gate and by the fold. Going to 1.0
    is the owner's decision.
  - The fold takes the highest class in the batch. A change that owes no bump carries no note.
- **`token-contract` and `component-contract` — the class of a contract change** (#5976). Leave both out unless your PR
  moves that contract. When it does, add the line under `engine:`

  ```
  ---
  engine: minor
  component-contract: additive
  ---
  ```

  | class | when | the fold's bump |
  |---|---|---|
  | `breaking` | a name removed, renamed or retyped, a prop that becomes required, a token name given to another value | MAJOR |
  | `additive` | a name added, a requirement loosened | MINOR |
  | `fix` | a prop's default moves | PATCH |

  The baseline is still yours to record: run `token-contract.ts --accept` or `component-contract.ts --accept`, which
  prints the line to add. **Do not raise `CONTRACT_VERSION` or `COMPONENT_CONTRACT_VERSION`:** the fold does, once per
  release, by the highest class in the batch. `lint-contract-version.ts` compares your class with what changed since the
  base and fails, by name, one that is too low, one declared for nothing, and a number raised in a PR.
  A new `DEPRECATIONS` or `REASSIGNED_PATHS` entry takes `since: '{{CONTRACT_VERSION}}'`, which the fold fills.
- **Prose:** plain text, folded into `CHANGELOG.md` as written, and into the served release page's
  "In detail" section. So it is shipped prose: `lint-us-english.ts` and `lint-voice.ts` read every note here
  while its PR is open (Q181 A, #3574), because once folded it can no longer be edited. No `{{` other than the placeholder, and no line that opens with a version number or
  with the placeholder, which becomes one once folded. Two changelog entries take two notes
  (`<slug>.md`, `<slug>-2.md`).
- **Once merged, a note is not edited.** It is another PR's declaration until the fold consumes it, and
  `lint-emission-version.ts` fails a diff that changes it. To correct it, add a note of your own.

Do not edit `ENGINE_VERSION` in `version.ts`, the changelog in `CHANGELOG.md`, or the version stamps in
`out/`: `lint-emission-version.ts` fails a PR that is not a fold for editing the constant or its
changelog. Run `regen.ts` as usual; your `out/` diff carries your real changes under the old stamp,
and the fold restamps. That gate and `lint-component-surface.ts` accept an added note as
the bump.

## The reader summary

The release notes are read by people who use the library. For a component set that changed with no name added or
removed, they can only say that it "builds differently". If your change is one a person would notice, end your note
with what they will see:

```
Reader summary:
- `button`, `button-neutral`: Icons are 16, 18 and 20px at small, medium and large.
- `textarea`: Side padding at large is 16px, down from 24px.
```

The sentence then takes the place of "builds differently" on the release page, in the file's About this library
frame, in each set's "Last changed in" line and in the publish description.

- **A line speaks for the whole version.** It takes the place of "builds differently" for everything that changed
  on that set since the last version, not only your change. Before you write one, run `--pending` and read the other
  notes that moved the set, and the sets it nests. Say all of what shows, or leave the set out.
- **It is optional.** Leave it out for a change a reader would not notice. `lint-component-surface.ts` names the sets
  your PR moved that have no line and prints a block to paste. That never fails the gate; on a PR it is also a
  notice on the checks page.
- **What to write:** the result, not the mechanism. Give the value and the size or state it applies to, and the old
  value when the difference is the point. No token work, issue numbers or file names. If nothing looks different and a
  name moved, say both: "The 16px icon size is now named `icon/size/2xs`. Nothing changes size."
- **Format:** the marker on a line of its own, last in the note. Then one line per set, or per group of sets that
  changed the same way, each on one line however long. Name a set as Figma does (the keys of
  `schema/component-axes.json`). Start with a capital or a number, end with a period, 160 characters at most.
  `lint-emission-version.ts` fails a block it can't read, and a set that doesn't exist, under NOTE SHAPE.
- **When it shows:** for a set that existed at the last version and builds differently since. A new set is already
  listed as new. When two notes have a line for one set, both show, in note order.
- **To see it:** `npx tsx packages/engine/release-notes.ts --pending` prints the next version's page, then the sets
  that still read "builds differently". It reads history, so it refuses a shallow clone.
- **To add a line to a note that has merged,** put it in a note of your own.

`lint-release-notes.ts` fails, under READER SUMMARY, if a folded line does not reach the release word for word.

## Rename stamps

A rename rule's `since` (#1816) is the other version number a PR would otherwise write. A PR that adds
an entry to `MATERIALIZATION_RENAMES`, `MATERIALIZATION_DELETIONS` or `COLLECTION_RENAMES` stamps it
`since: '{{ENGINE_VERSION}}'`, and writes the same quoted placeholder in `test.ts`'s table for it
(`EXPECTED_SINCE` or `EXPECTED_COLLECTION_SINCE`).

- **The same diff adds a change note.** Another PR's pending note does not count, because the fold may
  consume it before your PR merges. The fold fills both stamps with the version it assigns.
- **An existing stamp never changes**, in a fold or out of one. A rule whose change needs a new stamp
  is a new rule, with a new id, the placeholder and a note. A fold only fills placeholders; it adds no
  stamp of its own.
- In those three files the quoted placeholder is reserved for stamps, because the fold replaces every
  one: a test fixture that needs it builds it by concatenation.

`lint-emission-version.ts`'s RENAME STAMPS arm fails each of these by name.

## The fold

`fold.ts` at the repo root assigns one version per fold, at the highest class any note declares,
writes the prose under it, deletes the notes and regenerates the stamps. How to fold: `CONTRIBUTING.md`.
