## (2026-12-23) — Agent link: an unreadable layer no longer loses the report of set-properties, swap-instances and restyle-text (#5920)

**What changed.** When one of these three commands meets a layer it can't read, it refuses that layer as `unreadable` and goes on, so the agent gets what was changed, what wasn't, why, and the version's name. Each layer is also checked again just before its write: one locked, protected, edited or deleted while the run waited is refused alone, as #5835's four commands do.

**What a diff cannot show.**

- **They had the second fault too, without a confirm.** #5835 fixed edits made while a confirm waits. These three have no confirm, but they wait on the named version, on an import (up to 20 s) and on a font. An edit made in that time was overwritten, and a lock ignored.
- **Each layer is checked before its own write, not all together.** #5835 plans every layer first, so it reads them all again before the first write. These plan one layer at a time, so a layer's first reading already includes what the run's earlier writes moved.
- **A read that fails after the write can't turn into a refusal.** The layer was changed, so it is in `changed`, with the value that was sent, or `null` for a size or spacing nobody can read back.
- **A refused save still ends the run.** It has its own error class (`VersionUnsaved`), because the catch around a layer would otherwise report every layer as unreadable.
- **What counts as edited:** any component property for `set-properties`, the main component for `swap-instances`, and the fields a text style sets, with its bindings, for `restyle-text`. New words in a text layer don't count: a restyle keeps them.
- No preview was added. That question is with the owner on #5835 (Q5317.2).

No executor file moved, so there is no `EXECUTOR_REVISION` bump. Not tried in real Figma.
