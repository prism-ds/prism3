# 06 — Surface & content colour model

**Status:** accepted and built; this is the model the engine emits (status updated 2026-12-24). It
was written as a proposal on 2026-06-29, so it still speaks of the layer it replaced as current.

> This rewrites the *semantic colour vocabulary* — the background / foreground /
> text / icon / action / border roles — not the primitive ramps or the generation
> engine. The OKLCH ramps, contrast-targeted step placement, white-label synthesis,
> and computed contracts all stay. What changes is **which roles we emit and what
> they mean**, driven by a UI-designer review of the generated style guide.

---

## 1. Why

The current semantic layer has four problems surfaced in review:

1. **Light surfaces are all white.** `background.primary…quaternary` converge to
   white in light mode (elevation carried by shadow). But designers reach for light
   greys constantly, and the model gave only *one* flat grey (`background.subtle`).
   Dark mode "lifts" to greys, light mode doesn't — an inconsistency with no payoff
   for the most common case.
2. **`foreground` is incoherent.** It means *neutral fill* (Ref Legacy's quirk), and its
   tiers don't form a ladder: `foreground.primary` = 950 (near-black), `secondary`
   = 200 (light grey). "One strong fill + two subtle fills" sharing an
   emphasis-implying name.
3. **Over-build.** A whole `elevation.*` colour group (`raised/overlay/floating` +
   component aliases) that mostly re-aliases surface tiers; a `sunken` surface; a
   `quaternary` tier; a duplicate disabled-link role.
4. **Naming drift.** The interactive role is the `action` palette but emits as
   `interactive`; `text.on-emphasis` doesn't say which surface it pairs with.

## 2. The mental model (and its lineage)

The container vocabulary has evolved deliberately:

- **Prism1** — `background` only; every fill was a background. CSS-aligned and
  simple, but the single fill set was **not deep enough**.
- **Prism2** — added `surface` for depth, but the `background` ↔ `surface`
  relationship was murky (which goes on which?).
- **Prism3** — keeps Prism2's two-layer depth but renames the second layer so the
  **stacking relationship is legible in the names**: `background` is the canvas,
  `foreground` is what sits on it.

So the committed model is four conceptual layers:

| Layer | Role | What it is |
|---|---|---|
| **`background`** | the canvas | non-functional base surfaces — the page itself |
| **`foreground`** | surfaces on the canvas | the functional fill/surface layer — cards, panels, chips, buttons, semantic fills (Prism2's `surface`, renamed) |
| **`text` / `icon`** | ink | content drawn *on* a surface; split only because they carry different contrast floors (4.5:1 vs an optional 3:1 for icons) |
| **`action`** | interactive | the one interactive fill + its states (kept top-level per Prism2 + KB 31) |
| **`border`** | edges | neutral, semantic, and focus borders |

**The relationship rule:** `foreground.primary` sits on `background.primary`, and
they are different shades. The engine resolves foreground steps to stay legible
against whichever background tier they're placed on.

`foreground` *is* the fills — there is no separate `foreground.fill.*`. Ink is
never `foreground`; it is `text` / `icon`.

## 3. The model in full

### `background.*` — the canvas (thin, page-level)

| token | light | dark | meaning |
|---|---|---|---|
| `background.primary` | white | neutral.900 (950 until #5792) | the page (the usual default) |
| `background.secondary` | ~neutral.50 | neutral.850 | a slightly greyer page / page band |
| `background.tertiary` | ~neutral.100 | neutral.800 | a third page-level step (reserve) |
| `inverse.background.primary` | neutral.950 | white | inverse page context (a dark band on a light page) |
| `inverse.background.secondary` | neutral.900 | ~neutral.50 | inverse, second step |
| `inverse.background.tertiary` | neutral.850 | ~neutral.100 | inverse, third step |

Capped at tertiary; **no `quaternary`, no `sunken`, no neutral `subtle`.** `inverse`
is a parallel sibling ladder, not a `.default`/`.inverse` split on every leaf — and
since #1140 the whole ladder hangs off **one** top-level `inverse.` group rather than
a marker inside each family, so the inverse form of any role is `inverse.` + its name.

### `foreground.*` — surfaces & fills on the canvas (the deep layer)

| token | light | dark | meaning |
|---|---|---|---|
| `foreground.primary` | ~white/neutral.25 | neutral.850 | the default surface placed on the page (a card) |
| `foreground.secondary` | neutral.100 on a white page (050 until #6691) | neutral.800 | a second surface (a panel / nested) |
| `foreground.tertiary` | neutral.150 on a white page (100 until #6691) | neutral.750 | a third surface step |
| `inverse.foreground.primary…tertiary` | neutral.900…700 | … | dark surfaces in light mode (the strong/bold neutral fill; ex-`foreground.primary=950` lands here) |
| `foreground.{brand,success,warning,danger,info}` | semantic.600 | … | **bold** solid semantic fills (filled badge / banner / button) |
| `foreground.{…}-subtle` | semantic.025 on a white page; the solid fill at `opacity.10` on a tinted one lighter than neutral 400 (#5976) | the solid fill at `opacity.20` (#5792) | **subtle** semantic tints (light-red banner surface, etc.) |

Tonal **in both modes** — surfaces step in tone; **shadow is additive** for things
that genuinely float (a dialog = a foreground surface + `shadow.lg`), not the sole
differentiator. This is what gives light mode its greys and makes light/dark
consistent.

### `text.*` / `icon.*` — ink

| token | meaning |
|---|---|
| `text.primary / secondary` | neutral ink, descending emphasis (both legible on the surface). Text has no third tier (#6693, below) |
| `icon.tertiary` | the quietest neutral icon, 3:1 (4.5:1 in high contrast). Icons only: it has no text twin |
| `text.disabled` | disabled / inactive ink |
| `text.{brand,success,warning,danger,info}` | **bold** semantic ink |
| `text.{…}-subtle` | **subtle / muted** semantic ink (the "quiet danger") — gated at the **large-text / non-text bar** (3:1, 4.5:1 in HC), not the 4.5:1 the bold form clears, so it is for large text and non-text accents rather than body copy (#570). **Opt-in, off by default** since #5185 slice B (owner, 2026-12-08): emitted, with its `icon.` and `inverse.` forms, only for a brand that sets `statusSubtleInks: true`. No component reads it |
| `text.on-{semantic}` (e.g. `on-brand`/`on-success`/`on-danger`) | ink for *on top of* a solid semantic fill (paired contrast) |
| `inverse.text.*` | ink on an inverse surface — the same ladder as `text.*` above, relocated under the single `inverse.` group (#1140). It was `text.on-emphasis`, then `text.on-inverse` (#891); the `on-` is **gone** because the `inverse.` prefix already carries "on the inverse surface", and `on-` now takes only a GROUND — a fill (`on-fill`) or a status colour (`text.on-brand`) |
| `text.link.{default,hover,visited,focused}` | interactive text (links) — **no `disabled`** (a disabled link is an anti-pattern) |

`icon.*` mirrors `text.*`, name for name, diverging only when `iconContrast: '3:1'` lets
secondary/semantic icons resolve against the WCAG 1.4.11 non-text floor. `icon.tertiary` is the
one icon tier with no text beside it, so it mirrors nothing under either setting.

#### Decided (2026-12-26, #6693): text has two tiers, and the third is for icons only (Q-VB4 C)

Owner decision Q-VB4 C on #3928. It replaces the text half of Q-TC4 A, which kept `text.tertiary`
for consumers.

- **What goes.** `text.tertiary` and `inverse.text.tertiary`, from every output. `icon.tertiary` and
  `inverse.icon.tertiary` stay, with the same values and the same 3:1 bar (4.5:1 in high contrast).
- **Why.** The color reached 3:1, which WCAG allows for large text only (24px, or 18.67px bold). No
  component used it for text. At 4.5:1 it would have been `text.secondary` again.
- **The quietest text is `text.secondary`.** There is no replacement name, and Prism3 has no
  consumers to migrate (`docs/30`, Decided 2026-12-26).
- **A color a brand saved on the old name** is kept in its input and draws nothing. It used to color
  `icon.tertiary` too, and no longer does: that icon takes its own derived color, or its own pick.

#### The contrast floor is the one text promise (Q689 A, 2026-10-25)

Every floor-gated ink (the secondary, status and link inks, text and icon, the tertiary icon, and their
`inverse.` twins) is picked as the least step that clears its bar on the **contrast floor
surface**, and is promised that bar on the floor and on every surface nearer the page. Nothing
deeper carries a text promise, by design.

| Ground | Floor surface (default) | Deeper, no text promise |
|---|---|---|
| page | `background.secondary` (= `foreground.primary`): `neutral.050` light, `neutral.850` dark | `background.tertiary` (= `foreground.secondary`), `foreground.tertiary` |
| inverse band | `inverse.background.secondary` | `inverse.background.tertiary`, `inverse.foreground.secondary`, `inverse.foreground.tertiary` |

- **The floor is a lever.** `surfaces.<mode>.floorStep` names it on the page; the band's floor is
  its own second tier, moved by `surfaces.<mode>.inverseSecondary`. A brand that needs text on a
  deeper surface moves the floor there, and every floor-gated ink re-derives to clear it. HC
  modes follow the floor their family declares (§4). With none declared, high contrast light uses
  light's, and high contrast dark uses its raised panel, `neutral.850` (#5792), or the brand's own
  dark floor where that is lighter.
- **Why the least step.** An ink that just clears the floor leaves the brand the most room to
  run light. Holding every ink on the deepest tier would darken links and secondary text in
  every brand for surfaces most layouts never put text on.
- **No ink moves for this decision.** It replaces Q2991.1 A, which stepped links darker to clear
  `background.tertiary`. Q419 A stands as narrowed: the primary and link inks also clear the
  surfaces components place them on (`background.primary`, `foreground.primary` and the five
  `foreground.<status>-subtle` tints).
- **Where it is stated and gated.** Each floor-gated ink's `.ai.json` `avoid_when` names the
  deeper surfaces for its brand, computed from the resolved values. `test.ts` (Q689) measures
  every corpus brand and mode: each floor-gated ink clears its bar on the floor and on every
  surface nearer the page, and with the floor one step deeper (`floorStep`, and
  `inverseSecondary` on the band) every ink re-derives to clear the new floor.
- **In dark, supporting text aims higher (Q5792.3 B, 2026-12-22).** Secondary text, placeholders
  and the status and brand words take the first step that reaches **6:1** on the floor, not the
  least step that clears 4.5:1. It is an aim: the bar a check holds, and the bar a brand's own pick
  is measured by, stays 4.5:1. Links, icons held to 3:1, light, high contrast and the
  inverse band keep the least step.
- **One exception: `secondaryTextGround: page`**, recorded in the next section.

#### Decided (2026-10-31, #3221): the reference brand's secondary text is fitted on the page

Owner decision Q-TXT1 A, with its refinements on #3212.

- **The decision.** The reference brand's `color.text.secondary` is the lightest neutral step that still clears
  the 4.5:1 body bar on `background.primary` (white in light), about 4.6:1, instead of the floor. The brand's
  designs run placeholders and secondary copy lighter (their `#999` fails at 2.85:1).
- **The mechanism.** The optional brand input `secondaryTextGround: floor | page`, default `floor` (#3212). A
  brand that sets `page` fits the page's `text.secondary` and `icon.secondary` on `background.primary`.
  Placeholders stay on `text.secondary`. (`text.tertiary` stayed at 3:1 until #6693 removed it.)
- **Light and dark only** (Q3212.3 B). HC and the inverse band keep the floor fit.
- **The accepted shortfall** (Q3212.1 A). Secondary text no longer clears 4.5:1 on `background.secondary` or on
  the card in this brand (3.78:1 in light). Those two inks are promised on `background.primary` only (their
  `sits_on`), and the `.ai.json` per-surface wording moves from `avoid_when` to `when_to_use` ("Below 4.5:1 on
  …").
- **The test** (Q3212.2 A) pins "the lightest neutral step clearing the mode's body bar on the page". The
  4.5–4.8:1 band applies in light only.
- **In dark it aims for 6:1 too** (Q5792.3 B, 2026-12-22), on the page: `neutral.350`, 6.4:1 there and 5.7:1 on a
  card. Without that, the lighter dark page would have left it at 4.2:1 on cards.
- **Around it.** Divider's label stays `text.secondary`, its 1.4.3 line qualified to the surfaces its color's
  metadata lists (Q3212.6 A). `secondaryTextGround` is not a lever (Q3212.7 A). The `prism3-build-ui` skill states
  the exception generally: read `sits_on` (Q3212.8 A).

#### Decided (2026-12-22, #3103): white is the default Dialog surface

Owner decision, amending Q3049.4 on #3049, which made the card the default.

- **The decision.** An unset `raisedSurface` reads as `white`. `card` and `page` stay as options, and a brand that
  has set one keeps it.
- **What it moves.** `color.foreground.raised` in light and high contrast light. Dialog, Popover and Menu all fill
  their panel with it, so all three turn white. High contrast light was already white in every example brand.
  The shadcn/ui and Tailwind themes' `popover` binds it too since #5812 (owner decision, 2026-12-22), so it follows
  the same setting.
- **What it leaves.** Dark, where the panel holds the card surface whatever the setting says, or one step past it on a
  black page (#5976, below), and high contrast dark, which has its own step (#5792, below).
  Their values are decided on #5792.
- **No border on dialogs** (owner, 2026-12-22, #3103). The panel separates from the page by its surface, its shadow
  and the scrim. Popover and Menu keep the hairline edge they have.
- **A card override no longer reaches the panel by default.** An override of `foreground.primary` carries to
  `foreground.raised` only where the panel holds the card: in dark, and in light under `raisedSurface: card`.

### `interactive.<color>.*` — interactive

> **Superseded naming:** this section originally specified a top-level `action.*`
> family (see §6 decision 1 below). The as-built model instead ships
> `interactive.<color>.*` — see `01-token-architecture.md` §4.1 and the engine
> README. Kept here for the historical decision record.

`interactive.<color>.fill.{rest, hover, pressed, focused, selected}` (+ `on-fill`,
`text`, `border`, `overlay.*`) across `primary`/`neutral`/`destructive` (+ opt-in
`accent`) — the interactive fill and its states. Kept top-level (Prism2 + KB 31
both do this). The disabled case is the cross-cutting `disabled.*` family (one
treatment for any intent), not a per-family `.disabled` state. `text.link.*`
and `border.focus` are its text/border expressions.

### `border.*` — edges

`border.primary / secondary / tertiary` (neutral), `border.{semantic}`, `border.focus`
(the focus ring colour) and `inverse.border.focus` (the same ring, for elements on an
inverse surface). In **high contrast** the border targets escalate (≥4.5:1)
because borders — not surface tints — carry structure in HC (see §4).

**`border.tertiary` is as heavy as a field's border** (owner Q-BT1 A, 2026-12-26, #6691). It is the quietest step that clears
3:1 on the surfaces `field.border.rest` does: the page and `background.secondary` in light, with the second and third surfaces
added in dark. That is neutral 450 in light and dark. It cleared 3:1 on every page and card surface before (#2498), which made
it 500 in light, heavier than the fields beside it. In light it can now be just under 3:1 on `background.tertiary` (2.97:1 in
Prism3) and on the second and third card surfaces. The line in Steps holds to the same surfaces (owner 4A, 2026-12-27). High contrast doesn't change.

The neutral ladder runs to **tertiary** since #1140, on both grounds. It was the only
surface/ink category stopping at secondary, and the rung it lacked is the *strongest*
one: `primary` is the mode's border target, `secondary` is ×2.2, `tertiary` ×2.2 again.
There is no `inverse.border.default` — the old `border.inverse.default` was
byte-identical to `border.inverse.primary` in both light and dark, so #1140 dropped it
rather than carry two names for one value.

The focus ring is split by ground rather than shared because one value cannot clear
3:1 on both: the page-gated ring measured **2.09:1 (hc-light) / 2.40:1 (hc-dark)**
against `inverse.background.primary` — failing SC 1.4.11 worst in the two modes whose
purpose is serving users who most depend on seeing focus. Both halves are gated at the
non-text floor, *not* at `inverse.border.*`'s decorative target: a focus indicator keeps
its accessibility bar in every context (#573).

## 4. Per-mode resolution

- **Light & dark are now symmetric:** both step surfaces tonally. Light no longer
  converges to white; dark keeps its lift. Shadow is an additive elevation cue in
  both: in dark it is black at 2.5 times light's strength (#5792).
- **High contrast carries elevation by border, not surface.** `background` and
  `foreground` tiers collapse toward the base in HC (they're indistinguishable as
  near-base tints anyway), and the HC-escalated `border.*` does the separating. (This
  generalises the earlier hc-dark fix to the new two-layer model.) **One exception (Q5792.6 F,
  2026-12-22): in high contrast dark a raised surface is `neutral.850`,** below.
- **The relationship rule is a resolution constraint:** a `foreground` tier is
  resolved to read against the `background` tier it sits on; `text`/`icon` against
  the surface they're on; saturated fills against the most-tinted supported surface
  (the existing floor rule). Contrast contracts continue to gate every step.

## 5. What changes (migration)

| Current | New | Note |
|---|---|---|
| `background.primary…quaternary` (white in light) | `background.primary/secondary/tertiary` **tonal** | cap at tertiary; light gets greys |
| `background.subtle` (neutral) | *removed* | the tonal ladder is the grouping greys |
| `background.sunken` | *removed* | recessed = a tier + `shadow.inset` + border |
| `background.{semantic}-subtle` | `foreground.{semantic}-subtle` | colored container surfaces move to the foreground (fill) layer |
| `background.inverse` | `background.inverse.{primary,secondary,tertiary}` | sibling ladder |
| `foreground.primary=950` ("strong fill") | `foreground.inverse.primary` | it was a dark surface, mislabeled |
| `foreground.secondary/tertiary` (light fills) | `foreground.secondary/tertiary` (coherent tonal ladder) | now a real ladder |
| `foreground.interactive.*` | `action.*` | rename + relocate |
| `foreground.danger.*` | `foreground.danger` (+ states) / `text.danger` | destructive fill stays stateful |
| `elevation.*` (surface + shadow + component aliases) | *removed* | elevation = a tier + a shadow, composed at the component layer |
| `text/icon.interactive.*` (links) | `text/icon.link.*` | rename; `disabled` already dropped |
| `text/icon.on-emphasis` | `text/icon.on-inverse` | clarity |

Already shipped on `claude/semantic-color-refinements` (independent of this rework):
the disabled-link removal and the first hc-elevation fix.

## 6. Decisions (resolved 2026-06-29)

1. **`action` placement** — ✅ **top-level `action.*`** (Prism2 + KB).
2. **`-subtle` syntax** — ✅ **flat suffix** (`foreground.danger-subtle`,
   `text.danger-subtle`).
3. **`background.tertiary`** — ✅ **keep** the third page step.
4. **Exact light surface steps** — go with the engine's recommended values; **tune
   visually** once the style guide renders the new model.

## 6b. Harshness & `on-disabled` (2026-06-29 follow-up)

A second UI-designer review pass, validated against a field survey (Material,
Carbon, Apple HIG, Tailwind, Primer) + KB 31 §halation/§tint-not-black:

- **No pure extremes in standard modes.** Pure black reads muddy/heavy and pure
  white halates on a dark ground. So **inverse surfaces** resolve to `neutral.950`
  (light) / `neutral.025` (dark) instead of `#000`/`#fff`, and the **`on-*`
  contrast pick** uses the near-extreme. The one kept pure extreme is the **light
  base page** (`background.primary` = white — universal, not perceived as harsh);
  dark mode keeps **no** pure extremes (base `neutral.900` since #5792, below; it was
  `neutral.950` — field-aligned: M3 `#121212`, Carbon `#161616`, Tailwind `#0a0a0a`).
- **White vs black is asymmetric but both soften.** Pure white survives in **light**
  on-fill text (a coloured fill isn't a dark ground); **dark** mode softens white
  → `neutral.025` (halation, which Material codifies as 87% white). Black always
  softens → `neutral.950`.
- **HC keeps the pure extremes.** Softening can *hurt* low-vision users (who often
  read pure black better), so `hc-light`/`hc-dark` retain pure black & white for
  maximum contrast — with a pure-extreme fallback in standard modes too if a
  softened `on-*` pick can't clear AA on a given fill.
- **`disabled.on-fill`** — a dedicated color for the label, icon or mark on a
  **disabled fill** (Carbon's `text-on-color-disabled`), resolved against that
  fill (not the page) so it stays muted-but-legible (clears the disabled target,
  ~3:1). One cross-cutting token covers every disabled fill (interactive states
  and `foreground.danger` alike) rather than a token per family. The rest of the
  field uses a blanket disabled-opacity rule; the dedicated token is the more
  rigorous model.

#### Decided (2026-12-22, #5792): the dark page starts at neutral 900, and main text on it is neutral 050

Owner decisions Q5792.1 B, .2 B and .3 B, after a review of nine published systems.

- **The page.** With no page declared, dark starts at `neutral.900`, not 950, and every tier above it moves one
  step. Seven of the nine systems start lighter than 950, and it left cards and shadows little room to show. A
  brand that declares `surfaces.dark.base` keeps its page.
- **The gray fills follow it.** The gray button and the disabled fill sit two and three steps past the page (800 and
  750), or they would be the card's own color. Over a 950 or black page they sit at 850 and 800.
  On a page a brand sets at 800 or lighter, the button stays at 850, or its pressed label would miss 4.5:1.
  The disabled fill was one step lighter, the color of a hovered gray button, until #6025 (owner Q6025.1 A, 2026-12-26).
- **Field and switch edges reach 3:1 on the grays too.** In dark, `field.border.rest` and the danger, warning and
  success borders clear 3:1 on `foreground.secondary` and `foreground.tertiary` as well as on the page (#6283, owner
  Q6283.1 A, 2026-12-26; a black page did first, #5976).
- **Main text.** `text.primary`, `icon.primary` and the neutral button's ink are `neutral.050`, 14.8:1 on the page.
  The softened white of the inverse band and of labels on fills stays `neutral.025`.
- **Supporting text** aims for 6:1 (above).
- **A declared floor from the old page.** `surfaces.dark.floorStep: 950` with no page of its own meant "the floor is
  the page". It still does: the floor is the page the mode now starts from. A floor off a page the brand declared is
  refused, as before.
- **High contrast dark's page stays black.** Its floor and tint follow its raised panel (next section).

#### Decided (2026-12-22, #5792): raised surfaces in high contrast dark are neutral 850, and dark shadows are black at 2.5 times light's strength

Owner decision Q5792.6 B and F. Dialogs have no border (#3103), so the surface and the shadow have to separate them.

- **The panel.** In high contrast dark `foreground.raised` (a dialog, menu or popover) is `neutral.850`, 1.32:1 off a
  page and card that stay pure black, where neither a shadow nor the scrim can show. This is the one exception to
  "high contrast carries elevation by border, not surface" (§4).
- **Every color clears its limit there.** The panel is high contrast dark's contrast floor, and colors fitted on the
  page or a card (field and brand borders, the destructive ink, an accent's ink, the slider's rail) are held to their
  limit on it too. The gray button, the disabled fill and the quiet status tints step from it, to 800, 700 and 850.
- **The shadow.** In every dark mode each layer is black at 2.5 times light's alpha, the inset too. It was reduced and
  tinted. A dark mode that sets its own `shadow.tint` keeps its color; the strength is not a setting.

#### Decided (2026-12-23, #5976): a black dark page lifts its menus and dialogs one step above the card

Owner decision Q-BL3.3 A. A brand that sets `surfaces.dark.base: black` had its second tier, card, menu and dialog on one
step, 950, where no shadow shows on the page.

- **The panel.** `foreground.raised` is the step past the card there: 900 over a 950 card.
- **Every color clears its limit there.** The panel is that mode's contrast floor, as in high contrast dark. In practice
  the success text and icon go one step lighter, and a red brand's danger border. A deep brand color's links and text
  buttons do too, to stay readable on a status background inside a dialog. Button fills don't move.
- **The tracks step up too** (owner decision Q-BL3.6 A, 2026-12-24). `foreground.secondary` is 850 and `foreground.tertiary`
  800, or a progress or tab track would be the dialog's own color. A field's or switch's edge must still reach 3:1 drawn
  on either, so `field.border.*` steps lighter, and so do the danger, warning and success borders a field takes in those
  states. The status borders are shared, so banners and badges on that page get them as well.
- **Only a black page.** At 950 the card and menu already stand off the page, and the owner declined to move them. Every
  other dark page keeps its panel on the card.
- **A brand's own colors win.** An override of `foreground.raised` stays, and one of the card still carries the panel.
  Either one turns the lift off in that mode, grays and edges included, so the brand keeps every color it had.

#### Decided (2026-12-24, #5976): a light page can use any palette the brand has, with white cards above it

The owner's decision of 2026-12-24, in place of an `off-white` option (Q-P4.7 to .10, withdrawn before it shipped). The gray
steps lose their tint toward white and start far apart, so a page at 050 was a mid gray with a darker card on it.

- **The page.** `surfaces.light.base` takes `{ palette, step }`, as the inverse section does: any palette but a status one. A brand that
  wants an exact page adds a palette from its own grays, pins the lightest ones, and names a step. No new color names.
- **How light.** The step is 90% light or more. There every contrast check holds, whatever the palette's hue and strength;
  under it the slider's track is the first to miss. A darker step is refused, and the message names the darkest that works.
- **Its two quieter tiers** are the next steps down that palette that a person can tell apart. A brand's pinned grays can sit
  close together, so a step that looks like the one before is passed over. Either tier can be set, on any palette.
- **Above it.** Cards are white, and so are dialogs and menus by default. The second and
  third surfaces are both the page's third tier, so a skeleton and the tracks of progress, a segmented control and a switch show on
  the page and on a card. Harbor's page is 1.06:1 from its card, so the card's border and
  shadow carry it. The divider never falls under its 1.4:1 target here.
- **High contrast light** is what a white page gives, floor included.
- **A brand's own colors win:** its tiers, card, dialog, divider and status colors, as on any page.
- **Dark stays on the grays.** A dark page's cards, panel and gray buttons are steps of the gray ramp, so naming another palette
  there needs its own design. It is refused in words.
- **A gray page by number keeps its gray cards.** `base: 50` is unchanged, and so is the neutral palette by name.
- **An added brand** brings the palette its page or inverse section is on, though the file has none by that name.
- **Harbor**, whose brief asks for a warm off-white, has a warm gray palette, `sand`, for its page.

#### Decided (2026-12-27, #6691): on a white page the second and third surfaces are 100 and 150

Owner decision 2B. With 050 at its own lightness (§6d), a selected segment on an 050 track was 1.06:1 from it, too faint to see.

- **The surfaces.** `foreground.secondary` is 100 and `foreground.tertiary` is 150. They fill the track of a segmented control,
  of progress and of a switch that is off, a quiet neutral badge, and a skeleton. The card stays at 025.
- **What it gives in Prism3's light.** The segment is 1.21:1 from its track, which was 1.13:1 before the palette moved.
- **Only a white page.** On any other page the surfaces are the next steps past the page, as before. The page's own tiers don't move.
- **The card's border** is 100 in Prism3, which the brand file sets. It was 050.

#### Decided (2026-12-23, #5976): on a gray light page, quiet status backgrounds are the status color at 10%

Owner decisions Q-R10.7 B and Q-BL3.1 A. They took the first ramp step past the page, so the darker the page, the more
vivid they were: mint, orange, pink and sky banners on a page at 100.

- **The wash.** `foreground.{brand,success,warning,danger,info}-subtle` is that mode's solid fill at `opacity.10`, as dark's
  is at `opacity.20`. It stands off the page about as far as before, 1.12:1, without the vivid color.
- **Where.** Light, and an added brand's light, when the page is a gray step lighter than 400. From 400 down the solid step
  stays: dialogs are white there, and no text color reads on the wash over both. A white page keeps its solid 025 step, and
  high contrast light, whose page is white, does too (#6023).
- **Every ink keeps its limit** on the blend over the page, its second tier, a card and a dialog, so some step darker.
- **A brand's own colors win.** An override of the background stays solid, and one of the solid fill carries the wash.

## 6c. Brand ramps hold their color strength (2026-12-23, #5976)

#### Decided (2026-12-23, #5976): a brand ramp holds its brand color's strength, step for step at the same lightness

Review 10 on #5976 found that the step a button needs is dull. A ramp's color strength peaked at the brand color
and fell away from it, so a pastel rose's light button was gray-mauve and a navy's dark button was slate.

- **The rule (owner Q-R10.1, Q-BL1 C).** The primary ramp and each added brand color's ramp hold the brand color's
  own chroma through the middle of the ramp, lifted by the square root of how much more chroma sRGB shows at that
  step than at the brand color's lightness, and capped at three times the brand color's chroma and at the gamut.
- **The ends stay quiet.** The hold fades out between OKLCH lightness 0.60 and 0.93 toward white, and between 0.32
  and 0.16 toward black, so the lightest steps, which quiet backgrounds use, are the arc's.
- **Lightness does not move.** Each unpinned step is solved to the luminance the arc gives it, so every contrast
  ratio a mode measures holds and the modes pick the steps they picked before. The brand color's step is exact.
  The emitted hex is then matched to the arc step's hex, within one unit a channel, and what rounding leaves goes
  the safe way: a step lighter than 500 is never darker than the arc's, and a step darker than 500 never lighter.
- **One hue per ramp (Q-BL2 A).** A yellow's darker steps stay on the yellow's hue. A color already at the edge of
  sRGB, such as a neon's darker steps, has no strength left to hold and does not move.
- **Not held:** the gray ramp, pinned or not, the success, warning and info ramps, and the reference brand's
  measured ramps. A red brand's danger color is a copy of its own ramp, so it holds with it. An extra
  pinned color is still checked against the arc, so no pin is newly refused or newly accepted.
- **Keeping the ramp as it was (Q-BL3 B).** `rampStrength: classic` in the brand input builds the ramps as they
  were, value for value. `held` is the default. The owner chose the name (2026-12-23).
  It is not a lever. The reference redesign seed sets `classic`.
- **Deep brands in dark (Q-R10.3 B)** follow from the rule: the same step, from the richer ramp.

Measured on 214 brands in light, dark and both high contrast modes before the build: no contrast check that
passed failed, and no floor changed. Pictures and numbers: #5976, "Brand look, part 1".

## 6d. The pale steps sit where their names say (2026-12-26, #3928)

#### Decided (2026-12-26, #3928): 050 is at the lightness its name says, and the steps after it space out evenly

Owner decision Q-VB2 B. A step's name gives its CIE L*: 100 minus a tenth of the number, so 050 is 95. It was read off the line
from 025 to 500, which left it at 92, a jump from 025 of about twice what the names say.

- **The rule.** Every generated ramp places 050 at L* 95, and the steps from there to the next fixed point (500, the brand
  color or a pinned color) space out evenly. Prism3's gray 050 goes from `#e9e9e9` to `#f0f1f1`, and 100 from `#dbdbdc` to `#e2e2e3`.
- **A brand's exact colors don't move.** The brand color and pinned colors stay on their steps. Where a brand color
  sits on 025 but is nearer 050's lightness, or is lighter than 050 on a later step, 050 stays on the old line.
- **The steps modes pick can change,** because each is still the first that clears its bar. Every contrast bar holds in every
  mode of every example brand.
- **The reference brand** (owner 1A, 2026-12-27, #6691). Its red 150 and 200 and its amber 150 are listed as known differences
  from the hand-built palette. Their lightness now matches it, and its color there is stronger than one ramp gives.
- **Exact brand color on a button** (owner 3A, 2026-12-27, #6691). `exactBrandColor` acts on a color too bright to stand 3:1 off
  the page. The page's quieter tiers are lighter now, so a color just under that limit clears it, and takes the usual one
  step darker for a white label.

## 7. Engine impact

- **`modes.ts`** — the bulk: rewrite the role set (background/foreground/text/icon/
  action/border), the tonal ladders, the inverse ladders, the per-mode + HC
  resolution. Remove the elevation block.
- **`ai-metadata.ts`** — regenerate the role descriptions / `when_to_use` for the
  new vocabulary; the `aliased_by` graph recomputes automatically.
- **`test.ts`** — update the semantic invariants (role presence, the
  foreground-reads-on-background relationship, the tonal-ladder direction, HC
  border-carries-elevation).
- **`visualize.ts`** — the semantic-roles section reflects the new groups; add a
  light-grey ladder readout.
- **docs** — `01-token-architecture` §4.1 and `00-progress` updated; this file
  becomes the reference once accepted.
- **outputs** — regenerate `out/*` and the modes-report.

## 7b. As-built: two-tier colour naming + mode encoding (locked)

Settled during a style-guide review (do not re-litigate):

**Two colour tiers, named for what they are.**
- **`palette.*`** — the colour **primitives** (ramps, `white`/`black`, alpha). Private:
  reach them through a role, never raw. (Was `color.*`.)
- **`color.*`** — the **semantic role** layer consumers use (background / foreground /
  text / icon / action / border …). (Was `semantic.*`.)

The word *semantic* is a tier concept, not a name segment — it never appears in a
token path (matches the KB's `surface/action/primary` convention, which leads with the
category). The tier a designer reaches for gets the intuitive name (`color.*`); the
reference tier gets `palette.*` (the Material/Tokens-Studio ref-vs-sys split).

**Mode is a value dimension, not a name segment.** Each `color.*` role is **one
mode-agnostic token**. The `light` value is canonical in `$value`; `dark`, `hc-light`,
and `hc-dark` are value overrides in `$extensions.prism3.modes.<mode>` (each carrying
its own `contrast`/`against`/`min` contract). This matches how `shadow` already encodes
its dark variant, and maps 1:1 to a **single Figma colour variable** with Light/Dark/
HC-Light/HC-Dark modes — the earlier `semantic.<mode>.…` name-nesting is gone. A
`figma: { collection: 'color', modes: [...] }` directive on each role tells the exporter
how to materialize it. Rejected the alternative (mode in the token name) because it
breaks the "same name, different value per mode" expectation and fights the Figma
round-trip. 4 flat modes for now; a 2×2 (theme × contrast) collection split is a noted
future refinement.

## 8. Note back to the KB

This **reaffirms** the KB's committed `background`/`foreground` antonym decision
(31-color-systems §"the semantic role vocabulary") — it does not drop it. Worth
sharing back: the clarification that **`foreground` = the surface/fill layer**
(Prism2's `surface`, not ink), that the elevation/surface split collapses to "tier
+ shadow," and that light-mode surfaces should be tonal (the all-white-light model
under-serves practitioners). Candidate refinement to 31's surface guidance.
