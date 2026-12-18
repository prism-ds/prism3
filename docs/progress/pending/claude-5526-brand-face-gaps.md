## (2026-12-17) — Apply Theme names only the faces a brand draws (#5526)

**What changed.** `brandFacesByBrand` (`apps/plugin/src/preload-fonts.ts`) crosses each brand's family with the base cut of every text style bound to the family it feeds. Since #5204 it also adds the brand's family with the brand's own cut twin. Where a style's cut has a `brand` twin, the base-cut pair is a face the brand never draws: its own cut twin wins once written. That pair is now marked `transient`. It is still loaded, because a brand switch can resolve to it while the family row lands before the cut row (#5204 × #5385). But `brandFontGaps` and the paste's capacity step (`mcp-paste.ts`) no longer name it as a font the brand uses.

**Why.** Found while building #5384. With Brand B's headings on Instrument Serif Italic and the main brand's on DM Sans Bold, Apply Theme warned that Brand B uses Instrument Serif Bold, which this Figma lacked. Brand B never draws it. On main the same false face was named alongside the real one: Clash Display Regular beside Italic.

**Test.** `test-write-brand.ts` has two new arms, `#5526 F` (Apply Theme) and `#5526 G` (the paste's capacity step). Each gives a file Clash Display in Italic only, the cut Brand B draws, and expects nothing named. The three `#5355` gap arms now expect `Italic` alone. Each of the five fails by name when the `transient` checks are dropped.
