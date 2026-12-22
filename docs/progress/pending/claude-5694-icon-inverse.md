## (2026-12-22) — The icon usage report lists glyphs drawn from a templated name (#5694)

**What changed.** In `docs/public/reports/icon-usage.json` and `.md`, the list of who draws each glyph now names `progress` for the six glyphs it draws from a templated name: four `progress-arc-*` and two `progress-ring-*`. The list compared each part's glyph name as the definition writes it (`progress-arc-{type}-{size}`), so none of the six matched. `iconUsage` (`emit-analysis-reports.ts`) now records the expanded names it already works out to find each glyph's source.

**What a diff cannot show.** Icon-set glyphs had the same fault and #5179 fixed those through the slot manifest, which does not hold component-owned glyphs. The rows under `components` still print the templated name on purpose: that is what the definition says. No component-owned glyph is left with no component.

**No engine change note.** Only the report under `docs/public/reports/` moves.
