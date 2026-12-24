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
- **The first live run was 53.6 s for 20 tables, not the 10 s estimated.** The estimate counted drawing alone. Each table also
  recorded its own print (1,470 reads a row; now 62, `instanceKey`), and checked the old table for edits before replacing it,
  which #6119 counted at 440,000 reads for the old Interactive. The last is paid once in a file. The console's line now splits a
  section's time by step (`spent`), so the next run says what is left.
- **Trap:** `resize` on a text fixes its height (`textAutoResize` reads NONE after it), so every heading was 1px tall in Figma and
  right in the stand-in. Turn HEIGHT on after the resize. `docs-shim.ts` now does what Figma does.
- **A sheet's own text can be a designer's.** The first version counted the narrow column and the header as Prism3's whatever they
  held, so Clean up could take a designer's note with the last section. They count only while they read as written.
- **Trap:** the style guide suite took over nine minutes before this, most of it laying out the semantic grids. Its tests of
  table mechanics now use palettes; the sheets have a suite of their own (`test-style-guide-sheets.ts`).
