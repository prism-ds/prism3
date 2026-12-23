---
name: prism3-theme
description: >-
  Author a Prism3 brand — turn a brand brief into a `design.md` the engine
  compiles into a full, contrast-verified token system. Teaches the input
  contract (pin the brand's exact anchors in OKLCH, let the engine derive
  ramps / modes / contrast), the adjective → lever mapping, and the compile
  loop (run the CLI, read the contract results, fix the input, re-run). The
  authoring counterpart to prism3-build-ui.
# Opts this skill into the COVERAGE check (packages/engine/lint-skills.ts): every top-level BrandInput
# property must appear somewhere below, or be named in `omits:`. Declared rather than inferred, so
# a skill states what it claims to document instead of the gate guessing from prose.
documents: brandInput
# Deliberately out of scope for a BRIEF-authoring skill: the per-mode override layer and the
# fine-tuning knobs are studio work done after a theme exists, not things a brand brief states.
omits: customModes, overrides, modeAnchors, modeLevers, modePalettes, roleColors, disabledMin, baseMd,
  actionAnchorStep, destructiveAnchorStep, linkStateRungs, accentPalette, interactivePalettes,
  outlineInteraction, outlineHoverFill, outlineWash, neutralEmphasis, strictInteractiveContrast,
  statusSubtleInks
when_to_use: >-
  When creating or refining a Prism3 brand from a brief, brand guidelines, or an
  existing palette — producing the `design.md` that `packages/engine/cli.ts`
  compiles. Also when an extraction (brand-skills / a flat hex palette) needs
  turning into a compiling Prism3 input.
---

# prism3-theme — briefing a brand into a compiling `design.md`

Your job is to write a **`design.md`** — a small brand brief whose frontmatter the
Prism3 engine expands into a complete token system (ramps, semantic roles, four
modes, typography, geometry, shadows, gradients) with every accessibility contrast
contract proven at generation time. You **declare the brand's identity**; the engine
**derives the system**. Do not hand-author scale steps, per-mode values, or contrast
math — that's exactly what the engine owns, and hand-authoring it is how systems drift.

> **The contract:** pin the brand's *anchors* (its exact hero color, any accents, its
> neutral cast) in **OKLCH**, choose **levers** by what the brand *feels* like, then
> **compile and read the results** — the CLI tells you every contract that passed and
> flags every choice worth confirming. Loop until it exits clean.

## The shape of a `design.md`

