## (2026-12-14) — Apply Theme preloads a custom mode's own font family, in the one-collection layout (#5376)

In the old layout, a second brand is a custom mode inside `core`, with no `brand` layer, and its `modeLevers.<mode>.families` writes `core/font/family/<cat>` in that mode. Writing a family a text style binds makes Figma re-resolve the style, which throws unless the family's cut is loaded (#680). Nothing loaded it: `facesToPreload` reads only the text plan's `fontFamilyPrimary`, the default mode's family, and `brandFamilyFaces` reads only `brand` twins. So the write was refused (`variable writes refused by Figma … unloaded font`).

`modeFamilyFaces` closes it: each literal a bound family row holds, in every mode, crossed with the cut of every text style bound to it, as `brandFamilyFaces` does for twins. Apply Theme passes both to the preload. A row that aliases in a mode (a twin) adds nothing there.

**Why it hid.** `test-prune-main.ts`'s #5356 arm applies the old layout over a file that an earlier arm left holding Clash Display styles. `facesToPreload` crosses the file's families with the theme's styles, which happened to load `Clash Display|Regular`, Brand B's face. It surfaced when #5346 (PR #5375) moved Brand B to Red Hat Display: the same arm then failed its premise in CI. The new arm in `test-write-brand.ts` (I) types its own face, Urbanist, which no other brand in the file uses, so it can't pass by the same accident. Mutation: `modeFamilyFaces` dropped from the preload fails `#5376 I`, with the two refused writes, display and title, in its line.

**A first draft of the arm read a field that doesn't exist.** It checked `r1.summary` for "refused by Figma", but `runApplyTheme` returns no summary; main.ts builds it. So that half could never fail, and the mutation was caught only by the loaded-faces half. It now reads `guarded.result.tv.refused`, the list main.ts reports, and the mutation names both refused rows.

**Not covered:** the agent paste's font step preloads from the text plan alone (`mcp-steps.ts`), so it has the same gap, for twins and for a custom mode's family. Out of scope here.
