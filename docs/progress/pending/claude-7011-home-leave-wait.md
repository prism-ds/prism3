## (2026-12-31) — The start-screen test waits for the panel's message before it reads it (#7011)

**What changed.** In the library-home block of `apps/plugin/test-start-screen.mjs`, the arms that read what the panel sent (`sheet-watch`, `doc-settings-save`) now wait for the message, for up to 2 seconds, and then assert.

**Why / what a diff cannot show.** `postMessage` arrives in a later task, so the panel can be drawn before the message it sent is readable. Holding only the "stop following" message back by 300ms reproduces the CI failure at "leaving the home stops following the selection". A message that never comes still fails its arm by name, after the wait.
