## (2026-12-30) — Updates says what else a run moves (#6636, part of #5484; #4890's drawer)

Owner decision A (2026-12-27): one line above Update file, only while sets will move to their pages.

- The scoped check's answer now carries `moves` (how many sets, and whether "About this library" is redrawn). Read only: nothing about what a run writes changed.
- The panel draws the line above the buttons when the check counts a move and the run has a step that makes it (the in-place update, the cover's, or Set up file). About is named only where the run redraws it: the in-place update or the cover's step, never Set up file alone (found in review).
- DRAFT words, for the owner: "Also moves 3 sets to their pages, and updates About this library." · "Also moves 1 set to its page." · "Also moves 3 sets to their pages." (a file with no Cover page).
- Not covered: a run whose only step is the cover, with no set flagged, asks no check before Update file is pressed, so it says nothing of a move. Style guide tables, page order and section headers aren't on the line (the decision names sets and About this library).
- Tests: `test-update-moved-main.ts` (`moves/none`, `moves/one`, `moves/about`, through the real `main.ts`) and chrome section `6636`. Not run in Figma.
