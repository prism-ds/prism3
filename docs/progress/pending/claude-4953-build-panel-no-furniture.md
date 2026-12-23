## (2026-12-22) — A build draws the usage panel of a set with no canvas labels (#4953)

**What changed.** Building Popover, Menu or Page nav now draws its usage panel, when Docs › Usage panels keeps one for it. Before, the build finished ✓ with no panel, and the panel was listed as missing until the next Update file.

**Cause.** `buildOne` (`main.ts`) drew a panel only beside the canvas furniture it had just drawn. A set of one member has no furniture, because there is no grid to label. #4928 fixed the same assumption in Update file and left the build for this issue. Page nav, which the issue does not name, has had the same gap since #4981.

**The fix.** With no furniture, the panel folds into an empty furniture outcome (`bareFurniture`), which the update now shares. The set is first seated with room for its panel, as a labeled set is. A panel left by a deleted set is cleared before the new build for these sets too, so the new set does not start past it.

**A fixture that relied on the bug.** #4928's arm in `test-update-doc-block.ts` got its "Popover and Menu have no panel" file by building them with panels on. It now builds those two with the choice at None, then turns panels back on.

**Where the tests are.** `test-update-doc-block.ts` builds the three sets, Popover first in a file with no `_Doc-block`. Its host finds no panel frame in a search, so the census, the second build and the deleted set are in `test-build-completed.ts`. A designer's copy of any of the three panels stays through a rebuild, a redraw, a deleted set and Clean up (#5897), held in `test-docs-choices.ts`.
