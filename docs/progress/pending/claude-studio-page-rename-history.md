## (2026-12-23) — Studio's web page drops the token rename history it never reads (#6233)

**What changed.** `DEPRECATIONS` in `version.ts` is built in a function marked `/* @__PURE__ */`. The deployed Studio page falls from 439,426 to 437,012 bytes gzip. `test-prod-bundle.ts` fails if the history comes back.

**Why / what a diff cannot show.**
- `main` was 74 bytes under the page's 439,500 ceiling, so nearly any PR that adds to Studio or the engine failed in the merge queue after passing on its own branch. #6233 did, at 440,101.
- The list is an array literal, but three of its parts are spread from `flatMap` and `map` calls. esbuild can't prove a call has no effect, so it kept the whole list and the tables it reads, in a page where nothing uses them.
- The ceiling stays at 439,500.
- Tried and left out: writing real characters in place of `\uXXXX`, which made the page 163 bytes bigger.
