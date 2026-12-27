## (2026-12-24) — Docs is one page, a row for each thing Prism3 draws (#4882, PR 3)

**What changed.** Docs had four tabs, each with its own way of choosing. It is now one page with a row for Style guides, Usage, Specs and Cover (Q-DX1 A). Each row holds the same three things:
- **Its state in this file**, from the host's `docs-state` (PR 2), worded in `apps/studio/src/state/docs-page.ts`: up to date, out of date and why, to draw, couldn't be drawn and why, left alone because its updates are off, not checked yet, or not drawn.
- **One choice**, None, All or Chosen. Chosen opens one list with a search, the same for sheets and for components.
- **Options**, on Style guides only, closed until asked for.

The style guides' tree, kinds, collection filter and "Add N tables to file" are gone, and so is "Add N panels to file": choosing All does what they did. The choice saved in a file keeps its form, so a file's earlier choice, and an agent's, still reads.

**Style guides are chosen by sheet, saved by table.** A sheet can hold several tables. Ticking one ticks all of its tables, and a file that keeps only some of them reads as Chosen.

**An option changed asks for the drawn sheets again** (`withOption`). Before, it drew nothing until the tables were added again.

**Kept until their own PRs.** Draw specs (PR 4), Cover's add and switch (PR 7), and the manifest card, which the Export lane moves.

**Found by the browser suite.** A choice that was off before the file's settings arrived did not say why. It now carries the same "Update is running" the other controls do. A read that fails after a good one now says so under the state it keeps.

**The style guide catalog is read in batches.** Docs asks for the file's state as it opens and after each change, and that read every variable and style in one turn: about 24,000 host reads for the default brand. `readCatalog` now hands the thread back between batches, for every caller, the style guides' own run included. The large-file test missed this because its file had no theme; it now holds the default brand's whole one.
- **A variable changed between two batches** can't leave half of each in the answer. Figma reports no event for it, so the theme is read again, and an answer stands only when two reads in a row agree. A file still changing after four reads is read in one turn, as before. The cost is that a large theme is read twice, at about 16,000 host reads each.
- **A write that starts between two batches** ends Docs' read, and the host sends the answer once the write is over. Any other caller needs its answer, so its read finishes in one turn, as before.
- **A `busy` answer is never kept**, so a row with no answer yet goes on saying "Reading this file…". It used to say the file couldn't be read.

**Arms retired, each with what it held.** In `test-style-guides-page.mjs`: #2155 (the fixed Mode select), #2561 (the verdict pill), #3553 Q-UI5 (the kinds' summary), #4809 (the panels add) and #5404 (no field for a typed title). None of those controls exist now. The Chosen list, the choice and the options have their own arms.

**Ported onto a later `main`.** `main` had moved the same files, so three things were carried into the new page rather than the old one:
- **A pick from an out-of-date panel keeps another's (#5948).** It was guarded on "Add ... to file", which is gone. A sheet picked under Chosen now sends the list the panel knew beside the one it holds, and the host reads what the list gained off the list, since a pick queues nothing.
- **The "Type" sheet** is what `main` now calls the text styles' sheet, so no two sheets share a title. The page still tells two apart by page if they ever do.
- **#6330's arm retired.** It held that the sticky add bar never covered the focused control, and there is no bar now. PR 4 puts Update file at the foot and owes the rule again.

`docs/superpowers/notes/4882-docs-page/` holds the pictures: `main`'s four tabs beside the one page, at 1280 and 380, light and dark.

