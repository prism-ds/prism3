## (2026-12-30) — Theme finishes when a hand-made text layer uses a font face no text style does (#6937)

**What changed.** The first Update file stopped at Theme on `unloaded font "… Bold"`. A text layer set by hand can follow the body family variable in a cut no text style uses. Figma draws that layer again when the family is written, and refuses the write until its face is loaded. `preload-fonts.ts` reads text styles and brands, so it never knew of it. Each font write now goes through `withFaces` (#6873): the face Figma names is loaded and the write is made again. That covers the font variables, the brand twins and the modes kept from an earlier brand, in Theme and in the paste.

**Why the refusal and not a scan.** Finding those layers first means loading every page and reading every text layer, on every Theme run, for a case most files don't have. The refusal costs nothing when there is no such layer. When there is, each face costs one refused write, one load and one repeat, and stays loaded for the rest of the run (in the paste, for the rest of that script).

**A face that isn't installed** is still a refused write, and the rest of the theme is still written. The run's line cut Figma's message at 60 characters, which could cut the font's name. It now keeps the whole name.

**Trap.** The file model had no layers, only text styles, so no suite could meet this. `FileShim.layers` adds them. The paste writes every value, not only what differs, so it meets the refusal even when the family hasn't changed.
