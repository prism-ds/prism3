## (2026-12-31) — A set's row in Updates shows what somebody changed (#5484)

**What changed.** PR 3 of "Your work in a file Prism3 updates" (owner decision Q-HE3 A). An edited set's row opens its edits in place: which variant,
which layer, what differs, theirs beside Prism3's, and Show in Figma. Keep, Overwrite and Accept as baseline are as they were. The words are DRAFT.

**Why / what a diff cannot show.**

- **"Prism3's" was measured before it was worded.** Every kind of edit in `test-hand-edit-survival` was made and then overwritten. Overwrite puts each
  one back, the settings no plan names included: opacity to 100%, a shadow or border to none. So those have a value to show.
- **All but one kind.** A variant with a layer added or removed is skipped whole on Overwrite too, with every other edit on it. The menu never said so.
  The list does (`left`), and gives no Prism3's value there. #6418 is what will change it.
- **The list is never cut,** in the check or on its way to the panel. A cut one would let an update write over an edit nobody was shown. The panel draws the first 8
  variants, and the press for the rest says how many there are.
- **An agent isn't sent it.** Its answer has its own capped `handEdits`, and this would double it.
- **A set under Kept edits is read only when its list is opened.** The check leaves it out while its choice is Keep, and the pass after load has no
  plans, so no Prism3's value. Opening it adds the set to the check, and the run then checks its own sets again before it writes, as it does after any such change.
- **The count is of layers,** as the receipt's is; the line above it counts variants. A rename reads as a layer added and one removed, since a
  record goes by name, so the list can say 2 where the receipt says 1.
- **A record that can't say what moved** (from before #5266, or one holding an accepted edit as built) is compared with the plan instead.
