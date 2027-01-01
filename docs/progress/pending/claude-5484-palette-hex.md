## (2027-01-01) — Pressing a Palettes step copies its hex (#5484)

On Palettes' preview, each step of each palette ramp, and of the black and white alpha ramps, copies its hex: its label is a
button, and the square over it is pressed the same way. Each ramp says so, as the Grays ramp does.

- **Each ramp is one Tab stop,** its own color or its first step. The arrows move a step or a row, and Home and End to the ends.
- **`copyButton` reads what it copies at the press** (`data-copy`), since an edit recolors a ramp in place. It can also be told
  which part of itself to select where copying is blocked, so a step keeps its number there.
- **The opacity scale has no hex,** so nothing there is pressed.
- **Every hex reads in full at 380.** Six digits were 2px wider than their column, so all of them were cut (`f2f7…`). The
  label takes the column's whole width now, and the alpha ramps' eight digits take two lines.
