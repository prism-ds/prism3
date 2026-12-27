## (2026-12-24) — The Style guides page's old run controls are gone from the code (#4497)

**What changed.** Documentation › Style guides has held settings only since #2909: Update file draws, Activity shows the run, Clean up removes old tables. The page's own Draw button, progress list, Draw it again, cleanup offer and header stayed in the code behind a check that was always false. They shipped, and #4483 edited them. They're deleted, with their styles, and the page now requires its settings. Nothing on screen changes.

**What stayed.** The live line a screen reader hears while tables are drawn, and the result pill: both still show for Update file's run.

**Moved, not deleted.** Update file and Clean up called the page's `draw` and `cleanUp`. They're `drawGuides` and `cleanUpGuides` in `main.ts` now.
