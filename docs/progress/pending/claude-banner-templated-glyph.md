## (2026-12-20) — Banner's tone glyph is one templated part, and the brand icon map follows it (#2797)

Owner decision Q3 A on #5047 (2026-12-20): no value-to-glyph map. Banner's four tone parts (`infoGlyph`, `successGlyph`,
`warningGlyph`, `dangerGlyph`) become one part, `toneGlyph`, with `glyph: 'status-{tone}-solid'` and
`presentWhen: { tone: [info, success, warning, danger] }`. The glyph names already match the tone axis, so the existing
`resolveGlyph` substitution does it with no new schema field authored on any def. FieldMessage keeps its three explicit
parts: its statuses (`error`) are not its glyphs' names (`status-danger`), so a template cannot reach them. The decision
is recorded in its note.

### The condition the owner found: the brand icon map skipped templates

`applyIconMap` left any glyph containing `{` alone (the `icon` def's `{name}`), so a templated Banner glyph would not have
followed a brand's mapped or replaced status icons. It now expands a template against the axis values the part is drawn at
(`presentWhen` narrows the axis) and applies the map to each filled name. The moves ride on the part as `mappedGlyphs`,
which only `applyIconMap` writes (the pattern of `brandGlyphs`) and `resolveGlyph` reads after it fills the template. The
change is small and contained: one helper (`expandGlyph`), one optional internal field, one lookup. The expansion refuses by
name an axis the def lacks and a value whose filled name is no glyph. `icon` and `provider-logo` (a `{name}` axis that is a
vocabulary) and templates of component-owned glyphs (`progress-ring-{size}`) are left as they were. A brand with no icons
block, or a map reaching no tone glyph, returns the same def (byte-identical plans).

### Gates that had to learn it

- `lint-glyph-geometry`: a glyph templated beyond a bare `{axis}` cannot be checked against the member's axis value (it is
  not the icon's name), so `TEMPLATED_GLYPH` types the name each tone must draw. The def's template, its gate and every
  member's instance are held to those literals; `FIXED_GLYPH`'s four Banner entries are gone.
- `icon-slots.json` and the icon-usage report expanded a template over every axis value, ignoring `presentWhen`, so
  Banner's would have named `status-neutral-solid`. `drawnAxisValues` narrows to the values the part is drawn at.

### What Update file sees

Banner's member node tree changes: the tone glyph layer is renamed in place from `<tone>Glyph` to `toneGlyph` through four
`part` entries in the renames ledger (many to one is fine, each member holds one). The layer is the same instance of
`icon/status-<tone>-solid`, so no replacement is expected in a placed file; the real-file check is not run here. No executor
change: `EXECUTOR_REVISION` is untouched.

Mutations that fail by name: template a tone with no glyph (neutral added to `presentWhen`) and `#2797 a tone whose filled
name is no glyph is refused by name`, plus `lint-glyph-geometry`, fail; drop the expansion in `applyIconMap` and `#2797 a brand
map of status-danger-solid reaches Banner's danger member` fails.
