## (2026-12-24) — The plugin's panel packs the component definitions' text, 166 KB (#4869)

**What changed.** `release/ui.html` goes from 2,798,696 to 2,632,352 B, and the offline one from 2,785,903 to 2,619,559 B, under ceilings that don't move. Before this the panel had 1,304 B left, so nothing that adds to it could merge. The release's panel now uses the same step as its main thread (`pack-def-text.mjs`, #5945): one word in `build.mjs`.

**Nothing a designer sees changes.** Every definition gives the same JSON, so the panel's exports are the same. In Chromium the panel starts in the same time (516 ms before, 521 ms after, the median of 12) and builds no packed section at launch.

**What holds it.** `test-pack-def-text.ts` now builds the panel's bundle too, with the plugin list `build.mjs` names for it, and looks for the definitions' sentences in it.

**Trap.** `dist/` keeps the text as written, for the prose gates. So the browser suites run on an unpacked panel in CI. They were run once here on a packed one.
