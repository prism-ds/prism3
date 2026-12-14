## (2026-12-13) — Update file: arms for a stale slot capture, the ledger's panel field on both paths, and the Queue's blocked readings (#2722, #3937, #3757)

Three "no test fails" issues from the Update file batch. Tests only: each claim was located on `main` first, and no
mutation found the code wrong.

- **#2722, the slot migration's capture in the preview hash** (`update-plan.ts`, `previewUpdate`). A new section in
  `test-slot-migration.ts`, `#2722 stale/…`. A Checkbox group instance is checked, then its row is edited (as the
  designer would, through `setProperties`). The confirm with the earlier check's hash is refused with
  `CHANGED_SINCE_CHECK`, and the instance's slot stays empty. A premise arm first holds that the dry run captured the
  row as it was and a fresh one reads the edit.
- **#3937, `panelFormatOf`'s `panel` field on the as-built ledger.** The update path's arm, `main/panel recorded` in
  `test-update-kept-main.ts`, landed with #2889's work after the issue was filed, and fails the issue's mutation by
  name. The build path's write (`buildComponents`) had no arm: dropping its `...panelFormatOf(panelsAdded)(target.id)`
  failed nothing. `test-fresh-file-due.ts` now adds the usage panels, rebuilds Link through the real `main.ts`, and reads
  the root's ledger: `#3937 build/panel recorded`. Its `before` arm holds that the earlier build, without panels,
  recorded none, so the field can only come from this build.
- **#3757, the Queue's blocked readings** (`shell/update-file.ts`). A new `test:chrome` section, `3757`, figma host,
  both themes. Its three cases:
  - Theme ticked: a set only Theme blocks is a Due row, not under Can't update.
  - Every Due set blocked, one hand-edited: no "Saves a version first" line, and the foot names both sets.
  - A runnable set left out and one blocked: the foot reads "Nothing to write: the queue is empty."
  The issue's second mutation (`handN = ticked.reduce`) no longer exists. The foot's single hand-edits select went with
  #5252, and each hand-edited row carries its own choice. So **#3757 stays open**, with that and the comment's two
  further mutations (5 and 6, the Theme toggle's re-read).

**Mutations,** each after a `wip:` commit and reset after, each failing by name:
- the capture left out of the preview hash: `#2722 stale/refused`, `#2722 stale/not filled`;
- `panelFormatOf` without `panel`: `main/panel recorded` and `#3937 build/panel recorded`;
- the build's write without `panelFormatOf`: `#3937 build/panel recorded`;
- `blockedDueOf(…, false)`: `#3757 theme lets it through`;
- `ticked.length` → `t.update.size`: `#3757 no saves line`;
- `blocked` named whatever is updating: `#3757 queue empty`.

The floors rise with the arms: `test-slot-migration.ts` 101 → 104, `test-fresh-file-due.ts` 18 → 21.
