## (2026-12-24) — A row of style guide tables that a run starts no longer pushes the next one twice (#2327)

**What changed.** When a run draws a few tables, each row of loose tables that grew pushes the rows below it. A row the run started counted its whole height as growth, though the row under it had already been placed below that height. It now pushes nothing. The sum is a function of its own, `rowGrowth`.

**Nothing reaches this today.** Every guide has been drawn in a group since #2801, except Animation styles, which is one table and so one row. The owner chose to take the fault out anyway rather than leave it for the next kind with no group. So the test holds the sum, on the numbers the issue was filed with, and not a drawn page: no file can be made that shows it.
