## (2026-12-30) — The panel's stale-check refusal names Update file (#3326)

The owner's note on #3326 (2026-11-03): a stale-check refusal should say plainly "Run Update file again". The panel now reads
"Nothing was updated: the file changed since the check. Run Update file again." An agent's refusal is unchanged, because an
agent has a check to run and a `previewHash` to confirm, and `applyUpdate` is told which caller it has by `options.issued`.

#3326's other leftover, the usage-sheet line, needs nothing here: since #3467 it is a note that names Set up file, and the
toggle its approved draft also named is not what the line is about any more.

The mid-run lines ("… changed while the update was running … Run the check again.") are a different message and are left.
