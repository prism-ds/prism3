## (2026-12-28) — One kind of specs sheet, in its set's row, whichever way it is drawn (#4488, PR 7, #6803)

Update file and `draw-specs` drew an 880 panel from `_Doc-block`, planned from the definition (`spec-panel.ts`); Draw sheet for selection drew a 2,200 sheet read from the canvas (`component-sheet.ts`). The panel's planner and drawing are gone. All three now go through `specSheet` in `main.ts`, and a set of this file gets its sheet under it (`homeOf` in `spec-panel.ts`).

- **The sheet carries the tag the panel had** (`specPanel`), so the census, Clean up, `settleSheets` and the update's moves ask the same layer they did. A component with no set of ours here (somebody's own, a library's) gets no tag and stands where it was drawn.
- **The row is placed as one box,** usage and specs together, in both draws. Placed alone, a usage redraw could carry its specs onto somebody's frame. A sheet is never refused for its place, which is what ended the Mac's run at "Stopped at Specs".
- **Due is a key, not a plan** (`specKey`): the definition as this brand builds it, the brand's name, and each variant's plan stamp. The plan itself is made in the panel from every variant's layers, too slow to ask at each read. The stamp is needed: a sheet drawn while its set was behind says so, and only the stamp moves when the set is updated.
- **Trap: figures by set, counts by family.** `specStates` holds a state for each set, and `specsRow` counts a family's lead. A family that isn't picked keeps only the sheets it has.
- **Trap: a sheet names its own layer now** (`at` in `componentSheet`). Of two sheets from before that, either may be a copy somebody made, so neither is removed.
- **`_Doc-block` is built for nothing any more.** Its builder stays in `doc-block.ts` for the fixtures that put an earlier panel on a page, out of the bundle.
