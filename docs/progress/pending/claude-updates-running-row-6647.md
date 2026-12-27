## (2026-12-26) — A running row in Updates breaks no word (#6647)

**What changed.** While a run adds or updates sets, the line under a row's name keeps its words whole, as the name does. When its longest word doesn't fit beside the state ("Updating · 90 of 240 variants"), as in a 380px window, the state goes under it. No word changed.

**Why / what a diff cannot show.** #6349 gave the name this rule and left the second line out. The gap shows only on a short name: "Select" fits beside the count, so the state stayed on its line and the longer words under the name broke ("messag / e"). A set with a longer name already sent its state below. The new rule needs one more class than the name's did, because the Queue's own rule for that line, further down the file, says it may break anywhere.

`test:chrome` section 6647 reads every word of every row of a run, not only the name's, and fails on one that takes two lines.
