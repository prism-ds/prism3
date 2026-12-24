## (2026-12-24) — The plugin builds and updates a brand's right-to-left sets (#5510 PR 7a)

**What changed.** For a brand with `rtlComponents`, the plugin's main thread builds, places, records, checks and updates the
right-to-left sets, for an agent and for the panel's queue. The panel doesn't list them yet: that is PR 7b.

**One catalog instead of a second registry.** `catalog.ts` gives a brand's sets: the registry, then its right-to-left ones,
each shaped as a definition whose id is its Figma name. Everything in `main.ts` that decides what a set is now asks it. A
brand that lists none gets the registry array itself, so nothing that reads it can differ. That was checked by building every
component on this branch and on the one before it: the same messages, the same record and, times aside, the same file.

**A set's page and labels come from its name, and whether a brand has it never does.** `sourceIdOf` reads `text-field` from
`rtl/text-field`, so a set the brand has since taken off its list still keeps its page, its labels and its records. It reads
`off`, by `list`, so an update leaves it alone and says why (owner decision L8 A).

**The sets sit in a row of their own.** `placeNewSet` puts a new set right of everything in the top row, so a right-to-left
set would land between a set and its next sibling. `seatNewSet` now seats each kind among its own, and `settleRtl` keeps the
right-to-left block, with its one header, under everything else. A block somebody moved beside the others stays there.

**Two things that went wrong on the way.** The due check passed an already materialized definition to the projector, which
applied a brand's size settings twice; `test-build-completed.ts` caught it, and the catalog now says which form it takes.
And an icon page that held only the mirrored grip put the icons right of it, because a component built alone has no labels
and so was never seated again.

**A file with no Arabic type refuses the build** (owner decision Q-RC11 A) before anything is written: the reserved lines
are measured once and frozen, so a set measured in Latin would stay wrong after Theme ran.
