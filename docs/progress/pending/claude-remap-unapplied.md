## (2026-12-25) — Remap keeps matches that weren't applied, and says when the frame has changed (#5563)

**What changed.** Matches somebody has made but not applied are kept on their computer for 30 days, as each one is made. Before a scan, "Not applied yet" lists them by frame, with Continue and Discard. Continue scans the same layers again and fills the matches in; the ones that no longer fit are left out and counted. While a list is open, a banner says if its layers have changed since the scan. This finishes the brief on #5563 (R5 A). Development builds only, as before.

**Scan again reads the layers it read before.** It used to read whatever was selected by then, under the old frame's name. The banner sends people there right after they edit the canvas, when the selection has usually moved.

**Kept by the rules the panel's unsaved work already has** (`kept-edits.ts`), under keys of its own. So work found only by a file's name says it may be another file's, and "Not now" puts it aside without deleting it.

**A fresh scan never writes over what was kept.** One that was stopped, or ran under another brand, can bring back fewer matches. The kept ones stay until somebody makes or changes a match. On a list from Continue or Scan again that was stopped, they stay after that too: a match with no row in what was read is said to be unreached, not to no longer fit, and is saved with each answer (`Unread`), whatever categories are ticked. A run of the shorter list leaves it kept.

**A change during a run is held for the way back.** The main thread says it once, so the page marks the list it would return to if the run is refused or fails.

**The change is heard from the pages that were read,** with `nodechange`. The document's own event needs every page loaded, which freezes a large file.
