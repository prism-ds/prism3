## (2026-12-22) — The hand-edit pass builds the brand's theme once (#4280)

**What changed.** `passTarget` (`apps/plugin/src/main.ts`) called `materializeForBrand` for each single-component set it projected, and each call rebuilt the brand's theme. `handEditsPass` now holds one `materializerFor` for the pass, built at the first set that needs it, so a file with no such set builds none.

**What a diff cannot show.** `open/pass-levers-once` counts `brandLeverBuilds()` from the file read's answer to the pass's end: 1 now, 4 before (Icon, Provider logo, Scrim, Spinner). The pass's readings are the same either way: the suite prints their digest, and it matched with the old call put back. The brand is now read once a pass instead of once a set. That cannot move a reading, because the pass uses these plans only to find a set by its members' names, and no brand lever changes those.
