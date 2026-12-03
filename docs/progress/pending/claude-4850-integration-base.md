## (2026-12-03) — lint-materialization-renames reads a refresh from the main it carries (#4850)

**What broke.** `lint-materialization-renames.ts` picked its "before" with `comparisonBase` alone, so it never adopted
`integrationBase` (#3833). On a PR into an integration branch that merges `main` in, it read the branch's merge base
and judged `main`'s own emission moves again. When that span renamed fixture brands and deleted another, `git diff -M`
paired files across brands, no brand read as wholly moved, and the gate stopped at CANNOT RUN for the deleted brand's
missing DTCG tree; under `bash -e` every later `engine` step was skipped. Found in review of #4845, which fixed the
integration branch; `main` still carried the old line.

**The fix.** The one line the two sibling gates already use:
`integrationBase(git, baseRef!, mergeBase) ?? comparisonBase(git, mergeBase, die)`. Every PR into `main`, merge-group
runs, main's push runs and an ordinary PR into the branch keep their base.

**Evidence.** A new arm in `test.ts`'s #3833 replay, against the real gate in the replay's clone: `main` renames
`ref-standard` (Figma tree and DTCG files) and deletes `harbor`; the integration branch merges it, read as a PR into
`poc`. With the fix the gate passes from the carried `main`; a control in which the refresh deletes a brand of its own
(`aurora`) still fails CANNOT RUN by name. Mutation: `comparisonBase` alone fails the refresh case by name, with
harbor's CANNOT RUN.

**Not fixed here.** Five other gates still call `comparisonBase` without `integrationBase`:
`lint-component-renames.ts`, `lint-component-surface.ts`, `lint-contract-version.ts`, `lint-shadcn-contrast.ts` and
`shadcn-vars.ts`. Filed as #4854 rather than changed in passing.
