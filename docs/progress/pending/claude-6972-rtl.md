## (2027-01-01) — Right-to-left sets keep their place in three rare cases, and a size Figma didn't keep isn't called a binding (#6972, #6822)

**What changed.** A copy of the component no longer pulls a new right-to-left set out to it; a header stays over a set that
didn't move; a set that only grew wider moves left, not under a column. A `nestFill` width Figma drops is counted as a layer
size. **Why / what a diff cannot show.** A copy is told from the built component by its record, which names the original's
ids, and it also has to be left out of the same-row rule. Why real Figma reads FIXED on a hidden `description` is not known:
the shim keeps the fill, so that half of #6972 stays open.
