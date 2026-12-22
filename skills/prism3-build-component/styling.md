## 1. The structure / paint split (the load-bearing decision)

A def carries two layers that say different things, and folding them together is the
combinatorial trap the split exists to avoid:

- **`anatomy`** — structure and geometry: the part tree, the layout model, padding, gap,
  height, radius, sizes. One tree, invariant across every variant.
- **`tokens`** — paint: fill, border, ink, overlay, keyed per variant coordinate.

Paint is variant-dependent in a way structure is not — a button's box is one row with one
gap while its fill changes across nine intent×appearance coordinates. Anatomy references
**binding keys** in `tokens`, never raw token refs, so a `{size}` in a key expands over the
size axis and one indirection keeps the def brand-invariant.

**Spacing: size is for size, space is for space** (`docs/28` §5.4). Bind a height to the shared
`size.<rung>.height`, so a medium button, field and tag line up. Bind every padding and gap to a
`space.*` step your spec states per size at COMFORTABLE density (`'size.medium.padding-x':
'space.200'`), and list those keys in `densitySpacing` (`'size.{size}.padding-x'`). Density then
moves each listed step one position along the space scale before projection
(`applySpacingDensity`: down at compact, up at spacious, clamped at the ends). Leave a spacing
off the list when it must not move: a 0 inset, a stack gap the spec fixes. When the cell after
a gap carries a fixed inset of its own, the eye reads the gap plus the inset: state that visible
distance as the density-following gap, and name the three keys in `visibleGaps` so the layer gap
is derived as visible minus inset, never below 0 (the dismissible Tag's label row). Never mint a
per-component spacing token. Two orderings hold at every density, and `packages/engine/test.ts` asserts them per
def as literal rules, so add yours there: a gap is tighter than the padding beside it (#325),
and an icon-side inset sits between them (#326: gap < icon-side padding < label-side padding).

**Control heights are floors, and the reader's own settings must hold (#1758).** Each bullet says which part is WCAG
and which is Prism3's stricter rule (owner decisions A1 and E1). Components don't ship as code yet (#3408), so check
the def now, and the rendered component once there is one.

- **Height.** WCAG asks that no text is lost at 200% (1.4.4) or with the reader's text spacing (1.4.12); it names no
  technique. Prism3's rule is stricter: in code, a box that holds text takes its height rung as `min-block-size`, never
  `height`, and `codeOnly` says so. In the anatomy, prefer `minHeight` on a hugging box, as Select does; Figma may draw
  a fixed height. Check: for each part that binds a height and holds text, `codeOnly` states the floor.
- **Text spacing.** WCAG 1.4.12: no content or functionality is lost when the reader sets line height to at least 1.5,
  paragraph spacing to at least 2, letter spacing to at least 0.12 and word spacing to at least 0.16 times the font
  size. Text that clips or overlaps is lost content. Check: no box around text depends on a fixed height or a line
  count. Rendered: apply all four values at once and look for lost text.
- **Reflow.** WCAG 1.4.10: at 320 CSS px wide, vertically scrolling content needs no scrolling in two dimensions, except
  a part that needs a two-dimensional layout, such as a data table. Prism3 adds that a row built to stay on one line
  states its fallback, and that the fallback also engages at 200% text (owner decision C2). Check: `codeOnly` states
  both. Rendered: view it at 320px, then with text at 200%.

**A fixed label weight: `typeWeight`.** When a def binds `type.<group>.*` refs at one weight with no axis to
carry it, set `typeWeight: { group, intent }` (`intent` is `regular` or `bold`). The materializer repoints each such
ref to the weight the brand ships for that intent, so the binding holds on a brand whose weights differ (Code input,
Badge). `keys` narrows it to named token keys when the def binds one group at two weights (Badge). A weight that
varies by variant is `weightIntent` instead, and one group can't take both.

**A provider's own paint: `literal`.** Everywhere else a def binds token names, never values. A third-party
button whose colors, font and wording the provider fixes (`wallet-button`) carries them as values instead, in one
`literal` record keyed per projected coordinate, and each part that uses it opts in with its own `literal`. Every
projected member must resolve an entry, and a def that carries one is listed by name in `packages/engine/test.ts`,
so the record never spreads by accident.

Spell a binding key the way the nearest sibling spells the same job (`size.{size}.padding-x`, not a
new abbreviation). The corpus has a few jobs under two spellings (`pad-x` and `padding-x`, `height` and
`min-height`); do not add a third.

## 5. Idioms the corpus reaches for

- **Standalone extent → `container.narrow`.** A part with no cell of its own — a focus ring,
  a veil, an image frame — still needs a buildable size when nobody nests it. Bind
  a nominal side to a semantic role (`container.narrow` is 720px in veil and image;
  focus-ring uses `size.md.height`) and treat it as a placeholder a host overwrites with its
  own bounds. It is nominal, not a chosen rung — a raw primitive would fail the floor gate.
- **Status border.** A validated field swaps its border for every non-default status —
  `border.danger` at `error`, `border.warning` at `warning`, `border.success` at `success`
  (text-field and select, owner-directed in #1517). The status-led paint key leads the grammar
  (`{status}.{slot}.{state}` before `{slot}.{state}`), so the status boundary wins over the
  interactive-state progression and persists at rest, hover and focus.
- **Error is a `status` axis, never a state.** Every control that can be invalid takes the
  fields' `status` axis and the fields' `validation` prop (owner Q354, #2751). A choice control
  carries the first two values, `[default, error]`, because it has no warning or success look;
  `status` is orthogonal to the interaction states, so an errored box still hovers and focuses.
  The error look is a danger border on the box, track or ring, bound per selection and per
  non-disabled state under a status template one segment longer than the selection template
  (`{status}.{selection}.{slot}.{state}`), so the two grammars cannot read each other's keys.
  Who sets it depends on whether the choice stands alone:
  - **A standalone choice sets its own.** A lone Checkbox.Row (a consent line) or a Switch.Row
    takes `status` itself; the host shows the message.
  - **A set's group sets it, and passes it down.** Checkbox.Group and Radio.Group carry
    `status`, `follow` it into every row (each row into its control), and nest a FieldMessage
    under the options, present only at `error`. A radio is never invalid alone, so Radio.Row and
    Radio.Control carry the axis only to receive the group's value; their docs say so. That is the
    one stated reason a family differs, and a new def that departs from this rule states its own
    reason in the PR.
  A row or group paints nothing by `status` itself: it follows the axis to the part that draws it.
  Moving an existing `error` state onto the axis is a `move` entry in `COMPONENT_RENAMES`, so an
  update renames the error member in place and a placed error instance keeps showing it.
- **A border never binds an icon or text role** (owner decision Q346). An edge binds a border
  role: `border.*`, `interactive.<intent>.border.*`, `field.border.*`, or `color.disabled.border`.
  Every disabled edge binds `color.disabled.border`; a field-specific disabled border is fine only
  where the token tier already has one. Do not reach for `color.disabled.icon` to make a disabled
  outline darker: a disabled control is outside SC 1.4.11, and how strong its edge reads is the
  token tier's to decide, not your component's. `packages/engine/lint-paint.ts` arm 5 refuses a
  stroke bound to a variable the emitted color collection does not scope for strokes.
- **Paint-key grammar.** A paint key is templated over the def's own axes with the `{axis}.{axis}`
  syntax — veil's `paintKeys: ['{value}.{intensity}']` fills the full 2×3 grid, each coordinate
  binding the matching semantic role. A `text` part names one ink slot in `paintSlot`; a `box`
  names its slots in precedence order in `paintSlots` (a box that names none paints nothing and
  is structure). Order is precedence: `['overlay', 'fill']` reads "the overlay if it resolves,
  otherwise the fill."
- **Hit target → the 44px floor, with named exceptions.** An interactive control's hit target
  at its default size clears 44px on comfortable and spacious densities. A field control binds
  `size.md.min-height` (#1437), the emitted `max(size.md.height, 44)`, because the plain
  `size.md.height` rung is 36 on a compact brand; a labeled row binds its own `min-height` rung.
  `lint-hit-target` measures each control's default size. Its exceptions are compact density, the
  small size of the defs in its `SMALL_SIZE` list, the flush text buttons in `FLUSH_MEMBERS`, whose
  44×44 (24×24 at small) target is extended in code and must be stated in the def's `codeOnly`, and
  the flush icon buttons in `CODE_SIDE_TARGETS`, whose target is extended in code to 44×44 at every
  size and must be stated in both `codeOnly` and the shipped `docs` `implementation` list. A def that is not a
  control of its own is listed in `EXCLUDED` in `packages/engine/lint-hit-target.ts` with a
  reason, and a part inside a control that is a target of its own (Tag's ×) in `INNER_TARGETS`.
  So in shipped prose, SC 2.5.5 is stated as intent, not as a guarantee for every size. See `packages/engine/components/select.ts` and
  `packages/engine/components/text-field.ts`.
- **Selection → a tint and a 2px outline, at a constant label weight (the system pattern, owner decision).** A control the user selects and deselects in place — Tag's select type today; a selectable
  card or a list option next — shows its selected state as a subtle tint plus a bold
  outline, and neither of the two moves its box. Bind the tint to `color.interactive.primary.subtle-fill.selected`
  in the `overlay` paint slot: the primary fill at an opacity step, emitted by every brand whose
  `outlineInteraction` is not `none`. It is brand-dependent in the token contract. On a
  `none` brand `applyOutlineInteraction` drops the binding, and the selected state is the outline and the
  check alone.
  Bind the outline to `color.interactive.primary.indicator.*`, the selection mark, at `border-width.thick` (2px), through a
  `{selection}`-keyed `strokeWidth`, so the unselected member keeps `border-width.hairline`; both executors draw
  the stroke inside the box, so the thicker outline adds no width. Keep the label's type binding the same at
  both selection values — no bold on select, so the label keeps its width — and keep its ink the unselected
  neutral one: the primary ink misses 4.5:1 on the tint (lowest 2.70:1). Add a check mark only where the
  component's brief calls for one, and never let the tint be the only cue. A check mark present only while
  selected is a flow cell of its own, so the selected member is one glyph and one gap wider than the
  unselected one, and a row of them reflows on toggle unless the component reserves that width (Tag does not,
  by owner decision). At hover and pressed the tint holds and the outline steps to
  `interactive.primary.indicator.hover` / `.pressed`. See `packages/engine/components/tag.ts`.

  **A selection mark on the page is a shape, so it binds `color.interactive.<c>.indicator.*`, never a text role and
  never the outline edge** (#3346, narrowed by Q-CC13 A). That covers the selected
  outline above, a selected tab's bar, a checked radio's ring, a switch's off thumb, a slider's disc and its
  selected bar (#3398 A), Pagination.Item's current-page underline (Q-CC12 A), and NavItem's current-page bar and
  vertical start edge (#4981 Q1). The indicator matches the label's color, overrides included,
  and a brand that quiets its outline edges (`border.*`) leaves it alone. A mark that sits on a fill takes the fill's
  side instead: a switch's on thumb, on the filled track, binds `interactive.<c>.on-fill`, and a checked radio's dot
  is fill-colored (`interactive.<c>.fill.selected`). No shape binds `interactive.<c>.text.*`, even where the values match.
  The text cursor (caret) is a shape too: it binds `color.field.caret` (#5564), a fill role that holds the same value
  as `color.text.primary`, the field's value ink, matching CSS `caret-color: currentColor`.

  **The one exception to the constant weight: a choice between peers in a row** (Tab, the Segmented control's
  segment, Pagination.Item's current page, Q381, and NavItem's current page, #4981 Q4; owner decisions). There the selected label takes the emphasis
  weight, and an invisible copy of the label in that weight holds the label box at its bold width in both states,
  so selecting one never moves its neighbors. The copy is a second text part the label's text property drives
  through `also`, so it always spells the label. Tag and other in-place toggles keep the constant weight.
- **Glyph ink binds an icon role, never a text role (#1471).** A `vector` or an icon `slot` paints from an
  `icon.*` role (`color.icon.primary`, or the interactive `icon.*` twin the engine mints beside `text.*`),
  never a `text.*` role — even where the two resolve to the same value. The label beside the glyph keeps
  `text.*` because it is text; the glyph says it is a glyph. Bind the icon role by name: a value-identical
  rebinding is a semantic correction, not a color change.

## Brand settings — every setting is VALUE or STRUCTURAL

A component build often wants a new brand setting (a lever in `packages/engine/levers.ts`), and every
setting adds work to the coded components. So every lever declares its `kind` (#2959).
The test is the code, nothing else:

> **STRUCTURAL** = the coded component needs different markup, logic or states per option.
> **VALUE** = only token values differ (CSS changes, nothing else).

- **VALUE** — every option resolves to token values at generation time: a size, color, radius, weight,
  type step, or a fill that is transparent under one option. The coded component keeps one markup, one
  logic and one set of states and reads a token, so the setting costs no code.
- **STRUCTURAL** — some option needs different markup, logic or states in the coded component: outline vs
  underline field or tag anatomies, icons attached to the label vs positioned at the edges. The shared coded
  component must implement every option, and each option multiplies what that component must test. **A structural setting needs the
  owner's explicit OK in its wireframe** — show each option's anatomy there, not only the default.
- **Prefer a brand-wide setting over a per-instance prop.** A per-instance prop becomes permanent API in
  every brand's code; a brand-wide value setting costs nothing at the component.

**Which defs a setting reaches is data on the def: `levers`** (`ComponentLevers` in `packages/engine/component-schema.ts`, #3698).
A new component that a style setting should reach declares it there. Do not edit `packages/engine/anatomy-figma.ts`: the materializer
(`applyFieldStyle`, `applyTagStyle` and the rest) stays shared code and reads only the def.
`packages/engine/lint-projector-def-ids.ts` fails a def-id lookup or a def-id-keyed table in the projector.
Each entry names only the parts and keys that setting rewrites, and the validator refuses a name that does not resolve:

| Setting | Entry on the def | Today on |
|---|---|---|
| `controlShape` (Pill, Boxed, Hairline) | `{ capsules: ['radius.md'] }`: the corner refs every shape but Rounded repoints (Pill to `radius.capsule`). All of Control shape's reach is here; a `pill-radius` line in `derived` is description only. Check the provider's corner rules first, and clamp in `codeOnly` where one caps the corner | Button, Icon button (square shape), Wallet button (Google Pay clamped to half the height), Sign-in button |
| `controlShape` (Boxed, Hairline) | `{ squares: ['radius.sm'] }`: the corner refs Boxed and Hairline square and Pill leaves alone | the fields (Code input's cell included), Checkbox |
| `fieldStyle` | `{ frame: 'control' }`, the box Underline redraws; add `setting: 'searchFieldStyle'` to follow the Search field style | the seven field defs |
| `tagStyle` | `{ frame, row, labelRow, slot }`, the four parts Underline reaches | Tag |
| `buttonLabelWeight` | `{ labels: true }`: "Control label weight" reaches a def outside the button family, rebinding each size's label type | Tag |
| `dialogTitleSize` | `{ titleType: 'title-type' }`, the key holding the title's `type.label.<rung>.<role>` | Dialog |
| `bannerStyle` | `{ fills: ['info.fill', …] }`, the per-tone fills Outlined rebinds | Banner |
| `currentIndicator` | `{ bar: 'bar' }`, the foot bar Partial draws at half the item's width | NavItem |
| `outlineInteraction` | `{ opaqueFill: true }`, the outline/text hover takes the opaque fill under `opaque-fill` | the button families |

Joining a setting changes what the def draws under it, so it is the owner's call, the same as the setting itself.
A setting whose LOGIC a new component needs to differ is a new materializer change, which is still an engine edit.

When you add a lever, set `kind` on it. `packages/engine/test.ts` fails a lever with no `kind`, by name,
and pins the structural set as `STRUCTURAL_LEVERS` in `packages/engine/test.ts`, so a new structural lever
is a second edit there, made after the owner's OK. This table classifies every live lever by the test
above; `lint-skills` fails if a row is missing or disagrees with the manifest. A retired lever is left out.

| Lever | Kind (structural = different markup, logic or states per option; value = only token values differ) | Why (where not obvious) |
|---|---|---|
| `primary` | value |  |
| `primaryPins` | value |  |
| `neutral.hue` | value |  |
| `neutral.chroma` | value |  |
| `neutral.anchor` | value |  |
| `neutral.pins` | value |  |
| `brandColors` | value |  |
| `actionPalette` | value |  |
| `linkPalette` | value |  |
| `status.success` | value |  |
| `status.warning` | value |  |
| `status.danger` | value |  |
| `status.info` | value |  |
| `surfaces` | value |  |
| `raisedSurface` | value | one token's value moves: `color.foreground.raised`, which Dialog, Popover and Menu bind for their panel, holds white (the default), the card or the page in light |
| `scrimStrength` | value | one token's value moves: `color.scrim.default`, the dialog's backdrop, aliases a heavier existing `black-alpha` step; no name changes |
| `interactiveGround` | value | interactive role values move: the fills, disabled text and icon, field borders, the destructive outline and the field status borders are measured on the page instead of the contrast floor, in light and dark; no binding or name changes |
| `interactiveBorder` | value | the page band's resting outline edge, `interactive.<c>.border.rest`, takes the label's ink (`bold`) or a lighter step of its ramp that holds 3:1 (`subtle`), in light and dark; hover, pressed and the selection marks never move; no binding or name changes |
| `glassRoles` | value | adds brand-dependent `color.glass.<name>` fills; a def binds `glass.surface`, never a brand's own glass role |
| `strictInteractiveContrast` | value | swaps the inverse label ink token |
| `statusSubtleInks` | value | adds or removes the twenty brand-dependent subtle inks, `color.(inverse.)text\|icon.<status>-subtle`; a def binds none of them |
| `linkStateRungs` | value |  |
| `radiusScale` | value |  |
| `density` | value |  |
| `controlShape` | value | a corner radius per control; pill rounds button ends fully, still a radius value |
| `fieldStyle` | structural | outline draws a box, underline one line with no side padding: two field anatomies |
| `searchFieldStyle` | structural | the same two anatomies, for the search field on its own |
| `tagStyle` | structural | pill outline or underline: two tag anatomies, with a 2px selected line |
| `dialogTitleSize` | value | one text-style binding moves: the dialog title reads the large, medium or small label style |
| `bannerStyle` | value | one fill binding per tone moves: the banner fills with the tone's tint or the page color |
| `currentIndicator` | value | the current-page bar's width moves: the item's width or half of it, centered (NavItem's horizontal bar, so a PageNav item's too); one markup, the same states |
| `radioDot` | value | three tokens' values move: `control.size.{sm,md,lg}.dot`, which Radio's dot binds, hold a share of the box edge |
| `buttonIcons` | structural | icons beside the label, or pinned to the edges with the label centered between: two layouts |
| `buttonContentSize` | value | a medium button reads the small label style and icon size |
| `buttonLabelWeight` | value |  |
| `buttonTextHover` | value | Fill only keys the text button's overlay token on hover and pressed; the overlay slot and the states are the same under both options |
| `buttonBorderWeight` | value | an outline button's edge binds `border-width.thick` instead of `border-width.hairline`; the stroke and its color tokens are the same under both options |
| `buttonMinWidthMultiplier` | value |  |
| `componentSizes` | structural | a size turned off builds no member of that component and leaves the brand's component docs; a component that nests a kept size still finds it |
| `baseMd` | value |  |
| `typography.typeScale` | value |  |
| `typography.families` | value |  |
| `typography.weightRoles` | value |  |
| `typography.displayCeiling` | value |  |
| `typography.titleFloor` | value |  |
| `typography.captionFloor` | value |  |
| `typography.sizeFloor` | value |  |
| `typography.responsive` | value |  |
| `typography.weights` | value |  |
| `typography.links` | value |  |
| `typography.underline` | value | the underline's thickness and offset move: a percent written into every `-link` text style, and two tokens code reads in `em`; Link's markup is unchanged |
| `typography.italics` | value |  |
| `typography.italicDefault` | value |  |
| `motionPersonality.tempo` | value |  |
| `motionPersonality.presets` | value |  |
| `shadow.softness` | value |  |
| `shadow.tint` | value |  |
| `layout.breakpoints` | value |  |
| `layout.columns` | value |  |
| `layout.containerMax` | value |  |
| `layout.containerNarrow` | value |  |
| `iconContrast` | value |  |
| `disabledStrategy` | value |  |
| `disabledMin` | value |  |
| `outlineInteraction` | value | rebinds the outline and text overlay tokens to another fill family, or drops them under none; no element or state is added. `opaque-fill` rebinds them on Button, Icon button and Flush icon button only (`levers.outlineInteraction` on each def); every other def keeps the wash |
| `outlineHoverFill` | value | picks the step of the `opaque-fill` hover fill per mode, and per button set (`sets`, #3335); a def binds the outline overlay ref, never `hover-fill` by name |
| `outlineWash.hover` | value | moves the outline wash's hover opacity step (#3335): the same overlay and subtle-fill names alias another alpha step; no element or state is added |
| `outlineWash.pressed` | value | moves the outline wash's pressed (and selected) opacity step (#3335), as `outlineWash.hover` does |
| `neutralEmphasis` | value |  |
| `interactivePalettes` | value | adds token columns; a component offers them only through its own axis |
| `gradients` | value |  |
