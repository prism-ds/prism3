## (2026-12-18) — Studio drops the copy strings the removed Build button left unread, and a stale plugin comment (#3272)

The Build button went in #3268, which removed the two strings #3264 named. #3272 found thirteen more with no reader.

### What changed
- `SETS_COPY` (`preview/sections/component-sets.ts`): `buildSet`, `busy`, `buildHint` and `picker` are gone.
- `RUN_COPY` (`state/build-queue.ts`): `building`, `stop`, `stopping`, `nothing`, `also`, `agent`, `current`, `justNow` and `showActivity` are gone. `runLabel` stays: `test-component-groups.ts` still reads it, and removing a string with a reader is a different change.
- `apps/plugin/src/messages.ts`: the `component-update-result` comment said only the agent link sends the update commands and the panel's control was held. It now says the agent link sends the dry run and the capture, and the panel's Update file › Due sends `update-sets`, whose verdict the same kind carries.
- No new words: nothing is added or reworded, so no owner call.

### How it is held
- Reader search: `git grep` for each key over `apps`, `packages`, `tools`, `docs` and `skills`, with `SETS_COPY[` and `RUN_COPY[` (dynamic access) checked too. The only text hits left are `test-chrome.mjs`'s own typed `COMPONENTS_COPY` and unrelated Activity strings (`activity.ts` has its own `RUN_COPY`).
- Mutation: putting a removed key back under a reader (`RUN_COPY.showActivity` read in `build-queue.ts`) is a typecheck failure the other way round; the gate that holds the removal is `typecheck-web`, which fails by name (TS2339, "Property 'showActivity' does not exist") on any reader of a removed key.
