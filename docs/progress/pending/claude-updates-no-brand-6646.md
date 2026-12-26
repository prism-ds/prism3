## (2026-12-26) — With no brand chosen, Updates runs nothing (#6646)

**What changed.** On Start with no brand chosen, Updates' Queue says to choose one first and has a Go to Start button. It lists no
rows, so nothing can be ticked or run (owner decision A, 2026-12-26). Clean up and History open as before, and an agent's run
still shows. Before, the Queue listed Set up file and Theme, ticked, and pressing the button wrote the Prism3 example into the file.

**The cause.** The panel always holds a brand: until one is chosen, it's a placeholder. The rail's other areas are held on that
(`firstRun`), but Updates wasn't, and its run asked only about a failed restore.

**How it's held.** `noBrand` (`main.ts`) says whether a brand is chosen. It has a third state, `reading`, for the moment after the
panel opens and before the host says whether the file has a brand: the placeholder is there then too, so the Queue shows
"Checking the file…". The Queue, Update file's `run`, History's "again" and `runApply` all ask it. `runApply` is now the one place
that posts `apply-theme`: the choice after a name collision posted its own copy.

**For whoever re-verifies.** The verdict and Style guides suites opened the panel and never answered whether the file had a
brand, which the host always does, so they ran on the placeholder. They now answer with the same brand. The number on the
Updates button is unchanged: Q810 A keeps the count read at load until a brand is chosen, so it can show one while the Queue
lists nothing. That is asked in the PR as Q-NB1.
