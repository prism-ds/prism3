## (2026-12-05) — Update file reports the furniture its draw drew, not the check's list (#4954)

Found in #4958 (#4928). Update file's per-set line, `<set>: 1 usage panel drawn.`, was built from the check's `FurnitureDue` (`furnitureParts(o.furniture, 'drawn', 'cleared')`, `update-apply.ts`). Nothing read what `furnishUpdate` drew. So a skipped draw still read as drawn: no single set by that name, a host refusal caught as a skip, or a set with no furniture.

### The fix

- **The hook returns what it drew.** `Furnish` (`update-apply.ts`) now returns the draw's `FurnitureOutcome[]`, and `main.ts`'s hook returns `furnishUpdate`'s result as well as collecting it for the run's template lines.
- **Each set is credited from its own outcomes.** `drawnOfDue` (`canvas-furniture.ts`) keeps only the outcomes whose `def` is the set's own. It credits each part up to what they drew: labels from `columns + rows`, backdrops from `backdrops + scrims`, the clear from `cleared`, and the panel from `panel.drawn`. It never credits more than the check listed, so a normal run's line is unchanged.
- **`settle` records the split.** `o.furniture` keeps what was drawn. What was due and not drawn goes to `o.undrawn`. Every path where `settle` draws nothing (no hook, a single, a set it could not find) leaves the whole list undrawn.
- **What was not drawn reads as still to draw.** `applyVerdict` adds `furnitureParts(o.undrawn, 'to draw', 'to clear')`, the check's own words, as the owner approved (Q1, 2026-12-05), for example `popover: 1 usage panel to draw.`. A refusal's own skip sentence still reaches the run's items, as before.
- **The headline (owner decision Q2 A, 2026-12-05).** `✓ labels and panels drawn for N sets` now counts only sets whose draw drew something. A run with any set still to draw reads `⚠ N to draw`, counting those sets. When sets were also written (a member or the set itself, not its furniture alone) it reads `⚠ Updated N sets · M to draw`, appended as `· N to check` is. Such a run never says "up to date". A run with sets to check keeps its `⚠ Updated N sets · N to check` headline, which outranks it; the to-draw lines are still in the summary.
- **The tone (review B2).** A run with a set left to draw is `ok: false` with `completed: true`, as a run with a set to check is (#3711), so Activity reads its `⚠` as a warning and the run goes on. It returned `ok: true` before, and Activity drew a check mark beside `1 to draw`. Each set left to draw carries the cause a missing template carries in an update (`templateCauses`): `warn`, "updated with problems", its reason the line's own to-draw clause. No new copy.

No executor file moved, so the executor revision and the reach file are unchanged.

### The tests

`test-canvas-furniture.ts`, arm `#4954`, runs end to end through `applyUpdate`'s `furnish` hook. The expected lines are typed by hand:

- **`not found`:** two sets share the name, so `furnishUpdate` skips the set. The line reads `button: 1 backdrop to draw.`
- **`refused`:** the draw's template lookup throws, and `furnishUpdate` catches it as a skip. This runs on its own fresh build, because the draw clears the old furniture before it throws. The line reads `button: 41 canvas labels to draw, 1 backdrop to draw.`
- **`empty`:** the hook returns no outcome for the set.
- **`wrong set`:** a backdrop outcome credited to `tag`. The line still reads `to draw` for `button`.
- **`drawn`:** the real draw, `button: 1 backdrop drawn.`
- **`headline written` / `headline alone`:** hand-built outcomes. Three sets written with one still to draw read `⚠ Updated 3 sets · 1 to draw`; nothing written reads `⚠ 1 to draw`. `not found` and `refused` pin `⚠ 1 to draw` too.
- **`tone written` / `tone alone`** (review B2): the same two verdicts through the studio's own `stepDone`, `stripVerdict` and `kindOf`, fed as `main.ts`'s `endStep` feeds them. Each is `ok: false`, `completed: true`, goes on to the next step, and reads `warn` in the step and the run row, with the to-draw clause in the row's `sub` and the set's cause typed by hand.

`test-doc-panel.ts`, arm `#4954` (review B1): `panel not drawn`. Dialog, with its panel and 8 labels due, gets an outcome for its own set that drew the labels and returns the panel with `drawn: false`. The line reads `dialog: 8 canvas labels drawn, 1 usage panel to draw.` and the headline `⚠ 1 to draw`.

Two older checks, `due/apply draws` and `due/stale converges`, ran the apply with no hook and drew afterwards. That was the defect itself, so they now draw through the hook, with their expectations unchanged. The test stubs of `Furnish` in `test-doc-panel.ts` and `test-run-read.ts` now return their outcomes.

Mutations: see the PR body.

### Left open

The update's headline can run past the 24-character pill: `⚠ Updated 1 set · 1 to draw` is 27 characters, as the approved `⚠ Updated 1 set · 1 to check` is already 28. `⚠ N to draw` fits it at any count below a billion.
