## (2027-01-01) — One variant an update can't write no longer takes its whole set out of updates (#6418)

**What changed.** Where somebody added, renamed or deleted a layer in a variant, or edited one the update removes, the update leaves that variant as it is and names it, as before. It no longer turns the whole set's updates off for it. The rest of the set takes this update and every later one.

**Why it turned off.** It was the owner's rule of 2026-11-17 (#2956), and it also stopped a loop. A variant left whole is still behind its plan, so the run didn't record the set, and the set was due again after every update with nothing to write. The owner dropped the rule on 2027-01-01 (Q6418.1 A): only a person turns a set's updates off.

**What ends the loop now.** The set is recorded with what that variant holds back, the state #3421 made for a kept edit over a change. So it is listed for that, with its choice, and isn't due. A member left behind for any other reason still keeps its set due (#3907). What is named is that variant's own: the check lists three variants of each change, and reading those named other variants' values (found in review). The line says what ends the listing: undoing the change to its layers, since Use Prism3's leaves such a variant too.

**Files already turned off.** The mark an update wrote (`auto`) reads as on, and the next update of the set clears it. One a person wrote (`designer`) stands. With nothing left to write `auto`, the reason line under Updates off and the words for a set "Prism3 turned off" are gone.

**Not here.** The variant itself still takes nothing, under Use Prism3's too. That needs layers matched by a mark that outlives a rename, and an executor revision: the second PR of the plan on the issue.

**It has a revision though nothing is drawn differently.** The executor asks whether a right-to-left block's sets have their updates off before it moves them, and that answer changed for a set marked `auto`.
