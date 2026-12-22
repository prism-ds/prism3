---
engine: minor
---
Steps draws its line and its filled markers in different roles, and both change how it looks. The line to the next
step is now a stroke on one side of its box, the top across a row and the left down a column, in
`color.border.tertiary`. It was a fill in `color.icon.secondary`. The line's contrast changes in most brands, and it
now clears 3:1 on all three page backgrounds. The marker of a current or complete step fills with
`color.foreground.brand`, with its number in `color.text.on-brand` and its check in `color.icon.on-brand`. It was the
primary interactive fill, so a brand whose action color differs from its brand color sees the marker change hue. No
token is added, renamed or removed. A component definition can now paint a box in the `line` slot, a second stroke
slot beside `border`, and a box that names both is refused.
