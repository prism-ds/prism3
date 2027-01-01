## (2027-01-01) — Adding a brand again keeps what was set by hand on its modes (#6876)

**What changed.** A second add of a brand keeps each setting somebody changed on its modes and names it on the screen after the add.
What nobody changed still follows the new design.md.

**What a diff cannot show.** The file could not tell a person's page color from an older design.md's, so a rule without a record would
either lose the person's or never let a new design.md land. Each mode now records what its last add gave it (`customModes[].imported`), and the merge
compares three values: the design.md's, the file's and the record's. A brand made in Studio has no record, so everything the file has stays.

Non-color settings belong to the brand, and the engine refuses a brand whose modes disagree on one. They are merged once and written to every
mode, or a Dark turned on later would have made the file refuse. A kept heading size can also be one the engine refuses beside the
new design.md's sizes. `addBrand` then tries each kept setting in turn and names the ones that didn't fit.

Two #5976 arms said a page changed by hand goes back to the brand's on a second add. That was the loss this fixes, and they now say it stays.
