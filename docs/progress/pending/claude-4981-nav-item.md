## (2026-12-06) — NavItem: navigation gets its own component; Link gains a tone (#4981, #4980, #4975)

**Held to ship with #4344's contract-major batch** (owner D4). Built and reviewed now, merged when the batch lands.

### What changed

- **NavItem** (`nav-item`, new, KB brief `components/nav-item.md`). `orientation` [horizontal, vertical] ×
  `selection` [unselected, selected] (prop `current`) × `expansion` [none, collapsed, expanded] × four states, less
  horizontal × {collapsed, expanded} = 32 members. One size: the 44px floor (`size.md.min-height`), the 16px inline
  inset (`space.200`) and `type.label.md.*`, the #4975 measurement, so a plain row and an expandable row line up by
  construction. Neutral ink at rest (`interactive.neutral.text.*`), a text step at hover, no fill and no bar preview
  (Q5). The current item: a 2px bar in `interactive.primary.indicator.*` (Q1, Q2) plus the emphasis weight with
  Tab's zero-height bold reserve (Q4). Horizontal: a `foot` bar across the item (Q3, full width), inside the 16px
  bottom padding, so 14px under the label at rest and when current (confirmation 3). Vertical: a 2px start edge
  (`strokeEdges`, drawn inside) over `interactive.primary.subtle-fill.selected` (Q6). Chevron down / up for a second
  level; disclosure in code, never `role=menu`.
- **Link**: `selection`, the bar, `current` and the `currentIndicator` reach retired (D3; #4980's crowding). New
  `tone` [interactive, neutral], interactive first, so an update gives every placed member its look today. Neutral is
  `interactive.neutral.text.*` / `.icon.*`. The underline rule is unchanged by tone, so a neutral inline link is
  underlined at rest. 192 → 256 members. The quiet look is neutral + standalone (confirmation 4).
- **PageNav** is a row of horizontal Nav items, gap 0 (each item carries its 16px inset, so labels sit 32px apart;
  Q8 A drafted 24px / 16px; the owner kept 0, 2026-12-06). Its `size` axis is gone (the small member merges into
  medium); it projects a one-value `orientation` [horizontal] instead, since the engine projects no set without an
  axis (Menu.Group's one-value `type` is the precedent).
- **`page-nav-item` re-points to `nav-item`** in `COMPONENT_RENAMES` (a `def` rename, its `size` merged into medium),
  so a placed PageNav.Item becomes a horizontal Nav item in place, keeping whether it is current. Link's `selection`
  is a `merge` into `unselected`: an update swaps a placed current link onto its plain interactive twin and removes
  the 64 current members. (A `drop` refused the whole set: with the axis gone, each current member lands on its plain
  twin's name. Caught in review; the plugin arm `link selection` now runs main's real 192-member shape.)
- **`currentIndicator`** now reaches NavItem's horizontal bar, and its default is `full` (Q3 replaces Q10 B's
  Partial default). No committed brand input pins it, so the reference brand's bar moves from Partial to Full (the
  owner confirmed it, no pin, 2026-12-06). The lever is kept, not retired: Partial still draws half the item's width,
  and retiring it would have broken saved brand inputs and Studio's Page navigation block for a setting the owner did
  not ask to remove.
- `COMPONENT_CONTRACT_VERSION` 3.0.0 → 4.0.0 (MAJOR: a removed def, Link's axis and prop, PageNav's `small`).
  `CONTRACT_VERSION` does not move: every binding reuses an existing role.

### Migration (the Navigation pilot frames, #4871)

On update, every Link at `selection=selected` in the Blocks file is swapped onto its plain interactive twin, so it
reads as a plain link (no bar, regular weight) until it is replaced. Replacing them with Nav items before updating
Link keeps the frames correct throughout. Replace each with a NavItem: horizontal in the desktop header rows,
vertical in the drawer, `current` on the page's own item. Replace the drawer's Accordion headers with vertical Nav
items at `expansion=collapsed` / `expanded`, which retires the #4975 stopgap (wrapping plain rows to Accordion's
padding). PageNav.Items already placed update in place.

### Traps

- `builtSize` cannot leave one orientation hugging: it must name a width for every value of its axis. So both
  orientations hug as built, and a vertical item is stretched to its column; `justify: space-between` then carries
  the chevron to the end.
- Two gate lists in `lint-absolute-inset.ts` (`MUST_COVER`, `MUST_CLEAR_STROKE`) end with the same line: an edit
  anchored on the closing line lands in the first one. A `drawnInside` ring belongs in `MUST_DRAW_INSIDE`, not
  `MUST_CLEAR_STROKE`.
- The `#2872` executor arms (the foot pin on both legs) moved from Link to NavItem's bar, the only foot pin left.
- `apps/plugin/suites.json`: test-canvas-furniture's floor goes 751 → 742. PageNav builds one member now, so it takes
  no furniture (it joins `ONE_MEMBER`), and its per-set furniture assertions go with it. Deliberate, not a collapse.

### Owner decisions (2026-12-06, on #5004)

Approved as built: level-two indentation (no `level` axis; the host indents), a horizontal header item with a
dropdown (not built), the vertical item's built width, the 3px sole-cue form (no member: no setting drops the bold),
PageNav's one-value `orientation`, `currentIndicator` kept with Full as the default, NavItem's generation priority
(2), the vertical tint following the brand's outline interaction, and no surface axis on NavItem (the surface
question stays with #4871). PageNav's item gap stays 0 (A), and the reference brand's bar moves from Partial to Full
with no pin (A). Every new visible string is approved as written.
