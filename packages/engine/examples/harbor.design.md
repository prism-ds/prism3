---
# Harbor — brand brief (frontmatter compiles 1:1 to BrandInput; see docs/07 §6).
# The net-new COVERAGE brand for the CLI: authored from scratch through the CLI,
# never seen by the engine via a golden file. It deliberately exercises the
# COMPLEMENTARY corner of the input space from Aurora — see the lever table in
# docs/07 §6. Its acceptance test is behavioural: it runs, schema-conforms, every
# alias resolves, and all 248 contrast contracts hold.
id: harbor
# The display name (#2859), which the library file's cover shows. Unset, it would show the id as written.
name: Harbor

# ROOT NAMESPACE (#1283) — every token this brand emits sits under `hds.*`.
# `hds` is "Harbor Design System", following the <brand>ds convention.
# Declared rather than defaulted: `prism` and `pds3` are RESERVED for a future canonical
# default theme, so a named brand states its own root instead of borrowing the default.
root: hds

# Hero brand: a restrained, deep teal (low chroma, deep lightness). No accent —
# the bare-input path.
primary: { l: 0.462, c: 0.0788, h: 194.77 }

# Warm-neutral greys (hue ~65) — independent of the cool teal brand.
neutral: { hue: 65, chroma: 0.006 }

# A warm gray for the page: its three lightest steps are pinned, so the page and its two
# quieter tiers are exact. It only ever sits behind things: no role draws with it.
brandColors:
  - name: sand
    oklch: { l: 0.6, c: 0.012, h: 65 }
    pins: # #fbf7f4, #f3f0ec, #ece8e5
      - { l: 0.978, c: 0.0059, h: 60 }
      - { l: 0.956, c: 0.0062, h: 75 }
      - { l: 0.933, c: 0.0059, h: 60 }

# action = primary (the DEFAULT — no actionPalette). The engine flags the default
# in notes so it stays a confirmed choice. (Aurora decouples action to an accent;
# Harbor covers the default path.)

# Warm off-white page, NOT pure white: sand's lightest step, with white cards on it. The
# contrast floor moves to its second tier and actions/semantics are validated there. High
# contrast light stays white.
surfaces:
  light: { base: { palette: sand, step: 25 } }

# MEASURED status hues (vs Aurora's synthesised status). A calm sea-green success,
# an amber warning, and a dedicated danger red — the brand supplies all three
# rather than letting the engine carve them.
status:
  success: { l: 0.52, c: 0.13, h: 150, chroma: 0.13 }
  warning: { l: 0.7, c: 0.15, h: 70, chroma: 0.15 }
  danger: { l: 0.52, c: 0.18, h: 27, chroma: 0.18 }

# Conventional form factor: comfortable density, sharp-ish corners (radius 1).
density: comfortable
radiusScale: 1

# A compact type scale on the engine's default face (families omitted → Inter, padded
# with its system fallback stack; no code face, so no code styles, #4806). No custom
# face to choose or license — the pragmatic default.
typography:
  typeScale: compact

# A relaxed tempo — the third tempo (Aurora is snappy, Ref Legacy standard), so the two
# examples plus Ref Legacy cover the whole motion lever.
motionPersonality: { tempo: relaxed }

# Gradients OFF (omitted) — the field-default abstain. Most systems ship none.
---

# Harbor — brand brief

Trustworthy, calm, maritime. Harbor is infrastructure software: a deep-teal
identity that reads as dependable rather than loud. The palette is restrained on
purpose — low chroma, nothing that fights the content. Unlike a consumer brand,
the hero colour *is* the action colour here: there is one confident interactive
teal and everything leans on it, so `action` stays on the primary palette.

The canvas is a warm off-white, not a cold white — the greys lean warm even though
the brand runs cool, which keeps long working sessions easy on the eyes. Corners
are modest and the density is comfortable: this is a product people read and
review in, not a dense dashboard. Motion is unhurried (relaxed) — considered
transitions, never frantic. No gradients; flat, honest surfaces.

Status colours are specified by the brand, not synthesised: a calm sea-green for
success, a clear amber for warning, and a dedicated red for danger that the teal
identity would never otherwise imply.

*(Prose is authoring latitude — the MVP CLI consumes the frontmatter only.)*
