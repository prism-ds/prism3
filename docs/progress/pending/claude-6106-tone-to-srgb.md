## (2026-12-24) — A brand color too strong for sRGB is toned down, not clipped (#6106)

**What changed.** `fitSrgb` (`color.ts`) keeps an anchor's lightness and hue and lowers its chroma until sRGB can show it. `generateRamp` and `placePins` apply it to the base color as it goes in. Owner decision Q6106.1 A on #6106. The note says from what to what, and the description of a toned step no longer says "exact" in the tokens or in Figma. The wording is DRAFT.

**Why a tolerance.** Lowering chroma until the color strictly fits breaks hexes. A hex a brand file holds as rounded OKLCH lands just outside sRGB, and near blue the largest chroma changes steeply with hue: `#0003ff` at four decimals became `#002fe8`. So a color within 0.001 (OKLab) of what sRGB shows counts as shown. Three-decimal hexes sit within 0.0009 of it, and a visible difference is about 0.02.

**Why a step at the base's own lightness takes the base's color.** Step 500 is held at the base's lightness when its own target is lighter. Both then sit at the edge of sRGB and rounded apart by one unit, which put about 3 ramps in 1,000 out of order.

**Only the base's step moves.** The ramp's own chroma stays as written, so every other step keeps its value.

**Measured.** 7,200 random anchors, from in gamut to four times the largest sRGB chroma, classic and held: none out of order.

**Studio shows what ships.** Its color field, brand swatches and Start read a brand color's hex through `fitSrgb` too. `test-palette-input.ts` caught that they still showed the cut color.

**The button label tests took new colors.** The green, cyan and hot pink in `#5976 light label` were too strong for sRGB. That hot pink now keeps a dark label, by the owner's two rules (Q-R10.9 B, Q5792.13 A), and is a row of its own.

**Not changed.** An extra pin sRGB can't show is still refused (#5534).

**A lint read a hex as an issue number.** The note names the shipped hex, and `#006566` is all digits. `lint-voice.ts` now takes one to five digits as an issue number, with a sample for each side.

**Two example brands' accent is written a touch lighter, and that is a question for the owner (Q6106.2).** As written, at lightness 0.55, Aurora's toned accent is just too dark for the dark button, so the button would move a step, take a dark label and get lighter on hover, against the table approved in #5792. At 0.556 it keeps both. Nothing about it serves a high contrast mode.

**Checked again on `main` after the exact brand color, the tinted light page and the dark mode fix.** 1,614 random brands written as a hex, or as the same hex in rounded OKLCH, with and without `exactBrandColor`, resolve to the same colors as `main` in every mode. 807 brands too strong for sRGB build, and no checked pair is under its floor.
