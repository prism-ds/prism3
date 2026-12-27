## (2026-12-24) — Style guides leave out the hidden brand layer (#5904)

**What was wrong.** A file with an added brand holds a `brand` collection, hidden from publishing, that only carries each brand's values to the real tokens. Style guides drew it, first in the run: on Prism3's example with its second brand, 6 of 56 tables and more than half the cells. It now draws the 50 tables a file with one brand draws.

**The issue's rule would have dropped more.** It said to skip any collection whose variables are all hidden. All of `core` is hidden too, and it holds the palettes, raw sizes and raw fonts. So the rule is the brand layer's name and that everything in it is hidden. A `brand` collection a designer published still draws.

**Why it stays in the catalog.** The drawn tokens alias it, so values are read through it. A table's collection must also be in the file before a run removes that table, so an unedited table already drawn from the layer goes with the next full run. An edited one stays.

**Not changed.** The chip beside a value still names what the token aliases, which in such a file is the brand layer's own variable and not a palette step.
