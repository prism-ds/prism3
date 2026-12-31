## (2026-12-31) — Updates leaves sets with updates off out of Usage panels, and a stopped update says what its count is of (#6661, #6596)

**What changed.** `panelSetsOf` leaves out a set whose updates are off, so the panel, the button's count and an agent's `update-file` do too. A stopped update's headline reads "N of M sets with changes updated" when M is fewer than the sets the run was given (DRAFT words).

**Why / what a diff cannot show.**
- **#6661:** the plugin left such a set alone, so its panel was never drawn and it was listed again after every run.
- **#6596's two numbers count different things, so neither moved.** The check and the Queue count every set the run is given; the result counts those it has something to write. Counting the others as updated would be false. The words are the owner's.
- **Unchanged:** the running counts ("8 of 62") carry no words.