YAML frontmatter (the part the engine reads) + a prose body (authoring intent —
latitude for judgment the frontmatter can't encode; the MVP CLI does not parse it, but
write it: it's the brief's rationale and the next author's context).

**Required — the minimum brand:**

```yaml
id: <brand-slug>
primary: { l: 0.50, c: 0.18, h: 285 }   # the hero color, in OKLCH
neutral: { hue: 285, chroma: 0.008 }      # the gray cast (a hint of the brand hue)
```

Set `name` too, the brand's display name as people read it (`name: Aurora`). It is identity, not a
lever, and no token emits from it; unset, a reader that shows the brand by name uses `id` as written.

That alone compiles to a full system on sensible defaults. Everything below is optional
and **omitting a lever selects its default** — a plain brief is a valid brief (the
"plain-spec guarantee"). Add a lever only when the brand actually calls for it.

**The levers** (authoritative list + constraints: `packages/engine/schema/theme-schema.json`;
worked briefs in `packages/engine/examples/`: `aurora.design.md` maximal, `harbor.design.md`
minimal — read both, they are the reference; the directory also holds a standard-dialect example, below):

| Lever | Shape / values | Use it when |
|---|---|---|
| `root` | string (default `prism`) | the brand needs its own token namespace (`refds`, …) |
| `brandColors` | `[{ name, oklch: {l,c,h} }]` | the brand has accents beyond the hero |
| `actionPalette` | `primary` \| `neutral` \| a `brandColors` name | interactive UI runs on an **accent**, not the hero (decouple), or on a near-black or gray (`neutral`). Defaults to `primary` |
| `linkPalette` | `primary` \| `neutral` \| a `brandColors` name | links need their **own** color, independent of actions. Defaults to following the action color; the ink is still rated to its contrast floor. A palette that is not color-distinct from body text (e.g. `neutral`) is flagged in the notes to underline links for WCAG 1.4.1 — pair it with `typography.links` |
| `status` | `{ success/warning/danger/info: {l,c,h,chroma} }` | the brand *specifies* status hues; omit any (or all) to let the engine synthesize + carve a danger red |
| `surfaces` | `{ light: { base: 50 } }` | the page is a **tinted off-white**, not pure white (the contrast floor moves with it). `floorStep` sets the floor itself: every floor-gated text and link ink (all but `*.primary`) is promised its bar on the floor surface and anything nearer the page, and nothing deeper. To put text on `background.tertiary`, set `floorStep` to its step and the inks re-derive |
| `raisedSurface` | `white` \| `card` \| `page` | the brand's **dialogs** sit on the card color, or on the page color, instead of white. It sets `color.foreground.raised`, the panel of every dialog, sheet, popover and menu, in light and hc-light. `white` (default) holds pure white; `card` holds the card surface, `color.foreground.primary`; `page` holds `color.background.primary`. Dark always holds the card surface, and hc-dark a gray lighter than its black card, so the panel keeps its lift above a dark page. One token's value moves; the components bind the same token either way |
| `scrimStrength` | `standard` \| `strong` | the brand's **dialogs** sit over a heavy black backdrop, so the page behind stops competing. It sets which step `color.scrim.default` aliases. `standard` (default) is 40% light, 60% dark, 60% hc-light, 70% hc-dark: the page behind stays readable. `strong` is 80% light and dark, 90% in both high-contrast modes. No token name changes; the dialog binds the same token either way |
| `secondaryTextGround` | `floor` \| `page` | the brand's **secondary copy and placeholders** run as light as the page allows. It sets where `text.secondary` and `icon.secondary` are fitted. `floor` (default) clears 4.5:1 (7:1 in high contrast) on `background.secondary`, so the ink holds on every page tier down to it. `page` clears it on `background.primary` only, the lightest secondary that still passes there, and it may fall below the bar on `background.secondary` and cards on that step; the `.ai.json` per-surface wording says where it holds. `page` applies in light and dark; high contrast and the inverse band keep their floor. No token name changes |
| `interactiveGround` | `floor` \| `page` | the brand **never puts a control on the secondary or tertiary background**, or on a card on that step, and wants its field borders, disabled text and destructive outline as light as the page allows. It sets the ground every interactive contrast check is measured on. `floor` (default) measures the interactive fills, disabled text and icon, field borders, the destructive outline and the field status borders on the contrast floor, so they hold on every page tier. `page` measures them on `background.primary` (on the inverse band, `inverse.background.primary`), so a field border runs a step lighter and falls below 3:1 on `background.secondary`. It is a commitment: a control on an excluded surface is a defect. Light and dark only; high contrast keeps the floor. Button borders that follow their label do not move. No token name changes (#3339) |
| `interactiveBorder` | `bold` \| `subtle` | the brand wants **quiet outline edges**: an outline button's or tag's resting edge lighter than its label, like a field edge. It sets `interactive.<c>.border.rest`. `bold` (default) matches the edge to its label, label overrides included. `subtle` uses a lighter step of the same color that still reaches 3:1 wherever a control can sit (the page, the card, the dialog and `background.secondary`). Both match the label on hover and press. Selection marks, such as a selected tab's bar or a checked radio's ring, always match the label. Light and dark only: high contrast and the inverse band stay bold. Drop any hand override of `interactive.<c>.border.rest`, which still wins over the setting. No token name changes (#3346) |
| `glassRoles` | `{ card: { role: foreground.primary, alpha: 70 } }` | a glass band set on a **card** (or another surface) should read as that surface, not as white glass. Each entry adds `color.glass.<name>`: one color source, `role` (a semantic role's palette color, per mode) or `palette` (one palette color: a ramp name and its step joined by a dot, or `white` or `black`), at `alpha` percent (1–99). The engine emits it as a palette alpha step, so a Figma fill bound to it stays translucent. `color.glass.surface` is unchanged and its name is refused. Brand-dependent: the role exists only for this brand, so bind it in this brand's own designs, not in a shared component |
| `modes` | a list of `light` \| `dark` \| `hc-light` \| `hc-dark` \| `wireframe` | the brand ships other modes than the default four (light, dark, hc-light, hc-dark). `light` is required; a light-only brand sets `[light]`. `wireframe` is a generated grayscale mode, opt-in only |
| `density` | `comfortable` \| `compact` \| `spacious` | a dense tool vs a roomy reading product |
| `componentSizes` | `{ button: [medium, large] }` | the brand uses only some sizes of a component. Each component listed keeps the sizes given; one not listed keeps every size, and medium is always kept. The other sizes build no design-file member and leave the brand's component docs; every size token stays. A size another component nests is kept for it. A size that can't be turned off, or a component with no size choice, is refused by name |
| `rtlComponents` | `[text-field, select, checkbox-group]` | the brand designs right-to-left pages, such as Arabic. Each component listed also gets a right-to-left version in Figma, named `rtl/text-field` and so on, and the parts it needs come with it. Choose from `text-field`, `select`, `textarea`, `password-field`, `card-number-field`, `checkbox-row`, `radio-row`, `checkbox-group` and `radio-group`; anything else is refused by name. It needs Arabic type, set by `scripts` under `typography`. The plugin doesn't build these versions yet. Code gains no component: the same one mirrors under `dir="rtl"` |
| `radiusScale` | number, or a named stop: `sharp` \| `modest` \| `standard` \| `soft` \| `round` | radius softness |
| `controlShape` | `rounded` \| `pill` \| `boxed` \| `hairline` | the corner shape of buttons, fields and checkboxes — a brand-identity choice, orthogonal to softness. `rounded` (default) follows `radiusScale`; `boxed` gives them a sharp 0px corner; `hairline` a 1px corner; `pill` rounds the ends of **buttons** fully (height ÷ 2) whatever the softness, while fields and checkboxes keep their own corner |
| `fieldStyle` | `outline` \| `underline` | the brand's forms use **underline** fields: one line under the value instead of a box, with no side padding and square corners, on every field component at once (text field, password field, select, textarea). The line keeps the field border's 3:1 contrast; focus thickens it to 2px and adds the focus ring. `outline` (default) draws the box |
| `searchFieldStyle` | `follow` \| `outline` \| `underline` | the brand's **search field** draws a different edge from its other fields, such as an underline header search beside outline form fields. `follow` (default) takes `fieldStyle`; `outline` or `underline` sets the search field apart. The line keeps the field border's 3:1 contrast either way |
| `tagStyle` | `pill` \| `underline` | the brand's tags are **underlined**: one line under each tag instead of a rounded outline, with square corners and no fill in any state. The line is 1px at rest and 2px when the tag is selected or under the pointer; a selected tag also shows its check mark, and focus adds the ring without thickening the line. Every line keeps 3:1 contrast. Its own lever, separate from `fieldStyle`: a tag is not a field. `pill` (default) draws the rounded outline |
| `dialogTitleSize` | `large` \| `medium` \| `small` | the brand's **dialog titles** are smaller than the default: one size for every dialog, centered or a sheet. `large` (default) binds `type.label.lg.emphasis`, `medium` `type.label.md.emphasis`, `small` `type.label.sm.emphasis`. No token moves; only Dialog's title binding does. A single dialog at another size is a hand override in Figma, not a setting |
| `bannerStyle` | `tinted` \| `outlined` | the brand's **banners** sit on the page color instead of a tint: one style for every banner. `tinted` (default) fills each tone with `color.foreground.{tone}-subtle`; `outlined` fills it with `color.background.primary`. Both keep the 1px edge in `color.border.{tone}`, the glyph in `color.icon.{tone}` and the text in `color.text.primary`. No token moves; only Banner's fill bindings do |
| `currentIndicator` | `full` \| `partial` | the brand marks the **current page** in a header or page navigation with a short bar: `full` (default) runs the 2px bar along the whole current Nav item; `partial` draws it at half the item's width, centered. It moves NavItem's horizontal bar, so every current item in the brand draws the same one, a PageNav item's included. The thickness stays `border-width.thick` (2px). No token moves |
| `radioDot` | `50` \| `60` \| `70` \| `80` | the brand's **radio dot** is bigger than half the radio: one share for every radio, at sm, md and lg alike. It sets `control.size.{sm,md,lg}.dot` to that percent of the box edge (`control.size.*.height`), snapped to the 2px sub-grid and never wider than the box minus its 2px ring. `50` (default) is half: 8/10/12 at comfortable density; `70` is 12/14/16. The badge dot (`space.100`, 8px) and list bullets (sized to the text) have sizes of their own and do not follow. Only those tokens' values move; no token is added |
| `buttonIcons` | `attached` \| `edges` | the brand pins button icons to the button's **edges** (Locked to edges), with the label centered in the space between them and the button still growing with a long label; `attached` (Attached to label, default) keeps them beside the label. Buttons only, not icon buttons, and only where the button draws an edge (a fill or a border): a text button keeps its icons beside the label (#5388) |
| `buttonMinWidthMultiplier` | number, 1–4 (default `2.25`) | a button's minimum width is its height × this, rounded up to the 8px grid (88/104/128px at 36/44/56px heights by default) — raise it for wider short-label buttons (`2.5` gives 96/112/144px) |
| `buttonContentSize` | `match` \| `smaller` | `smaller` (Small) gives a **medium** button the small label and icon (`type.label.sm.emphasis`, `icon.size.2xs`) at medium height and padding — a 44px button with a 12px label; `match` (Medium, default) leaves every size its own |
| `buttonLabelWeight` | `emphasis` \| `default` | Control label weight. `default` (Default) sets every button and tag label in its label style's **default** weight role instead of emphasis, and the brand then ships that weight for the label styles; with `smaller`, a medium button takes the small label at that weight. Buttons and tags only: badges keep emphasis. `emphasis` (default) leaves the labels as they are |
| `buttonTextHover` | `text` \| `fill` | What a button at the text appearance does on hover and when pressed. `text` (Text & icon only, the default) changes its label and icon colors; `fill` also gives it the outline appearance's wash. A text button is never filled at rest, and its label is always underlined (fixed, not a setting). Buttons only |
| `buttonBorderWeight` | `hairline` \| `thick` | The border of an outline button, in every button set at once. `thick` (Thick) binds `border-width.thick`, 2px; `hairline` (Thin, default) binds `border-width.hairline`, 1px. Each set keeps its own border color. Icon buttons follow too: the outline icon button's edge and the round flush icon button's edge |
| `radiusHairline` | `true` \| `false` | **retired — do not set it.** The fixed 1px `radius.hairline` rung now ships for every brand, so this changes nothing; it is accepted only so older brand files still load. For 1px-cornered controls, use `controlShape: hairline` |
| `iconContrast` | `text` \| `3:1` | let non-text icons run lighter (WCAG 1.4.11 floor) |
| `motionPersonality` | `{ tempo: snappy \| standard \| relaxed, easingRoles, curves, presets, patterns, brandOnly }` | brand energy → motion pace. `tempo` scales every duration step, so every preset follows it. `easingRoles` sets which curve each motion role resolves to, brand-wide: `default`, `enter`, `exit` or `emphasized` → `linear` \| `standard` \| `decelerate` \| `accelerate` \| `expressive` \| `calm`, or a curve from `curves`. An absent role keeps the engine default. `curves` adds the brand's own named curves beside the six, as a brand adds colors: `{ landing: [0.3, 0, 0.1, 1] }` emits a `motion.easing.<name>` curve named `landing`. A curve stays inside the 0–1 box (one that overshoots is a spring's job), takes a name that isn't one of the six, and fits the role that uses it: a curve on `enter` decelerates and one on `exit` accelerates. `presets` re-points the slots of a motion preset, `motion.preset.<name>`. The presets are `state`, `fade`, `crossfade`, `move`, `reveal`, `draw`, `surface`, `expand`, `step`, `settle`, `pop` and `press`. Each takes `duration` (`duration.<step>`, a step of `instant` … `longest`), `easing` (`easing-role.<role>`, `easing.<curve>` or `spring.<name>`: `snappy`, `gentle`, `bouncy` or `effects`) and `delay` (`delay.show`, `delay.min-show`, `delay.hide` or `delay.skip`), each a motion path, never a number: `{ surface: { duration: duration.longer, easing: easing.landing } }`. An arriving preset (`fade`, `reveal`, `surface`, `settle`, `pop`) also takes `exit`, the same three slots for its closing half, `motion.preset.<name>.exit`, which defaults to one step shorter on the `exit` role: `{ surface: { exit: { duration: duration.fast } } }`. An in-place preset has no exit half, so `exit` on it is refused. A preset eased by a spring plays for that spring's settle time, so its duration is `spring-duration.<the same spring>`, filled in when absent. The reduced duration follows the duration and can't be set. An absent slot keeps the engine default; an unknown preset, slot or target is refused by name. `patterns` changes a track of a motion pattern (what a component's open, close or change moves), keyed by the pattern and the track, `<element>.<property>`: `{ 'dialog/enter': { 'panel.transform': { scale: 0.9 } } }`. A track takes `preset` (`preset.<name>` or `preset.<name>.exit`; an entrance's track names an entering half and an exit's track an exit half, so to retime an exit re-point `presets.<name>.exit`), `distance` (`distance.nudge`, a `space.<step>` the scale has, or a number of px above 0), `scale` (a start scale above 0 and at most 1) and `reduced` (`fade`, `keep` or `off`, what it does under reduced motion). A brand changes a track, never which tracks exist: an unknown pattern, track or field is refused by name, and so is an override that leaves a pattern with every track `off` under reduced motion, since it would show no cue. The patterns are listed in the agent file's `motion_patterns`. `brandOnly` holds values only this brand needs, each emitted as `motion.brand.<name>` and outside the guaranteed names. A name is lowercase letters, digits and hyphens; each value is `{ kind: spring, damping, stiffness }`, `{ kind: distance, baseMs, msPerPx, minMs, maxMs }` (a duration that grows with the distance moved) or `{ kind: gesture, coastTauMs, rubberBand, parallax }`. Set it only when the brief names such a value |
| `typography` | `{ families, weightRoles, typeScale: compact\|default\|expressive, displayCeiling, titleFloor, captionFloor, sizeFloor, responsive: { fluid, minViewport, maxViewport }, sizes, tracking, leading, faces, scripts }` | custom faces / weight remap / fluid type; `faces` pins the exact Figma `{ family, style }` per category and weight role; `families` is keyed by CATEGORY (`display`/`title`/`body`/`label`/`caption`/`eyebrow`/`code`), and **an omitted category takes the engine default (Inter), with a system fallback stack appended**. `code` is the exception: **it ships only when the brand names a code face**, so a brand without one gets no code font family token and no code text styles; name one (`code: JetBrains Mono`) to ship them. `sizes`, `tracking` and `leading`: see the note under this table |
| `typography.weights` | `{ <group>: [weight roles] }` | a group ships a different or larger set than its default weights (the list replaces the set), e.g. `display: [strong, max]` for a black hero. Adding a weight adds styles and renames none |
| `typography.italics` / `typography.italicDefault` | lists of groups | `italics`: the group also ships an italic of each style. `italicDefault`: the group's only cut is italic. Not both for one group |
| `typography.lineHeights` / `typography.letterSpacings` | `{ <rung>: <ladder step> }` | binds a named leading or tracking rung to another step of its ladder; every style on that rung moves. The value must be a ladder step and the rungs stay in order |
| `typography.leadingShift` / `typography.trackingShift` | `{ <group>: rungs }`, typically -1, 0 or +1 | shifts a group's whole leading or tracking curve by rungs without flattening it. Positive is more open |
| `typography.typefaceLibrary` | a list of family names | faces the brand has but binds to no category yet; each emits a typeface primitive, so binding it later changes no token name |
| `typography.sizeOverrides` | `{ <group>: { <rung>: { desktop, mobile } } }` | pins a heading rung's desktop or mobile size, in place of the fluid size for that rung alone. `mobile` needs fluid type (`responsive: { fluid }`) |
| `typography.captionFloor` | `11` \| `10` | opt-in (off by default) — `10` adds **caption.sm = 10px**, a fine-print rung (10 is already on the size ladder). Floors caption at 11px otherwise; opt in for dense legal / footer / product-attribute text |
| `typography.sizeFloor` | `10` \| `8` | opt-in **escape hatch** (off by default) — `8` pushes the size ladder to an **8px floor** and adds **caption.xs = 8px**. 8px sits below the size range the system's contrast ratios were reasoned about, so the engine **flags it in the decisions notes**. Ship it only for genuine fine print that has an accessible alternative |
| `typography.links` | a list of groups, each bare (`title`, every size) or sized (`title.xs`, that size only) | the brand wants underlined link styles beyond body and caption, e.g. `[body, caption, title.xs]` for a link in an 18px title and at no other title size. `body` and `caption` must stay in the list, bare; `label` is always included at every size and takes no size. A size the brand doesn't ship (title 2xs without `titleFloor: 16`) is refused, as is a group listed both bare and sized. Each entry adds that size's `-link` styles and renames none |
| `typography.underline` | `{ thickness, offset }`, each a share of the font size (e.g. `{ thickness: 0.05, offset: 0.25 }`) or `auto` | the brand specifies its link underline. Both default to `auto`, which emits no token and leaves the line to the font. A set value is held to a whole percent and **clamped**, not refused: thickness 1–20%, offset 0–50%. It emits two tokens, core.font.underline.thickness and core.font.underline.offset (`$type: number`), only for a brand that sets them, so they are not in the default tree. It is written as a PERCENT into every `-link` text style in Figma (labels included), and is read in CSS as `calc(var(…) * 1em)` |
| `shadow` | `{ softness, tint: { hue, amount } }` | softer marketing elevation, tinted to the brand |
| `layout` | `{ breakpoints: [...], containerMax, containerNarrow, columns, columnOverrides }` | a non-default breakpoint ladder / content cap. `containerNarrow` is the reading-measure container (720px default). `columns` is the base column count (12 default); `columnOverrides` sets a breakpoint's count, e.g. `{ sm: 4 }` |
| `layout.marginOverrides` / `layout.gutterOverrides` | `{ <breakpoint>: px }`, e.g. `{ md: 44 }` | the brand specifies its own grid margin or gutter at a breakpoint (keyed by the breakpoint name, `sm`…`2xl`); an unset breakpoint keeps the engine's value. The value is never rounded to a step. `grid/margin` (or `grid/gutter`) links to the first of these that exists: **(1)** the `space/*` step with that px; **(2)** otherwise the brand's `core/dimension/*` step with that px (e.g. 36 → `core/dimension/36`); **(3)** otherwise a plain px, flagged off-scale in its description and in the decisions notes. Spacing always comes first, so 24 links to `space/300`, never to `core/dimension/24`. The Figma grid style for that breakpoint carries the same px as its offset |
| `gradients` | `[{ name, kind: linear\|radial, angle/center/shape, stops: [{ palette, step, position }] }]` | opt-in brand gradients (most systems ship none — omit) |
| `icons` | `{ map: { plus: add, check: checkmark }, glyphs: { add: { path: "M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z" } } }` | the brand has its own icons. `map` names which brand icon replaces each Prism3 icon, in every generated component that uses it, and a mapped Prism3 icon is no longer built into the brand's file. `glyphs` is the brand's art: one filled path on a 24×24 artboard (`fillRule: evenodd` for counters). A glyph named like a Prism3 icon (`close`) redraws that icon. A key must be a Prism3 icon; a value must be a Prism3 icon or a key in `glyphs`, and may not itself be mapped. Prism3's icons are named by role (`status-warning`, `clear`, `show`); a name from before the rename (`warning-triangle`, `close-filled`) is refused, and the message names its replacement. Map `clear` with `close` (`clear: close`): Prism3 draws the two identically, so leaving one unmapped keeps a duplicate |
| `disabledStrategy` | `full` \| `reduced` (legacy aliases: `accessible`, `conventional`) | `reduced` (default) — disabled ink clears a dialable `disabledMin` floor (3–4.5, default 3); `full` promises a fixed 4.5:1 (AA text) instead. Neither goes below 3:1 — this system does not use the WCAG 1.4.3/1.4.11 inactive-component exemption, so there is no sub-AA "exempt" look to select. (`accessible`/`conventional` are accepted as legacy aliases; both normalize to `reduced` — they do not select `full` and `conventional` no longer means low-contrast.) |


**Exact type sizes and one letter spacing per text type** (both off by default):

- `sizes: { title: { xs: 24 }, caption: { md: 10 } }` sets exact sizes. Heading groups (display, title, eyebrow) take any
  rung they ship, as the desktop size; caption takes md and lg, at the brand level only, so a caption keeps one size
  on every screen and in every mode. Every value is a step on the size ladder, at or above its group's floor (caption
  10px), and each group's sizes stay strictly increasing. The xs and sm captions come only from `sizeFloor` and
  `captionFloor`.
- `tracking: { display: open, body: open }` gives every size of a text type one letter spacing name, any of
  tightest, tighter, tight, snugger, snug, normal, open, wide or wider. It replaces the size-based letter spacing and
  the `typography.trackingShift` nudge for that text type only. Use it when a nudge can't land the value: no nudge reaches open
  (+1%), and display's letter spacing changes at 96px, so a nudge can't make display one value.
- `leading: { title: cozy }` does the same for line height: every size of the text type uses one of tight, snug,
  compact, cozy, normal, relaxed or loose, in place of the size-based line height and the `leadingShift` nudge.
  Title's line height changes with its size, so no nudge can give title one value.

**Arabic beside Latin** (off by default): `scripts: { arabic: { font: Noto Sans Arabic } }` when the brand sets text in
Arabic too.

- Only `font` is required. Titles and smaller text go up one size, lines get taller, and letter spacing is 0. Latin type
  stays as it is.
- `sizes: { body: { md: 18 } }`, `lineHeights: { body: 1.55 }` and `weights: { strong: 700 }` inside `arabic` replace
  those values. A size is a step on the size ladder, and a line height a step on its own.
- A brand's heaviest weight (`max`) limits its Arabic too, per brand and mode: headings capped at 400 are regular in
  both scripts. A weight that Latin itself draws heavier than `max` stays level with Latin.
- Body lines are 1.45 times the size, which keeps a medium field at 44px beside a medium Button. That clears bold
  text by very little, and lines can touch with full vowel marks. For long Arabic text, set `lineHeights: { body: 1.55 }`; medium
  fields then grow to 46px.
- In Figma, a frame set to the `arabic` mode of the `script` collection shows it. The token files and CSS don't carry the
  Arabic values yet.

## How to author

1. **Pin the anchors in OKLCH.** Convert the brand's exact hero hex to OKLCH with
   `npx tsx packages/engine/oklch.ts '#2f6b4f'` and set `primary` to the object it prints. Do
   the same for accents (`brandColors`). The engine also takes the hex itself
   (`primary: "#2f6b4f"`; an 8- or 4-digit hex has its alpha dropped) and records the converted
   value in its notes, but the numbers in the brief are what a reader and a diff can check. Pin the brand's *real* colors —
   the engine reproduces an anchor exactly (ΔE00 ~0) and grows the ramp around it, so
   fidelity to the brand comes from accurate anchors, not from you placing steps. When a
   palette needs more than one exact color (several brand blues, or several of a client's
   grays), add up to three more in `primaryPins`, `neutral.pins` or a `brandColors` entry's
   `pins`, in OKLCH or hex. Each is pinned exactly at the step nearest its lightness (CIE L*),
   and the ramp bends through it. A color the palette cannot place is refused with the reason
   (too far from the palette's hue, on a step another color holds, out of order, on step 500
   outside the contrast pivot, or near white or black); read the message and change the
   color, or give it its own palette in `brandColors`. Nothing is moved for you.
2. **Choose the neutral cast.** `neutral: { hue, chroma }` derives a gray with a hint of
   the brand (low chroma — 0.004–0.01). If the brand ships a *specific* gray, pin it with
   `neutral: { hue, chroma, anchor: {l,c,h} }`. `hue` and `chroma` are still required; the
   anchor overrides them, so set them to the anchor's own hue and chroma. More than one
   brand gray goes in `neutral.pins` (up to three more beside the anchor). Warm and cool grays
   then share one ramp, so its undertone shifts from step to step.
3. **Decide action.** If the brand's interactive color *is* the hero, do nothing
   (`action` defaults to `primary` — the engine notes it so it stays a confirmed choice).
   A hero far from mid-lightness is placed on its ramp by lightness, and the action fill is a
   different step chosen for contrast. If the button must be the exact hero, check
   `interactive.primary.fill.rest` in the `.ai.json`.
   If interactive UI uses an accent, set `actionPalette: <accent-name>`. Links follow the action
   palette unless you set `linkPalette` — point it at `primary`, `neutral`, or an accent to give links
   their own color; a non-color-distinct choice (like `neutral`) is flagged to underline links (WCAG 1.4.1).
4. **Map adjectives → `personality`, and let the engine resolve them.** This used to be a
   judgment you made silently; it is now a controlled vocabulary the engine resolves **and
   logs**, which is the point — a choice made for the brand should be as visible as one you
   made yourself. Read the brief's language, map it onto the traits, and set them:

   ```yaml
   personality: [energetic, premium]     # in priority order
   ```

   Nine traits — `energetic`, `calm`, `premium`, `restrained`, `bold`, `generous`, `dense`,
   `soft`, `sharp` — each filling several levers at once. **A trait only fills a lever you
   left absent**: anything you set explicitly always wins, and the engine records what it
   declined to change. Between traits, the first listed wins.

   Your judgment still does the real work, one step earlier: the brief says "sassy,
   irreverent, fresh" and *you* decide that lands on `[energetic, bold]`. The vocabulary is
   closed, so an unrecognized word is rejected rather than silently ignored — map to the
   nearest trait rather than inventing one. Sliders take the same words directly
   (`radiusScale: soft`), and anything the brief doesn't speak to stays at its default.
5. **Write the prose body.** One or two paragraphs of intent — what the brand feels like,
   why action is (de)coupled, why the page is tinted. It's the rationale, and downstream
   authoring agents read it.

## The compile loop (verification — do this, don't guess)

```bash
npx tsx packages/engine/cli.ts <your-design.md> --out <a-scratch-dir>
```

Read the output — it is the contract:

- **`aliases: N/N resolve | mode contracts: M/M pass`** — every reference resolved and
  every per-mode contrast contract held. This is the pass bar.
- **`notes`** — confirmed choices and warnings: `action: the primary palette, by default — actionPalette is not set.`, a pinned
  anchor that fell **out of gamut** (the engine clamps + flags it — nudge the anchor's
  chroma down if you meant it to be exact), the tinted-surface floor, etc. Read every
  note; each is a decision to confirm or fix.
- **Exit 0** = clean. **Exit 1** = a schema violation, a broken alias, or a **failed
  contrast contract** — the message names it. Fix the *input* and re-run. A failed contrast
  contract almost always comes from the page or floor surfaces: move the tinted `surfaces`
  base back toward its mode's extreme (white in light, black in dark), or `floorStep` nearer
  the page. Don't move the primary's lightness: a
  primary at any lightness compiles clean, because the engine picks the action fill's step for
  contrast. An out-of-gamut anchor means lowering its chroma.

Loop until it exits 0 with all contracts passing. That closing loop **is** the
deliverable — a `design.md` that compiles clean is a brand the engine can carry to every
platform.

## Starting from a file facts report

A file facts report (`format` reads `prism3-file-facts/0.x`) is a read-only scan of an existing Figma file: its
variables with every mode's value and alias chain, its styles, and how often each color, font, radius and padding
is used, by layer role. When a report is your brief, read it in this order and write one `#` comment per pick
saying which facts drove it.

1. **Primary.** Look for a chromatic color that roles named for the brand or for actions point at
   (`brand`, `primary`, `action`, `cta`), in the collection's default mode, at rest. Without names, use the most
   button-like fills in the report's paint usage. A status color (success, warning, danger, error, info) or a focus ring
   is not the primary unless nothing else is chromatic. Pin it in OKLCH as above.
2. **Accent.** A second brand hue that roles call `accent` or `secondary` goes in `brandColors` as `name: accent`.
   If there's no second brand hue, leave `brandColors` out.
3. **Action palette.** Read where the main action's roles point at rest (`action`, `interactive`, `button` or `cta`
   in the name, not a secondary, ghost or destructive one, and not the white ink on the fill). On the accent, set
   `actionPalette: accent`; on a near-black or gray, `actionPalette: neutral`. On the primary, leave it out.
