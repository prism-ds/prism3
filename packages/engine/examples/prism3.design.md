---
# Prism3 — the CANONICAL DEFAULT THEME (#1296). Frontmatter compiles 1:1 to BrandInput (docs/07 §6).
# This file is the SINGLE SOURCE OF TRUTH for the prism3 example: emit-dtcg.ts reads it, so
# out/prism3.tokens.json is generated from it. It is the theme the studio and the plugin open with.
# Every lever below is stated rather than defaulted, so the default theme reads as a set of decisions
# a designer can see and change, not as whatever the engine happened to fall back to.
id: prism3
# The display name (#2859, #2915), which the library file's cover shows. Unset, it would show the id made readable.
name: Prism3

# ROOT NAMESPACE — `pds3`, "Prism3 Design System". This is the brand the #1283 reservation was held
# for: `test.ts` admits it by name as the one shipped brand at a reserved root. `prism` stays the
# engine's fallback for an undeclared root and is not used here.
root: pds3

# Hero brand: a clear blue, #026DFD, measured to OKLCH at four decimals with `oklch.ts`. The stated value
# sits inside sRGB and round-trips to #026dfd exactly (owner, 2026-12-08, #5185).
primary: { l: 0.5753, c: 0.2302, h: 259.73 }

# Cool neutrals tinted a little toward the blue, at a low chroma, so the grays read as one system
# with the brand without turning lavender. The hue is the primary's own, 259.73 (owner, item 6 on #5205,
# 2026-12-09; 266.75, the former primary's hue, before).
neutral: { hue: 259.73, chroma: 0.005 }

# action = primary (the default, no actionPalette): the blue IS the interactive color, on buttons,
# links, selection and focus.
#
# One extra brand color: a sky ACCENT, #47C3FB, measured the same way (round-trips to #47c3fb). It is a
# brand color, not the action color, and for now it drives only the gradients below (owner, 2026-12-08:
# no more purple, and the accent is for gradients only).
brandColors:
  - name: accent
    oklch: { l: 0.7721, c: 0.1336, h: 231.97 }
  # Brand B's two colors (#1729), Aurora's primary and accent verbatim (examples/aurora.design.md): a violet
  # hero and an azure accent. Declared here so their ramps ship in every mode; only Brand B reads them.
  - name: brand-b-primary
    oklch: { l: 0.5, c: 0.18, h: 285 }
  - name: brand-b-accent
    oklch: { l: 0.5614, c: 0.1325, h: 241.74 }

# ── BRAND B: A SECOND BRAND IN THE SAME FILE (#1729, owner decision Q-BB1 A; a brand since #4472) ─────
# One file, two brands. Brand B shares everything Prism3 decides — neutrals, surfaces, status colors,
# radius, density, motion, shadows and the type scale — and swaps exactly three things, each with the
# lever made for it:
#   · colors: `modePalettes` swaps primary and accent for Aurora's pair. Every role on either
#     palette moves with it, re-anchored and held to the same contrast floors as light and dark.
#   · display font: `modeLevers.families` sets display and title, Prism3's heading face, on
#     Instrument Serif (per-mode family by category, #415; owner, 2026-12-14, #5384), and
#     `modeLevers.italicDefault` sets them italic (owner, 2026-12-08, #5204). Instrument Serif ships
#     one weight, 400, with a real italic, so `modeLevers.weights` sets the headings' `max` role to 400
#     in Brand B's modes. Prism3's own headings stay upright DM Sans at 700.
#   · gradient: the gradients' stops name `primary` and `accent`, so the swap carries them.
# Identity reused from Aurora, not invented: its colors and gradient, not its shape or motion.
#
# Since #4472 (Q-BL5 A, 2026-12-11) Brand B is a real brand in the file's brand layer, not a custom mode:
# each mode carries the record `brand: brand-b`, one per appearance, named `<brand>-<appearance>` (docs/47
# §2.13, §2.16). In Figma it is the `brand` collection's second mode, and `color` keeps its appearances. Its
# light starts from light and its dark from dark, generated like any dark (§2.17). High contrast per brand is
# phase 3 (§4.4). A file that already holds the old `brand-b` color mode keeps it (§2.12).
customModes:
  - { name: brand-b-light, base: light, brand: brand-b }
  - { name: brand-b-dark, base: dark, brand: brand-b }
modePalettes:
  brand-b-light: { primary: brand-b-primary, accent: brand-b-accent }
  brand-b-dark: { primary: brand-b-primary, accent: brand-b-accent }
modeLevers:
  brand-b-light:
    families: { display: Instrument Serif, title: Instrument Serif }
    italicDefault: [display, title]
    weights: { max: 400 }
  brand-b-dark:
    families: { display: Instrument Serif, title: Instrument Serif }
    italicDefault: [display, title]
    weights: { max: 400 }

# Pure white page: the clean product-tool starting point. The secondary and tertiary surfaces are the
# engine's (owner, 2026-12-08: back to the defaults).
surfaces:
  light: { base: white }

# Status colors are the engine's: no `status` block, so success, warning, danger and info each derive
# from the palette (owner, 2026-12-08, #5185).

# Default geometry and density, stated: comfortable (a 44px medium control) and the default corner.
density: comfortable
radiusScale: 1

