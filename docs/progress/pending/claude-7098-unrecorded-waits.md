## (2027-01-01) — A set with variants Prism3 has no record of waits, until somebody says what they are (#7098, Q-HE5 A)

**What changed.** A variant with no as-built record was brought to the plan unasked, Keep or not, and the result gave a count. Now it counts as the person's, as #5960 already had it where an update merges one away: the whole set waits, nothing in it is written, and the check and the result name the variants.

**The same wait, not a second one.** It is one more sentence in `waitSentence`, ends through `overwriteEnds` as the merge's does, and holds the sets it nests through `holders`. So Link waits for a nav item with no record, and Overwrite on nav item ends both.

**The two ways out.** Overwrite writes them. Accept as baseline keeps every layer as it stands, not only the ones that differ from today's plan: the comparison with the plan can't see a shadow or a fade the plan says nothing of, and would have lost one. The cost is that an accepted variant takes no later change until Overwrite.

**A file where no set has a record.** Every set waits, and two buttons over the rows choose for all of them. Without those it was one menu a set, sixty times.

**No record outranks damage.** A variant that draws wrong, or whose link leads nowhere, read "to update" first, so one with no record was still written over by that way in.

**The trap for whoever re-verifies.** Several older tests cleared a record and updated with no choice, as the quickest way to a written variant. Each now says `noBaseline: 'update'` or Overwrite. A test that clears records and sees nothing written has met this rule, not a bug.

**An update's own unfinished variants are not somebody's.** One an update adds gets its record last, so a stop or a close left it stamped with none, and the set waited for Prism3's own half-made work: Overwrite then took a real edit with it, and Accept recorded the half-made ones as done. Now the set holds a note of what the run is adding (`ADDING_KEY`) until each has its record. A stop records each as it stands, marked not finished, so the next update finishes it and a change made after the stop reads as an edit. After a close, one on the note is finished too, and named as part-way through, as any variant a closed update had reached is. A build that stops leaves no set to wait.

**Each choice says all it does.** Overwrite takes the edits Prism3 does have a record of too. So a set with both kinds has a third choice, `unrecorded` in the panel and Keep with `noBaseline: 'update'` underneath: it writes the variants with no record and keeps those edits. "Overwrite all" chooses that one for such a set. Which choices a set is offered is `choicesOf`, apart from the words. Where the version changes an unrecorded variant's layers, Accept as baseline can't keep it: the row says so, and "Accept all" leaves that set out. A set whose variants were all accepted whole isn't "updated 45 in place" by the next version, which reaches none of them: the result counts them as left.
