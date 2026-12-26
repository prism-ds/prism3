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
| The box over the whole list | Every row in, or every row out, later ones too. Unticking the last row by hand clears it as well |
| A set held for Theme | Keeps its tick, and joins when Theme does |
| A run that ends or is stopped | What it wrote is used up. Every untick stays, and so does the tick of a row it didn't reach |
| Another brand counted while the drawer is open | Kept |
| The drawer folded to the rail and expanded | Kept |
| The drawer closed and opened again | Starts from the defaults, as before |

**For whoever re-verifies.** Section 4992-S2 expected a due Theme, unticked by hand, to tick itself again after the run. That was
this fault in another place, so the arm now expects one read, not two. Sections `ia2` and 10 relied on the same
thing after a run that ended with the drawer folded: `ia2` now holds that Theme stays out, and section 10 asks for the tick it needs. The second read still happens when nobody pressed Theme,
and section 6631 holds it. A set the check found that no update had recorded used to leave the list when it was unticked; it now
stays, unticked, as every other row does.

**With the right-to-left rows (#6604).** Both changed the same lines. A set that waits for Theme is out of the update and out of the
count, and its tick is kept under it: left alone it joins with Theme, unticked by hand it stays out. Three faults showed only
with the two together, and section 6631-rtl holds each:

- Unticking Theme where a ticked set waits for it left no row in, which read as clearing the list, so the set never came back.
- A set a check found stayed ticked, and listed, once its updates were off or it was off the file's list.
- A set taken off the brand's list while the drawer was open kept its row until the file was read again.
