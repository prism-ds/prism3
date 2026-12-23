## (2026-12-23) — Updates waits for the count of your last change, and a failed style guide read fails (#6065)

**What changed.** Opened just after an edit, the Updates drawer says "Checking your last change…" where it said "Up to date" and "Nothing to write". When the count lands, the open Queue follows it. A Style guides step whose read fails ends as failed, with the reason in History, and draws nothing.

**What a diff cannot show.** The panel already numbered its counts, so it can tell whether the one it holds came before the last change (`counting`, `main.ts`). Only a change to the brand sets that. The panel also recounts after every read and write, and those leave the held answer true, so the row does not flicker on every opening. The Queue still keeps one answer for the whole opening (#3422 Q44 A), except when that answer was already out of date as the drawer opened.

**When the count lands.** If the person has changed no checkbox, Theme's follows the count, and the file is read again against that brand, since Theme decides what the sets are measured against (#3023). If they have, their checkboxes stay and only Theme's words change. **The trap:** the first read may still be out, and its answer carries no tag, so it is passed over with the `skipRead` rule a run's end already uses.

**In the tests.** The host answers every count, but some browser cases planted none, or one under a `seq` no count asked with, so their Queue opened on "Checking…". `countUnread` and `nextCount` in `test-chrome.mjs` answer it; what those cases expect is unchanged.
