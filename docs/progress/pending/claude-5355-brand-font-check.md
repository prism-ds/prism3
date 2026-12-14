## (2026-12-14) — Apply Theme names a brand's fonts this Figma doesn't have, and still writes (#5355)

Mac JOB 140 found the gap. Brand B's display family, Clash Display, wasn't installed. Apply Theme succeeded, and then Figma refused to place a heading in the Brand B cells ("unloaded font"). Nothing said a brand's font was missing.

### What changed

- **The check.** `brandFacesByBrand` (`preload-fonts.ts`) is `brandFamilyFaces` with each face's brand kept. Each family a `brand` twin holds, in each brand's mode, is crossed with the cut of every text style bound to the family it feeds. `brandFontGaps` checks each face against `listAvailableFontsAsync`, through `resolveFontStyle` as the preload reads it, so a spelling difference isn't a miss. `runApplyTheme` runs it before the first write, beside the brand-layer preflight, and returns `brandFonts`. The run log names each brand's missing families and cuts on one line per brand (DRAFT). Apply still writes: warn, don't refuse.
- **No list.** When the host's font list can't be read, the check uses the preload's own loads (`pf.unavailable`), so it still names the family.
- **The paste path.** The capacity step is the paste path's brand-layer preflight. It carries the added brands' faces, grouped as `[brand, family, ...cuts]`, and reports `brandFonts`. It never sets `ok`, and its purpose line says so. That script can't be cut, and `test-mcp-paste`'s 2,000-character headroom arm caught the first, ungrouped version. The file's own brand is left out there, because every write step's preload already loads and names its faces.
- **The silence, answered.** `brandFamilyFaces` already preloaded every brand's faces as named, so a plain missing family was reported by the existing "typefaces unavailable" line, without its brand. One path was silent, though. When the file's own text styles already used the brand's family in another cut, the cross product held each brand cut as a `crossed` pair. The brand face was deduplicated against it, so its failed load counted in `crossedMisses` and was never named. `preloadFonts` now promotes such a pair to a named face.

### Gates

`test-write-brand.ts` arm F gains four #5355 checks. The brand, family, cut and line are typed in the test:
- Without Clash Display, `brandFonts` names `brand-b` / Clash Display / Regular, and the apply writes.
- With every font installed, nothing is named.
- When the font list throws, the failed loads name the same face.
- A file whose hand-made style uses Clash Display Bold still gets the brand's Clash Display Regular named by the preload.

Mutations, each failing by name:
- The check skipped → `#5355 F: without Clash Display…` and `#5355 F: when the font list can't be read…`.
- The crossed promotion dropped → `#5355 F: a brand cut the file's own styles also cross…`.
- A failed load swallowed as loaded → `#5355 F: when the font list can't be read…`.
