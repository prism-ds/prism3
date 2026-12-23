## (2026-12-23) — One look for Docs: the color sheets (#4488, PR 3 of the brief, second half)

**What changed.** The semantic colors are drawn on three sheets, Color, Interactive color and Inverse color, from the shared
parts. The old semantic color drawing is gone. Files drawn earlier move over when someone runs Update file.

**What a diff cannot show.**
- **Inverse color came forward from PR 4.** `main.js` was full when this was built (#5945 has since made room), and what was left of
  the old drawing (the ground, the swatch by role, the contrast column) stayed only for the inverse tables. They use the same
  row on another ground, so drawing them here is what let that code go. Scrim and Veil still get their section in PR 4.
- **A sheet is a group and a section is a table,** under the same keys and marks. A "sheet" as a new unit would have needed
  its own choice list, stop, print and clean up, and a migration of every saved choice.
- **Each old table goes only once its section is drawn.** Removing first and drawing after would lose the table when Figma
  refuses partway. The half-filled rows are hidden, so what a stopped run leaves is the old table, still due.
- **The old look reads as due by its missing mark, not by its rows.** Its record holds four modes and a sheet's two, so the
  rows would always differ; a table whose rows happened to match would have stayed in the old look for good.
- **The estimate is not a measurement.** At the 32 ms a cell from the one timed run, Color's 110 pieces are 3.5 s if a row
  costs what a cell did. It writes more words than a cell, so the live steps in the PR time it.
- **A sheet's own text can be a designer's.** The first version counted the narrow column and the header as Prism3's whatever they
  held, so Clean up could take a designer's note with the last section. They count only while they read as written.
- **Trap:** the style guide suite took over nine minutes before this, most of it laying out the semantic grids. Its tests of
  table mechanics now use palettes; the sheets have a suite of their own (`test-style-guide-sheets.ts`).
