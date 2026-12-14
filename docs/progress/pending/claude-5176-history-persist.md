## (2026-12-14) — History is kept in the file, last 20 runs, each naming who ran it (#5176)

**What changed.** The owner found that History lost a finished Update file run when the plugin was closed and reopened. History was per session by design since #4992 S4. The owner chose option A on 2026-12-14: History persists in the file, capped at the last 20 runs, and each kept run names who ran it.
- `apps/plugin/src/history-record.ts` (new, pure): the record's format, its bounds and its reader. It's stored as shared plugin data on the document (`prism3` / `run-history`, through `file-record.ts`), so both plugin builds read one History (#4154), never `clientStorage`.
- `apps/studio/src/shell/activity.ts`: when a row's result lands, History posts it (`history-keep`) as drawn: verdict, time, steps, causes, lines and the Agent mark. At start it draws the kept runs it is handed (`history-kept`), oldest first, as the session's own runs would have landed. Each row says who ran it ("Run by …", DRAFT).
- `apps/plugin/src/main.ts`: stamps each kept run with the runner (`figma.currentUser`'s name, or "Someone", DRAFT) and the engine version, and keeps it at the head of the record. On `ui-ready` it hands the record back.
- `apps/plugin/manifest.json`: asks for `currentuser` beside `teamlibrary`. Figma throws on `figma.currentUser` without it, and the listing shows it, so the PR asks the owner to confirm it.
- The session-only line from this PR's first version is gone, with its test-chrome arms.

**Decisions inside the lane.**
- The panel decides what a run is, because it already decides which result is a row: an Update file step's verdict is the run's, never its own row, so the main thread's activity log would have kept each step twice.
- Bounded by construction: each text is clipped at 400 characters, each list capped with the rest counted, and the whole record held under 60,000 characters by dropping the oldest runs.
- A record that doesn't parse, or is another format, reads as no History, and the next run replaces it. One bad run in a good record is dropped alone.
- Built on the recommendations to the two smaller questions, both asked on the PR: every write History shows is kept, but not Read-back, which runs at every open; an agent's runs are kept with their Agent tag.
- The agent link's `activity` command still reads the session's memory, not the kept record. It's filed as a follow-up, #5343.

**Tests.** `apps/plugin/test-history-kept.ts` (new, 15 assertions) launches the real `main.ts` repeatedly over one document's plugin data: reopen, a second user, the cap of 20, a corrupt record, an old format, a bad run, the runner fallback, Read-back, an agent run, and the size bound. test-chrome's 4992-S4 asserts that a finished run is posted once, its steps under it, and that kept runs are drawn with their runner, steps, cause, Agent tag and day.
