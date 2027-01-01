## (2027-01-01) — The library changes listed before an update are the ones it makes (#7086)

**What changed.** Update file's list and its button now count the library changes of a set that waits for Theme, when Theme is in
the run. After Theme each such set is checked again, and one that would break something the list didn't name is left as it is, with
the reason, and is listed again in the Queue.

**What a diff cannot show.** Two separate omissions hid the four changes. `breakingOf` answers nothing for a blocked set, and
a set that lacks only Theme's variables is blocked until Theme runs. And the old sets a combined set takes over
were noted only where nothing blocked it, so fixing the first alone still hid `flush-icon-button-primary`. An arm in
`test-update-file.ts` held the first as built, awaiting the owner. The agent's `update-file` runs no Theme step, so it never updates such a set.

Trap: nothing known today adds a break after Theme, so the test for asking again cuts one from the list it reads.
