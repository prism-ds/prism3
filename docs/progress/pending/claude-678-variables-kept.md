## (2027-01-02) — Theme keeps a variable somebody changed by hand (#678)

**What changed.** A variable's value somebody changed stays when Theme is updated, and the result names it. The Theme row in Updates offers Keep mine, chosen, and Use Prism3's, as an edited component does. Styles are still written over, and the row says so; they come next.

**Decided at the write, not before it.** Every Theme write to a variable already went through `write-differs.ts`. It now asks `hand-values.ts` in the same step: a value the record says isn't Prism3's, or that isn't the one read just before the run, stays. So a change that lands while Theme runs stays too. The stamp gets a mark no value hashes to where one was kept, so it is still listed next time. **A kept link can close a loop** (theirs leads to A, and Prism3 wants A to lead back to theirs), which Figma refuses by ending the run; that one link is left and reported.

**The list is part of the answer.** The choice goes back with a print of the list it was made over, and the host compares it after the version is saved as well. Another list, and nothing is written. A file with no record lists every place the next write would change, from the dry run of #6804, and waits. So does a place an older version left in a mode of its own, which the record never named. Use Prism3's writes only what the list showed: a changed variable Theme would remove has no line there, so it stays.

**An agent** keeps by default and is told. `replace: true` is refused once, with the names, before it writes over them. `set-override` is stricter: it goes on past a value an update has already kept, and stops for a new one, because another window's variables arrive seconds before its brand does and look the same.

**The trap.** Fixtures that imitate an older version's file were themed with today's code and kept today's records, so their edits were suddenly kept. They now drop the records first.
