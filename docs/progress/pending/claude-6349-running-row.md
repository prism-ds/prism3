## (2026-12-24) — A running row in Updates keeps its set's name in whole words (#6349, part of #5484)

**What changed.** While a run adds or updates sets, a row's name and its state ("Updating · 576 of 576 variants") share a line only when the name's longest word fits beside the state. When it doesn't, as in a 380px window, the state goes under the name. No word changed.

**Why / what a diff cannot show.** Names in the drawer may break anywhere (`overflow-wrap: anywhere`), which also tells the layout that a name needs no more room than one letter, so the state took the rest. The run's rows ask for the longest word instead. Asking takes two rules, not one: the name's own `min-width: 0` hides its longest word from the row until it is put back to `auto`. The Queue's rows and the receipt are as they were: their states are one or two words.

Studio's web page doesn't grow: the panel's rules aren't in it. The message pass and the page the owner picks on #5484 may redraw the run; `test:chrome` section 6349 holds the name either way.
