# `@prism3/tokens`

The token→code leg of `docs/19`. **Only the token leg** — nothing component-shaped belongs here yet.

*Corrected 2026-08-12: this read "the component leg (web components, React, Storybook) is genuinely
blocked on the author-headless-vs-wrap decision (#252)." That framing is retired. #252 governs the
behavior layer, which `19` §3's re-ranked projections put at ranks 5–6; it is parked, not blocking.
The token layer this package gates is now **rank 1** — the projection both named delivery platforms
consume natively — so this workspace got more load-bearing, not less.*

This package does two things:

- **It ships the token CSS** a client installs (#3408 S1, `docs/35` §9.3).
- **It runs a gate that answers whether a stranger could consume our tokens**, measured across every
  brand the engine emits.

```bash
npm run -w @prism3/tokens check:consumability   # the gate
npm run -w @prism3/tokens check:package         # pack, install outside the repo, check the CSS
```

## Using the package

The package holds CSS custom properties for the house brand. The light defaults are on `:root` and on
`[data-theme="light"]`, and each theme mode is a `[data-theme="…"]` block. It isn't on a registry:
install it from the tarball.

```bash
npm pack -w @prism3/tokens                      # builds dist/ and writes prism3-tokens-<version>.tgz
npm install ./prism3-tokens-<version>.tgz       # in the client project
```

```css
@import "@prism3/tokens";                       /* every block: :root and light, brand-b-dark, brand-b-hc-dark, brand-b-hc-light, brand-b-light, dark, hc-dark, hc-light */

.card { color: var(--pds3-color-text-primary); }
```

```html
<html data-theme="dark">
  …
  <section data-theme="light">…</section>       <!-- any mode works on a subtree, light included -->
</html>
```

Durations are in seconds: `--pds3-motion-duration-ms-200` holds `0.2s`. The `ms` in the name is the step, not the
unit of the value. CSS reads `0.2s` and `200ms` as the same time. A script that reads the property has to read the
unit too, since `parseFloat` alone gives `0.2`.

| Import | What it holds |
|---|---|
| `@prism3/tokens` (also `@prism3/tokens/prism3.css`) | every block, `:root` first |
| `@prism3/tokens/prism3/base.css` | the light defaults, on `:root` and `[data-theme="light"]` |
| `@prism3/tokens/prism3/<mode>.css` | one `[data-theme="<mode>"]` block: `brand-b-dark`, `brand-b-hc-dark`, `brand-b-hc-light`, `brand-b-light`, `dark`, `hc-dark`, `hc-light` (Brand B's four modes since #4472), and the same mode's `data-brand` rules. `dark.css` also holds the system-preference block below |
| `@prism3/tokens/prism3/mobile.css` | the phone type sizes below. If you import blocks one by one, import it after every theme block |
| `@prism3/tokens/prism3/reduced-motion.css` | the reduced-motion block below. Import it after every theme block too. It and `mobile.css` can go in either order |

**Brand and color mode, separately (#4472).** The house package holds two brands, `prism3` and `brand-b`. Set
`data-brand` for the brand and `data-theme` for the color mode, `light`, `dark`, `hc-light` or `hc-dark`. Each goes on
any element, together or apart, and at any depth:

```html
<html data-brand="prism3" data-theme="dark">
  <section data-brand="brand-b">               <!-- Brand B, dark -->
    <div data-theme="light">                   <!-- Brand B, light -->
      <aside data-brand="prism3">…</aside>     <!-- Prism3, light -->
    </div>
  </section>
</html>
```

- **The nearest one wins.** An element takes its nearest brand in its nearest color mode, and shows the values Figma
  shows for that brand and mode. With no `data-theme` above it, a brand follows the OS, as the page does.
- **Import the whole file, or `base.css` with the blocks you use.** Each block holds its brand's rules for that mode, so
  `data-brand="brand-b"` in dark needs `brand-b-dark.css`.
- **Every `data-theme` name still works.** `data-theme="brand-b-dark"` is Brand B in dark, on its own.
- **It needs `@scope`** (Chrome and Edge 118, Safari 17.4, Firefox 146). An older browser ignores `data-brand` and shows
  Prism3. If you support one, use `data-theme="brand-b-dark"` there.
- **Your own override of a token inside a brand** needs more weight than one attribute, because a rule in a scope wins a
  tie. This one reaches the page and every themed or branded element:
  `:is(:root, [data-theme], [data-brand]):not(#x) { --pds3-radius-md: 2px; }`. A page with no `data-brand` needs no change.
- **A file with one brand has none of this,** and its CSS is unchanged.

**Following the OS (#4140).** A page that sets no `data-theme` follows the system setting: the dark values also apply
under `@media (prefers-color-scheme: dark)` on `:root:not([data-theme])`, with no script and no flash of light. A page
or subtree that sets `data-theme` keeps the theme it asked for. The high-contrast modes are opt-in only, by attribute.

**Reduced motion (#4146).** The CSS follows the system's reduced-motion setting, with no work on your side. Under
`@media (prefers-reduced-motion: reduce)`, each duration role (`--pds3-motion-duration-<role>`) and each preset's
duration (`--pds3-motion-preset-<name>-duration`) takes its reduced value. So does every
`--pds3-motion-preset-<name>-transition` built on one, and so does any `transition` of yours that uses those
names. The block comes last in `prism3.css` and covers `:root` and every `data-theme` subtree. Two roles keep their
length: `spin` and `sweep` are loops, not transitions. A spinner that should slow down under reduced motion
uses `--pds3-motion-duration-reduced-spin` in its own media query. The reduced values are also there by name
(`--pds3-motion-duration-reduced-<role>`, `--pds3-motion-preset-<name>-duration-reduced`), for a component that
picks one itself, such as a shorter exit than its entrance.

```css
.dialog { transition: opacity var(--pds3-motion-preset-fade-duration) var(--pds3-motion-preset-fade-easing); }
/* Nothing else to write: under reduced motion the duration is the reduced one. */
```

**Type sizes on a phone (#4152).** Headings get smaller on a phone, with no work on your side. Below 768px wide, each
type style that has a phone size takes it: every `display` style, and the larger `title` and `eyebrow` styles.
`--pds3-type-display-sm-max` is 48px on a tablet or desktop and 36px on a phone. The line height follows, because it is
a multiple of the size, and so does the letter spacing when you set it as
[below](#what-a-typography-styles-font-shorthand-leaves-out-3507). Every other style is the same size at every width.

- **It is a step, not a slide.** The size changes once, at 768px. A style's comment in the CSS, such as
  `36→48px fluid`, names its two sizes.
- **The switch is 768px for every brand.** The query is `@media (max-width: 767.98px)`, so a width between 767px and
  768px, which browser zoom gives, counts as a phone. A media query can't read a custom property, so changing
  `--pds3-breakpoint-md` doesn't move it.
- **It works in every theme**, on the page or on a subtree. Brand B's headings are italic, and stay italic on a phone.
- **Your own override of a type style** has to come after the import. For a phone, put it under the same query, on
  `:root, :root:not([data-theme]), [data-theme]`. An override you already have on plain `:root` needs this too.

```css
h1 { font: var(--pds3-type-display-sm-max); }
/* Nothing else to write: 48px from 768px up, 36px below. */
```

**Motion on a phone (#1756).** A brand can point a motion preset at another duration step or curve on phones
(`motionPersonality.phonePresets`). Its `mobile.css` then sets that preset's `-duration` and `-easing` under the same query,
and `-transition` follows. Write the preset's name once. Reduced motion still wins. Prism3's own brand sets none, so this is
for a file you build for your own brand.

**Type in Arabic (#5510).** The CSS of a brand that sets Arabic type switches by the page's language. Prism3's own package has
no Arabic, so this is for a file you build for your own brand with `cli.ts --css`.

- **Set `lang="ar"`** on the page or any part of it. Regional forms such as `ar-EG` count. The `type.*` styles under it take
  their Arabic font, size, line height and weight, in every theme and on a phone.
- **Another language inside it goes back.** `<span lang="en">` in an Arabic page shows the brand's own type.
- **Letter spacing becomes 0,** because any spacing breaks Arabic's joined letters. It follows by itself when you set it from
  its role, as [below](#what-a-typography-styles-font-shorthand-leaves-out-3507).
- **Persian and Urdu** don't take it. They're other languages, so `lang="fa"` shows the brand's own type.
- **Your own override of a type style** doesn't reach Arabic text. Give it a second rule: `:root:lang(ar)`, on the page, after
  the import. In a file with more than one brand, a page that sets `data-brand` needs a stronger one beside it:
  `:root:lang(ar), [data-brand]:lang(ar):lang(ar):lang(ar)`.
- **Load the font.** The CSS names it and doesn't fetch it.
- **`<root>-script-…` names are the build's own.** Don't use them: they can change without notice.

**With the shadcn/ui theme.** The shadcn/ui theme the engine exports switches on the `.dark` class, not on
`data-theme`, and doesn't follow the system setting. On a page that uses both, set `class="dark"` and
`data-theme="dark"` together on the same element ([The shadcn/ui theme](https://github.com/prism-ds/prism3/blob/main/apps/studio/README.md#the-shadcnui-theme)).
In light, set `data-theme="light"` (or remove both), so the token CSS doesn't follow a dark system.

The CSS defines custom properties only, so it can't set `color-scheme`, which native form controls and scrollbars read.
Add it beside the import:

```css
:root:not([data-theme]) { color-scheme: light dark; }
[data-theme$="dark"] { color-scheme: dark; }
[data-theme$="light"] { color-scheme: light; }
```

Names are stock Style Dictionary's, with the token root as prefix: `--pds3-…` (`docs/35` §9.4). Every
mode block defines every name, so a theme switch never falls back to a light value. References stay
references (`var(--pds3-…)`), so a primitive changed in one place moves every role that uses it.

`sd.ship.mjs` builds it with the same stock Style Dictionary and the same no-custom-code rule as the
gate below. It's a separate file so the gate's configuration never bends to suit the deliverable.

The same build makes the token CSS for any brand the engine emits (#5117):
`node sd.ship.mjs --brand <id> --in <dir> [--out <dir>]` reads that brand's files from `<dir>` and writes
`<id>.css` and `<id>/<mode>.css`, with the brand's own root as prefix. A brand with a theme named `mobile` or
`reduced-motion` keeps that name for the theme's file, and the block of the same name is in `<id>/mobile.media.css` or
`<id>/reduced-motion.media.css`. `<id>/base.css` is always the light defaults, and a theme named `base` is in
`<id>/base.theme.css`. `cli.ts --css` and the MCP's
`export_theme` with `css` in `include` run it and write `css/<id>.css`. `check-package.mjs` builds
`harbor`, a brand that isn't Prism3's, and holds every block of it to the same contract.
A brand's file with an added brand gets `data-brand` too, from two more files the engine writes for it:
`<id>.brands.json`, which mode is which brand's, and `<id>.brand-scope.json`, what can differ between them. The names are
the `brand` collection's modes in Figma. `packages/engine/lint-brand-css.ts` nests both attributes in Chromium and checks
every element.
A brand with Arabic type gets `<id>/arabic.css` too, joined after the phone sizes and before reduced motion. The build reads it from
`<id>.scripts.json` and a `scripts.` twin of each token file, which the engine writes beside them. If you build from the DTCG
files yourself, `<id>.arabic.script.tokens.json` holds the same styles, composed after the base like a theme overlay.
`check-package.mjs` holds the installed CSS to `packages/engine/schema/token-contract.json`: every
guaranteed name, in every mode block. It also checks each name's value against the engine's value for
that mode, read from `packages/engine/out/prism3.tokens.json`, which the build never reads (#3563).
That check ignores spelling (`#0000001a` or `rgba(0, 0, 0, 0.102)`, `200ms` or `0.2s`, quoted or not), but not
order: a reversed `cubic-bezier( )` or reordered shadow layers fail it. It reads an alpha to three decimals, so
a rounded `0.1` fails too. Each per-mode file
(`prism3/<mode>.css`) gets the same checks on its own, not only the joined file (#3877). A non-DTCG type isn't in the projection (#642).
Its [REDUCED] arm holds the reduced-motion block to the same contract: each duration role but `spin` and `sweep`,
and each preset duration, pointed at its reduced twin and nothing else, in the last rule of the file, at a
specificity no other rule beats (#4146). The block is built from the engine's
`prism3.reduced-motion.media.tokens.json`. Its `.media.` suffix keeps every theme-mode reader from taking it for a
theme.

Its [MOBILE] arm does the same for the phone type sizes (#4152): every fluid style, in every block, at the engine's phone
size with that mode's own slant and weight, in rules that come after every theme rule. The engine writes them to
`prism3.mobile.media.tokens.json`, and to `prism3.mobile.<mode>.media.tokens.json` for a mode whose type styles differ
from the light ones. `packages/engine/lint-mobile-type.ts` then reads the built CSS in Chromium, at 767, 767.98, 768 and
1280px and at two zoomed widths.

If you build from the DTCG files yourself, the base and overlay files hold the desktop sizes only. Build the mobile file
the way `sd.ship.mjs` does: the base as `include`, the mobile file as `source`, under the media query.

### Springs (#3510)

Plain CSS can't run spring physics, so the CSS carries each spring as an easing curve and a duration to play
it over (owner decision Q-SP1 E):

```css
.sheet {
  transition: transform var(--pds3-motion-spring-duration-snappy) var(--pds3-motion-spring-easing-snappy);
}
```

- `--pds3-motion-spring-easing-<name>` is the spring sampled into a `linear()` curve.
- `--pds3-motion-spring-duration-<name>` is how long the spring takes to settle. Use the same `<name>` for both.

The springs' damping and stiffness (`motion.spring.*`) aren't in the CSS. They stay in the DTCG tree
(`<brand>.tokens.json`) and in Figma, where a JavaScript animation library or Figma can run the spring itself.
`packages/engine/spring.ts` derives the curve and the duration and states the numbers behind them: the settle
threshold, the sampling density and the error bound `test.ts` holds the curve to.

DTCG has no type for a `linear()` function, so the curves have the custom type `linearEasing` and aren't in the
conforming projection. The engine writes them to a third source, `<brand>.css-only.json`, which only
`sd.ship.mjs` reads. Stock Style Dictionary has no transform for that type and writes the string as it stands,
so the build still runs no custom code. The durations are DTCG `duration` tokens and travel in the projection
like any other. `check-package.mjs` expects both, from its own list of the types the package carries.

Each typeface ships with its fallback stack, ending in a generic family:
`--pds3-core-font-typeface-inter: Inter, system-ui, …, sans-serif` (#4155). If a face doesn't load, text
falls back to the same kind of face rather than the browser default. The build reads the web base,
`prism3.web.base.tokens.json`, which is the conforming base with each stack as its DTCG array value. The
platform-neutral `prism3.base.tokens.json` keeps one family per typeface, because a comma list isn't a font
name on Android. `check-package.mjs`'s [FALLBACK] arm checks the generic family in every block.

The CSS names each typeface but doesn't load it: it carries no `@font-face`. Load each face yourself, under the
family name its stack starts with.

### Two names that read differently elsewhere (#4161, #4175)

- **`foreground` is a surface, not ink.** `--pds3-color-foreground-*` are the cards, panels and fills placed on the
  page. Ink is `--pds3-color-text-*` and `--pds3-color-icon-*`. In Primer and in many CSS kits `foreground` means
  text, so check which one you bind (`docs/06` §2).
- **Padded steps sort last in JavaScript.** Steps such as `025`, `050` and `075` keep their leading zero, so they
  sort in order as text, the way Figma's panel shows them. A JavaScript object puts integer-like keys (`100`, `950`)
  before string keys, so in this CSS and in any key walk `025` comes after `950`, and `space-025` after `space-1200`.
  Sort by `Number(step)` when the order matters.

### What a typography style's `font` shorthand leaves out (#3507)

Each `type.*` style is written as one `font` shorthand: font style, weight, size / line height, family. The style
in the DTCG tree carries two more fields, and the shorthand has no place for either, so neither is in
the CSS value:

| Field | Which styles carry it | Set it beside the `font` |
|---|---|---|
| `letterSpacing` | every `type.*` style, as an alias of a `core.font.letter-spacing-role.*` | `letter-spacing: calc(var(--pds3-core-font-letter-spacing-role-<role>) * 1em)` — the role is a multiplier of the font size ([Letter spacing](#letter-spacing-a-multiplier-of-the-font-size-2434)) |
| `textDecoration` | every `*-link` style, body, label and caption (`type.body.md.default-link`, `type.label.md.default-link`, `type.caption.md.default-link` and their siblings), as `underline` | `text-decoration-line: underline` |

```css
.text-button {
  font: var(--pds3-type-label-md-default-link);
  letter-spacing: calc(var(--pds3-core-font-letter-spacing-role-normal) * 1em);
  text-decoration-line: underline;
}
```

Which role a style uses is in the DTCG tree, not in the CSS: the comment after each `type.*` style
names its tracking and its underline in words. The exception is `type.body.xs.*`: its comment is
authored, so it names the underline but not the tracking, and the role is only in the DTCG tree.
This package stays stock Style Dictionary with no custom transform (owner decision on #3507), so it
writes no per-style `-letter-spacing` or `-text-decoration` property. A component package reads both fields from the DTCG tree and writes the
two declarations itself.

### Three sub-properties DTCG §9.8 doesn't define (#4128)

DTCG 2025.10 Format §9.8 defines five typography sub-properties: `fontFamily`, `fontSize`, `fontWeight`,
`letterSpacing` and `lineHeight`. A `type.*` style's `$value` can carry three more. They are Prism3
extensions to §9.8, and they stay in `$value` (owner decision A on #4128) — the conforming projection
strips `$extensions` (#2552), so a key moved there would not reach a consumer.

| Sub-property | What it carries | Which styles carry it | In the stock `font` shorthand |
|---|---|---|---|
| `fontStyle` | `"italic"` | the italic styles: a `*-italic` modifier, and the bare styles of a category that is italic by default | yes — the shorthand starts with `italic` |
| `textDecoration` | `"underline"` | the `*-link` styles | no — set `text-decoration-line: underline` beside it |
| `textCase` | `"uppercase"` (the engine also accepts `"lowercase"`; no brand emits it) | the eyebrow styles | no — set `text-transform: uppercase` beside it |

Each key is a literal string, never an alias, and is absent when the style is upright, undecorated or
in its authored case. **A strict §9.8 reader may drop all three.** Where it does, an italic style reads
upright, a link style loses its underline and an eyebrow loses its uppercase, with no warning. The stock
CSS output keeps `fontStyle`, because the `font` shorthand has a font-style field:

```css
--pds3-type-display-sm-emphasis: italic var(--pds3-core-font-weight-role-emphasis) var(--pds3-core-font-size-48)/var(--pds3-core-font-line-height-role-snug) var(--pds3-core-font-family-display);
```

The shorthand has no field for `textDecoration` or `textCase`, so neither is in the CSS value; a
component package reads them from the DTCG tree, the same way as `letterSpacing` above.

## The rule

> **NO CUSTOM CODE.** No preprocessors, no custom transforms, no custom formats. Standard Style
> Dictionary **config options** are permitted. Anything requiring us to ship code a consumer must also
> run is a **failure**, not a fix.

That line is not arbitrary — it is Token Press's own design goal, made executable: *make the export
clean enough that a user needs no pile of transforms to use it.* It draws itself in the right place:

| | verdict | why |
|---|---|---|
| `outputReferences: true` | ✅ allowed | a config option any consumer would set |
| dropping `css/shorthand` | ✅ allowed | a config choice |
| a preprocessor reading `$extensions.prism3.modes` | ❌ **forbidden** | code every consumer inherits forever |

**The rule is enforced structurally, not by discipline.** `check-consumability.mjs` reads
`sd.consumer.mjs` and `sd.ship.mjs` as source, and `check-platforms.mjs` reads `sd.platforms.mjs`. Each
config makes no `register…(` call of any kind, touches no `StyleDictionary.` member, and uses only object keys
on an allowed list of stock options (`rule-no-custom-code.mjs`, #3879). So a hook named by a string, like
`actions: ['custom-step']`, fails too. That check exists because mutation testing showed the counting assertions are *blind* to a
preprocessor being added — it rewrites values and leaves every count identical. Without it, the
cheapest way to make a future failure disappear would be the exact move that destroys the gate's
meaning.

## Why the canonical tree collapses, and why that is not a defect

It is a **characterization** gate. Read against `<brand>.tokens.json`, per-mode values live under
`$extensions.prism3.modes`, which DTCG defines as *ignorable* — so a conforming consumer sees one value
per token. Measured: **556 leaves → 556 CSS variables, 1:1**, three of four modes invisible.

That was filed as #609 and originally written up here as a defect awaiting a fix. #609 resolved the
other way, and the correction matters: the canonical tree **keeps** `$extensions` as the source of
truth, and the engine emits a conforming **projection** beside it (`<brand>.base.tokens.json` plus one
`<brand>.<mode>.overlay.tokens.json` per theme mode). Since #2552 that projection is also the consumer
handoff and carries no `$extensions` at all; this gate reads it unchanged, with the same stock config. So
the collapse above is permanent and
deliberate, and the assertions that pin it now document *why* the projection exists rather than
flagging something to fix.

Both are measured here, and they answer different questions:

- the **pinned** assertions — the canonical tree still collapses exactly as recorded. Move it and they
  fail, in either direction.
- the **projected** block — the #609 acceptance test. Base + overlay through the same stock config:
  every token present in every mode, alias references intact, each mode under its own
  `[data-theme="…"]` selector, and each overlay actually differing from base.

Same posture `regen --check` takes toward `out/`: the job is to have a **memory**, not an opinion.

## The projection is the standard answer, not a workaround

The section above can read as an apology. It is not one, and the field evidence is worth
carrying because it changes what the projection *is*.

Style Dictionary issue **#1171** — *Multiple conditional / mode values for a single design token*,
opened 25 April 2024 — asked for exactly what the section above says is impossible: one file whose
tokens each carry several mode-conditional values. It was **closed as completed within days**, and the
resolution is the part that matters: the answer was to build **separate outputs per theme** rather
than teach one file to hold multi-valued tokens. `base` + `<mode>.overlay` is that shape. We are
following the tool's own recommended approach rather than routing around a gap in it.

The shape is also not idiosyncratic. The **DTCG Resolver Module** (preview draft, 30 July 2026)
defines **sets** of token sources merged in array order, **modifiers** carrying a `contexts` map, and
a **resolution order** deciding priority in conflicts. Our `base` is a set; each `<mode>.overlay` is a
context under a modifier. The engine converged on the standard's data model independently, before that
draft existed.

**Why we still emit plain per-mode files rather than a resolver document.** Style Dictionary issue
**#1590**, *Support for DTCG v2025.10* (open, filed 4 November 2025), tracks what v5 does and does not
yet handle. Color, border, shadow and dimension are done; **resolvers are listed as still in
progress**. A resolver document is not readable by a stock Style Dictionary today, so emitting one
would break the single promise this gate exists to keep. Re-check #1590 before proposing that change.

Two cautions, so the convergence is not over-read:

- The draft states *"do not attempt to implement this version."* This is worth knowing about, not a
  spec to conform to yet.
- The DTCG 2025.10 stable announcement advertises theming "without file duplication" while the
  mechanism lives in this separate draft. Anyone acting on "DTCG has theming now" is acting on an
  announcement rather than a spec.

The Resolver Module also scopes itself to how token files **compose**, and states it does not define
a manifest of which files belong to a distribution. Membership is a separate concern, tracked as
#674.

## Scope — every brand, and why that mattered

The gate originally measured **one** brand (`ref-legacy`), which answered "can a stranger consume `ref-legacy`?" and
was silent on the other three. #635 widened it to the whole corpus.

Brands are **discovered** from `packages/engine/out/`, so a new one is covered the day it lands. Every
brand in the gate's `PROMISED` list is then asserted **by name**, because a gate with a scope must
prove each promised surface is represented rather than count files — if `aurora` stopped being emitted,
a count-based check would report every remaining brand green and a brand with gradients would have left
the corpus unnoticed. The table below is that list; `[SCOPE-DOC]` fails if it and `PROMISED` disagree (#4134).

| brand | what it exercises that the others do not |
|---|---|
| `ref-legacy` | the legacy `refds.*` dialect, and the hand-authored regression target |
| `prism3` | the canonical default theme (#1296): an italic-default heading category, one weight on two family spellings, gradients on a primary-action brand |
| `aurora` | gradients (Paint Styles) + a decoupled action palette |
| `harbor` | a third input profile |
| `ref-standard` | the standard-dialect front door (`parseStandard` + classifier) |

**Every expectation is derived per brand.** Leaf counts, mode lists and the token root all differ —
`ref-legacy` roots at `refds`, `prism3` at `pds3`, and each other brand at its own root — so a shared literal
would be one measurement standing in for all of them. The page-background check reads the root off each brand's own tree and compares the
canonical build against that brand's dark projection, rather than asserting a hard-coded color.

## What widening it found: `[object Object]`, and the split that fixed half of it

Widening the gate to all four brands (#635) found **fourteen** values reaching the CSS as the literal
string `[object Object]` — Style Dictionary's output for a composite type it has no transform for.

| type | brands | count | note |
|---|---|---|---|
| `spring` | all four | 3 each | a Prism3 type with no DTCG equivalent, so no consumer has a transform for it |
| `gradient` | `aurora` | 2 | a **standard DTCG composite type** — a conforming consumer reading a conforming type gets garbage |

**Three of them were in `ref-legacy`, the brand the gate already measured.** It reported 556 leaves → 556
variables, a perfect 1:1, while three of those 556 were unusable. The count was right and the output
was broken — which is the precise shape of defect a count is structurally unable to see, and the
reason the value-integrity assertion exists at all.

**#642 split those fourteen in two, because only one half was ours,** and the split matters more than
the twelve tokens it moved:

| | value | kind |
|---|---|---|
| **emitter-side** — non-DTCG `$type`s in the conforming projection | **0**, asserted | a **RULE** — fails the day another non-standard type ships |
| **consumer-side** — standard types a stock SD cannot serialize | **2** (`aurora` gradients), pinned | a **MEMORY** — genuinely not ours |

`spring` left the projection. Those files exist to make a conformance promise (#609), and a type no
consumer can resolve makes the promise false while producing a garbage value in the same stroke. It
stays in the canonical `<brand>.tokens.json`, which is deliberately extension-based and ours — so the
corpus total is now **2**, not 14.

`gradient` did not move, and **our token was never wrong**: it is an array of stops carrying `color`
and `position`, exactly the DTCG shape. Style Dictionary's `css` transformGroup ships no
gradient handler. Both candidate "fixes" are worse than the gap — pre-serializing a CSS string would
make our output **non-conforming**, and shipping a gradient transform is what the NO CUSTOM CODE rule
forbids. That rule governs what **we** ship; a consumer writing their own transform is their
configuration, not our adapter. So it stays measured as a documented consumer gap.

Note what the emitter-side check is derived from: **each emitted `$type` compared against the DTCG
spec list, not a count of `[object Object]`.** That is not a stylistic preference — a corruption count
is *structurally* blind to a non-standard type whose value is scalar. Measured, through this same stock
config:

```
--prism-motion-elevation-step: 4;     /* $type: "elevation" — invented, non-standard */
--prism-motion-grid: 8;               /* $type: "gridUnit"  — invented, non-standard */
```

Clean CSS, zero corruption, promise equally broken. A pinned count can only remember what was true when
someone wrote it down; a rule fails on the next one. Widening either number to make a failure go away is
the same move as adding a preprocessor — it ends the measurement. `docs/34` §10 carries the general
shape.

## Independence

Per CLAUDE.md principle 4 and `docs/34`: `leaves` is counted by walking the **source JSON**, `vars` by
parsing the **emitted CSS**. Two different artifacts, read two different ways. Deriving one from the
other would make the 1:1 collapse undetectable — which is the single thing this gate exists to see.

The two `DTCG_TYPES` lists are the same rule stated twice, and that is deliberate. The engine's copy
(`emit-dtcg-overlay.ts`) DECIDES what to project; this gate keeps its own. Importing the engine's would
make the emitter-side rule unfalsifiable — adding a type there would put it back in the projection
**and** simultaneously teach the gate that it conforms, so the assertion would pass while the promise
broke. Two independent transcriptions of a published spec is the point, not duplication to clean up.

Mutation-verified. Nine mutations, nine caught:

| mutation | caught by |
|---|---|
| a mode preprocessor is added | the `[RULE]` source assertions |
| `outputReferences` switched off | the `var(--` reference count + the pinned light-mode value |
| the selector changed (simulating a mode fix) | the exact-selector assertion |
| an overlay carries base values, not the mode's | the per-mode `actually differs from base` assertion |
| a brand leaves the corpus | the `[SCOPE]` by-name assertions |
| a non-DTCG `$type` reaches the projection | the `[RULE]` per-`$type` assertion, naming the paths (#642) |
| the consumer-side gradient count moves | the `[CONSUMER-GAP]` pin (#642) |
| a conforming token vanishes from the base | the by-name absentee check — *exactly* the non-DTCG tokens are absent, so a missing `color.*` fails rather than being excused as "a subset" (#642) |
| the token root is hard-coded to one dialect | the page-background check, on the three `prism`-rooted brands |

The first two survived the gate's first draft, which counted only names. Counting cannot see values,
references, or forbidden code. The fourth is the one this gate caught that the engine's own unit tests
could not — *which* leaves an overlay selects is independent of *what value* they carry, so every count
stayed correct. An assertion was added upstream in `packages/engine/test.ts` too; a contract of a
function belongs in a test of that function, not only in a gate three artifacts downstream.

## Dependency posture

Style Dictionary is **this repo's first real runtime dependency**, and it lives here — never imported
by `packages/engine/`. The engine's buildless, no-`npm install` invariant is what lets it bundle into the
Figma plugin sandbox; a dependency reaching into it would end that.

## Every platform, not only CSS (#2424)

`check-platforms.mjs` runs after the consumability gate, inside the same `check:consumability` script.
It builds every brand (the canonical tree, the base projection, and base + each mode overlay) through
`sd.platforms.mjs`, the same stranger's config asked for CSS, SCSS, JavaScript (ES module and `.d.ts`),
iOS (Swift) and Android (resource XML and Compose). Built-in transform groups and formats only, held
by the same `[RULE]` source check. The built files land in `build/platforms/<brand>/<set>/`, ignored
by git; run the script to look at them.

It asserts four things, each labeled in its output:

- **`[READS]`**: every platform file is written, every source token reaches every platform, the
  `.d.ts` declares every export, and the dark overlay moves the page background on every native
  platform.
- **`[VALUE]`**: literals per brand, typed by hand: the brand's primary hex (and its `UIColor`,
  Android and Compose forms), a translucent black with its exact alpha, `16px`, `1rem`, the brand's normal
  duration (compared as a time in CSS and SCSS, so `200ms` and `0.2s` both pass), a `1.5` line height,
  the `-0.04` letter-spacing multiplier and the display typeface.
- **`[VERDICT]`**: per platform × DTCG `$type`, the worst outcome any token had, pinned.
- **`[GAP #N]`**: where stock Style Dictionary writes a wrong or uncompilable value, the `[VALUE]`
  literal is that measured value, tagged with the issue tracking it.

`platform-outcomes.mjs` holds the judging, shared with the version matrix: it walks the DTCG,
resolves aliases itself and parses each written file. A value is **emitted** (as written in the
DTCG), **transformed** (into the platform's own usable form), **broken** (present but would not
compile, would not parse, or states the wrong number) or **lost** (absent).

### What it found

The full tables are in [`sd-version-matrix.md`](https://github.com/prism-ds/prism3/blob/main/packages/tokens/sd-version-matrix.md). In short:

- **Web is whole.** CSS, SCSS and JavaScript carry every type usably except gradient on CSS and
  SCSS, the known consumer gap above.
- **Native is not, on any version.** iOS, Android and Compose each break several types: px sizes
  come out 16 times too large (#2430); durations, font families, stroke styles and cubic beziers are
  written as raw text that does not compile in Swift or Kotlin (#2431); every composite becomes
  `[object Object]` (#2432); Android refuses `<integer>1.5</integer>` (#2433); Android and Compose
  write font sizes in `dp`, not `sp`, so text ignores the user's system font scale (#2613). Each is
  stock Style Dictionary's gap, not a DTCG defect.
- **One finding was ours, and is fixed (#2434, `CONTRACT_VERSION` 15.0.0):** letter spacing was in
  `em` and the fluid container in `%`, units DTCG 2025.10 doesn't allow in a `dimension`. On native,
  `-0.04em` became an absolute `-0.64`. Letter spacing is now a `number`, a multiplier of the font
  size, and `container.fluid` is gone from the token layer. See "Letter spacing" below.

### What this means for native consumers (#2426)

Native (iOS, Android, Compose) is not in the stock promise yet. The gate proves that every token
*arrives* on every native platform and that each gap is pinned; it does not prove that the output
compiles, and the gaps above are not fixed. A native consumer needs their own size, quoting and
composite transforms:

- **Sizes:** a transform that reads the unit, since `px` and `rem` are both emitted (#2430). Convert
  Android and Compose font sizes to `sp` (#2613).
- **Quoting:** durations, font families, stroke styles and cubic beziers, so Swift and Kotlin accept
  them (#2431).
- **Composites:** typography, shadow, transition and gradient. Read them from the JavaScript or JSON
  output until a format models them (#2432).
- **Android numbers:** non-integer values as `<item type="dimen" format="float">` (#2433).

### Letter spacing: a multiplier of the font size (#2434)

`core.font.letter-spacing.*` and `core.font.letter-spacing-role.*` are DTCG `number` tokens. `-0.04`
means 0.04 of the font size, tighter: the value `-0.04em` used to spell. Every platform's output
carries the bare number (CSS `-0.04`, Swift `-0.04`, Compose `-0.04`), and the consumer applies it
where the text's size is set:

| Platform | How to apply `-0.04` |
|---|---|
| CSS / SCSS | `letter-spacing: calc(var(--<root>-core-font-letter-spacing-neg-40) * 1em)`. A bare number is not a valid `letter-spacing`. |
| JavaScript | `${value}em` on web, or `value × fontSize` in px where a style takes an absolute size. |
| iOS | `value × pointSize`, set as `kern` (UIKit) or `tracking` (SwiftUI). |
| Android (views) | `android:letterSpacing` takes em already: set the number as it is. |
| Compose | `letterSpacing = (-0.04).em`. |

In the canonical tree the typography composites (`type.*`) alias a letter-spacing role. In the
conforming projection a composite's `letterSpacing` is resolved to px instead (#4128): the role's
multiplier times that style's own font size, as a DTCG `dimension` (`{ "value": -0.96, "unit": "px" }`
for -0.02 at 48px), because DTCG §9.8 types it as a dimension. It is exact at the style's size, and
the em multiplier stays on the role for anything that scales the size. The CSS `font` shorthand the
stock `css` group writes for a composite has no letter-spacing field, so on web, set `letter-spacing`
from the role beside it. Composites on native are #2432's gap.

### Value forms: DTCG 2025.10 objects, durations aside (#4123)

The conforming projection writes literal colors and dimensions in DTCG 2025.10's object forms, and
stock Style Dictionary reads them with no custom code:

| Type | Form in the projection | Spec |
|---|---|---|
| `color` | `{ "colorSpace": "srgb", "components": [r, g, b], "alpha": a, "hex": "#rrggbb" }`, components 0–1, `alpha` only below 1 | Color module §4.1 |
| `dimension` | `{ "value": 16, "unit": "px" }`, `px` or `rem` | Format §8.2 |
| `duration` | `"200ms"`, a string | departs from Format §8.5 |

A shadow layer's color and lengths follow the same forms. The CSS is unchanged, except that a color
inside a shadow layer prints as `rgb(3.92% 7.06% 15.69% / 0.102)` where it printed `#0a12281a`: the
same color in CSS Color 4 syntax.

**Why durations stay strings.** Stock Style Dictionary can't read a duration object on every platform.
5.8.1 reads `{ "value": 200, "unit": "ms" }` in CSS and SCSS (`0.2s`), but writes `[object Object]` in
Swift, Kotlin and Android. Android gets a usable `200ms` from the string today. 5.5 couldn't read the
object in CSS either. Owner decision A on #4123 kept the string
form wherever stock Style Dictionary can't read the object, so durations change when it can. The
canonical `<brand>.tokens.json` keeps the string forms for every type; it is the engine's own tree,
not the handoff.

The no-custom-code rule stands. The gate runs built-in transform groups and formats only, so no
reference production config with custom transforms ships for now, and the `[GAP]` pins stay as the
record of what stock output does. Each pin fails by name the day a fix changes its value.

### Which Style Dictionary version (#2425's preset question)

Measured, not assumed, by `tools/sd-version-matrix/`. It runs this config under 3.9.2, 4.0.0, 4.4.0,
5.0.0, 5.3.3, 5.4.0, 5.5.0, 5.6.0, 5.8.0 and 5.8.1 (this repo's lockfile), each installed in its own temp
directory. Last run 2026-12-21 (#5202).

- **5.4.0 is the minimum that needs no preset.** "No preset" means you get what this repo's gates pin:
  every base token on every platform, and every type usable where 5.8.1 leaves it usable. 5.3.3, the last release before 5.4.0, carries every token but breaks CSS and
  SCSS dimensions and shadows, so the floor is measured on both sides, not inferred.
- **Earlier versions don't read every value.** The emitted DTCG writes some colors and dimensions as
  objects, which 4.x and 5.0.0 print as `[object Object]`. On native, 4.x also throws. The October run
  (#2424) put the minimum at 4.0.0, before those values were objects.
- **5.8.0 and 5.8.1 write CSS and SCSS durations in seconds.** They turn 97 of the 487 duration tokens to
  seconds (`200ms` becomes `0.2s`), which 5.5.0 and 5.6.0 emit as written. The other 390 are references. The
  shipped CSS takes the seconds (owner decision C1, 2026-12-21): the DTCG stays in ms, and no transform of
  ours puts ms back. JavaScript, Swift, Android and Compose still get `200ms`.
- **5.8.1 writes an alpha as the DTCG states it** (`0.102`), where 5.5.0 rounded it to two decimals (`0.1`).
  No verdict moves, so the matrix doesn't show it. The `[VALUE]` literals pin it.
- **3.9.2 reads none of it.** 3.x has no `usesDtcg` and reads only `value`. Renaming the keys (the
  least a preset could do, measured as a not-stock experiment) gets the tokens into JS, Swift, Android
  and Compose. But the CSS and SCSS builds then throw on composite values, and on native it breaks more
  than 4.x does: colors come out as unconverted strings, because 3.x picks transforms by the token's
  path (`color.*`, `size.*`), and ours start at the brand root.

So a consumer on 5.4 or later needs no preset. A preset for 3.x would have to rewrite paths and
values, not only keys, so it would be a second emitter. And no preset fixes native: what breaks
there are Style Dictionary transforms that our DTCG is already correct for.

## Files

| file | what it is |
|---|---|
| `sd.consumer.mjs` | the naive build — a stranger's config, deliberately unhelpful to us |
| `check-consumability.mjs` | the gate: measures the gap, pins it, enforces the rule |
| `dtcg-validator.mjs` | a DTCG validator, copied from TokenPress with its font family rule corrected to the spec (#636) |
| `check-dtcg-shape.mjs` | the shape gate: runs that validator over every committed `*.tokens.json`, proves it on authored bad trees, and lists the known findings on the canonical files |
| `sd.platforms.mjs` | the same stranger's config for every platform, as plain data plus one build entry point (#2424) |
| `platform-outcomes.mjs` | judges each token on each platform, read from the DTCG and the written files |
| `check-platforms.mjs` | the platform gate: reads, values, pinned verdicts |
| `sd-version-matrix.md` | the version matrix report, generated by `tools/sd-version-matrix/matrix.mjs --write` |

`sd.consumer.mjs` exports two builds: `buildConsumer` (one source, the canonical tree) and
`buildProjected` (two sources, base + one overlay). Both are the same stock config with no
preprocessor, transform or format of ours — the only difference is `source`, and `log.warnings:
'disabled'` to silence the collision notice that multi-source merging is *supposed* to raise. That is a
config **option**, not code a consumer has to run, which is the line the `[RULE]` assertions enforce.

Any future **production** config must be a second file here. It must never be merged into the consumer
one — the consumer config's value is entirely conditional on staying naive.
