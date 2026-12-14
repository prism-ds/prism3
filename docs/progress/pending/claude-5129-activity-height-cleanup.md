## (2026-12-14) — The main thread stops keeping the Activity drawer's height (#5129)

#4992 S4 removed the Activity drawer and its kept height from the UI and left the main thread alone, because a change
there moves `release/main.js` and can raise `EXECUTOR_REVISION` questions. This closes that loose end.

- `main.ts` drops `ACTIVITY_HEIGHT_KEY`, `sendActivityHeight` (the `activity-height` post on `ui-ready`), `isHeight` and
  the `set-activity-height` case. `messages.ts` drops both message types, `write-adapter.ts` its `'activity-height'`
  entry, and `lint-ecosystem.ts` the name in its plumbing list.
- `test-activity-height.ts` and its `suites.json` entry go. Its absence is held where the sibling key is tested:
  `test-theme-pref.ts` step 6 seeds a kept height, asserts `ui-ready` does not send it, and asserts `main.ts` carries
  neither the key nor the case.
- **A person's stored value is left in `clientStorage`, not cleared.** A one-off clear is main-thread code that would
  ship to every install to free a few bytes; nothing reads the value now.
- `release/main.js` shrinks (bytes in the PR). The executor walk does not reach `main.ts`, so `EXECUTOR_REVISION` is
  unchanged; `lint-executor-revision` and `lint-executor-reach` confirm it.
- `docs/inventory/surfaces.*` is a dated snapshot of `b020716` and is left as it was.
- The comment edit in `ui/entry.ts` moved the block three guides fingerprint (`lint-guide-claims`). The claims (the plugin
  is the same Studio inside Figma) still hold, so the three fingerprints are re-stamped and no guide prose changes.
