## (2026-12-21) — Studio: shorter explanation under Links

Owner request from a screenshot of the style guide: the note under Links was verbose. The text is Studio copy only, in `apps/studio/src/preview/sections/text-color.ts`. No other place carries it: the engine does not emit it into `out/` pages, `.ai.json` or docs (only a code comment in `modes.ts` and `test.ts` describe the behavior, in their own words). It now says three things: links use the action ramp only; hover, pressed, and visited step by a perceptual interval so they stay distinct; focus keeps the default color and the ring shows it.

The role names are not repeated in the note: the rows above it already list `text.link.default` through `text.link.focused`.

`test-shell-imports.ts` holds the new sentence, typed in the test. Mutation: restore the old sentence in `text-color.ts` and the "reads the short three-fact text" arm fails by name. No engine change, so no change note, and `ENGINE_VERSION`, `EXECUTOR_REVISION` and `CONTRACT_VERSION` do not move.
