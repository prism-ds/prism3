## (2026-12-26) — Updates keeps a person's ticks through every re-check (#6631)

**What changed.** In the Queue, a row a person ticked or unticked stays that way however the file is read again. Clearing the
list keeps every row out, one that arrives later included. Before, each new reading put every set due back in, so updating 2 of
70 sets meant unticking the rest by hand.

**The cause.** `queueBody` answered a re-check with `update: new Set(dueSetsOf(…))`: the ticks were the reading's, and nothing
held what the person had done. A change to Theme, a set's updates turned off or on, and an agent's write all start that
re-check, and clearing the list starts one too while Theme is ticked, so the clear undid itself. The first check looked at fault
because it was often still running.

**How it's held.** `Picks` (`state/update-file.ts`) is the person's side alone: each row they pressed, and whether they cleared the
list. Each reading draws its defaults under it, so no path that reads the file has to remember to carry ticks over. It replaces
three partial memories: `heldAdd`, `seen` and `guidesOwn`.

| What happens | The ticks |
|---|---|
| A row new since the last check | Ticked, or unticked once the list has been cleared |
| A row that goes and comes back, its updates turned off and on included | As it was left |
| The box over the whole list | Every row in, or every row out, later ones too. Unticking the last row by hand clears it as well, a set that waits for Theme aside: that one keeps its tick |
| An Overwrite or Accept choice on a set taken out | Doesn't put the set back in |
| A set held for Theme | Keeps its tick, and joins when Theme does |
| A run that ends or is stopped | What it wrote is used up. Every untick stays, and so does the tick of a row it didn't reach |
| Another brand counted while the drawer is open | Kept |
| The drawer folded to the rail, then opened | Kept, however long after. The two opt-in deletes, old icons and turned-off sizes, start unticked again |
| The drawer closed, during a run too, then opened | Starts from the defaults, as before |

**For whoever re-verifies.** Section 4992-S2 expected a due Theme, unticked by hand, to tick itself again after the run. That was
this fault in another place, so the arm now expects one read, not two. The second read still happens when nobody pressed Theme,
and section 6631 holds it. A set the check found that no update had recorded used to leave the list when it was unticked; it now
stays, unticked, as every other row does.

**With the right-to-left rows (#6604).** Both changed the same lines. A set that waits for Theme is out of the update and out of the
count, and its tick is kept under it: left alone it joins with Theme, unticked by hand it stays out. Three faults showed only
with the two together, and section 6631-rtl holds each:

- Unticking Theme where a ticked set waits for it left no row in, which read as clearing the list, so the set never came back.
- A set a check found stayed ticked, and listed, once its updates were off or it was off the file's list.
- A set taken off the brand's list while the drawer was open kept its row until the file was read again.

**A hand-edit choice is a tick too (review).** A set whose hand edits an earlier update kept has two readings. With Theme in it's
due, with a checkbox. With Theme out it's a Kept edits row, where Overwrite or Accept is what puts it in. The choice was held apart
from the tick, so a set unticked, or cleared with the list, came back in once Theme went out, and its hand edits were written
over. `ticksWith` now drops the choice of a set the person took out wherever the choice alone would put it in. Dropping it as the
row is unticked wasn't enough: the unticked row still has its select, so choosing after unticking wrote the set too. On a Kept
edits row the choice is now recorded as the row's own tick, or untick for Keep. Section 6631-hand holds it, with a host that
answers by brand; the one in 6631 gave the same answer whichever brand it was asked about.

**Usage panels brought a set back too (third review).** The update has no way to draw a panel alone: a set sent for its panel is
updated whole. A set the check found has a row of its own, but it was also still on Usage panels' list, so unticking the row sent it
all the same, with its Overwrite choice. It now leaves that list while it's unticked. The review's version took every found set off
the list, ticked ones too. That stopped a file with no usage panel template from building the template first, so a ticked set would
have been updated with no panel. Section 6631-sent holds both, and drives every other way a set reaches the run, with what's sent
typed for each. Two more came out of it:

- A hand-edit choice is sent only with a set whose own row shows it. A set due with Theme in, set to Overwrite, can have no row once
  Theme goes out. Usage panels then sent it with that Overwrite.
- A queued set left unticked is still built when a ticked one nests it, which it can't be built without. The ticked row now names it
  in its "+ " line. It used to leave it out because the set had a row.

**With no brand chosen (#6646).** Both changes hold in the one line they shared: an opening reads the file only when there is a brand,
and reads it by the person's own Theme tick. Together they had one more fault. Before Figma says whether the file has a brand, the
placeholder can be edited, and the Queue then lists its rows. If the answer is that there's none, the ticks made over the placeholder
were still held, and went to the next brand to arrive, with the drawer open or folded. With no brand chosen, nothing is held now: not a
tick, a hand-edit choice, a set the check found, or either removal. Section 6631-brand drives the five ways a brand can come.

**A set built unnamed (fourth review).** An unticked queued set could still be built with nothing on the panel saying so. The plugin builds a
set with everything it nests, and three "Also adds" lines named only the usage panel template's own four sets, not the Icon and Focus
ring those nest. They now name both, queued or not (`templateAlsoOf`). And with Usage panels unticked, a ticked set the check found still had
the template built for it: the row that would have said so was held. Unticking Usage panels now stops it. The found set is updated with no
panel, and its row no longer promises a sheet. Looking for the rest turned up one more: a private part (Slider thumb) that is queued has
a row, and unticked it was built without being named. It is named now. One with no row still isn't (the owner's decision on #3306).

**The check that holds it.** Section 6631-any draws random files and presses from a fixed seed, and asks of every set a run writes: is its row
ticked, or is it named? What a run writes comes from `apps/plugin/run-builds.ts`, over the messages the panel posted, with the plugin's own
`missingDependencies` and `DOC_BLOCK_DEFS`. The order around those two sits in `main.ts`, which can't be imported, so it's restated there, and
`test-update-doc-block.ts` and `test-docs-choices.ts` hold it to what the real `main.ts` built. A first version with 19 sets in every file never met the
second fault in 117 runs: the list almost never came down to one ticked row. Files of a few sets, a third of them opened by
unticking all that's queued, meet it in 110. Floors on each
line that names a set stop the driver from passing by no longer reaching one.
