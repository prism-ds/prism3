## (2026-12-24) — A plugin release shortens internal names and keeps each function's own, 311 KB (#4869)

**What changed.** `release/main.js` goes from 2,491,130 to 2,180,090 B. The release build shortens the names of variables and functions in the main thread, and writes each function's own name beside it (`minifyIdentifiers` with `keepNames`), so an error's trace still says where it happened. `dist/` and the panel don't change.

**The build's Node check read a short name as a module.** It looked for `node:` anywhere in the file, and with names shortened an object written `{ node }` becomes `{node:a}`. In a release only, a `node:` that opens a property is no longer a hit. A real builtin is a quoted `"node:…"`, which still stops the build.

**The cost.** Every function gets its name attached as it is made. In QuickJS, launch runs 5.4% more instructions (1,968 M against 1,868 M), about 20 ms, less than packing the definitions saves (#6429 alone runs 1,714 M). Count instructions, not milliseconds: timed runs on a shared machine disagreed even on which was faster. Planning every component set takes the same time either way. An error's trace names the same functions in QuickJS with and without the change. Figma runs its own build of that engine, so the PR waits for the same comparison there.

**What holds it.** `lint-release-bundle.ts` looks for five typed function names in each release: `[function-names]` fails if a release ever shortens names without keeping them.
