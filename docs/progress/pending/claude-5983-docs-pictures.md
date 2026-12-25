## (2026-12-24) — Seven guides show the panel, and a renamed control fails its picture (#5983)

**What changed.** Theme a brand, Update a Figma file, Write the theme, Build components, Build style guides, Export tokens and Use the agent link each show the panel, in light and dark. `test-start-here.ts` already follows the first guide through the built plugin; it now passes through the moments the pictures show and takes them again with `--shots=light` and `--shots=dark`.

**Kept current.** `guide-pictures.ts` lists the words in each picture, typed by hand. Every run looks for them in the live panel at that moment, wholly inside the frame, so a renamed or moved control fails its picture by name.

**What a diff cannot show.**
- The harness's stand-in for Figma's storage lacked `keysAsync` and `deleteAsync`, so the panel showed "Prism3 couldn't read the work kept on this computer" in every run. Nothing failed on it. The stand-in has both now, and the notice is gone from the pictures.
- The words are looked for until they are inside the frame, for up to five seconds. A first version read each word's place once, while the drawer was still settling, and failed three or four runs in six with nothing changed.
- Something added to a screen doesn't fail: its picture is then older than the panel, and still true.
- Set up a file has no picture. Its caption asked for Figma's own page list, which no script here can draw.
- The two pictures in Start here were taken again in the same run.
- The pictures were taken again after #5484 put each page's title and tabs on one row. Three frames moved with it.
