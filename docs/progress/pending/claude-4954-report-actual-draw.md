## (2026-12-05) — Update file reports the furniture its draw drew, not the check's list (#4954)

Found in #4958 (#4928). Update file's per-set line, `<set>: 1 usage panel drawn.`, was built from the check's `FurnitureDue` (`furnitureParts(o.furniture, 'drawn', 'cleared')`, `update-apply.ts`). Nothing read what `furnishUpdate` drew. So a skipped draw still read as drawn: no single set by that name, a host refusal caught as a skip, or a set with no furniture.

### The fix

- **The hook returns what it drew.** `Furnish` (`update-apply.ts`) now returns the draw's `FurnitureOutcome[]`, and `main.ts`'s hook returns `furnishUpdate`'s result as well as collecting it for the run's template lines.
- **Each set is credited from its own outcomes.** `drawnOfDue` (`canvas-furniture.ts`) keeps only the outcomes whose `def` is the set's own. It credits each part up to what they drew: labels from `columns + rows`, backdrops from `backdrops + scrims`, the clear from `cleared`, and the panel from `panel.drawn`. It never credits more than the check listed, so a normal run's line is unchanged.
- **`settle` records the split.** `o.furniture` keeps what was drawn. What was due and not drawn goes to `o.undrawn`. Every path where `settle` draws nothing (no hook, a single, a set it could not find) leaves the whole list undrawn.
- **What was not drawn reads as still to draw.** `applyVerdict` adds `furnitureParts(o.undrawn, 'to draw', 'to clear')`, the check's own words. This is DRAFT wording for the owner, raised on the issue. A refusal's own skip sentence still reaches the run's items, as before.
- **The headline.** `✓ labels and panels drawn for N sets` now counts only sets whose draw drew something.

No executor file moved, so the executor revision and the reach file are unchanged.

### The tests

`test-canvas-furniture.ts`, arm `#4954`, runs end to end through `applyUpdate`'s `furnish` hook. The expected lines are typed by hand:

- **`not found`:** two sets share the name, so `furnishUpdate` skips the set. The line reads `button: 1 backdrop to draw.`
- **`refused`:** the draw's template lookup throws, and `furnishUpdate` catches it as a skip. This runs on its own fresh build, because the draw clears the old furniture before it throws. The line reads `button: 41 canvas labels to draw, 1 backdrop to draw.`
- **`empty`:** the hook returns no outcome for the set.
- **`wrong set`:** a backdrop outcome credited to `tag`. The line still reads `to draw` for `button`.
- **`drawn`:** the real draw, `button: 1 backdrop drawn.`

Two older checks, `due/apply draws` and `due/stale converges`, ran the apply with no hook and drew afterwards. That was the defect itself, so they now draw through the hook, with their expectations unchanged. The test stubs of `Furnish` in `test-doc-panel.ts` and `test-run-read.ts` now return their outcomes.

Mutations: see the PR body.

### Left open

When a run's only work was furniture and none of it was drawn, the headline falls through to `✓ already up to date`. That is wrong too, but it is a headline wording choice, so it is raised on the issue rather than picked here.
