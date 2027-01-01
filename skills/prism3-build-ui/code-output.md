# prism3-build-ui — tokens in code

Part of the `prism3-build-ui` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

## Rule 3 in code: the brand's exported theme

**With shadcn/ui or Tailwind, start from the brand's exported theme.** Every brand exports as a
shadcn/ui theme and a Tailwind v4 theme: from Studio's export, from the CLI with
`npx tsx packages/engine/cli.ts <brief> --out <dir> --shadcn --tailwind`, and from the MCP's
`export_theme` with `shadcn` and `tailwind` in `include`. The install steps, the stock class edits
shadcn/ui needs, dark mode beside the token CSS, and the stock sizes that differ from the spec are in
`apps/studio/README.md`, under "The shadcn/ui theme". The theme maps Prism3's colors, radius and font onto the stack's own names. A
component spec still binds `space.*`, `size.*` and the other roles, so write the token CSS beside it
with `--css` (below), and bind those by name.

**For plain CSS, write the brand's token CSS.** The CLI with
`npx tsx packages/engine/cli.ts <brief> --out <dir> --css`, or the MCP's `export_theme` with `css`
in `include`, writes `css/<id>.css`: every token as a CSS custom property, named by its path under
the brand's root with each dot as a hyphen (`color.text.primary` is `--<root>-color-text-primary`).
The light values sit on `:root` and on `[data-theme="light"]`, each other mode on
`[data-theme="<mode>"]`, and dark also applies under `prefers-color-scheme: dark` when the page sets
no `data-theme`. Under `prefers-reduced-motion`, each duration except `spin` and `sweep` takes its
reduced value. Below 768px wide, each heading style that has a phone size (`display`, and the larger
`title` and `eyebrow` styles) takes it, so set `font: var(--<root>-type-…)` once and add no media query
for the size. A motion preset the brand times differently on phones switches there too. It is the stock Style Dictionary build `@prism3/tokens` ships for Prism3's own brand,
run for yours, so there is no config to write. It needs the repo's dependencies, installed with
`npm ci`.

**Set three things beside a type style in CSS.** Each `type.*` style is written as one `font` shorthand, which has
no place for them:

- **A link's underline.** Beside a `*-link` style, write `text-decoration-line: underline`.
- **An eyebrow's capitals.** Beside an eyebrow style, write `text-transform: uppercase`.
- **Letter spacing,** on every style: see
  [Letter spacing is a multiplier of the font size](#letter-spacing-is-a-multiplier-of-the-font-size).

**Building CSS from the token files yourself? Add the fallback fonts.** `<brand>.base.tokens.json` names one
font per family, with no fallbacks, because a native app can't use a web list. The token CSS, the shadcn/ui theme and the
Tailwind theme already hold the full list. In your own build, write it after the token, ending in the generic family that
matches the font (`serif` for a serif, `monospace` for code):
`font-family: var(--<root>-core-font-family-body), system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;`.
The CLI also writes `<brand>.web.base.tokens.json`, the same base with each list filled in.

**A second brand in the same file: set `data-brand` beside `data-theme`.** `data-brand` picks the brand and
`data-theme` the color mode (`light`, `dark`, `hc-light` or `hc-dark`). Each goes on any element, and the
nearest one wins. Prism3's own file carries `prism3` and `brand-b`, so Brand B in dark is
`data-brand="brand-b" data-theme="dark"`. With no `data-theme` above it, the brand follows the system's dark
setting. `data-brand` needs `@scope` (Chrome and Edge 118, Safari 17.4, Firefox 146), and an older browser
ignores it and shows the file's own brand. For one of those, name both in `data-theme`: `brand-b-light`,
`brand-b-dark`, `brand-b-hc-light` or `brand-b-hc-dark`. The system's dark setting doesn't reach those names.
A file with one brand has no `data-brand` rules.

The shadcn/ui and Tailwind themes answer the same `data-brand`, with shadcn's `.dark` class for dark in place of `data-theme`.
An element inside `.dark` can change brand, and can't go back to light. Neither theme has high contrast.

**A brand with its own CSS file can have other type styles.** Prism3's title styles end in `max` and Aurora's in
`strong`, so changing the root in each name can leave a heading with no style. When you move a screen to another
brand, check each type style against that brand's file.

## Native (iOS, Android, Compose) is not in the stock promise

Web is whole: a Style Dictionary 4 or later build with stock transforms reads the base and overlay
set and writes CSS, SCSS and JavaScript that carry every type usably, apart from gradients on CSS and
SCSS. For your own brand's CSS, `--css` runs that build for you (rule 3). Native is not
covered yet. A stock build for Swift, Android resource XML or Compose reaches every token, but several
types come out wrong or uncompilable. `packages/tokens/` pins each as a `[GAP]`. Each is stock Style
Dictionary's gap, not a defect in the DTCG, and each is a documented consumer gap: the options for
closing them are tracked on #2426.

- **Sizes.** The stock native transforms multiply every dimension by 16, so `16px` becomes
  `CGFloat(256.00)` or `256.00.dp`. Our literals mix `px` and `rem`, and no stock transform reads the
  unit. Write a transform that does.
- **Font sizes on Android and Compose.** They come out in `dp`, not `sp`, so text ignores the
  user's system font scale. Convert them to `sp`.
- **Durations, font families, stroke styles and cubic beziers.** They are written as bare text
  (`= 80ms`, `= Inter`) that does not compile in Swift or Kotlin. Quote or convert them in your own
  transform.
- **Composites.** Typography, shadow, transition and gradient tokens become `[object Object]`.
  Read them from the JavaScript or JSON output, or write a format that models each one.
- **Android numbers.** `<integer>1.5</integer>` is refused by `aapt2`. Write non-integer
  numbers as `<item type="dimen" format="float">`.

So on native, supply your own size, quoting and composite handling, and take composites from the
JavaScript or JSON output until that is done. The no-custom-code rule stands: the gate admits no
custom transforms, and no reference production config with custom transforms ships for now. Do not
look for one, and do not describe native output as supported or compiled when you hand off work.

## Letter spacing is a multiplier of the font size

`core.font.letter-spacing.*` and `core.font.letter-spacing-role.*` are DTCG `number` tokens (#2434): `-0.04`
means 0.04 of the font size, tighter. No stock transform turns that into a platform unit, so apply it
where you set the text's size:

- **CSS:** `letter-spacing: calc(var(--<root>-core-font-letter-spacing-role-tight) * 1em);`. A bare
  number is not a valid `letter-spacing`.
- **iOS:** multiply by the font's point size and set the result as `kern` (UIKit) or `tracking`
  (SwiftUI).
- **Android:** `android:letterSpacing` already takes em, so set the number as it is.
- **Compose:** `letterSpacing = (-0.04).em`.

The base and overlay files hold each type style at its desktop size. The phone sizes are in
`<brand>.mobile.media.tokens.json`, plus `<brand>.mobile.<mode>.media.tokens.json` for a mode that needs
its own. The CLI, `export_theme` and Studio's download write them with the base, and `--css` builds them in.

A type style (`type.*`) names its letter spacing by role. Apply it from the same type style as the
font size, so the two can't drift apart.
