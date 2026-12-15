# Ledger: ref-legacy account settings page (web code)

Brand `ref-legacy`, React 19 + Vite + shadcn/ui (style `radix-vega`) + Tailwind v4, the brand's registry item
installed with `npx shadcn add ../prism3/shadcn/ref-legacy.registry-item.json`, and the brand's token CSS
(`--refds-*`) built with stock Style Dictionary from `prism3/tokens/` (see REPORT.md, "Theme setup").
Component bindings come from `prism3/components/component-contracts.json`, which is the brand-neutral file
(`"brand": null`). It is not resolved for ref-legacy (see Unsure).

## Used

**Prism3 components, placed in code as stand-ins** (Prism3 ships no code components yet, #3408):
`text-field` (with its nested `field-label`), `button-neutral` (`appearance="filled"` for Save,
`appearance="outline"` for Cancel), `button-destructive` (`appearance="filled"`, on the page and in the dialog),
`switch-row` (with its nested `switch-control`), `dialog` (`role="alertdialog"`, `placement="center"`,
`size="small"`, `footer="inline"`), and `button-group` (`layout="inline"`, the dialog footer). `focus-ring` is
drawn as each control's outline.

**Token roles bound by name** (each as its `--refds-*` custom property):

- Color: `color.background.primary`, `color.text.primary`, `color.text.secondary`, `color.field.fill`,
  `color.field.border.rest`, `color.field.border.hover`, `color.border.focus`, `color.disabled.fill`,
  `color.disabled.on-fill`, `color.interactive.neutral.fill.rest|hover|pressed`, `color.interactive.neutral.on-fill`,
  `color.interactive.neutral.border.rest|hover|pressed`, `color.interactive.neutral.text.rest|hover|pressed`,
  `color.interactive.neutral.overlay.hover|pressed`, `color.interactive.neutral.indicator.rest`,
  `color.interactive.destructive.fill.rest|hover|pressed`, `color.interactive.destructive.on-fill`,
  `color.interactive.primary.fill.selected|hover|pressed`, `color.interactive.primary.on-fill`,
  `color.foreground.secondary`, `color.foreground.raised`, `color.scrim.default`.
- Space, size and layout: `space.0`, `space.050`, `space.100`, `space.150`, `space.200`, `space.300`, `space.500`,
  `space.600`, `size.md.height`, `size.md.min-height`, `control.size.md.width|track|thumb|inset`,
  `container.narrow`.
- Shape: `radius.sm` (field), `radius.md` (buttons), `radius.round` (switch), `radius.2xl` (dialog panel),
  `border-width.hairline`, `border-width.thick`, `focus.ring.width`, `focus.ring.offset`, `focus.ring.style`.
- Type: `type.title.lg.strong` (page title), `type.title.sm.strong` (section titles), `type.body.md.default`
  (secondary text, field value, dialog description), `type.body.sm.default` (field labels, switch-row labels),
  `type.label.md.emphasis` (button labels), `type.label.lg.emphasis` (dialog title), and
  `core.font.letter-spacing-role.open` (the "open tracking" each of those styles names, applied as
  `calc(role * 1em)` per prism3-build-ui).
- Motion: `motion.preset.state`, `motion.preset.press`, `motion.preset.move`, `motion.preset.surface`,
  `motion.preset.surface.exit`, `motion.preset.fade`, `motion.preset.fade.exit` (each `.duration` and `.easing`;
  the token CSS swaps each preset duration for its `.duration-reduced` under reduced motion).

## Composed

- **The page shell:** a single column capped at `container.narrow`, padded `space.500` block and `space.300`
  inline, sections `space.600` apart, on `background.primary`. It has no breakpoint: the column is fluid, so
  nothing changes layout between 390px and 1280px and no `breakpoint.*` step is needed.
- **The page header:** an `h1` in `type.title.lg.strong` / `text.primary` over one line of
  `type.body.md.default` / `text.secondary`, `space.100` apart. No component: Prism3 has no page-header component,
  and a heading plus a line of text is plain typography from tokens.
- **Each section heading:** an `h2` in `type.title.sm.strong` / `text.primary`, with a `text.secondary` line
  under it where the section needs one, `space.050` apart; the section's content `space.300` below.
- **The profile form:** two `text-field`s and the Save `button-neutral` in a column, `space.300` apart.
- **The notification list:** three `switch-row`s stacked with no gap (each row carries its own `space.100` block
  padding and `size.md.height` minimum), under a "Changes apply right away." line that says the rows don't wait for
  Save.
- **The delete section:** a heading, one `text.secondary` line naming the consequence, and the
  `button-destructive` that opens the dialog.

## Invented

- **The pattern scales `0.98` (press) and `0.96` (dialog panel), and the literal widths `104px` (button
  min-width), `120px` (field min-width) and `400px` (small dialog).** No token holds them. Each is the value the
  brand's `motion_patterns` or the component contract states, typed into CSS because CSS can't read the contract.
  A reviewer should know they are typed.
- **The dialog's small-screen margin, `space.300`.** The dialog spec says a centered panel on a small screen is
  "as wide as the screen less its margins" and names no margin token. I picked `space.300` to match the page's
  inline padding.
- **The token CSS build** (`app/tokens/sd.config.mjs`): a stand-in for `cli.ts --css` / `sd.ship.mjs`, which this
  run doesn't have. It uses stock Style Dictionary only (the `css` transform group, the `css/variables` format, no
  custom transforms or filters), but its block layout, its selectors and its reduced-motion and OS-dark media
  blocks are mine, written to match the layout `tokens-README.md` describes.

