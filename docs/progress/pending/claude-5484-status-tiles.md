## (2026-12-31) — Status colors on Palettes are four tiles (#5484)

The four status colors were four selects behind Show advanced. They are now four tiles on the page,
each with its color, its name and what it is set to. Pressing one shows that color's choices under the
grid; pressing it again closes them.

- **The choices are the select the page already had**, not new controls, so what each color can be set
  to, its note and its write path are unchanged. The drawing shows radio options there; that is a
  question on the PR.
- **The choices wrapper is a `.p3-advbody`**, so its motion is the fold's own (#3150) and Q3150.1's
  list of what moves gains nothing.
- **A tile only shows and hides**, so it is listed with the folds in the read-only guard (`STAYS_LIVE`). Palettes is
  never read-only today, so the entry does nothing yet.
- **The swatch is the role's color in Light**, so a custom color shows what the theme made of it; the line under it
  keeps the hex typed. Under forced colors the open tile's edge is twice as wide.
- **Search** hides the tiles and shows the matching choices, open or not.
- **The open tile's edge is ink**, not blue: blue marks a picked value.
- `filter()` alone decides which choices show, on every render and every search change. A second
  `hidden` write in the tile builder did nothing and was removed after a mutation of it passed.
