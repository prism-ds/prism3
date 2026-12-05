## (2026-12-05) — Update file: a description-only run's headline counts the sets it wrote (#4938)

**What changed.** `applyVerdict` (`apps/plugin/src/update-apply.ts`) builds the Update file verdict's headline from the run's member counts. A description write (#2865) isn't a member write, so a run whose only work was descriptions fell through every arm to "✓ already up to date", although its per-set lines said "description updated". The owner's JOB 132 re-check showed both sides: the panel's strip read "74 sets updated", because it counts the verdict's `sets` (`wroteTo`, #4067), while Activity's headline said "already up to date".

**The fix.** One new arm, after the member and move arms and before the furniture arm. When any set the run wrote to took a description, the headline is `✓ N sets updated`, with N the verdict's own `sets`.

**No new wording.** "N sets updated" is the strip's existing copy for the same run (`STRIP_COPY.updated` in `apps/studio/src/state/status-strip.ts`), with the same count, so the strip and Activity now agree. A run that wrote nothing keeps the existing "✓ already up to date". So does a run that only kept a hand-edited description: that write is held back, nothing is written, and the dry run already calls the set up to date.

**Held by.**
- `test-update-apply.ts`: `description/headline` (a description-only run reads "✓ 1 set updated"), `description/no-op` (the run after it reads "✓ already up to date" and saves no version) and `description/kept-only` (a kept hand edit and nothing else reads "✓ already up to date").
- `test-update-description-main.ts`: `description/headline`. The issue's own four-set run, through the real `main.ts`, reads "✓ 3 sets updated", not counting the designer's set.
- **Mutation.** Dropping the new arm fails both `description/headline` rows by name. Counting every set the run was given (`r.outcomes.length`) instead of the sets it wrote fails `description/no-op` and `description/kept-only`, beside six existing no-write rows.

**Not an executor change.** `update-apply.ts` isn't in the component executor's import walk, so `EXECUTOR_REVISION` doesn't move.
