## (2026-12-28) — A component's usage is two sheets under its set, in place of the panel beside it (#4488, PR 6 part 2)

Update file and Build draw Overview and Guidance under a set (`usage-draw.ts`, `sheet-place.ts`); the panel's planning and drawing are gone from `src`. The next Update file redraws an older file's panels as sheets, since `PANEL_FORMAT` is 13.

- **Nothing makes room for a sheet.** The dry run's reach, the sets that rode along (#6414) and the blockers (#5898) went with the panel. Sets are seated without reading a sheet, then `settleSheets` moves each row a set has reached.
- **An edited drawing goes whole into the page's one "Earlier docs" frame** (`earlier-docs.ts`), and Clean up lists it unticked. A panel printed before the second print form reads as edited once its set was rebuilt, so it is kept.
- **No set is built for usage any more.** `_Doc-block` is the specs' alone, so `docBlockLacks` feeds only the Specs row, and `panelsFirstOf`, `runOrderOf`, the build's `docBlock` ask and `update-file`'s `panelsLeftOut` (#3308, #4809, #5006) are removed.
- **Trap: a specs sheet from before #5897 carries no frame id.** Its place is what tells it from a designer's copy, so `specSpots` knows the old place as well as the new one, and only specs that are surely Prism3's follow the sheets (`ownSpecsOf`).
- **`older-usage-panel.ts` is a fixture:** the last release's panel, drawn for the tests that put a real one on a page.
- **A removal of somebody's work names what goes, never what stays.** Clean up told the plugin which rows were left unticked, as it does for untouched panels, so an edited drawing set aside after the list was made went with the others. It now sends the ticked ones (`take`), and counts again when a run ends.
- **The row is placed as one, specs included,** and a set-aside drawing of another component is in its way. Both were skipped before, so a sheet could cover them with nothing due after.
