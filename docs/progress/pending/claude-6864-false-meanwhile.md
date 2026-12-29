## (2026-12-29) — An update's own change to a nested part isn't read as somebody's edit (#6864)

**Seen in real Figma, JOB 195 check 5.** A full update left all of Accordion's due variants, 84 Search field variants and 4 of 6 Tabs as "it
changed while the update was running". Nobody had touched the file. They then read as edited by hand, because the run records what it
takes for an edit so that the next check finds it.

**The cause, for Accordion and Tabs.** The run reads every variant once, then compares each set with that read right before it writes it
(`changedSince`). By then it has updated the parts that set nests. Figma lists a width or height as set on a nested instance that only follows
its component (read on a real file for #3477), so the part's new size counted as an edit. Of the sets due in that run, these two nest a part
whose own width or height moved. Listing both on the medium and large parts gives the report's counts in the stand-in. Which sizes list
them in that file is not read yet: #6864 has a script.

**Two more of the same kind.** A nested variant whose options were only put in the plan's order was not among the renames the run passes on.
And Search field's label, which this update hides: Figma holds no fill on a hidden layer (JOB 195 check 4, on a text), so its place
read as changed. **That one is inferred.** Search field is the only set in that run whose update hides a layer that was showing.

**What changed.** A value the nested part's component has too, both at the check and now, is passed over. One that was the instance's own, or
is now, counts, so a value put back during the run still does. **So does a hand resize** (review of #6869): it takes the size's binding off, which
leaves no value to compare, and the first version read that as following. A listed size with no binding is the part's own where its component binds
that side, or where the part is held at another size than its component. A layer the update has just shown or hidden is compared without
`layoutSizing…`; its `layoutAlign`, `layoutGrow` and sizing modes still are, so a width set by hand still counts.

**Not fixed: the same mistake between two runs,** on a set with nothing due (#6868). A record holds hashes, not values, so it needs another answer.

**The trap for whoever re-verifies.** The stand-in passed every set, because its instances list no size and its sets don't hide a layer when a
default moves. `test-nested-meanwhile.ts` adds both.
