## (2026-12-25) — Remap keeps matches that weren't applied, and says when the frame has changed (#5563)

**What changed.** Matches somebody has made but not applied are kept on their computer for 30 days, as each one is made. Before a scan, "Not applied yet" lists them by frame, with Continue and Discard. Continue scans the same layers again and fills the matches in; the ones that no longer fit are left out and counted. While a list is open, a banner says if its layers have changed since the scan. This finishes the brief on #5563 (R5 A). Development builds only, as before.

**Scan again reads the layers it read before.** It used to read whatever was selected by then, under the old frame's name. The banner sends people there right after they edit the canvas, when the selection has usually moved.

**Kept by the rules the panel's unsaved work already has** (`kept-edits.ts`), under keys of its own. So work found only by a file's name says it may be another file's, and "Not now" puts it aside without deleting it.

**A fresh scan never writes over what was kept.** One that was stopped, or ran under another brand, can bring back fewer matches. The kept ones stay until somebody makes or changes a match. On a list from Continue or Scan again that was stopped, they stay after that too: a match with no row in what was read is said to be unreached, not to no longer fit, and is saved with each answer (`Unread`), whatever categories are ticked. A run of the shorter list leaves it kept.

**Taking a tick off no longer lets matches go.** An entry used to go once every match on it was in an unticked category, and matches on hidden layers went when hidden layers were left out again. Then Scan again, stopped early, lost them with no word, and closing the plugin did too. Three reviews in a row found one more way in, so the rule moved to the cause: what is kept and counted is every match made on the scan, whatever is ticked (`decidedOf`, `leftOf`). An entry now goes only when nothing is matched, when a run has changed a layer, when it is discarded, when new matches on that frame replace it, or after its days. `test-remap-left.ts` crosses each way with a whole scan, a stopped one, a run, and closing and coming back.

**The orders are tried by a test now, not by the next review.** A fourth review found a match on light layers lost to a dark row of the same value: a stopped scan filled the dark row from it, then counted it as back. After a stopped scan a match now answers only for its own row (`from` in `leftBack`). `test-remap-orders.ts` follows every order on small frames until none comes anywhere new, against a ledger of its own written from the rule, and lets two cases through by name: Q3 on the PR, and #6561.

**A change during a run is held for the way back.** The main thread says it once, so the page marks the list it would return to if the run is refused or fails.

**The change is heard from the pages that were read,** with `nodechange`. The document's own event needs every page loaded, which freezes a large file.