## Unsure

- **Switch over a Save button (owner question 1 in REPORT.md).** I built switches that apply immediately, with Save
  scoped to the profile fields. The other reading is `checkbox-row`s committed by Save.
- **The brand's component settings.** `component-contracts.json` is brand-neutral (`"brand": null`), and the run has
  no ref-legacy BrandInput or `design.md`. So `controlShape`, `fieldStyle` and density come from the default-brand
  bindings. For example, the buttons use `radius.md`. A ref-legacy `--component-specs` export would settle this.
- **The switch thumb size.** The contract binds the thumb to `control.size.md.thumb` (28px) inside
  `control.size.md.inset` (2px) padding on a 32px track, with a `border-width.thick` (2px) stroke. I drew the stroke
  inside the track, as Figma does, so the thumb is 28px and the stroke runs under its edge. `studio-README.md`'s
  size table says the spec thumb is 24px. One of the two is out of date.
- **Type sizes are fixed, not fluid.** The token CSS writes each `type.*` composite at its top size (the
  description says `type.title.lg.strong` is "24→28px fluid"). The fluid range isn't in the shorthand, so the
  title is 28px at 390px too.
- **The dialog panel's shadow.** The dialog anatomy names "its shadow", but the contract binds no `shadow.*` step,
  so I drew none. I also removed the stock `ring-1 ring-foreground/10`.
- **Destructive placement on the page.** The page's Delete account trigger is a filled `button-destructive`, the
  same as the confirm. An outline trigger would also fit. That is a designer's call.
- **Dialog content fade.** The `dialog/enter` content track fades the header and footer on `motion.preset.fade`
  inside the panel's own `surface` fade, so the two opacities multiply while both run. I followed the pattern as
  listed.
- **Scoring.** There is no `design.md` brief or BrandInput, and no MCP `score_consumption`, so the build can't be
  scored by the tool. Contrast was measured from rendered colors instead (REPORT.md).

## Stand-ins

| Stack component | Stands in for | Still off spec |
|---|---|---|
| shadcn `Button` (added variants `neutral`, `neutral-outline`, `destructive-filled`, size `md`) | `button-neutral` (filled: Save; outline: dialog Cancel) | Restyled to the spec's height (`size.md.height`, 44px measured), padding, gap, radius, label type, fills, inks and strokes per state, with the state and press motion. Off spec: no pending state (spinner) and no icon slots, because none are used. The `disabled` skin is styled but not exercised. |
| shadcn `Button` (variant `destructive-filled`, size `md`) | `button-destructive` (page trigger and dialog confirm) | Restyled the same way, 44px measured. Off spec: no pending state. |
| shadcn `Input` + `Label` in a column | `text-field` (+ `field-label`) | Restyled to the spec's control height (`size.md.min-height`), padding, radius, stroke per state (rest, hover, and a 2px `border.focus` on focus with the padding reduced to keep the box), label and value type, and placeholder ink. Off spec: no `field-message` (no helper or validation text is used), no required marker, no error, warning or success status, no read-only skin, and no small or large size. |
| shadcn `Switch` inside a `<label>` row | `switch-row` (+ `switch-control`) | Restyled to the spec's track (64×32 measured), thumb (28×28), inset, `radius.round`, inner stroke, fills per state, focus ring on the track, and `switch/toggle` motion. The whole row is the hit target. Off spec: **no thumb glyph** (check when on, close when off). The contract nests `icon/check` and `icon/close`, and the run has no Prism3 icon art. Also no `isPending` spinner, no error status, no read-only skin, and no description text. |
| shadcn `AlertDialog` | `dialog` (`role="alertdialog"`, center, small, inline footer) + `button-group` (inline) | Stock motion, blur, sizes, padding, radius and ring removed. Restyled to the spec's padding, gaps, `radius.2xl`, `foreground.raised` panel, `scrim.default` backdrop, title and description type and ink, and the `dialog/enter` and `dialog/exit` tracks with their reduced forms. Focus starts on Cancel, Escape closes, and focus returns to the trigger. Off spec: no panel shadow (none named), no dividers (off by default), and none of the bottom, full or end placements. |
