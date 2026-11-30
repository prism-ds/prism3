## (2026-11-30) — A read-only session's Minimize and Restore no longer write a file id (#4720)

Found in the independent review of #4718. Restoring the minimized panel called `fileId(true)`, which made a random file
id in `figma.root`'s shared plugin data (`prism3:file-id`) the first time, so the strip's spot could be kept per file in
`clientStorage`. One minimize and restore made the strip edit the file in a read-only session (a facts capture, a
review). Now the strip writes nothing to a read-only session's file.

### The change

- **`apps/plugin/src/run-guard.ts`**: the run guard notes whether any write has held the file this session (`ran()`).
  Every write that can change the file already goes through it (Apply Theme, build, update, setup, style guides,
  prune, the agent's writes), so it is the one place that already knows whether a session writes.
- **`apps/plugin/src/main.ts`**: Restore calls `fileId(guard.ran())`. A session that has written makes the id as
  before; a read-only one only reads it. With an existing id (either build's, #4154), the spot is kept under it as
  before, in `clientStorage`, which is per person and not the file. With no id, the spot is kept in memory for the rest
  of the session.

### What changes for the user

On a file with no id that this session has not written to, the strip's spot is not remembered across sessions: the
next launch's first Minimize shrinks in place. A file in which the strip was restored before this change
already has an id, and keeps its spot. Held as an owner question on the PR.

### Tests and mutations

`test-agent-link.ts`: `strip-read-only`, a launch into a file with no id that runs no write, asserts that Minimize then
Restore writes no plugin data and keeps no spot, and that the next Minimize in the session still lands on the dragged
spot. `strip-relaunch/kept`: on a file that has an id, a read-only Restore keeps the spot under it and writes nothing.
Mutations, each failing by name: `fileId(true)` back → `strip-read-only/no-write`, `/no-key`, `/still-none`; the spot
kept only by a writing session → `strip-relaunch/kept`; `ran = true` dropped → `strip/kept-spot`.
The `strip-read-only` record covers the session from launch and the shim root keeps what is written, read back at
the end (`/no-id`): the start-up `fileId(false)` changed to `fileId(true)` → `/no-write`, `/no-key`, `/still-none`,
`/no-id` (review of #4731).
