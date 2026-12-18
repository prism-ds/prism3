## (2026-12-18) — Update file caps the held changes and says when it couldn't save its record (#4437)

**What changed.** Both are the owner's 2026-12-17 decision on #4437, the two #4162 questions held after #4267.
- **The held-changes list is capped.** `heldLine` (`update-apply.ts`) used to name every change a kept hand edit held back. It now caps the list with Update file's own `andList`, moved from `studio/state/update-file.ts` to `update-scope.ts` so the plugin's main thread can import it without the DOM types behind `update-file.ts`: "A", "A and B", "A, B and C", then "A, B and N more". The count before the list ("keep out 5 of Prism3's values") still counts every change. Update file's Kept edits line was already capped. DRAFT (#4437): the capped form.
- **A refused record is said.** The update caught `recordSets`' refusal and dropped it, so the sets it wrote read as due again with no reason given. Now `main.ts` keeps the names of the sets it wrote a record for (`unsavedSetsOf`, so a set the run left, for its updates off or refused, is never named), and `withRecordRefused` adds one line, the #4162 draft: "Prism3 couldn't save what this update built, so these sets will read as out of date until the next update: A, B and C." The run turns `⚠` with a `warn` cause, as a missing template does. DRAFT (#4437): the line.

**Tests.**
- `test-update-record-refused.ts` (new, floor 7) drives the real `main.ts` on a host that refuses `prism3:asBuilt`. The verdict must carry the typed line and the warning, and the next read must list the sets due. With the host accepting again, the next update says nothing of a refusal and the sets read current.
- `test-update-apply.ts`: `kept report/capped` types five held changes. `kept report/named` now reads its two changes joined by "and". `updates off/unsaved` holds a set left for its updates off out of the line, and `updates off/unsaved back on` names it once the run writes it (review should-fix). `test-update-kept-run.ts`'s `held/named` held #3421's every-change rule; it now reads the count, the first two changes and "and N more".

**Mutations, each failing by name.** The refusal swallowed again → `record refused/said` and `record refused/warns`. `heldLine` back to every change joined → `kept report/named` and `kept report/capped`. `unsavedSetsOf` naming every outcome's set → `updates off/unsaved`.

**Left as it was.** The record itself still stores every held change (`Held.changes`). #4267's split keeps it under Figma's cap, and the Kept edits line reads the full count from it.
