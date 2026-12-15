# Hand-off: ref-legacy account settings page

The app is in `app/`. To build it, run `npm install`, then `npm run build`, which rebuilds the token CSS, type-checks
and runs the Vite build. `npm run check:render` renders every view into `screenshots/` and writes its measurements to
`app/render-check.json`. It needs `npx playwright install chromium` once. `npm run dev` serves the page.

The page follows the operating system's light or dark setting. An inline script in `app/index.html` sets the
`dark` class and `data-theme` together, before the first paint, and updates both when the setting changes.

## 1. Screenshots

All eight are in `screenshots/`, one per view, named `account-settings-<width>-<mode>-dialog-<open|closed>.png`:

| Width | Light | Dark |
|---|---|---|
| 1280 | `account-settings-1280-light-dialog-closed.png`, `account-settings-1280-light-dialog-open.png` | `account-settings-1280-dark-dialog-closed.png`, `account-settings-1280-dark-dialog-open.png` |
| 390 | `account-settings-390-light-dialog-closed.png`, `account-settings-390-light-dialog-open.png` | `account-settings-390-dark-dialog-closed.png`, `account-settings-390-dark-dialog-open.png` |

**What the render check found** (`app/scripts/render-check.mjs`, results in `app/render-check.json`):

- **Horizontal overflow:** none in all eight views (`scrollWidth` equals `clientWidth`).
- **Mode wiring:** each view has `data-theme` and the `dark` class in agreement.
- **Font:** Inter 400, 600 and 700 are loaded (`@fontsource/inter`), and `document.fonts.check` passes for each.
  The family on screen is `Inter`, the exact name the theme's `--font-sans` and the token CSS give.
- **Measured sizes at 1280:** Save is 104×44, Delete account 138×44, the input 720×44, the switch track 64×32, the
  thumb 28×28 and a switch row 720×48. Every target is at or over the 44px floor (`size.md.min-height`).
- **Contrast, measured on resolved colors** (sRGB read back from the rendered computed colors, composited over the
  real surface behind each element). Every pair passes in both modes, at both widths:

  | Pair | Kind | Floor | Light | Dark |
  |---|---|---|---|---|
  | page title / page | text | 4.5 | 19.44 | 18.11 |
  | section title / page | text | 4.5 | 19.44 | 18.11 |
  | secondary text / page | text | 4.5 | 4.59 | 5.06 |
  | field label / page | text | 4.5 | 19.44 | 18.11 |
  | input value / field | text | 4.5 | 19.44 | 18.11 |
  | input border / page | ui | 3 | 3.84 | 3.54 |
  | Save label / neutral fill | text | 4.5 | 12.33 | 14.91 |
  | Delete label / destructive fill | text | 4.5 | 5.62 | 4.58 |
  | switch row label / page | text | 4.5 | 19.44 | 18.11 |
  | switch off: track stroke / page | ui | 3 | 19.44 | 18.11 |
  | switch off: thumb / track | ui | 3 | 15.99 | 14.91 |
  | switch on: track / page | ui | 3 | 5.62 | 4.24 |
  | switch on: thumb / track | ui | 3 | 5.62 | 4.58 |
  | dialog title / raised | text | 4.5 | 19.44 | 16.74 |
  | dialog description / raised | text | 4.5 | 4.59 | 4.68 |
  | Cancel label / raised | text | 4.5 | 19.44 | 16.74 |
  | Cancel border / raised | ui | 3 | 19.44 | 16.74 |
  | dialog Delete label / destructive fill | text | 4.5 | 5.62 | 4.58 |
  | focus ring (`border.focus`) / page | ui | 3 | 5.54 | 5.03 |
  | focus ring / dialog panel | ui | 3 | 5.54 | 4.65 |

  The filled buttons' own fills against the page are not scored. No contract applies there, and the label carries
  the control.
- **Keyboard path:** Tab goes Full name, Email, Save, Security alerts, Account activity, Product news, Delete
  account, which is the reading order. Each control shows its ring: a 2px `border.focus` outline at
  `focus.ring.offset` on the buttons and switches, and a 2px `border.focus` border on the fields
  (`focus.ring.offset-field` is 0). Enter on Delete account opens the dialog with `role="alertdialog"` and focus on
  Cancel. Tab moves to Delete account, and Tab again wraps back to Cancel. Escape closes the dialog and returns
  focus to the Delete account trigger. The switches are named by their row labels ("Security alerts" and so on),
  and a click anywhere on the row toggles the switch.
