## (2026-12-21) — Update file's check names the layers an update rebuilds with a new id (#5466)

**What changed.** Before it writes, Update file now says which layers of which set it will rebuild with a new id, so an
override a designer placed on one is known to be at risk before the run. This is the owner's decision C on #5466. The
lift-out (#5580) already keeps the common case by id, so the warning covers what still rebuilds.

**What counts as rebuilt.** Two cases, read in `update-plan.ts` from what the dry run already works out:
- a layer replaced for a type change (`replacements`);
- a layer the update removes whose name the plan builds fresh at another path (`freshParts`, `rebuiltIn`): a hand edit
  under its old path, an ambiguous name, or a move deeper than the one level `adoptions` and `lifts` cover.

A part that changes type takes everything under it with it, so a layer it takes in from elsewhere is rebuilt too
(`freshParts` reads its children as fresh). `movesOf` now walks inside each layer it moves, as the executor does: a layer
inside a moved one that is itself moved or lifted keeps its id, is listed as a move, and doesn't warn. Every path is the
file's, not the layer's new place.

A layer that moves keeps its id, and a layer only removed is not built again, so neither warns. The topmost rebuilt layer
is named; what sits under it goes with it. A member the update refuses, or skips for a layer added or removed by hand,
adds nothing, the same rule `replacedLayers` follows. Nor does a set whose updates are off: `rebuiltLayers` is left out
there, so the line, the row and the data all go together.

**Where it shows.** One line per set, on patterns already there: among the set's lines in the check's verdict (the
Activity drawer, and the agent link's `summary`), and under the set's row in Update file, where the library-change line
sits. A Kept edits set shows it once its choice is Overwrite or Accept as baseline. The check's data carries
`rebuiltLayers` on each set.

**A layer rebuilt only if a hand edit is overwritten says so.** The dry run is read before the hand-edits choice, and Keep
and Accept as baseline skip such a variant whole, so the bare count was untrue under the default. The line now reads
`content/label (1 variant, if overwritten)`, or `(4 variants, 1 if overwritten)` where only some are edited; the data
carries `ifOverwritten`. DRAFT wording for the owner. It follows the apply's own skip rule: a restructured member
(#2956), or one whose edit the update would lose (#2673), which a damaged member can be while it reads "to update".

**Not covered.** The dry run can't read whether an icon slot's target is in the file, so an instance-swap layer the apply
replaces for that reason alone is not named.

**No executor change.** `write-components.ts` and `EXECUTOR_REVISION` are untouched, and no engine note is owed: no
engine code or committed artifact moves.

**Tests.** `apps/plugin/test-update-apply.ts`: `switch5435/rebuild silent` (every layer lifted, no warning),
`switch5435/rebuild warned` (one label edited by hand, that layer alone named, and it is the one the apply gives a new
id), and `rebuild/…` for replaced, removed only, refused member, blocked set and a name in two places. A mutation run
found that `movedFrom` and `landed` each hid the other's removal, so each now has an arm of its own (`rebuild/lifted
beside a new twin`, `rebuild/removed twin`). The section `rebuild write/…` holds the warning against
a real shim write: node ids read before and after by the test, for each case above and the 8-layer cap.
