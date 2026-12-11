## (2026-12-10) — Updates button: History's dot at the corner in green, and the count plain again (#5251)

The owner reviewed the top bar's Updates button on #5251 and decided four items (2026-12-10). This builds three of them.
The fourth, the button's fill, stays as #4999 built it (its owner call 1, on record).

- **The count is plain text again.** The bug: #5200 gave the drawer's "Hand-edited" badge "its own class",
  `.p3-upd-badge`, but the top bar's count already used that class name. The badge's new rule (a hairline pill in
  `text-2` at `fs-11`) therefore also drew the count as a pill around " · 17", and #5247 then shrank it. The badge is now
  `.p3-upd-handbadge`. The count keeps `.p3-upd-badge` and goes back to #4999's approved " · N" in the button's own ink
  and size.
- **8px between the label and the count.** The count is its own inline box with `margin-inline-start: var(--p3-space-100)`.
  Its copy keeps the leading space (" · N", which the tests and the button's text still read). That space falls at the
  start of the box's own line, so it is not drawn, and the gap from the "s" to the "·" is the margin alone, measured
  at 8.0px.
- **History's dot moves to the button's top end corner, and turns green for a result nobody has seen.** The glyph no
  longer holds a position, so the button is the dot's box. Wide, it sits `space-025` outside the corner, as the
  options lane prototyped it for option B. At the narrow tier it keeps its old place, `space-025` inside the corner,
  where it already sat because the glyph is hidden. The `unread` fill is `--p3-ok-icon`, the token behind the rail
  tiles' unread dots (D-RED A). A failure stays red, and the running ring keeps its ink: the decision named the
  unread dot only.
- **Tests.** Four new `test-chrome` arms, each mutated to fail by name. In `4992`: the count has no border and no fill,
  with the button's ink and size (mutation: the badge back on `.p3-upd-badge`), and stands 8px from the label, measured
  from a Range over the label to the separator glyph (mutation: the margin dropped). In `4992-S4`: an `ok` result
  outside a run gives an `unread` dot painted with the resolved `--p3-ok-icon` (mutation: the green rule dropped), and
  the dot's center is within one dot of the button's top end corner and away from the glyph (mutation: the glyph's
  `position: relative` back).
- **No change note.** Only the Studio's chrome and its test change. No engine code, committed artifact or projected
  component surface moves, so no `ENGINE_VERSION` bump is owed, as with #5200 and #5245.
