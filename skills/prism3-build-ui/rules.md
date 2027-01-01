# prism3-build-ui — the rules

Part of the `prism3-build-ui` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## Rules

**1. Names are the API — never invent a token.**
Every token you reference must exist in the tree. If you don't know the name, look it up
(the catalog, the brand's exported files, or the `.ai.json`) — do **not** guess a
plausible-sounding name. Prism3's naming is deliberate and diverges from generic
convention in exactly the places guessing fails (e.g. it's `color.foreground.success-subtle`
for a tinted success surface, not `color.feedback.success.surface`; it's `focus.ring.width`,
not `focus.ring.size`).
**Look a name up before you write it, every time.** Find the role in the catalog, the brand's exported
files or the `.ai.json` first, then write the name you found. A name that merely sounds right is how an
invented token gets in, and nothing in the browser flags it: a custom property that resolves to nothing
makes its declaration quietly stop applying, so the page looks wrong with no error to trace.

**2. Reach for the semantic role, not the primitive.**
Use `color.interactive.primary.fill.rest`, not `core.palette.primary.600`. Use `space.400`, not `core.dimension.16`.
The semantic token aliases the primitive *and* carries the mode behavior and the contract.
Binding a raw primitive throws all of that away and is the #1 source of drift.
*Exception:* `opacity.*`, `shadow.*`, `breakpoint.*`, `container.*`, the easing shapes (`motion.easing.*`) and the
springs (`motion.spring.*`) are consumable directly — their semantic layer is thin or absent (the `.ai.json` marks
them `consume: "Consumable …"`). Reach for a shape or a spring only where no motion role fits: the
motion presets (`motion.preset.*`) and roles (`motion.duration.*`, `motion.easing-role.*`) are the
semantic layer; `prism3-motion` says which to bind. A duration step (`motion.duration-ms.*`) is not consumable: bind a `motion.duration.*` role,
or its `motion.duration-reduced.*` twin.
For how things move (which duration, easing role, spring or transition each change takes, and what
reduced motion substitutes), read `prism3-motion`.

**Size is for size, space is for space.** `size.*` holds control heights only
(`size.md.height`, and `size.md.min-height` for the 44px target floor). Buttons and fields of one size share a
height. At compact a medium one is drawn 36px, so in code keep a medium field's tap area `size.md.min-height`
tall, centered on the box. Small ones (`size.sm.height`, 36px) are under that floor on purpose, so use medium for touch. Every padding and gap
is a `space.*` step, and each component's spec states which one per size: a medium Button is
`space.200` on the label side, `space.150` on the icon side and `space.100` between icon and
label at comfortable density. There is no per-component spacing token and no `size.*` padding.
The brand's density moves every one of those steps one position along the space scale (down at
compact, up at spacious), so read the spec's step and apply the brand's density rather than
copying a comfortable px value.

**A control height is a floor in code.** On a box that holds text, write the `size.*` height as
`min-block-size`, never `height`, so a wrapped label or larger text makes the control taller instead of
clipping. This is Prism3's rule, stricter than WCAG, which asks that no text is lost at 200% (1.4.4) or with
the reader's text spacing (1.4.12) and names no technique. A Figma file may draw the height as fixed.

**A size with no token is written as its component states it.** A few sizes have no token, and a component's entry or
contract gives them as a number: a text field's 120px minimum width, a small Dialog's 400px, or the
`outline: 1px solid transparent` that keeps an edge in a contrast theme. Write the number as given, with a comment that
names the component. Don't drop it, and don't bind a primitive or the nearest `size.*` or `space.*` step because its value is
close: that ties the size to something it doesn't follow. This covers only a number Prism3 states. Any other length is a
token, or it is a gap you name.
`get_component` lists such a part's sizes under `fixed`. Skip `buildWidth` and `buildHeight` there: they are how large the
design file draws the component, not a size to write. A Dialog's widths are in its `size` prop's description.
A Button's minimum width differs by brand, so read `minWidth` for the size in your brand's contract.

**3. Let modes resolve — don't hardcode a mode's value.**
A color role resolves differently per mode (`light` / `dark` / `hc-light` / `hc-dark`; a brand
may ship fewer, or more, such as `wireframe` or its own custom modes). Bind the **role**; the mode drives the value. Never copy a resolved hex into
your component — that pins one mode and breaks the others. For code, build from
`<brand>.base.tokens.json` plus one `<brand>.<mode>.overlay.tokens.json` per extra mode: a
stock DTCG reader (Style Dictionary 4 and later) resolves that pair with no custom code. Beside them,
`<brand>.mobile.media.tokens.json` holds the phone type sizes, with any motion preset the brand times differently there, and
`<brand>.reduced-motion.media.tokens.json` the shorter motion: apply each inside its media query. The
single `<brand>.tokens.json` keeps its per-mode values under `$extensions`, which a standard
reader ignores, so on its own it builds one mode. The sidecar's `mode_overrides` describes
those values; it is not how they reach your build.

**4. Honor `avoid_when` — it is the highest-value field.**
The sidecar's `avoid_when` encodes the traps the role's *name* can't. The portable ones
that hold across brands:

