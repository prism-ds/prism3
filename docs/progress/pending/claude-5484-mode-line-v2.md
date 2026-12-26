## (2026-12-26) — Color and Type say which mode you're editing (#5484)

**What changed.** While the mode in view isn't its brand's Light, the settings on Surfaces & fills, Interactive, Contrast and Type open with one line ("You’re editing Dark."), what that covers, and Back to Light (Q-CT8 A). Someone who comes to Palettes from Dark is told its colors are the same in every mode. `test-chrome` also gains the arm the review of #6627 asked for: a Secondary pick on a palette other than the grays is saved and named by that palette.

**Why / what a diff cannot show.**
- The decision's text says Type is the same in every mode. It isn't (fonts, desktop sizes and weight numbers are kept per mode), so Type gets the editing line. That is open with the owner.
- **The words are DRAFT, and two of them claim too much.** "Colors you pick apply to Dark only" isn't so for gradient stops, glass colors, or the action and link palettes, which are set once. "Fonts … apply to Brand B Dark only" isn't so in an added brand, where `setModeLever` writes every mode of the brand (#5734). A mode made with Add a mode has no brand record, so there it is so. Both are asked in the PR, not changed here.
- A tier pick's palette reaches the input through one argument, `setSurfaceTier(m, tier, step, p)`. It is optional, so dropping it typechecks and saves the step on the grays.
