## (2026-12-21) — A run of two sets past a refused or over-bound keep is held by a test (#3801 arm 2)

**What changed.** `apps/plugin/test-slot-migration.ts` gains `kept/several`: one file holding a Checkbox group and Tabs, each with placed instances, run in one `applyUpdate` with the Checkbox group first. The first set's keep is made to fail two ways, the host refusing the `slotCarry` write and the capture over `CARRY_MAX_BYTES`. For each, the arm requires both sets to have an outcome, the first filled from memory and naming its `unkept`, the second updated with its two edited tabs carried and no `unkept`, and the next dry run reading both up to date with no entry left on either set. Test-only: nothing in `apps/plugin/src` moved, and `EXECUTOR_REVISION` is untouched.

**Independence.** Expected labels come from the fixture, not from an outcome. Mutation: end the run after a set that names an `unkept` (`if (unkept.length) break;` after `o.unkept = unkept` in `applyUpdate`). It fails `kept/several refused|bound outcomes`, `second set carried`, `first set` and `settles`, ten assertions in all, and the suite is otherwise green.

**Not done: arm 1.** A set renamed by hand between runs reads as missing (`locateSets`, `liveFor`), so its kept entry is stranded. Whether that is a defect or intended is the owner's call on #3801; no arm pins either reading here.
