## (2026-12-23) — Studio's verdict, levers and file names say what the engine does (#6057, #6062, #6041)

**What changed.** The contrast verdict counts every check the engine makes, so Prism3 reads 1944 pairs where it read 1696 (48 of them are the button labels #5792 began to check on hover and pressed). A control whose value a personality word sets shows that value and names the word. A brand started from a color or blank takes its id, and so its file names, from the first name typed.

**Why the count was wrong (#6057).** The engine holds some roles on a second ground (`alsoAgainst`, `tierChecks`) and Studio read only each role's own. The engine's own total was already right. `contrastChecks` in `modes.ts` is now the one list, read by `tree.ts`'s count, the verdict and the Contrast page. Option A of the issue, its recommendation; the owner has not answered it yet. `cli.ts`, `file-review.ts` and the plugin's `set-override.ts` still walk the roles themselves and were left alone.

**Levers (#6062).** `resolveVocabulary` now also returns which word filled which lever, and `state/lever-in-use.ts` reads it. **The trap:** Default on Type scale is stored by unsetting it, which under "bold" handed the scale straight back to the word, so it is written there. A slider has no way to choose the value it already shows: move it and back.

**File names (#6041).** Option A of the issue. The id moves when the name field is left, not per keystroke, or it would be the first letter typed. It rebuilds once, because the token files carry the id too. A brand saved earlier with a name and the id `untitled` keeps `untitled` until its name is typed again.
