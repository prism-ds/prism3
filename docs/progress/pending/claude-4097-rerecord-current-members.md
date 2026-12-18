## (2026-12-17) — Update file: an Update records an unedited older-form panel again, and members written before #4070 converge (#4097)

Owner decision Q4097 A (2026-12-17): an Update that reads a member current, or a panel unedited, records it again in the
current form, so existing files converge without an Overwrite, and the receipt never claims a change the run did not make.

### What was already true, and what is new

- **Members: nothing new to write.** #5389 (`upgradeRecord`, run by Update's pre-pass before its first write) already stores
  an earlier record, `inst` and field digest included, on every path the host proves as recorded, so a member that reads
  current converges. The issue's own arm, `#4070 nested/written before`, strips only `inst` from a record that still holds
  `fields`, a record no build wrote; it still pins that a check alone reads such a record through `own`. The new arm
  `#4097/members converge` states the claim as the issue stated it: a record from before `inst` and the field digest, one
  Update that runs on the set, and the next rename on a nested set reads all 12 members current, each record holding `inst`.
  Its premise arm shows the same rename reading 12 hand edits with no Update between.
- **Panels: new.** A usage or spec panel drawn from today's plan is not due, so nothing ever redrew it, and its print stayed
  in the second, third or fourth form forever (`printMatches` compares in the form recorded). `rerecordPrint`
  (`doc-panel.ts`) rewrites a panel's print as `panelPrint` reads it now, only when the panel still matches the print it
  holds; `rerecordDocPanels` and `rerecordSpecPanels` do it for a set's live panels. `applyUpdate` calls both in the same
  pre-pass as the member upgrade, before the first set is written, on the sets it would write (not those off or refused).

The panels are read off the set's parent, not by a search of the file: Update's apply searches no whole file
(`apply/no-walk`, `test-run-read.ts`), which the first version of this change broke and CI's plugin job caught.

### The receipt rule

Recording again is bookkeeping, not a change to the file: it is counted in `ApplyResult.rerecorded` (beside `upgraded`) and
nowhere else. It is never in a set's `updated`, never turns a run into a write, and no receipt line names it. A run that
changes nothing else reads as it did before. `#4097/no claim` pins that no member is counted updated and no outcome refused.

### Limits

- Only a run that happens converges. When nothing is due, Update file does not run, so such a file keeps its older prints
  until something is. Making a no-op run write would be a change to what Update offers, which is the owner's.
- A panel a designer edited keeps the print it was recorded with, so the edit still reads (`#4097/edited kept`). A print in
  no known form (the legacy one) is left alone.

### Mutations

Each after a `wip:` commit, then `git reset --hard`: the member pre-pass's `writeUpgrade` dropped fails `#4097/members
converge` (and `#5389/nested`); the `rerecordDocPanels` call dropped fails `#4097/rerecorded`; `rerecordPrint`'s
`printMatches` guard dropped fails `#4097/edited kept` (and `own draw/v2 rebuilt`, `theme font/v4 themed`). Added after review: the `rerecordSpecPanels` call dropped fails `#4097/spec rerecorded`; the `tag.set` check dropped from `rerecordDocPanels` or `rerecordSpecPanels` fails `#4097/only written` (a set whose updates are off keeps its prints).
