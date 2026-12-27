## (2026-12-25) — One look for Docs: every style guide as a sheet (#4488, PR 4 of the brief)

**What changed.** Type (with Arabic beside Latin), space, shape and depth, overlays, motion, grids and the primitives are drawn on
sheets from the shared parts. The old table drawing is gone. Files drawn earlier move over when someone runs Update file.

**What a diff cannot show.**
- **Every table type went at once, not only the four the brief names.** The old grid drawing served all of them, so leaving
  gradients, motion or grids behind would have kept it whole, and the Release `main.js` could not hold both. Splitting this PR would
  have left two looks in the file between the halves.
- **Trap: a part built in the same run isn't ready to draw from.** Figma lists a new component's properties on its instances from its next
  turn (#4900, JOB 128). The color sheets (#6188) drew straight after building and passed every test, because `docs-shim.ts` listed them at
  once. `test-docs-choices.ts`, whose host models the delay, showed it as soon as a sheet of text styles was drawn there: every row
  kept the part's sample words. `ensureDocsParts` now waits for a probe.
- **A mark in an instance can take only a width from padding.** A bar is two halves that hug their own bound padding. Everything that needs a
  height, a corner, a stroke or an opacity from a variable stands on a detached stage, where a layer can be bound directly.
- **Samples are pinned to the mode their value is read in.** A size that changes on mobile printed the desktop value under a sample drawn in
  whatever mode the page was in.
- **A radius with no alias read as a primitive,** so the brands with raw radii drew them on Primitive tokens. The rule is now the
  collection, and `FORMER_TABLE_PAGES` moves a table that is there. A move Prism3 makes now rewrites the table's mark and place, or the
  next run would have read it as moved by hand and kept it in Earlier docs.
- **`test-style-guide.ts` went from 663 checks to 401.** What left tested the grid, cells, anchors, column widths, category rows, name
  cells and adopting a designer's frame, none of which exist now. The sheets have suites of their own (`-sheets`, `-foundations`,
  `-refused`), and `-reads` lost the three checks of how far a grown row pushed the next.
- **The panel still lists options the sheets don't use.** Taking them out is #6516, before the release.
- **An emptied group can hold a person's work on itself** (review of #6518): a retyped title, a new layer name, a note. `emptyGroup` now asks
  for that, so a run and Clean up agree; only Clean up asked before.
