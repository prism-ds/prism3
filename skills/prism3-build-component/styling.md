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

The settled rules for spacing and paint are in [`rules-paint.md`](rules-paint.md), and for control heights in
[`rules-anatomy.md`](rules-anatomy.md).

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

These two are techniques. The paint decisions are rules, in [`rules-paint.md`](rules-paint.md).

- **Standalone extent → `container.narrow`.** A part with no cell of its own — a focus ring,
  a veil, an image frame — still needs a buildable size when nobody nests it. Bind
  a nominal side to a semantic role (`container.narrow` is 720px in veil and image;
  focus-ring uses `size.md.height`) and treat it as a placeholder a host overwrites with its
  own bounds. It is nominal, not a chosen rung — a raw primitive would fail the floor gate.
- **Paint-key grammar.** A paint key is templated over the def's own axes with the `{axis}.{axis}`
  syntax — veil's `paintKeys: ['{value}.{intensity}']` fills the full 2×3 grid, each coordinate
  binding the matching semantic role. A `text` part names one ink slot in `paintSlot`; a `box`
  names its slots in precedence order in `paintSlots` (a box that names none paints nothing and
  is structure). Order is precedence: `['overlay', 'fill']` reads "the overlay if it resolves,
  otherwise the fill."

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
| `controlShape` (Boxed, Hairline) | `{ squares: ['radius.md'] }`: the corner refs Boxed and Hairline square and Pill leaves alone | the fields (Code input's cell included), Checkbox |
| `fieldStyle` | `{ frame: 'control' }`, the box Underline redraws; add `setting: 'searchFieldStyle'` to follow the Search field style | the seven field defs |
| `tagStyle` | `{ frame, row, labelRow, slot }`, the four parts Underline reaches | Tag |
| `buttonLabelWeight` | `{ labels: true }`: "Control label weight" reaches a def outside the button family, rebinding each size's label type | Tag |
| `dialogTitleSize` | `{ titleType: 'title-type' }`, the key holding the title's `type.label.<rung>.<role>` | Dialog |
| `bannerStyle` | `{ fills: ['info.fill', …], boldInks: { title: { text: 'label' }, … } }`, the per-tone fills Outlined and Bold rebind, and the `hostInk` each nested part takes on a solid fill | Banner |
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
| `exactBrandColor` | value | on, a bright brand color stays as entered on the light filled button and icon button, which draw an edge that holds the 3:1; a selected checkbox, radio or switch keeps its fill and mark through roles of its own. Those roles exist only for a brand it changes, and `applyExactColor` binds them, so a def binds none of them itself |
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
| `bannerStyle` | value | the color bindings move: the banner fills with the tone's tint, the page color or the solid tone, and in Bold everything on it takes the color made for that fill |
| `currentIndicator` | value | the current-page bar's width moves: the item's width or half of it, centered (NavItem's horizontal bar, so a PageNav item's too); one markup, the same states |
| `radioDot` | value | three tokens' values move: `control.size.{sm,md,lg}.dot`, which Radio's dot binds, hold a share of the box edge |
| `buttonIcons` | structural | icons beside the label, or pinned to the edges with the label centered between: two layouts |
| `buttonContentSize` | value | a medium button reads the small label style and icon size |
| `buttonLabelWeight` | value |  |
| `buttonTextHover` | value | Fill only keys the text button's overlay token on hover and pressed; the overlay slot and the states are the same under both options |
| `buttonBorderWeight` | value | an outline button's edge binds `border-width.thick` instead of `border-width.hairline`; the stroke and its color tokens are the same under both options |
| `buttonMinWidthMultiplier` | value |  |
| `componentSizes` | structural | a size turned off builds no member of that component and leaves the brand's component docs; a component that nests a kept size still finds it |
| `rtlComponents` | value | the listed components also get a right-to-left set in Figma, made from the def and its `mirror` fields; the coded component is the same one for both directions |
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
| `motionPersonality.phonePresets` | value |  |
| `shadow.softness` | value |  |
| `shadow.tint` | value |  |
| `layout.breakpoints` | value |  |
| `layout.columns` | value |  |
| `layout.containerMax` | value |  |
| `layout.containerNarrow` | value |  |
| `layout.cardGap` | value | one token per breakpoint moves, `grid.<breakpoint>.card-gap`: a link to the page gutter, or to one spacing step. Card row binds it; no other component does |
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
