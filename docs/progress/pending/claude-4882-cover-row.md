## (2026-12-28) — The cover is a row like the others, and Clean up can take it (#4882, PR 7)

**What changed.** Docs' Cover row is one choice, None or Cover (Q-DX9 A), in place of the add and the switch. The saved record is the same yes or no, so nothing migrates and "Add recommended docs" still sets it in its one save. While it is None, Updates' Clean up lists the drawn cover and removes it once ticked, after saving a version. That answers the question left on #5414. The switch's lost focus (#6678) goes with the switch.

**The logo slot is why "edited" is not enough.** `coverPrint` leaves the slot out on purpose, so a pasted logo never counts against a redraw. A removal takes the whole frame, so `removableCover` reads the slot as well: anything in it, or a fill or stroke on it, keeps the cover. It also keeps every cover while two frames carry the record, since a duplicate carries it too and one of them is somebody's.

**Offered only as drawn (review of #6812).** The first build listed the edits it knew to look for, on top of the fingerprint, and a rewritten version line, an underline or a lock got through. A removal now reads every field of each layer against what Prism3 sets or Figma gives a new layer, and anything it can't read keeps the cover. So a cover in the first design is never offered. The fingerprint stays as it was, since it answers another question: what an Update must not redraw.

**A trap for tests:** the component shim has no `getStyleByIdAsync`, and its text styles hold no case, spacing or line height. A test of the cover's removal supplies both, or every styled text reads as "can't tell".

**The row starts unticked**, unlike the sheets under Clean up: it is one frame and often the file's thumbnail. That is a reading for the owner, on the PR.

**About this library** is still drawn on the Cover page under None, as #5414 decided on 2026-12-22 (#6801, point 5). The row now says so.

**Not in the agent's route.** `panels-clean` takes no `cover`, so an agent can't remove one. `prune` was not used either: it would have handed the cover to every agent that confirms a prune.

**A trap for tests.** A stand-in host whose record has the cover off must answer the cover count, or Clean up's Remove waits for it.
