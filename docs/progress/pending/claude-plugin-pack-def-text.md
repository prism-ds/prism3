## (2026-12-23) — The component definitions' text is packed in the plugin's release, 161 KB (#4869)

**What changed.** `release/main.js` goes from 2,509,788 to 2,348,976 B, under a ceiling that doesn't move. The component definitions carry about 460 KB of sentences: prop descriptions, accessibility and usage guidance, motion notes. `pack-def-text.mjs`, an esbuild step on the release's main bundle, writes each phrase they repeat once and puts a two-character code in its place. The panel, the offline panel, Studio and `dist/` don't change.

**Why packed and not dropped.** The as-built record hashes the whole definition, so a definition with a field missing reads as due in every file (#5710). Packed, a definition gives the same keys in the same order and the same strings, and its JSON is the same bytes. An earlier note expected this to need a real decompressor, because English uses nearly all of printable ASCII. It doesn't: the eleven characters the sentences use least each start a code, and each has a code for itself.

**Launch, and the trap in it.** The first version made every text its own getter. It unpacked almost nothing at launch and still cost 3.4% more instructions there, about 15 ms: the engine compiles every small function, and looks each outer name in it up through every name in the bundle. Now a whole section (`props`, `docs`, `accessibility` and so on) is one getter with one outer name, and the four field definitions launch reads whole stay plain. Launch then takes 1.6% fewer instructions than before the change (1,726 M against 1,755 M), because the sections aren't built until they're read. Count instructions (`valgrind --tool=callgrind qjs`), not milliseconds: on a shared machine two runs of the same file differ by more than the whole effect.

**The cost.** The first time something reads every definition whole, as Update file's check does, unpacking adds about 80 ms in QuickJS, once per session.

**Release only, on purpose.** `lint-bundle-prose.ts`, `lint-us-english.ts` and `lint-voice.ts` read `dist/`, and packed text would hide from them. So `dist/` keeps every sentence as written, the way it also keeps its whitespace. To run the end-to-end suites on a packed bundle, name `packDefTextPlugin` for both builds in `build.mjs` and rebuild `dist/`.

**What holds it.** `test-pack-def-text.ts` compares all 76 definitions with and without the step, counts the sections launch builds, and builds the main thread with the plugin list `build.mjs` names for a release: sentences left whole fail `packed/sentences`.