# Icons keep text parity (4.5:1), the stricter of the two options.
iconContrast: text

# ── OUTLINE AND TEXT CONTROLS, AND BUTTONS (owner, 2026-12-08, #5185) ─────────────────────
# Outline and text controls take a tinted wash on hover and press: the control's own color at 10% on
# hover and 20% pressed. The selected fill is the engine's fixed 10% (#5191), not the wash.
outlineInteraction: solid-tint
outlineWash: { hover: 10, pressed: 20 }

# Button icons sit at the button's edges with the label centered between them; a button is at least
# 1.75 times its height wide; an outline button's border is the 1px hairline.
buttonIcons: edges
buttonMinWidthMultiplier: 1.75
buttonBorderWeight: hairline

# ── HELD FOR THE OWNER (#5185 slice E) ───────────────────────────────────────────────────
# The owner's hand overrides from the 2026-12-08 review. Every one the engine now derives is gone
# (the card ladder 025 / 050 / 100, the five subtle tints at 025, status text at 550,
# foreground.success at 500 and border.info at 400). One still differs from what the engine derives
# and stays as the owner set it:
#   · border.primary 100: derived 150. 1.29:1 against 1.49:1 on the page; decorative, no floor. It was 050 until
#     050 came to sit at the lightness its name says (owner, 2026-12-26, #3928), 1.13:1 on the page.
# Brand B's light restates it, because a custom mode reads only its own overrides (#1946), and it shares
# light's decisions (owner, 2026-11-29, Q1 A).
#
# Not held, because each would fail the build. They stay on the derived step, for the owner to decide:
#   · border.secondary 150 (derived 250): 1.57:1 on the page, below the decorative rung's ~2:1 (#2569).
#   · border.tertiary 400 (derived 500): 2.37:1 on background.tertiary, which fails its mode contract.
#   · border.success / warning / danger 400 (derived 450): 2.65 / 2.72 / 2.72:1 on the field's inset,
#     background.secondary, below SC 1.4.11's 3:1 (#1782, #1710, #2751); 450 gives 3.15 / 3.20 / 3.23:1.
overrides:
  light:
    border.primary: { palette: neutral, step: "100" }
  brand-b-light:
    border.primary: { palette: neutral, step: "100" }

# Standard tempo: neither snappy (aurora) nor relaxed (harbor).
motionPersonality: { tempo: standard }

# Shadows tinted toward the primary hue, stronger than the engine's default 0.15 so the tint reads as
# the blue, and still at the default softness, so the shadows stay crisp. The hue follows the primary,
# 259.73 (owner, item 6 on #5205, 2026-12-09).
shadow: { tint: { hue: 259.73, amount: 0.35 } }

# ── TYPOGRAPHY ───────────────────────────────────────────────────────────────────────────
# Display and title on DM Sans 700, upright (owner, 2026-12-14, #5384), everything else on Inter, code on
# JetBrains Mono. All three are Google fonts.
#
# Weights. Display and title ship `max` only, set to 700 (DM Sans Bold). A weight role's number is the
# same for every face in a mode, so the headings take `max` rather than `strong`: `strong` stays 600 for
# Inter. `emphasis` is 500 and `strong` is 600 for Inter: body and caption keep their default `strong`,
# so Inter sets 600 as Semi Bold, and label and eyebrow ship `emphasis`, so their text sets at 500
# (Medium). The file asks for nothing a face lacks (owner decision 3, 2026-12-09, #5205).
#
# Body uses `italics`: it stays upright and gains paired `-italic` variants (`type.body.md.default-italic`)
# for emphasis in running copy.
typography:
  families: { display: DM Sans, title: DM Sans, body: Inter, label: Inter, caption: Inter, eyebrow: Inter, code: JetBrains Mono }
  weights: { display: [max], title: [max] }
  weightRoles: { emphasis: 500, strong: 600, max: 700 }
  italics: [body]
  responsive: { fluid: true }

# Gradients: a linear brand sweep from the blue to the sky accent, and a radial glow from the accent
# out into the deep blue. Every stop names a palette step, so both follow any change to either color.
gradients:
  - name: brand
    kind: linear
    angle: 135
    stops:
      - { palette: primary, step: 600, position: 0 }
      - { palette: accent, step: 500, position: 1 }
  - name: glow
    kind: radial
    center: [0.5, 0.4]
    shape: circle
    stops:
      - { palette: accent, step: 400, position: 0 }
      - { palette: primary, step: 700, position: 1 }
---

# Prism3 — the default theme

Clean, precise, confident. Prism3 is a product tool, so the working UI stays quiet: white pages, cool
near-neutral grays, comfortable controls, default corners and shadows with a trace of the blue in them.
Two things carry the identity. A clear blue is the one interactive color: buttons, links,
selection and focus all run on it. And every heading is set upright in DM Sans Bold against an Inter
UI whose body copy has its own italics for emphasis.

The sky accent is for brand moments, not controls: it meets the blue in the two gradients, a linear
sweep and a radial glow.

This is the theme the studio opens with, so every lever is stated rather than left to a default. Change
any of them and the rest of the system re-derives and re-checks its contrast.

*(Prose is authoring latitude — the MVP CLI consumes the frontmatter only.)*
