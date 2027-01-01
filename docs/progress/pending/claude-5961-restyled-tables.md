## (2027-01-01) — A style guide somebody restyled isn't removed, and Clean up lists the edited ones (#5961, #7045)

**What changed.** A style guide section whose own frame or heading somebody recolored, outlined, faded, hid or aligned stays theirs after any number of updates. How a section's frames align and clip is read too. So are letter case, letter spacing and alignment on a table of the look before the sheets. With style guides on None, Clean up lists every table, and one that may be somebody's starts unticked with the word why (Q-HE7 A).

**What was left after #6459, #7028 and #6542** was measured, not read from the code: 20 kinds of edit in seven places, before an update and after one.

**The loss.** A run keeps a section's frame and heading as they are, then takes the section's print again with somebody's changes on them. The look of each is now recorded once, when Prism3 draws it (`LOOKED_KEY`), and never taken again. So an edit reads as one until it is put back. What Figma lists as changed on a heading nobody touched is in that record too, so it can't read as an edit.

**A section an earlier build drew** has no such record. The next update takes one where the print still matches, or where the layer looks as Prism3 draws it. Otherwise the layer counts as somebody's.

**An older table can't be given a record,** since Prism3 draws those no more. It never set those fields on one, so finding one is proof (`rearranged`), but for two things. It turned clipping off on each Effect styles cell, so clipping isn't read there. And a sample's letter spacing and case can come from a variable or a text style, so those count only on a text with neither. A file drawn whole by the generator of that time reads as untouched, all 49 tables.

**A new form of the print** (`4:`) reads the arrangement. One in the form before is compared in that form, so no section reads as edited or due because of it.

**Not covered:** a comment, which no plugin can read. The guide says to check for those. What a redraw does to a color or layer on a row is #6494 and #7050.

**`EXECUTOR_REVISION` 138** is its gate's ask, since `style-guide.ts` changed. It names no set, so no component reads as due.
