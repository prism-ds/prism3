## (2026-12-22) — The first-line rule reaches a nested text and a column's first cell (#2456, PR 1)

**What changed.** `firstLine` (#3360) centers a glyph on a text's first line by padding the shorter of two cells. The
text had to be the row's own text part, in a cell that was the row's own child. It now has two more reaches, which the
title row needs (owner decisions on #2456, 2026-12-21):

- the text may be a `nest`: the line is read off the one text layer the nested instance holds;
- the text's cell may be the first child of a column that is the row's child, so a heading's pad sits on the heading's
  cell and hides with it.

No shipped def uses either yet. `Title` and the Toast, List item and Banner changes are the later PRs.

**Nothing drawn moves.** Every plan of every projected set (75 sets, under the default brand and with every structural
lever moved) is byte-identical to `main`. The plan field did not change shape: both executors find the column and the
instance on the tree they built. `EXECUTOR_REVISION` is 91, reach `[]`, measured by `lint-executor-reach.ts`. The paste
script for the two sets that already use the rule, Field message and Menu item, is 0.3 KB longer.

**The snapshot was the trap.** The Update check and the verify after a write read a member's snapshot, and a snapshot
stops at an instance. A read-back that looks inside the nested title there would have found no text and reported every
host as wrong for good. The snapshot already carries an instance's vectors through a non-enumerable `findAll`; it now
carries its text layers' size and line height the same way, so no as-built record moves.

**A hand edit one level down.** The executor's `held` set names the node's own children only. A cell under a column is
not one, so its kept state is read from the run's kept ids; otherwise an update would overwrite a designer's pad there.

**Refused by name.** The validator refuses a column that pads itself or packs its children away from its top, and a nest
whose padding the host overrides, since each moves the first line off the row's top edge. An instance that holds no text
layer, or more than one, is one named miss and no pad is guessed.

**Not checked.** The validator reads one def at a time, so nothing refuses a nested component whose own root pads its
text; the schema note says so. The pad is a number written when the set is built, like #3360's, so a title size a
designer changes on a placed instance does not move it (raised on #2456 for the later PRs). No live Figma file was used.

**Tests.** `apps/plugin/test-first-line.ts`: both executors on one host model, with a line shorter and one taller than the
glyph; the title off; the round trip live and from a snapshot; two texts; and Updates over a file built before the rule,
over a nested size that moved, and over a hand-edited pad. Field message and Menu item built by revision 90 read current.
Both test hosts now answer a search inside an instance with its text layers.
