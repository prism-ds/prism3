## (2026-12-23) — Recording a style guide reads each table once, and planning looks each ground up once (#6119, #6126)

**What changed.** After drawing a table, Prism3 takes a print of it to tell later whether somebody edited it. That print now
works out once per grid which rows and columns are measured from a font, where it asked every cell of the grid for every cell.
The plan of all tables now looks a role's ground up in an index of the catalog, where it worked out every variable's role
again for every cell. Neither changes a drawn table, a recorded print or a plan.

**Why / what a diff cannot show.** A table of N cells was read N × N times, so the cost was invisible on a small fixture and
large on Interactive. Measured on the test stand-in over the 31 tables of the Prism3 brand's color file: 22,582,086 reads
become 1,808,046, and Interactive alone goes from 8,559,374 to 348,912. Planning that file read 398,461 variable names and now
reads 10,444. Nothing was timed in Figma, so #5189's 70 seconds is explained here and not yet confirmed.

**For whoever re-verifies.** `test-style-guide-reads.ts` holds the prints as literals recorded from the code before this change.
If a later change means to move a print, those literals move with it, and every table recorded before then reads as edited.
The index lives for one catalog, which is a run's own copy of the file, so an edit made between runs is always read.
