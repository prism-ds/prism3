## (2026-12-24) — Docs is one page, a row for each thing Prism3 draws (#4882, PR 3)

**What changed.** Docs had four tabs, each with its own way of choosing. It is now one page with a row for Style guides, Usage, Specs and Cover (Q-DX1 A). Each row holds the same three things:
- **Its state in this file**, from the host's `docs-state` (PR 2), worded in `apps/studio/src/state/docs-page.ts`: up to date, out of date and why, to draw, edited by hand, or not drawn.
- **One choice**, None, All or Chosen. Chosen opens one list with a search, the same for sheets and for components.
- **Options**, on Style guides only, closed until asked for.

The style guides' tree, kinds, collection filter and "Add N tables to file" are gone, and so is "Add N panels to file": choosing All does what they did. The choice saved in a file keeps its form, so a file's earlier choice, and an agent's, still reads.

**Style guides are chosen by sheet, saved by table.** A sheet can hold several tables. Ticking one ticks all of its tables, and a file that keeps only some of them reads as Chosen.

**An option changed asks for the drawn sheets again** (`withOption`). Before, it drew nothing until the tables were added again.

**Kept until their own PRs.** Draw specs (PR 4), Cover's add and switch (PR 7), and the manifest card, which the Export lane moves.

**Found by the browser suite.** A choice that was off before the file's settings arrived did not say why. It now carries the same "Update is running" the other controls do. A read that fails after a good one now says so under the state it keeps.

**Arms retired, each with what it held.** In `test-style-guides-page.mjs`: #2155 (the fixed Mode select), #2561 (the verdict pill), #3553 Q-UI5 (the kinds' summary), #4809 (the panels add) and #5404 (no field for a typed title). None of those controls exist now. The Chosen list, the choice and the options have their own arms.

**From #6345's review.** The strip's "Adding sets" is "Adding components", and the Queue's own step is "Update components in place", so every step uses the same word.
