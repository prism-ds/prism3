## (2026-12-22) — Update file keeps an old page navigation item's down arrow (#5115)

**What changed.** When Update file turns an old page navigation item into a Nav item, an item showing a down arrow now takes `expansion=collapsed` and keeps it (owner decision Q5 A, 2026-12-22). Any other trailing icon is still named, in the owner's new words: "Couldn't keep this item's trailing icon: a Nav item can only show a menu arrow there." Placed Nav items are not touched. An item that already lost its arrow in an earlier update can't be restored, because the old setting is gone from the file, and no line says otherwise.

**How it tells the icon.** The swap property's value is only a node id, so the capture in `apps/plugin/src/nest-text-carry.ts` reads the icon instance inside the nested Link and compares its main component's name with `icon/chevron-down`, with the switch on. An icon it can't read is treated as not an arrow, so it is named, never guessed. A down arrow that is chosen but switched off is not turned on.

**The arrow is one more carried value.** It sits in the capture's `values` beside the label, so the kept entry, the read-back and the miss lines already handle it. Each value is now its own write, so a refused arrow never costs the label. On a set that stopped part-way, the `collapsed` members may not exist yet, so an arrow that didn't land stays kept for the run that finishes the set.

**Trap: no words are approved for a kept arrow.** An item with a label reads "keeps its label." and an item whose only change was the arrow gets no line of its own in the check, though the summary counts it. New wording is the owner's call, asked on the PR.

**Not measured on a real host.** The shim models the nested icon instance and a variant set through `setProperties`; the live check is on the PR.
