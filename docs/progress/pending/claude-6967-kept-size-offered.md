## (2026-12-30) — A size kept because it was in use is offered for removal once nothing uses it (#6967)

**What changed.** Update file now lists a set again when a size the brand turned off, kept by an earlier update because something used it, can go. The file read (`freedNow` in `main.ts`) asks only
the variants an update marked retired for their instances. Where nothing uses a size any more, it runs the update's own check over that set, and the set is due when the check would offer the
size. The badge's recount reads the same. The row says "Due · its settings changed", as it does when the instances move before the update, so the order no longer matters.

**Why the read and not the record.** `ledgerAfter` records a set as built when its size was kept in use, and Update file checks only the sets that read due. Leaving such a set unrecorded, as one with
sizes left is, would list it on every open while the size is in use, with nothing to do. It would also miss every set the old code already recorded. The fix writes nothing new, so those are offered too.

**Why the check decides.** The instance count alone would list a size nothing uses but somebody edited, for good, since the check keeps it. So such a set isn't listed.

**What can be removed did not move.** `removeSizes` still counts and reads each size again, right before its removal, and it still has to be ticked.

**What to know when checking it.** `test-size-removal.ts` missed this because it asks the check for a set by name, which the panel does only once the set is listed. `test-size-freed.ts` goes by what the read lists.
A recount takes the last answer while Figma reports no change. Opening Updates always reads again. The first answer at open comes from the record alone, so the set appears with the full read after it.

**What can still be lost, from review.** A layer that was only moved or resized leaves no trace in a variant's record, so its size is offered and goes when ticked. That was so before, and the row and the guide say it, but
this change is what offers such a size once its instances have moved. #6965 records it for variants built from then on, not for older ones.
