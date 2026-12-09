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
# with the brand without turning lavender.
neutral: { hue: 266.75, chroma: 0.005 }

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
  # hero and an azure accent. Declared here so their ramps ship in every mode; only `brand-b` reads them.
  - name: brand-b-primary
    oklch: { l: 0.5, c: 0.18, h: 285 }
  - name: brand-b-accent
    oklch: { l: 0.55, c: 0.15, h: 235 }

# ── BRAND B: A SECOND BRAND IN THE SAME FILE (#1729, owner decision Q-BB1 A) ──────────────────
# One file, two brands. `brand-b` is a custom mode built on light, so it shares everything Prism3
# decides — neutrals, surfaces, status colors, radius, density, motion, shadows and the type scale —
# and swaps exactly three things, each with the lever made for it:
#   · colors: `modePalettes` swaps primary and accent for Aurora's pair. Every role on either
#     palette moves with it, re-anchored and held to the same contrast floors as light.
#   · display font: `modeLevers.families` sets display and title, Prism3's heading face, on
#     Aurora's display face (per-mode family by category, #415).
#   · gradient: the gradients' stops name `primary` and `accent`, so the swap carries them.
# Identity reused from Aurora, not invented: its colors, display face and gradient, not its shape
# or motion.
customModes:
  - { name: brand-b, base: light }
modePalettes:
  brand-b: { primary: brand-b-primary, accent: brand-b-accent }
modeLevers:
  brand-b:
    families: { display: Clash Display, title: Clash Display }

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
# foreground.success at 500 and border.info at 400). The ones below still differ from what the engine
# derives, so they stay as the owner set them until the owner decides. Each line gives the derived
# step and both ratios. Brand B restates them, because a custom mode reads only its own overrides
# (#1946), and it shares light's decisions (owner, 2026-11-29, Q1 A).
#   · border.primary 050: derived 100. 1.21:1 against 1.38:1 on the page; decorative, no floor.
#   · border.secondary 150: derived 250. 1.57:1 against 2.07:1 on the page; decorative, no floor.
#   · border.success / warning / danger 400: derived 450. On the page 3.22 / 3.30 / 3.31:1 (450: 3.82 /
#     3.89 / 3.92:1); on the field's inset, background.secondary, 2.65 / 2.72 / 2.72:1, below the 3:1
#     floor (450: 3.15 / 3.20 / 3.23:1).
# Not held: border.tertiary 400 (derived 500) is 2.37:1 on background.tertiary, which fails its mode
# contrast contract, so it would fail the build. It stays on the derived step.
overrides:
  light:
    border.primary: { palette: neutral, step: "050" }
    border.secondary: { palette: neutral, step: "150" }
    border.success: { palette: success, step: "400" }
    border.warning: { palette: warning, step: "400" }
    border.danger: { palette: danger, step: "400" }
  brand-b:
    border.primary: { palette: neutral, step: "050" }
    border.secondary: { palette: neutral, step: "150" }
    border.success: { palette: success, step: "400" }
    border.warning: { palette: warning, step: "400" }
    border.danger: { palette: danger, step: "400" }

# Standard tempo: neither snappy (aurora) nor relaxed (harbor).
motionPersonality: { tempo: standard }

# Shadows tinted toward the primary hue, stronger than the engine's default 0.15 so the tint reads as
# the blue, and still at the default softness, so the shadows stay crisp.
shadow: { tint: { hue: 266.75, amount: 0.35 } }

# ── TYPOGRAPHY ───────────────────────────────────────────────────────────────────────────
# Display and title on Instrument Serif, upright (owner, 2026-12-08, #5185: `italicDefault` removed),
# everything else on Inter, code on JetBrains Mono. All three are Google fonts.
#
# Weights. `emphasis` is 500 and `strong` is 600, and both heading categories ship both. Display ships
# `strong` because the preview spec binds `type.display.lg.strong` and `type.title.*.strong` by name, and
# the theme a studio opens with should emit every name its own preview reads. Body and caption keep
# their default `strong`, so Inter sets 600 as Semi Bold. Label and eyebrow ship `emphasis`, so their
# Inter text sets at 500 (Medium).
#
# Body uses `italics`: it stays upright and gains paired `-italic` variants (`type.body.md.default-italic`)
# for emphasis in running copy.
typography:
  families: { display: Instrument Serif, title: Instrument Serif, body: Inter, label: Inter, caption: Inter, eyebrow: Inter, code: JetBrains Mono }
  weights: { display: [emphasis, strong], title: [emphasis, strong] }
  weightRoles: { emphasis: 500, strong: 600 }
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
selection and focus all run on it. And every heading is set upright in Instrument Serif against an
Inter UI whose body copy has its own italics for emphasis.

The sky accent is for brand moments, not controls: it meets the blue in the two gradients, a linear
sweep and a radial glow.

This is the theme the studio opens with, so every lever is stated rather than left to a default. Change
any of them and the rest of the system re-derives and re-checks its contrast.

*(Prose is authoring latitude — the MVP CLI consumes the frontmatter only.)*