- **Reduced motion:** with motion allowed, the panel plays `p3-panel-in` (fade and scale) over 0.3s
  (`surface`), the scrim fades over 0.3s, the content fades over 0.2s (`fade`) and the panel closes over 0.2s
  (`surface.exit`). The thumb transitions `translate, background-color` over 0.2s (`move`). Under
  `prefers-reduced-motion: reduce`, the panel only fades (`p3-fade-in`) over 0.1s, the scrim and content fade over
  0.1s, the panel closes on a 0.1s fade, and the thumb transitions `background-color` only, over 0.1s, so it takes
  its new place at once. No reduced duration is zero.
- **Hover:** each hovered control's resolved fill equals the token it binds: Save →
  `interactive.neutral.fill.hover`, Delete → `interactive.destructive.fill.hover`, a checked switch →
  `interactive.primary.fill.hover`, and the input's border → `field.border.hover`. The outline Cancel's hover
  (`interactive.neutral.overlay.hover` plus `border.hover`) is in the CSS but was not measured.
- **Companion pass** (general web quality): the fields have `name`, `autocomplete` and a visible `<label>`, and the
  email field has `type="email"` and `spellcheck="false"`. Every control is a native button or input. The headings
  are ordered h1 then h2, and each section is a named region. `color-scheme` follows the mode, and the inputs use
  16px type (`type.body.md.default`), so iOS doesn't zoom on focus.

## 2. What I didn't build

- **The switch thumb glyph** (a check when on, a close mark when off). `switch-control` nests `icon/check` and
  `icon/close`, and this run has no Prism3 icon art (`icon-slots.json` names icons but carries no drawings). I
  left the glyph out rather than draw it with another icon set. The thumb's position and the track color carry
  the state.
- **What happens after Save.** The brief asks for a Save button, and there is no backend to save to. Save submits
  the form and does nothing else, so there is no confirmation message. Prism3's `toast` would carry one, but the
  brief doesn't ask for it, so I didn't add it.
- **What happens after Delete account.** Confirming closes the dialog and nothing else, for the same reason.
- **A light/dark control on the page.** The brief asks for light and dark, not for a switcher, so the page follows
  the operating system. A visible control would be one more component (such as `segmented-control`) that the brief
  doesn't name.
- **Tools the skills name that this run doesn't have.** The MCP (`list_components`, `get_component`,
  `export_theme`, `score_consumption`) and the CLI (`cli.ts --css`, `--component-specs`, `sd.ship.mjs`) are not
  available. In their place: the component catalog and pages under `prism3/components/`, the brand-neutral
  `component-contracts.json`, and a stock Style Dictionary build of the token CSS (below). The build can't be
  scored with `score_consumption`, because there is no `design.md` brief or BrandInput for ref-legacy and no MCP.

## 3. Owner questions still open

1. **Switches beside a Save button (an `avoidWhen` conflict, step 1).** The brief asks for "profile fields and a
   Save button" and "three notification switches" on one page. `switch-row`'s `avoidWhen` says a change committed
   by Save takes a `checkbox-row`, and that "the presence of that button anywhere in the flow is the tell". Which
   should it be?
   - **A (what I built):** the switches apply immediately, and Save is scoped to the profile fields only: it sits
     inside the profile `<form>`, the notification rows are outside it, and a line under "Notifications" says
     "Changes apply right away." This keeps the brief's switches and keeps each switch's contract (immediate
     effect), but a Save button still sits elsewhere in the flow.
   - **B:** three `checkbox-row`s inside the form, committed by the same Save. This follows the `avoidWhen` to the
     letter but drops the switches the brief names.
2. **The ref-legacy component settings.** The contracts I had are brand-neutral (`"brand": null`), so every
   binding is the default-brand one: `radius.md` buttons, outlined fields, comfortable density. Does ref-legacy set
   a `controlShape`, `fieldStyle` or density that moves any of them? A ref-legacy `--component-specs` export
   settles it.
3. **The switch thumb: 28px or 24px?** The contract binds `control.size.md.thumb`, which is 28px in this brand.
   `apps/studio/README.md` says the spec thumb is 24px. I built 28px, with the track's 2px stroke drawn inside
   the track.
