## (2026-12-27) — Closing Updates keeps what the person chose (#6631, Q-UT1 A)

**What changed.** The Updates drawer no longer forgets ticks, unticks or hand-edit choices when it closes, by a press outside it or any
other way. They last until the plugin closes or another brand is loaded. That covers the Queue, the two opt-in deletes and Clean up's rows.

**What a diff cannot show.** Closing had been doing three jobs besides forgetting, and each needed its own rule once it stopped:

- **It was the only thing that ended a choice on a row that had gone.** A kept Overwrite could come back with the set months of edits
  later and write over them. The first full answer of an opening now drops a tick or a choice with no row for it. Unticks stay, since
  they write nothing. Within an opening, a row that goes and comes back is still as it was left, as #6642 has it.
- **A choice is sent only where a row shows it.** A due set whose hand edits have gone draws no select, and its old Overwrite was still
  in the ticks. It is now left out of the message.
- **It let a set added on Components arrive ticked.** A cleared list would now leave it out. The drawer watches the queue while it is
  closed: an added set is ticked, one taken out is forgotten.

"Another brand" is a load: an example, a file, a new brand, Undo load. Reset and its Undo are not, and nor is the host sending the brand
on screen again after it syncs overrides (#3394).

**A choice is for the hand edits it was made over, not for the set.** Once choices last, an Overwrite could be sent over edits made after it.
The plugin now sends a print of which hand edits a set holds (`editsPrintOf`: each differing layer and what it holds), and the drawer keeps the
print each Keep, Overwrite or Accept was made over. Any check that reads another print drops the choice, and the row says so.

- **A count wouldn't do.** One edit undone and another made leaves the same number.
- **The print is built from the check's own list of edits**, with everything the check reads at each. Worked out on its own, it missed a
  Skeleton resized by hand: the check compares that size apart from the layers (#4392), so an older Overwrite was still sent over it. A
  kind of edit the check counts later is printed with no change here. The hand-edit suite asks it of every kind in its table.
- **It is read before damage is taken off the list**, since Theme's own write can mend a damaged part, and that isn't somebody's edit. The pass
  after load reads the same list, so both print the same file alike.
- **A run needed its own guard.** A set Theme unblocks is checked again after Theme, and that check was let through whatever it read. Its choice is
  now compared there too (`choicesHeld`): the set runs on Keep, and its row in the run says the choice wasn't used. Once the update itself starts,
  #5890 already leaves what somebody edits meanwhile.
- **A choice made before the set's edits were read** is asked again once they are, since nothing says what it was made over.

After a run, as #6642: what it wrote is used up, every untick stays, and so does the tick of a row it didn't reach or that failed.

Chrome sections that closed the drawer to get a clean list now load another brand. Section 4100's "every opening starts unticked" now
expects the tick to be kept.
