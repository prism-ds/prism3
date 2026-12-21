## (2026-12-21) — Update file's check names the layers an update rebuilds with a new id (#5466)

**What changed.** Before it writes, Update file now says which layers of which set it will rebuild with a new id, so an
override a designer placed on one is known to be at risk before the run. This is the owner's decision C on #5466. The
lift-out (#5580) already keeps the common case by id, so the warning covers what still rebuilds.

**What counts as rebuilt.** Two cases, read in `update-plan.ts` from what the dry run already works out:
- a layer replaced for a type change (`replacements`);
- a layer the update removes whose name the plan builds fresh at another path (`freshParts`, `rebuiltIn`): a hand edit
  under its old path, an ambiguous name, or a move deeper than the one level `adoptions` and `lifts` cover.

A layer that moves keeps its id, and a layer only removed is not built again, so neither warns. The topmost rebuilt layer
is named; what sits under it goes with it. A member the update refuses, or skips for a layer added or removed by hand,
adds nothing, the same rule `replacedLayers` follows.

**Where it shows.** One line per set, on patterns already there: among the set's lines in the check's verdict (the
Activity drawer, and the agent link's `summary`), and under the set's row in Update file, where the library-change line
sits. A Kept edits set shows it once its choice is Overwrite or Accept as baseline. The check's data carries
`rebuiltLayers` on each set.

**A trap for later.** The dry run is read before the hand-edits choice. A layer that rebuilds only because it was edited
by hand is named even though the default, Keep, skips that member and rebuilds nothing. The removed and replaced
lists already work that way.

**Not covered.** The dry run can't read whether an icon slot's target is in the file, so an instance-swap layer the apply
replaces for that reason alone is not named.

**No executor change.** `write-components.ts` and `EXECUTOR_REVISION` are untouched, and no engine note is owed: no
engine code or committed artifact moves.

**Tests.** `apps/plugin/test-update-apply.ts`: `switch5435/rebuild silent` (every layer lifted, no warning),
`switch5435/rebuild warned` (one label edited by hand, that layer alone named, and it is the one the apply gives a new
id), and `rebuild/…` for replaced, removed only, refused member, blocked set and a name in two places. A mutation run
found that `movedFrom` and `landed` each hid the other's removal, so each now has an arm of its own (`rebuild/lifted
beside a new twin`, `rebuild/removed twin`).
