## (2026-12-24) — Apply Theme writes an added brand's cut as its font spells it (#5974)

**What changed.** In a file with two brands, a cut an added brand moves is written in that brand's font's own spelling: `SemiBold` for DM Sans, where Apply Theme wrote the engine's `Semi Bold`. The agent paste already did.

**Why / what a diff cannot show.** Apply Theme resolved the spelling in the font plan alone, and a brand's cuts are in the brand plan. The issue's fix, a second call on the brand plan, works in a Latin file and misses in one with Arabic: there a text style binds the `script` variable, and the pairing back to the `core` cut is read off the font plan. So both plans go through one call. The text style stage was correcting the value in the middle of the run, and `bindBrandTwins` wrote the wrong one back at the end, which is why a second apply changed nothing. The test reads every write, since a run can stop between the two writers. Not tried in a live Figma file.
