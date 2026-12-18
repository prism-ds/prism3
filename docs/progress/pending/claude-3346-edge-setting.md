## (2026-12-18) — The outline-edge setting, `interactiveBorder: bold | subtle` (#3346 PR 2a)

### What changed
A new optional brand input, `interactiveBorder` (the key is owner Q3346.P1 A), governs the page band's resting outline edge,
`interactive.<c>.border.rest`, in light and dark. `bold` (default, E4 A) is the label's ink as resolved, overrides
included (E3 A), so every brand that doesn't set it is byte-identical. `subtle` (E2 A) is the lightest step on the
label's own ramp that clears 3:1 on the page, `foreground.primary` (card), `foreground.raised` (dialog) and
`background.secondary`; the destructive edge also on `background.tertiary` (#1352). HC and the inverse band stay bold
(E5 A). Hover, pressed and every selection mark (`indicator.*`) never move. The reference brand's seed sets `subtle`.

### Where it lives
- `modes.ts`: `subtleEdge` (beside `pageControls`), `edgeSurfaces` and `subtleRest` beside `iBorder`, which now takes
  the label's palette. `subtleRest` uses `lowestClearing` (#5185), so wireframe greyscales the pick at its position.
- `withIndicatorTwins` takes `subtleRest`: under subtle a label override still carries to the mark and to the hover and
  pressed edges, never to the page band's `border.rest`. Without that skip the reference master's near-black label
  override overwrote the subtle step and the setting was a no-op there (mutation M6 below).
- Validation, `Theme`, `BrandInput`, `brand-mode.ts` (`dropped`, unset as `bold`), `schema/theme-schema.json`, a row in
  `prism3-theme`'s settings table, and `apps/studio/test-name-refs.ts`'s field table.

### Readings (owner Q3346.P2–P4 A, 2026-12-18)
- Under `interactiveGround: 'page'` (#3339) the subtle edge is measured on the page alone, as the field border is.
- The subtle step walks the DERIVED label's palette. A label override onto another palette keeps hover and pressed
  on the override but rests on the derived palette's step. No corpus brand does this.
- The subtle edge never lands past its label's own step; it would only bind for a label lighter than 3:1 on a surface.
- An explicit override of `interactive.<c>.border.rest` still wins under either setting.
- Review follow-up: the arms now read every emitted column (an `interactivePalettes` accent brand joins), so dropping
  the extension column's palette from `iBorder` fails `#3346-E2` by name. The never-heavier clamp is reached by no
  fixture; `modes.ts` says so at the clamp.

### Measured (light / dark, rest, against the page)
- prism3: primary 550 → 400 (3.74) / 400 → 550 (3.49); neutral 950 → 450 (3.86) / 025 → 550 (3.52); destructive 600 → 500 (3.30) / 400 → 500 (3.49).
- aurora: primary 550 → 450 (3.99) / 400 → 550 (3.41); neutral → 450 / 550.
- harbor: primary 600 → 500 (3.77) / 450 → 550 (3.46); neutral 950 → 500 (3.78) / 025 → 550 (3.51).
- Reference master, migrated (border override dropped): primary `#0b0e10` → brand-neutral 450 `#737b82`; neutral →
  neutral 450 `#838181`, the field border's own step, as the E2 evaluation predicted.

### Gates and mutations
New `#3346-E` arms in `test.ts` (literals from the decisions; ratios recomputed from emitted hexes). Each mutation failed
by name: M1 `iIndicator` takes the subtle step → `#3346-E5`; M2 the twin stops carrying to `border` → `#3346-E3`; M3
`subtleRest` returns the ink → `#3346-E2 … not a no-op`; M4 subtle in HC → `#3346-E5`; M5 page-only grounds → `#3346-E2
… lightest step`; M6 drop the twin's `subtleRest` skip → `#3346-E2`; M7 default subtle → `#3346-E4`.

### Next
PR 2b, the Studio control: the `levers.ts` entry (label Outline edge, options Bold and Subtle, E7 A) and its home in
Interactive Settings (#3335), which `apps/studio/test-pages.ts` requires of every manifest lever.
