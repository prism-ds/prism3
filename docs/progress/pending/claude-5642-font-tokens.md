## (2026-12-21) — A font family is a token in Figma's one `core` set (#5642, Q2 A)

**What changed.** The Figma emission writes one hidden, unscoped `core/font/typeface/<name>` variable per font family, matching the `core.font.typeface.*` tokens the token files already had. Every `core/font/family/*` aliases its typeface; in a two-brand file its `brand` twin does, per brand. This replaces the "no new `core` family variable" part of docs/47 §4.2.

**Why / what a diff cannot show.**
- **Existing files:** both paste paths and Apply Theme find by name, so every family and twin keeps its id. `test-write-brand.ts` arm K holds that over a file put back to the old shape, and `test.ts` #5642(d) holds it for the CLI paste.
- **The trap was in the font preload.** Three rules skipped a family that aliases something other than a `brand` twin: a custom mode's own font was no longer loaded first (#5376), a cut kept the engine's spelling (#1728), and a missing weight was not filled (#4474). All three now read the font beside a typeface alias.
- **The style guide draws what it did.** A typeface has no row and a family stays in the Primitive tokens table. Whether typefaces get a table of their own is the owner's call.
- **The typeface token's `figma.scope` hint is gone** from the token files, because its Figma row has no scope. This is #2736's rule, and its gate now covers typefaces.
- **TokenPress** types `font/typeface/<name>` as `fontFamily`, by path, as it does `font/family/<name>` (#2616). The exporter comparison no longer excuses the typeface tier.
- **Not verified in Figma:** that a text style follows the longer alias chain. The PR body carries the Mac job.
- **Two font names on one slug are refused** (review S1). The slug keeps a–z and 0–9, so `DM Sans` and `DM-Sans`, or any two names written only in a non-Latin script, met on one typeface and the first replaced the second. `deriveTypefaces` refuses them, across modes, added brands and the library. One such font still builds, as `typeface/unnamed`. The RTL work (#5510) can use one of those per file, or a font's Latin name.
- **The read-back checks a `brand` font variable's own alias** (review S2), so one brand's missing typeface is named.
- **One font spelled two ways still builds** (review S3). The refusal above also caught `DM Sans` beside `dm sans`, and `inter` on one category beside the engine's own default `Inter`, so a saved brand like that would not have opened (#4206 A). `oneSpellingPerFont` settles one spelling as `brandTheme` reads the brand, so nothing is migrated and there is no note.
- **A saved brand with `DM Sans` and `DM-Sans` stays refused.** The engine can't tell whether they are one font, and a migration would have to pick one and drop the other. The message names both.
