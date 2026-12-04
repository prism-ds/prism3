## (2026-12-04) — A fresh file no longer shows a set "not checked yet" in Update file (#4899)

The owner's Mac check (#4835) ran a new, blank file through Set up file, Theme and a Link build with the usage panels
on. Update file's DUE section then read "1 set not checked yet: built before Prism3 kept a record", and kept reading it.
That line is the as-built ledger's `unrecorded` state: a set the file holds with no ledger entry.

### Diagnosis

- **The issue guessed wrong, and the shim settled it.** The issue suspected a part Set up file builds without a stamp
  (`_Section-header`, `_Headings`, `_Label`, a `_style-guide-*` set). A fresh file in the component shim, through the
  real `main.ts` (Set up file, then Theme, then Link with `docBlock`), read `icon` as `unrecorded` and every other
  set as `current`. Set up file's private parts are not component defs, so `readPresent` never counts them.
- **The cause is Icon's build shape.** Link nests Icon, so the build makes it first (#1633). Icon is built as separate
  `icon/<glyph>` components (#1012). For that path the executor returns `id: ''`, because there is no set node.
  `buildComponents` recorded a set only `if (built.id && built.stale === 0)`, so Icon was never recorded. But
  `readPresent` counts a separate-components def as present from its `icon/…` names, so Icon read unrecorded.
- **The issue also said Icon carried a stamp.** Its components do carry the per-member as-built baseline
  (`writeBaseline`). The root ledger that Update file's census reads had no entry for it. Those are two different
  records.
- It reproduces on main (dd9e913), so it predates #4835.

### The fix, and why this one

The ledger should record each set a build lands whole. Its header says "Build writes an entry for each set it lands
whole", and Update file's census counts Icon as a set (`readPresent`, `dueOf`). So the fix stamps Icon at build time:
the build records a def built as separate components when its components land with none stale. It does not take Icon
out of the census. An excluded Icon would never be due when its def or the executor moved, and an update could never
record it either.

The add-queue clear and the manifest write on the next lines are gated on `built.id` too. The manifest gate leaves Icon
out on purpose (`!emitAsComponents`). The add-queue gate leaves Icon's key in the queue, but no read shows it: a queued
id the file holds is filtered out (`visibleOf`) and cleared by the next queue write (`staleOf`). Both stay as they are.

### Verification

- `apps/plugin/test-fresh-file-due.ts` (new, in `suites.json`): the strict component shim and the real `main.ts`.
  Set up file, Theme, then Link with `docBlock`. Update file's read holds Icon, Focus ring and Link; Icon reads
  `current`; no set reads `unrecorded`; every set reads `current`; the root ledger holds `icon`. The expected ids and
  states are typed into the test.
- Mutation: the build's ledger write asking for a set id again fails `due/icon: reads current, not unrecorded`,
  `due: no set reads unrecorded`, `due: every set the steps built reads current` and `ledger/icon: the build recorded
  Icon`.
- `main.ts` is not an executor file, so `EXECUTOR_REVISION` does not move.