4. **Copy.** The brief names no strings. I wrote the title ("Account settings"), the three setting names
   ("Security alerts", "Account activity", "Product news"), the section lines and the dialog text ("Delete your
   account?" / "This permanently deletes your profile, settings and notification preferences. You can't undo
   it."). Voice is the owner's call.
5. **The page's Delete account trigger is filled, the same as the confirm in the dialog.** Should the page
   trigger be `button-destructive` with `appearance="outline"` instead, so that the only filled red action is the
   final one?
6. **The dialog panel's shadow.** The dialog anatomy mentions a shadow, but the contract binds no `shadow.*` step.
   I drew none. Which step, if any?

Findings for the system, not questions for this page:

- **The installed theme writes self-references.** `npx shadcn add` of `ref-legacy.registry-item.json` writes 17
  self-references into `@theme inline` in `app/src/index.css`, such as
  `--motion-duration-press: var(--motion-duration-press)`. They come from the item's `cssVars.light` motion keys.
  The page doesn't use the `duration-<preset>` utilities, so I didn't check what they resolve to.
- **The field-message caption size.** `field-message` binds `type.caption.md.default`, which is 10px in
  ref-legacy. prism3-build-ui says the message "stays 11px at every size". It isn't used on this page.

## 4. Ledger

The ledger is in `LEDGER.md`, with all five headings (Used, Composed, Invented, Unsure and Stand-ins). In short,
every Prism3 component on the page is a shadcn stand-in, restyled to its contract:

- `button-neutral` and `button-destructive` → `Button`
- `text-field` → `Input` + `Label`
- `switch-row` → `Switch` in a label row
- `dialog` (alertdialog) + `button-group` → `AlertDialog`

Two things are still off spec: the switch has no thumb glyph, and the dialog has no shadow because the contract
names none.

## Theme setup (step 2), as done

1. **The registry item.** Installed with `npx shadcn@latest add ../prism3/shadcn/ref-legacy.registry-item.json`,
   after `shadcn init -b radix -t vite -p vega`. This writes the brand's colors, radius, font name and motion
   durations, plus the two focus rules and the reduced-motion block, into `app/src/index.css`. The plain
   `ref-legacy.css` was not used.
2. **The three stock class edits.** The Input's `dark:bg-input/30` is removed, and the Button `link` variant gets
   `dark:text-foreground`. The Alert edit is not applicable, because no Alert is installed.
3. **The token CSS.** Built into `app/src/styles/tokens/` by `app/tokens/sd.config.mjs` (`npm run tokens`), a
   stock Style Dictionary 5 run. It uses the `css` transform group and the `css/variables` format with
   `outputReferences`, and has no custom transforms, formats or filters. It reads `ref-legacy.web.base.tokens.json`
   and `ref-legacy.css-only.json`, plus one overlay per mode. The blocks are:
   - `:root, [data-theme="light"]`
   - `[data-theme="dark"]`, `[data-theme="hc-light"]` and `[data-theme="hc-dark"]`
   - dark under `@media (prefers-color-scheme: dark)` on `:root:not([data-theme])`
   - the reduced-motion media block, imported last

   Each block holds every token, so a mode switch never falls back. It is my stand-in for `cli.ts --css`, which
   this run doesn't have.
4. **One mode switch.** The inline `setMode` in `app/index.html` sets the class and `data-theme` together.
5. **The font.** Inter 400, 600 and 700 come from `@fontsource/inter`, under the exact family name `Inter`, and
   the render confirms it is the face on screen. Init had added `@fontsource-variable/inter`, whose family is
   `Inter Variable`, which the theme doesn't name, so I removed it.

## Hand-written CSS

Everything below is mine. Everything not listed came from `shadcn init`, the registry-item install, a stock
`shadcn add`, or the Style Dictionary build (`app/src/styles/tokens/*.css`, generated by stock Style Dictionary).
Paths are relative to `app/`.

### `src/index.css` (imports added after the registry install)

| Line | What | Why |
|---|---|---|
| 4–6 | `@import "@fontsource/inter/400.css"`, `600.css`, `700.css` | Load the brand face under the family name the theme names (step 2.5). The weights are those of `weight-role.default`, `emphasis` and `strong`. |
| 7–12 | `@import` of `./styles/tokens/base.css`, `dark.css`, `dark-system.css`, `hc-light.css`, `hc-dark.css`, `reduced-motion.css` | The token CSS beside the shadcn theme (step 2.3). Reduced motion is last, so it wins. |
| 13 | `@import "./styles/prism3-standins.css"` | The restyles below. |
| (removed) | the line `@import "@fontsource-variable/inter";` that init wrote | Its family `Inter Variable` isn't the theme's `Inter`. |

### `src/styles/prism3-standins.css` (every rule in the file is hand-written)

| Line | Rule | Why |
|---|---|---|
| 9–11 | `:root:not([data-theme])`, `[data-theme$="dark"]`, `[data-theme$="light"]` → `color-scheme` | Native controls and scrollbars follow the mode (tokens-README). |
| 15–20 | `body`: `background.primary`, `text.primary`, `type.body.md.default`, open letter spacing | The page surface and default ink from tokens. |
| 22–30 | `.p3-page`: `container.narrow` max width, centered, `space.500`/`space.300` padding, column with `space.600` gap; `box-sizing: content-box` | Page shell from layout tokens (Composed). Content-box keeps the content width at `container.narrow`. |
| 32–36 | `.p3-page-header`: column, `space.100` gap | Page header (Composed). |
| 38–42 | `.p3-page-title`: `type.title.lg.strong`, open letter spacing, `text.primary` | The h1. |
| 44–48 | `.p3-section`: column, `space.300` gap | Section layout. |
| 50–54 | `.p3-section-heading`: column, `space.050` gap | Heading plus its line. |
| 56–60 | `.p3-section-title`: `type.title.sm.strong`, open letter spacing, `text.primary` | The h2s. |
| 62–66 | `.p3-secondary-text`: `type.body.md.default`, open letter spacing, `text.secondary` | Section and page lines. |
| 68–73 | `.p3-form`: column, `space.300` gap, `align-items: flex-start` | The profile form. Save keeps its own width. |
| 75–78 | `.p3-switch-list`: column | Stacks the switch rows. |
| 82–87 | `.p3-text-field`: column, `space.100` gap, `align-self: stretch` | text-field container gap (spec `container.gap`). |
| 89–93 | `[data-slot="label"]`: `type.body.sm.default`, letter spacing, `text.primary` | field-label medium spec type and ink. |
| 95–107 | `[data-slot="input"]`: `box-sizing`, height `size.md.min-height`, `min-width: 120px`, padding `space.100`/`space.200`, hairline `field.border.rest` border, `radius.sm`, `field.fill`, `text.primary`, `type.body.md.default`, letter spacing, `box-shadow: none` | text-field control spec. `120px` is the spec's literal minWidth, which has no token. `box-shadow: none` drops the stock `shadow-xs`. |
| 108 | `[data-slot="input"]::placeholder` → `text.secondary` | Spec placeholder ink. |
| 109 | `[data-slot="input"]:hover` → `field.border.hover` | Spec hover stroke. |
| 110–116 | `[data-slot="input"]:focus-visible`: border `focus.ring.width` in `border.focus`; padding `calc(space + hairline − ring width)`; `outline: none` | Spec focus state: a 2px border at offset 0, with the padding reduced so the box doesn't grow. |
| 120–135 | `[data-size="md"][data-variant]`: `box-sizing`, height `size.md.height`, `min-width: 104px`, padding `space.100`/`space.200`, gap `space.100`, hairline transparent border, `radius.md`, `type.label.md.emphasis`, letter spacing, `box-shadow: none`, transition of color, border, background and `scale` on `motion.preset.state` | button-neutral and button-destructive medium spec. `104px` is the spec's derived minWidth, which has no token. The transition is the `hover` and `pressed/release` patterns. |
| 136–141 | `…:active`: `scale: 0.98` on `motion.preset.press` duration and easing | The `pressed` pattern. `0.98` is the pattern's own value. |
| 142–145 | `…:focus-visible`: outline `focus.ring.width` `focus.ring.style` `border.focus`, offset `focus.ring.offset` | The focus-ring spec. It has no transition. |
| 146–150 | `…:disabled`: `disabled.fill`, `disabled.on-fill`, `opacity: 1` | Spec disabled skin, replacing the stock `opacity-50` (not exercised on the page). |
| 152–157 | `[data-variant="neutral"]` rest, `:hover`, `:active` | button-neutral filled fills and on-fill. |
| 159–173 | `[data-variant="neutral-outline"]` rest, `:hover`, `:active` | button-neutral outline: stroke, text and overlay per state. |
| 175–180 | `[data-variant="destructive-filled"]` rest, `:hover`, `:active` | button-destructive filled fills and on-fill. |
| 184–193 | `.p3-switch-row`: flex, `space.150` gap, `size.md.height` min height, `space.100`/`space.0` padding, `cursor: pointer` | switch-row spec. The whole row is the target. |
| 194–202 | `.p3-switch-row-label`: `type.body.sm.default`, letter spacing, `text.primary`, `min-height: control.size.md.track`, centered | switch-row label type and ink, with the label line centered on the track. |
| 204–218 | `[data-slot="switch"]`: `box-sizing`, width `control.size.md.width`, height `control.size.md.track`, padding `control.size.md.inset`, `border: 0`, `radius.round`, `foreground.secondary` fill, inset `box-shadow` of `border-width.thick` in `interactive.neutral.border.rest`, transition on `motion.preset.move` | switch-control off track. The stroke is drawn inside, as in the design file, so the thumb doesn't move. |
| 219–224 | `[data-slot="switch"]:hover` and `:active` → neutral border hover and pressed | Spec off-state strokes. |
| 225–230 | `[data-state="checked"]` rest, `:hover`, `:active` → `interactive.primary.fill.selected`, `.hover`, `.pressed`; `box-shadow: none` | Spec on-state track (no stroke). |
| 231–234 | `[data-slot="switch"]:focus-visible` → focus-ring outline | The ring is on the track, never the thumb (switch-row a11y). |
| 236–246 | `[data-slot="switch-thumb"]`: `control.size.md.thumb` square, `radius.round`, `interactive.neutral.indicator.rest`, `translate: 0 0`, transition of `translate` and background on `motion.preset.move` | Spec thumb, plus the `switch/toggle` travel. |
| 247–250 | `[data-slot="switch-thumb"][data-state="checked"]`: `interactive.primary.on-fill`, `translate: calc(width − thumb − 2 × inset)` | Spec on thumb. The travel distance is computed from tokens. |
| 254–256 | `[data-slot="alert-dialog-overlay"]` → `scrim.default` | Dialog scrim. |
| 257–266 | `[data-slot="alert-dialog-content"]`: `box-sizing`, `width: min(400px, 100vw − 2 × space.300)`, padding `space.300`/`space.0`, gap `space.200`, `radius.2xl`, `foreground.raised`, `text.primary` | Dialog panel spec (center, small). `400px` is the spec's recommended small width, which has no token. The margin is my pick (Invented). |
| 267–270 | `[data-slot="alert-dialog-header"], [data-slot="alert-dialog-footer"]` → padding `space.0`/`space.300` | Header and footer side padding. |
| 271 | header gap `space.100` | Spec `titleBox` gap. |
| 272 | footer gap `space.150` | button-group inline gap. |
| 273–277 | `[data-slot="alert-dialog-title"]`: `type.label.lg.emphasis`, letter spacing, `text.primary` | Spec title. |
| 278–282 | `[data-slot="alert-dialog-description"]`: `type.body.md.default`, letter spacing, `text.secondary` | Spec description. |
| 286–289 | `@keyframes p3-fade-in`, `p3-fade-out`, `p3-panel-in`, `p3-panel-out` (opacity, and `scale: 0.96` for the panel) | The `dialog/enter` and `dialog/exit` tracks. `0.96` is the pattern's start scale. These are keyframes because Radix waits for an animation, not a transition, before it unmounts. |
| 291–302 | overlay and content `[data-state="open"]` / `[data-state="closed"]` → animation on `motion.preset.surface` and `surface.exit` duration and easing | Scrim and panel tracks. |
| 303–308 | `[data-slot="alert-dialog-content"][data-state=…] > *` → fade on `motion.preset.fade` and `fade.exit` | Content track. |
| 313–318 | `@media (prefers-reduced-motion: reduce)`: button `:active` `scale: none`; thumb transitions background only; panel animations swap to the fades | R7: each movement drops and the fades stay. Durations come from the token CSS's reduced block. |

### Stock component edits (`src/components/ui/`)

| File:line | Edit | Why |
|---|---|---|
| `button.tsx:7` | Removed from the base classes: `transition-all`, `focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50`, `active:not-aria-[haspopup]:translate-y-px` | R13: the stock motion goes. The stock box-shadow ring is replaced by the spec's focus ring. |
| `button.tsx:20` | `link` variant: added `dark:text-foreground` | The README's stock class edit (link under 4.5:1 in dark). |
| `button.tsx:21–23` | Added variants `neutral: ""`, `"neutral-outline": ""`, `"destructive-filled": ""` | Names for the Prism3 stand-ins. Each is styled in `prism3-standins.css` through `data-variant`. |
| `button.tsx:37` | Added size `md: ""` | The Prism3 medium size, styled through `data-size`. |
| `input.tsx:10` | Removed `dark:bg-input/30` (the README edit), `transition-[color,box-shadow]` (stock motion) and `focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50` (stock ring) | README placeholder contrast fix, R13, and the spec's own focus state. |
| `switch.tsx:19` | Root classes replaced with `peer group/switch relative inline-flex shrink-0 items-center outline-none data-disabled:cursor-not-allowed` | Dropped the stock sizes, colors, `shadow-xs`, `transition-all`, ring, the `after:` hit area (the row is the target) and `opacity-50`. |
| `switch.tsx:26` | Thumb classes replaced with `pointer-events-none block` | Dropped the stock size, color, `transition-transform` and translate classes. The spec thumb is in CSS. |
| `alert-dialog.tsx:39` | Overlay classes reduced to `fixed inset-0 z-50` | Dropped `bg-black/10`, the backdrop blur, `duration-100` and the stock `animate-in`/`animate-out` fades (R13). |
| `alert-dialog.tsx:61` | Content classes reduced to `group/alert-dialog-content fixed top-1/2 left-1/2 z-50 grid -translate-x-1/2 -translate-y-1/2 outline-none` | Dropped the stock width, gap, `rounded-xl`, `bg-popover`, padding, ring, `duration-100` and the zoom and fade animations. |
| `alert-dialog.tsx:78` | Header classes reduced to `grid` | Dropped the stock centered mobile header and media grid. The spec header is start-aligned. |
| `alert-dialog.tsx:94` | Footer classes replaced with `flex flex-row flex-wrap justify-end` | button-group inline: a row at the end edge, main action last, at every width (stock reversed and stacked on mobile). |
| `alert-dialog.tsx:126` | Title classes emptied (`""`) | Dropped `font-heading text-lg font-medium`. The spec type is in CSS. |
| `alert-dialog.tsx:142` | Description classes reduced to `text-pretty` | Dropped the stock `text-sm`, `text-balance` and `text-muted-foreground`. The spec type and ink are in CSS. |
| `label.tsx:13` | Removed `text-sm leading-none font-medium` | The field-label spec type is in CSS. |

### `src/App.tsx` (classNames and variant props)

| Line | What | Why |
|---|---|---|
| 36 | `className="p3-page"` on `<main>` | Page shell. |
| 37 | `className="p3-page-header"` | Page header. |
| 38 | `className="p3-page-title"` | h1. |
| 39, 76, 91 | `className="p3-secondary-text"` | Secondary lines. |
| 42, 73, 88 | `className="p3-section"` | Sections. |
| 43, 75, 90 | `className="p3-section-title"` | h2s. |
| 44 | `className="p3-form"` | Profile form. |
| 45, 55 | `className="p3-text-field"` | text-field containers. |
| 74, 89 | `className="p3-section-heading"` | Heading plus line. |
| 78 | `className="p3-switch-list"` | Switch rows. |
| 80 | `className="p3-switch-row"` on `<label>` | The switch-row. |
| 81 | `className="p3-switch-row-label"` | The switch-row label. |
| 67 | `variant="neutral" size="md"` on Save | button-neutral filled. |
| 98 | `variant="destructive-filled" size="md"` on the page trigger | button-destructive filled. |
| 111 | `variant="neutral-outline" size="md"` on Cancel | button-neutral outline (the routine action beside a destructive one). |
| 114 | `variant="destructive-filled" size="md"` on the confirm | button-destructive filled. |

No inline `style` attributes and no Tailwind arbitrary values were written by hand anywhere. Every Tailwind class
left in the components is stock, or is a stock class kept in one of the edits above.

### Not CSS, but hand-written and touching styling

- `index.html:8–21`: the inline `setMode` script, which sets `class="dark"` and `data-theme` together from
  `prefers-color-scheme` before paint (step 2.4).
- `tokens/sd.config.mjs`: the stock Style Dictionary configuration that generates `src/styles/tokens/*.css`. It
  sets the block selectors (`:root, [data-theme="light"]`, `[data-theme="<mode>"]`, the OS-dark media block and the
  reduced-motion media block).