4. **Families.** Display and title take the family the heading or display roles use; body, label and caption
   take the body family. Skip icon fonts.
5. **Density and radius.** A medium control height near 36px is `compact`, near 44px `comfortable`, near 56px
   `spacious`. `radiusScale` is the medium control corner divided by 4px. Read button and field corners, not
   checkbox or switch corners. Without variables, use the most-used padding and corner in `usage`.
6. **Neutral.** Use the hue and chroma of the grays the file uses.

Then run the compile loop. Say in the prose which picks the report left open, so a reviewer knows what to check.

## Two dialects (know which you're writing)

- **Engine-native** (this skill) — frontmatter that maps 1:1 to the engine's input, as
  above. The direct on-ramp; what you author from a brief.
- **Standard** (a brand-skills / extraction export) — a flat top-level `colors:` hex map +
  structured type/dimension maps + an optional `x-prism3:` levers block. The same CLI
  auto-detects it (a top-level `colors:` map ⇒ standard) and runs a color-role classifier
  to derive the anchors. When you're *starting from an extraction*, keep that shape and add
  an `x-prism3:` block for the levers; run with `--fidelity` to get an observed-vs-generated
  report (which brand values the engine reproduced vs. intentionally regularized).
  **The block reads ten keys only**: `root`, `personality`, `radiusScale`, `typeScale`, `density`,
  `motionTempo`, `actionPalette`, `iconContrast`, `surfaces`, `gradients`. Two of them are spelled
  differently from the engine-native field: `typeScale` sets `typography.typeScale` and `motionTempo`
  sets `motionPersonality.tempo`. **Any other key is skipped**, and the CLI names each one it
  skipped (`x-prism3: ignored unknown setting '<key>'`) while the file still compiles. A lever
  outside these ten needs the engine-native dialect.

## If you have the MCP surface

`list_levers` enumerates the knobs and their allowed values. `theme_from_brief` takes a
`design.md` brief in either dialect directly — the callable form of this skill's loop. For a
standard brief it also returns `xWarnings`, the `x-prism3:` keys and typography faces it skipped, as the CLI prints them.
`theme_brand` compiles a `BrandInput` you already hold. Both return the contract results,
alias integrity and the notes by default; the token tree and the `.ai.json` come back only
when asked for with `include`, and they are large. To get the actual files, call
`export_theme`, which writes them to a directory and returns a manifest. `validate_brand`
checks an input against the schema without emitting. Same discipline either way; the CLI
is the file-based path, the MCP the callable one.
