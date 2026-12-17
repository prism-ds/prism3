## (2026-12-17) — Studio paces its downloads under Chromium's burst cap (#4508)

Export › Download tokens with "One per group" starts one `<a download>` per file in a single task. Chromium accepts at most 10 downloads per frame in a burst and drops the rest with no error and no event, so a 30-file export (prism3) delivered 10 files and said nothing.

### What changed
- `src/download-pacing.ts`: one page-wide queue that starts a download at least 1.1 s after the one ten places before it. Ten files start at once, so the default 5-file export is not slowed; 30 files take about 2.2 s. Three quick Download clicks share the queue, so they cannot add up to a burst either. `main.ts`'s `download` goes through it, which covers the tokens, the web themes and the component specs.
- A stop-gap, not the packaging: owner decision #2425 A (a ZIP once there is more than one file, #4303) removes the need, and this module with it. #4303 is untouched and stays open; it also needs dialog copy, which is the owner's.

### How it is held
- `test-export-parity.mjs` picks "One per group" in the built web bundle and counts the downloads against the file list the page itself shows (the list's `title` carries every name). The list must be longer than 10 or the arm says so. This is the real-browser check the issue asked for.
- `test-download-pacing.ts` holds the schedule against a fake clock: the cap and the window are Chromium's numbers, typed in the test.
- Mutations: starting the downloads unpaced fails `#4508: "One per group" delivers every file the page lists (10 of 30)`; dropping one file from the export fails the same assertion (29 of 30) and the per-brand parity arms.

### Not tested
Headed desktop Chrome, where the "download multiple files" prompt may also step in; the cap measured here is the renderer's, which applies before that prompt. A download started after the pacer's wait is no longer inside the click's user activation; headless Chromium delivers all files, and headed Chrome's behavior is unmeasured.