- **`border.primary` and `border.secondary` are decorative — not contrast targets.** The engine
  makes both intentionally low-contrast (about 1.4:1 and 2:1 on the page). If you need a border
  that must read as a UI edge (a 3:1 target), use `border.tertiary`, which clears 3:1 on
  `background.primary`, `background.secondary` and `foreground.primary` (its entry lists any
  surface where it doesn't), `field.border.rest` for an input, or `border.focus` for focus. A decorative divider is
  *exempt* from the 3:1 contract — don't pair it as one.
- **`*.on-*` ink goes on its paired fill, nothing else.** `interactive.primary.on-fill` sits on
  `interactive.primary.fill.rest`; `text.on-danger` on `foreground.danger`. Plain `text.primary`
  goes on the page surfaces (`background.primary`/`secondary`/`tertiary`,
  `foreground.primary`/`secondary`/`tertiary`); `text.secondary` is measured only on the surfaces
  its `sits_on` lists, by default `background.primary`, `background.secondary` and
  `foreground.primary`, and `background.primary` alone in a brand that sets
  `secondaryTextGround: page`. Neither goes on a solid vivid fill such as `foreground.danger`.
- **The contrast floor is the one text promise.** The secondary, status and link inks
  (text and icon) and the tertiary icon clear their bar on the floor surface, `background.secondary` by default
  (`inverse.background.secondary` on a band), and on every surface nearer the page, unless the
  brand sets `secondaryTextGround: page`, in which case `text.secondary` and `icon.secondary` are
  promised on `background.primary` only, in light and dark. Read each role's `sits_on`. A surface
  deeper than the floor (`background.tertiary`, `foreground.secondary` and `foreground.tertiary`
  by default, and their inverse twins) carries no text promise by design; each ink's `avoid_when`
  names those surfaces for its brand. A brand that needs text there moves the floor
  (`surfaces.<mode>.floorStep`, or `inverseSecondary` on the band), and every floor-gated ink
  re-derives to clear it.
- **A link over a photograph is `inverse.text.primary`, underlined.** No link role is measured
  against a photo, and there is no on-media link color. Set the link in `inverse.text.primary` and
  keep the underline: it is the link cue, because the ink now matches the plain text beside it.
  When the photo is busy, put a media veil (`veil.*`) behind the text. The veil is the same in
  every mode and `inverse.text.primary` flips in dark mode, so pick the veil for each mode and
  check the contrast against the real photo, not the token surface.
- **A band filled with `foreground.brand` takes no control.** No control style is made for it,
  with either value of `surface`. In light and dark, neither focus ring reaches 3:1 there, and a
  link and most outline or text button labels can't be read. Set the band's own words and icons in
  `text.on-brand` and `icon.on-brand`, put the buttons and links off the band, and say so in your
  report. For a band that has to hold buttons or links, fill it with `inverse.background.primary`,
  set its own words and icons in `inverse.*` inks, and set `surface="inverse"` on each Button, Icon
  button, Flush icon button, Link and Title. The other controls, such as a checkbox or a field,
  have no such option, so keep them off that band too. It is dark on a light page and light on a
  dark one, not the brand color.
- **Disabled inks clear 3:1, not 4.5:1.** WCAG 1.4.3 exempts disabled controls, but Prism3 does not
  use that exemption: `disabled.text` (on `background.secondary`) and `disabled.on-fill` (on
  `disabled.fill`) each carry a 3:1 contract (4.5:1 in the high-contrast modes). Score a disabled
  label as `ui` (3:1), not `text`; it passes. `disabled.fill` itself carries no contract.
- **Text has two tiers; the third is for icons.** The quietest text is `text.secondary`.
  `icon.tertiary` and its inverse twin clear 3:1, enough for an icon and too little for body text,
  so never set text in them. The subtle status inks (`text.<status>-subtle`) clear 3:1 too: use one
  for large text and icons only, and its `body_text_alternative` for body-size text. They exist only
  in a brand that opts in to them; most brands don't emit them.
- **Subtle tints aren't solid fills.** `foreground.*-subtle` is a low-emphasis tint surface;
  body text on it still needs a real 4.5:1 check (pair the matching `text.*`, not `text.on-*`).

**Beside a destructive action, the routine action is neutral.** On a screen that also has a
destructive action, such as Save beside Delete account, the routine action uses `button-neutral`,
not `button`. The destructive button is then the only filled action that reads as a warning, and
Save can't be mistaken for Delete. This holds for every brand, not only one whose primary is red.
It wins over the `avoid_when` of `button` and `button-neutral`, which send a view's main action to
`button`.

A navigation row that goes to another page is a Nav item (one real link), never a Tab.

**5. Prefer type composites + weight *roles*.**
Apply a `type.*` composite for a text style; reference `core.font.weight-role.emphasis` (the
role), not the numeric `700`. A brand can re-map its weights and every consumer reflows —
but only if you referenced the role.

**`type.body.xs.*` and `type.caption.lg.*` are both 12px; pick by use, not size.** Body xs is
secondary text and metadata set among body text: a timestamp, a count, a meta line under an
item. It keeps body's line height, so it sits on the body rhythm. Never use it for running
text; that starts at `type.body.sm.*`. Caption lg is small print that stands on its own (an
image caption, helper text, a footnote) at caption's tighter line height.

## Two worked edges (where the raw name isn't enough)

These are the exact cases where "the catalog alone" leaves an agent one step short — the
sidecar's `avoid_when` closes them:

- **A card outline.** Tempting: `border.primary` as a 3:1 UI edge. Wrong — it's decorative
  (can be ~1.4:1 on the page). Either drop it from your 3:1 pairs (it's exempt decoration) or,
  if the edge must *read*, use `border.tertiary` / `border.focus`. `border.secondary` is
  decorative too (~2:1).
- **A disabled button's label.** Tempting: score `disabled.on-fill` on `disabled.fill` as
  `text` (4.5:1). It's held to 3:1 by design — classify it `ui`, which it passes.

Get those two right and you match the engine's own compliance contract.
