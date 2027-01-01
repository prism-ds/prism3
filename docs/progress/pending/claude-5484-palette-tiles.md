## (2027-01-01) — The Inverse fill's palette and the Main button's palette are picture tiles (#5484)

Q-CT1 A. The two selects on Color become a choice with a tile per palette, as the other picture choices are.
Each tile draws what choosing it gives: the button the action palette would fill, and the band the inverse
fill would take. Both are read by resolving the brand with that one choice changed, not by guessing a ramp
step, and kept while the brand is the same.

- **Drawn where it is set.** The button is drawn from the Light of the brand in view. The inverse fill is set
  per mode, so its tiles are drawn in the mode being edited.
- **More than three tiles stack, one to a row**, as every choice that doesn't fit one row does (3553-q2), with
  a shorter picture. They start stacked: left to the resize observer, the column grew after the panel's scroll
  had been put back and the page came back lower than it was left. A grid was tried and refused by 3553-q2 and
  #3911.
- **Held** by `5484-tiles`: each tile's color is read, the choice made, and the row's own swatch compared.
- **Labels are the selects' own**, so the inverse fill's palettes still read in lower case but for Neutral.
- **Pictures:** `docs/superpowers/notes/5484-palette-tiles/`.
- **Size:** Studio's script grows 431 B gzip and the chrome CSS 194 B. Both were already over their warning sizes.
- **After review:** the checked inverse tile is the band the brand has, whatever step was picked. A tile for a
  choice not made keeps its colors and is worked out again after the page has painted, one resolve a task, only
  when something other than that choice changed. Resolving inside the edit made a choice on these pages 2 to 4
  times slower. Measured after: click to painted frame within 7 ms of `main`, with 5 and 11 palettes. Home and
  End now work on every choice, as the selects had them.
