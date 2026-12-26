# prism3-theme — Arabic, and a second look in one file

Part of the `prism3-theme` skill. Start at [`SKILL.md`](SKILL.md), which says when to read this file.

**Arabic beside Latin** (off by default): `typography: { scripts: { arabic: { font: Noto Sans Arabic } } }` when the
brand sets text in Arabic too.

- Only `font` is required. Each size goes up one step, except display, code, the largest title and the largest eyebrow.
  Lines get taller, and letter spacing is 0. Latin type stays as it is. Arabic is the only script accepted today.
- In Studio, the same setting is **Languages** on the Brand page: it turns Arabic on and picks the font. Sizes, line
  heights and weights are set only here.
- `sizes: { body: { md: 18 } }`, `lineHeights: { body: 1.55 }` and `weights: { strong: 700 }` inside `arabic` replace
  those values. A size is a step on the size ladder, and a line height a step on its own.
  `label.md`, the text of medium buttons and tabs, stops at 14: a lower number is built at 14, and the notes say so.
- A brand's heaviest weight (`max`) limits its Arabic too, per brand and mode: headings capped at 400 are regular in
  both scripts. A weight that Latin itself draws heavier than `max` stays level with Latin.
- Body lines are 1.45 times the size, which keeps a field as tall as its button but lets lines with full vowel marks touch.
  For long Arabic text, set `lineHeights: { body: 1.55 }`; at compact density, medium fields then grow from 36 to 38px.
- In Figma, a frame set to the `arabic` mode of the `script` collection shows it. In the token CSS, `lang="ar"` on the page
  or any part of it does, with no other change. Load the font yourself.

**A second look in the same file** (a campaign, a sub-brand): each added mode is a brand of its own.

```yaml
brandColors: [{ name: coral, oklch: { l: 0.6, c: 0.2, h: 30 } }]
customModes: [{ name: promo, base: light }]
modePalettes: { promo: { primary: coral } }      # this mode's primary is the coral palette
modeLevers: { promo: { radius: 2, tempo: snappy } }
```

- **Give only what differs.** `base` is `light` or `dark`. The engine generates the appearances you don't give, for each
  one the brand has on: here `promo-dark`, `promo-hc-light` and `promo-hc-dark`. Generated ones can't be customized.
- `modeLevers` takes `radius` (0 to 2), `tempo`, `density`, `families`, `weights`, `shadow` (its `softness` as a
  number, 0 to 2) and the other per-mode levers in the schema. The type scale stays brand-wide.
- To give a brand its own dark too, add a second mode with `base: dark`, and the same `brand: <slug>` on both.
- In code, each is a `[data-theme]` value and an overlay file (`<id>.promo.overlay.tokens.json`). In Figma, the `brand`
  collection gains a mode for it, and light or dark stays a mode of `color`.
