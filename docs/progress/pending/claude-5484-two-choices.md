## (2027-01-01) — Keep mine or Use Prism3's, in the set's row (#5484)

**What changed.** PR 4 of "Your work in a file Prism3 updates" (owner decision Q-HE2 A). In an edited set's row, two choices take the place of the menu:
Keep mine, the default, and Use Prism3's. Accept as baseline is now "Stop listing this edit", a quiet press in the list #7074 built. The words are DRAFT.

**Why / what a diff cannot show.**

- **Stop listing is for one variant, not the set.** The list is by variant, and the executor already took "record this as built" for each variant. So it needed
  no new write and no new `EXECUTOR_REVISION`. The menu did it for the whole set, so a person who meant one edit also stopped hearing of the rest.
- **It is sent as Keep, with names.** `sets: { tag: { unlist: [<variant>] } }` is the panel's own. An agent's `keep`, `overwrite` and `accept` are as they were, and `accept` is
  Stop listing on every edit of the set.
- **Nothing an update writes changed.** `test-edit-list` compares every layer of every variant after Keep mine with the same run with Stop listing: they are equal. Only the record differs.
- **It isn't offered where it would do nothing.** Where the update adds or removes a layer in the variant, or somebody did, the update leaves that variant whole and records nothing.
  The old menu took Accept as baseline there and listed the edit again next time. The list now says the variant stays as it is (`whole`, `left`).
- **Use Prism3's says what it replaces** before the run, and how many edits it can't: the old Overwrite never said that a variant with an added layer stays.
- **The group is the studio's own segmented choice** (`segment`), so arrow keys, one Tab stop and the reserved bold width came with it. Its base rule fills its row; in this row
  that squeezed the set's name to 11px, so `.p3-upd-choice` sets its own width.
- **Beside #7124.** There, a set with no record waits with nothing chosen. Here an edited set always has Keep mine chosen, so the two rows read apart. `segment` can show neither
  choice, which is what a set that waits needs.
- **A set leaves Kept edits with the last edit that stops being listed,** after an earlier Keep mine run too. `ledgerAfter` carries what that run held back, and it holds a count with no
  names. So the count is at most the variants still listed: it can say too many for a while, and never lets a set read as current while an edit holds something back.
