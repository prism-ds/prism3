## (2026-12-26) — Color and Type say which mode you're editing (#5484)

**What changed.** While the mode in view isn't its brand's Light, the settings on Surfaces & fills, Interactive, Contrast and Type open with one line ("You’re editing Dark."), what that covers, and Back to Light (Q-CT8 A). Someone who comes to Palettes from Dark is told its colors are the same in every mode. `test-chrome` also gains the arm the review of #6627 asked for: a Secondary pick on a palette other than the grays is saved and named by that palette.

**Why / what a diff cannot show.**
- The decision's text says Type is the same in every mode. It isn't (fonts, desktop sizes and weight numbers are kept per mode), so Type gets the editing line. That is open with the owner.
- **The words are DRAFT.** The first ones claimed too much in two places, and the owner chose new ones (Q1 A, Q2 A, Q4 A): the color pages say "Most color picks" and name what is set for every mode; Type in an added brand names the brand, because `setModeLever` writes every mode of it (#5734). A mode made with Add a mode has no brand record in the input, so its Type line names the mode, though the resolved theme treats it as a brand of its own (#5642). The line reads the input, which is what the writes read.
- `5484-scope` changes each kind of setting on the four pages in Dark, in Brand B Dark and in a mode added from Dark, and reads the saved brand for which modes it was saved under. It does not read the sentence. It showed one setting the new color sentence gets wrong: the four link color picks are saved for one mode only. That, and what the output does beyond what is saved, are questions on the PR.
- A mode added from Light is its own brand's Light to `lightOf`, so it shows no line.
- A tier pick's palette reaches the input through one argument, `setSurfaceTier(m, tier, step, p)`. It is optional, so dropping it typechecks and saves the step on the grays.
