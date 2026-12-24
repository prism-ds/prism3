## Paint rules

### paint-apart-from-structure

- **Must:** put structure and geometry in `anatomy`, one tree for every variant, and paint in `tokens`, reached through the key templates `paintKeys` declares.
- **Mistake:** a second part tree per variant to change a color, or a raw token ref in `anatomy`. Anatomy names a binding key in `tokens`.
- **Settled by:** #758

### size-is-size-space-is-space

- **Must:** bind a height to the shared `size.<rung>.height`, so a medium button, field and tag line up, and every padding and gap to a `space.*` step your spec states per size at comfortable density (`'size.medium.padding-x': 'space.200'`). List the padding and gap keys in `densitySpacing` (`'size.{size}.padding-x'`).
- **Mistake:** a per-component spacing token, or a spacing left out of `densitySpacing` that should follow density.
- **Settled by:** docs/28 §5.4

Density moves each listed step one position along the space scale before projection
(`applySpacingDensity`: down at compact, up at spacious, clamped at the ends). Leave a spacing
off the list when it must not move: a 0 inset, a stack gap the spec fixes. When the cell after
a gap carries a fixed inset of its own, the eye reads the gap plus the inset: state that visible
distance as the density-following gap, and name the three keys in `visibleGaps` so the layer gap
is derived as visible minus inset, never below 0 (the dismissible Tag's label row). Two orderings
hold at every density, and `packages/engine/test.ts` asserts them per def as literal rules, so add
yours there: a gap is tighter than the padding beside it (#325), and an icon-side inset sits between
them (#326: gap < icon-side padding < label-side padding).

### border-binds-a-border-role

- **Must:** bind an edge to a border role: `border.*`, `interactive.<intent>.border.*`, `field.border.*`, or `color.disabled.border`. Every disabled edge binds `color.disabled.border`; a field-specific disabled border is fine only where the token tier already has one.
- **Mistake:** a border never binds an icon or text role, so don't reach for `color.disabled.icon` to make a disabled outline darker. A disabled control is outside SC 1.4.11, and how strong its edge reads is the token tier's to decide, not your component's.
- **Settled by:** Q346 on #2706

`packages/engine/lint-paint.ts` arm 5 refuses a stroke bound to a variable the emitted color collection does not
scope for strokes.

### status-border

- **Must:** swap a validated field's border for every non-default status: `border.danger` at `error`, `border.warning` at `warning`, `border.success` at `success`.
- **Mistake:** showing warning or success in the message alone, or a paint grammar where the interaction state wins over the status.
- **Settled by:** #1517

The status-led paint key leads the grammar (`{status}.{slot}.{state}` before `{slot}.{state}`), so the status
boundary wins over the interactive-state progression and persists at rest, hover and focus.

### glyph-ink-is-an-icon-role

- **Must:** paint a `vector` or an icon `slot` from an `icon.*` role (`color.icon.primary`, or the interactive `icon.*` twin the engine mints beside `text.*`). Glyph ink binds an icon role, never a text role, even where the two resolve to the same value.
- **Mistake:** giving the glyph its label's `text.*` role because the color matches. The label is text; the glyph says it is a glyph. A value-identical rebinding is a semantic correction, not a color change.
- **Settled by:** #1471

### selected-in-place

- **Must:** show the selected state of a control toggled in place (Tag's select type; a selectable card or a list option later) as a subtle tint plus a 2px outline, at a constant label weight, so neither moves its box.
- **Mistake:** bold on select, which changes the label's width; the primary ink on the tint, which misses 4.5:1 (lowest 2.70:1); or the tint as the only cue.
- **Settled by:** #1743

Bind the tint to `color.interactive.primary.subtle-fill.selected` in the `overlay` paint slot: the primary fill at an
opacity step, emitted by every brand whose `outlineInteraction` is not `none`. It is brand-dependent in the token
contract. On a `none` brand `applyOutlineInteraction` drops the binding, and the selected state is the outline and the
check alone. Bind the outline to `color.interactive.primary.indicator.*`, the selection mark, at `border-width.thick`
(2px), through a `{selection}`-keyed `strokeWidth`, so the unselected member keeps `border-width.hairline`; both
executors draw the stroke inside the box, so the thicker outline adds no width. Keep the label's type binding and its
unselected neutral ink the same at both selection values. At hover and pressed the tint holds and the outline steps to
`interactive.primary.indicator.hover` / `.pressed`.

Add a check mark only where the component's brief calls for one. A check mark present only while selected is a flow cell
of its own, so the selected member is one glyph and one gap wider than the unselected one, and a row of them reflows on
toggle unless the component reserves that width (Tag does not, by owner decision). See
`packages/engine/components/tag.ts`.

### selection-mark-is-an-indicator

- **Must:** bind a selection mark on the page to `color.interactive.<c>.indicator.*`. It is a shape, and the indicator matches the label's color, overrides included.
- **Mistake:** a mark on a text role or on the outline edge. A selection mark is never a text role and never the outline edge (`border.*`), which a brand can quiet; and no shape binds `interactive.<c>.text.*`, even where the values match.
- **Settled by:** Q1 on #3346; Q-CC12 on #3554; Q-CC13 on #3554; Q1 on #4981

That covers the selected outline above, a selected tab's bar, a checked radio's ring, a switch's off thumb, a slider's
disc and its selected bar, Pagination.Item's current-page underline, and NavItem's current-page bar and vertical start
edge. A mark that sits on a fill takes the fill's side instead: a switch's on thumb, on the filled track, binds
`interactive.<c>.on-selected-fill`, and a checked radio's dot is fill-colored (`interactive.<c>.fill.selected`).

### bold-label-for-peers-in-a-row

- **Must:** keep the selected label's weight constant, except for a choice between peers in a row: Tab, the Segmented control's segment, Pagination.Item's current page and NavItem's current page. There the selected label takes the emphasis weight, and an invisible copy of the label in that weight holds the label box at its bold width in both states.
- **Mistake:** a bold current label with no reserve, so selecting one moves its neighbors.
- **Settled by:** Q-CC14 on #3554; Q4 on #4981

The copy is a second text part the label's text property drives through `also`, so it always spells the label. Tag and
other in-place toggles keep the constant weight.

### current-page-is-not-filled

- **Must:** mark Pagination's current page with a border or an underline.
- **Mistake:** the primary selected fill. The current page is a "you are here" mark, not a selection, and at full contrast it competes with a primary button.
- **Settled by:** Q381 on #2665

### caret-role

- **Must:** bind the text cursor to its own role. The text cursor (caret) is a shape: it binds `color.field.caret` (#5564), a fill role that holds the same value as `color.text.primary`, the field's value ink, matching CSS `caret-color: currentColor`.
- **Mistake:** `color.text.primary` on the caret's box, a text role on a shape.
- **Settled by:** D3 on #5564

### counter-follows-control-shape

- **Declined:** Counter joining the fields and buttons that Control shape reaches.
- **Mistake:** giving Counter `levers.controlShape`. Its outline keeps `radius.md` under every shape, and `lint-control-shape-reach` lists it in `NOT_CLAIMED` with this decision.
- **Settled by:** Q-CS4 on #3765
