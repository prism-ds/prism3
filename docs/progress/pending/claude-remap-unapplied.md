## (2026-12-25) — Remap keeps matches that weren't applied, and says when the frame has changed (#5563)

**What changed.** Matches somebody has made but not applied are kept on their computer for 30 days, as each one is made. Before a scan, "Not applied yet" lists them by frame, with Continue and Discard. Continue scans the same layers again and fills the matches in; the ones that no longer fit are left out and counted. While a list is open, a banner says if its layers have changed since the scan. This finishes the brief on #5563 (R5 A). Development builds only, as before.

**Scan again reads the layers it read before.** It used to read whatever was selected by then, under the old frame's name. The banner sends people there right after they edit the canvas, when the selection has usually moved.

**Kept by the rules the panel's unsaved work already has** (`kept-edits.ts`), under keys of its own. So work found only by a file's name says it may be another file's, and "Not now" puts it aside without deleting it.

**What somebody decided is a record of its own, and the list is drawn from it** (`Kept`, `drawn` in `state/remap-left.ts`). Six reviews in a row each found another way to lose a match with no word: a stopped scan, a category unticked, hidden layers left out, a light and a dark row of one value, one row over both, and a role a hidden layer can't take. They had one cause. After every step, what was kept was worked out again from the list on screen, so whatever the list couldn't show just then fell out, and each fix added one more thing to put back. Now an answer enters the record when somebody matches or skips a row. Another answer for that row, Clear, Discard and a run take it out. A scan, a stopped one, a tick and closing only change what the page says of it: on the list, not reached, no longer fits, or on layers left out. The parts that put things back are gone (`decidedOf`, `leftBack`, `hadNow`, `unreached`, `held`).

**Each match says where it came from** (`by`): the file, or somebody or Auto match on this list. Whether a list was worth keeping used to be worked out by comparing it with the file. A tick, or another person's run, changed the answer, so ticking Hidden layers on a fresh scan could put the file's own match in place of the ones waiting for that frame. Now only a match made on the fresh list takes their place. A skip alone starts no entry while one waits. Matching a value to the role the file already gives it counts as a match, so it is kept until it is applied. An entry from before this has no such mark, and each of its matches counts as somebody's.

**A match that no longer fits stays kept, through other answers and a run that didn't have it.** It used to go at the next answer. So a frame can stay under "Not applied yet" after a run, for a match whose value has gone from it, until it is discarded or its days are up. What a run read and was told to leave out still goes, the owner's open question Q3 on #6549: to keep that too, take only what the run had out of the record (`afterRun`).

**What a role was on the layers it was matched for (`gave`) is still made in one place,** `keepOf`, which adds what the match gave before.

**The orders are tried by a test, not by the next review.** `test-remap-orders.ts` follows every order of steps on small frames until none comes anywhere new, against a ledger of its own. Its frames vary each field a match carries, whether a role can go on a layer, and Auto match. It lets two cases through by name: Q3, and #6561. A frame it doesn't have is what it can't see, so a new way to lose a match starts as a new frame there.

**A change during a run is held for the way back.** The main thread says it once, so the page marks the list it would return to if the run is refused or fails.

**The change is heard from the pages that were read,** with `nodechange`. The document's own event needs every page loaded, which freezes a large file.
