## (2026-12-03) — Plugin status drawer: the result moves to the bar row, the handle snaps, a resize glyph, the Listening dot centered (#4859)

The owner's decisions on #4859 (2026-12-03), after the investigation on the issue: **option C** for the banner, **E + F**
for opening and closing, a resize icon from the chrome's set for the grip, and the Listening dot's alignment fix. On the review (#4879), the
owner's Q1 and Q2 (2026-12-03): the caret becomes a ghost icon button, and the grip the conventional diagonal-lines mark.

### Decisions log

- **Q3170.6 A is replaced by #4859 option C.** The status strip no longer becomes a verdict line that stays until the
  next action. Once Update file's run ends the strip is gone. The run's result is Activity's bar row, which already said
  it in the same words and tone, and it carries the one fact only the banner held: the run's elapsed time, m:ss, after
  its time of day. Q3170.1–5 A (the read after open, the run, Stop, "Still working on") are unchanged.
- **#2176's AD1 is amended by E + F.** The handle is drawn open or closed (focusable and in the tree only while open).
  A drag follows the pointer from the closed drawer to the tallest. Let go, it snaps to the nearest of closed, today's
  open height and the tallest, and snapped closed, it closes. A flick goes on to the next height its way. A tap on the
  handle toggles the drawer. The tallest is unchanged: flush under the preview header, as approved. The keyboard steps
  (24 px, Home and End) are unchanged.

### What changed

- `state/status-strip.ts`: `stripView` has no `verdict` input or kind. `stripVerdict` still words the run's result, for
  the run's Activity row and the bar row, and for the agent link's `activity`. `main.ts` drops `stripLine` and
  `clearStripLine` (its five call sites), and lends `took` (m:ss, from the strip's own clock) with the run's reading.
- `shell/activity.ts`: the bar row draws `took` after the time, "took" read to assistive technology only. The strip is
  mounted under the bar row (`frame.ts`), so nothing sits above the toggle, and a closed drawer is its bar row alone.
- The handle: the range is measured once per drag (`startDrag`), and each move writes `--p3-activity-h` directly. The
  old drag called `range()` on every move, which flipped `data-sized` and forced two layouts per move (24 moves: 51
  flips before, 3 now). `snapOf` is pure. The page and home layouts' drawer is `position: relative` (was `static`), so
  it is still the handle's containing block. Before, the open drawer's handle on Docs was drawn at the frame's top,
  under the top bar.
- The caret: `chevron-down`, turned a half turn while closed (`chrome.css`), so it points up when closed. Since the
  owner's Q1 on #4879 it is drawn as a ghost icon button (`.p3-drawer-caret`, the hit-min square): its own hover (the
  ghost's edge, `--p3-edge-bar`) and press (`--p3-field-edge-hover`). The row stays the one toggle and draws no hover
  (as #4889 B). The caret is a `span` inside the row's button, `aria-hidden`, never focusable, so the keyboard has one
  tab stop: a button inside a button is not allowed, and a second focusable would repeat the row.
- The resize grip (#144): `p3-resize-grip` in `chrome.css`, in `--p3-icon-2`, the 16 × 16 target it had. The legacy
  `.resize-grip` rules leave `styles.css` (accepted in `live-css.json`). Since the owner's Q2 on #4879 it draws the
  conventional diagonal-lines grip (`gripGlyph()` in `dom.ts`, two lines on the 24 grid at the 1.5 stroke). Tabler has no
  such icon, so it is the one chrome glyph that is not Tabler's; `arrows-diagonal-2` is re-vendored out of the set.
  At 380 the narrow bar row ends the grip's width plus space-050 short of the corner, so the caret clears the grip by
  4 px (it overlapped it by 4 × 8 px).
- The Listening dot: `.p3-drawer-link` and `.p3-drawer-linkline` are `inline-flex` and centered. The ellipsis is on the
  word's span, and both `vertical-align`s are gone. Measured on main: the dot sat 1.72 px below the glyph's center.
  Now: 0 px.
- The public guides (Update file, Build components, Style guides, Apply a theme) say the result is on the Activity row
  at the foot of the panel. Update file's says the Activity row is *above* the strip (#4879 review).

### Tests (docs/34: hand-typed expectations)

- `test:chrome` §3170: after a run the strip is hidden, and the bar row reads "2 sets updated", "Stopped after Button"
  or "Theme applied" with an m:ss. While a run is out the strip sits under the bar row, and after one the closed drawer
  is its bar row alone. §3308's failed-queue arm reads the bar row. §32 is rewritten for the snaps, the flick, the
  close, a tap, the caret and the once-per-drag measure. §31 gains the ≤ 0.5 px center check, for the bar row and the
  open drawer's line. A new §4859 covers the grip (corner, glyph, stroke, the emission's `color.icon.secondary`, 3:1,
  no `::after`, none on the web) and the handle on the page layout. #4879 adds: the grip's two typed lines (and the
  glyph arm's one exception), the grip clearing the caret at 380 (boxes 4 px apart, typed corner), and the caret
  button's rest, hover, press, the row's lack of hover, and one tab stop, at 1280 and 380, light and dark.
- Mutations, each failing by name: `took: null` (§3170 #4859 ×9). The strip back above the bar row (§3170 "under the
  drawer's bar row"). `range()` on every move (§32 "measured once per drag", 51 flips). No snap (§32 "snaps to it").
  The caret's turn on the open drawer (§32 "points up while closed"). The grip without its glyph (§4859 "draws the
  conventional two diagonal lines"). Its ink as `--p3-text` (§4859 "color.icon.secondary"). The page layout's drawer back to
  `static` (§4859 handle). Today's dot CSS (§31 #4859 ×36, 1.72 px apart).

### Left open

- Every new or changed visible string is a DRAFT for the owner (listed on the PR). The glyph pick is a DRAFT.
- The snap lands with no animation; a height transition would move under the tests' measurements and is a design call.
