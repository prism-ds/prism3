## (2026-12-27) — The plugin's panel frees 69 KB: definitions packed whole, and a catalog held once (#5041)

**What changed.** `release/ui.html` goes from 2,766,773 to 2,697,136 B, and the offline one from 2,753,965 to 2,684,328 B, under ceilings that don't move. Nothing a person sees, reads or exports changes, and `release/main.js` is the same bytes apart from its build and commit times.

- **43 KB: the panel packs the text it still held whole.** `pack-def-text.mjs` left the five field definitions and every `description` as written, because QuickJS pays for each at launch. The panel runs in a browser, so it has its own step, `packPanelDefTextPlugin`, which packs them too.
- **26 KB: the component catalog is no longer held twice.** The generated catalog repeats each definition's name, category, summary and spacing for the web, which has no definitions. The panel has them all, so `slim-catalog.mjs` drops the copies from its build and `src/ui/component-catalog.ts` reads them from the definitions. A right-to-left set keeps only its own name.

**Launch.** Packing the rest adds about 1.5 ms to reading the definitions (14.9 to 16.4 ms in V8), because Text field is read whole to make the other fields. First paint in Chromium doesn't move: 468 ms before, 466 after, the median of 16. Nothing moved to the main thread, so no page waits on it.

**What holds it.** `test-pack-def-text.ts`: `panel/…` holds the panel's definitions equal and looks for text left whole, and `catalog/…` holds the catalog equal to the generated one and fails if a summary or a spacing list is in the panel twice.

**Traps.** `spacingOf` read `props` before it knew it needed the sizes. With `props` packed, that would unpack every definition at launch, so it now asks only for a key that names a size. And two runs of the same build in Chromium differ by 1 level in 255 at the edges of some text, so compare pictures with that allowed, and the DOM exactly.

**For the next lane.** The panel has almost no dead code left (about 500 B). What is left to free, with its cost, is on #5041.
