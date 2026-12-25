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
are measured once and frozen, so a set measured in Latin would stay wrong after Theme ran. An update waits the same way. It
is a blocker only Theme clears (`themeBlocked`, #3421), so the rest of the update runs.

**A person's own set under one of these names is theirs** (review of #6521). A build added its variants to it and switched it
to Arabic. Now a set in which Prism3 built no variant is refused by a build and by an update, read as not present, and never
moved with the block. The check sits in the plugin's own code and not in the executor, which this PR doesn't change.

**Two faults a test host hid.** Its text has no height, so a usage sheet was 1px tall. At the 2,000px it has in Figma, one
drawn over a right-to-left block was refused, with a line telling the person to move Prism3's own set. The block now makes
room, as the sets beside a panel do (#6414), and holds still while one of its sets has its updates off (#2956). And the gap
under a set was measured from the right-to-left set, not from its header, so the header sat 64px below instead of 160.

**The merge.** The branch carried a copy of PR 6 that `main` has since squashed, so it was merged with that copy as the base:
`main`'s version stands everywhere, and only this part's lines were laid on it. Under them, three things in `main` had moved:
a brand that can't be used is now refused (#6076), Update file moves sets it wasn't asked about (#6414), and the panel's
messages must take every value the plugin sends (#1915), which brought the `list` state's two lines here from PR 7b.

**Three of the new checks passed over nothing at first.** Breaking the code on purpose showed it: a panel was blocked by a
set beside it and not by the block, a build found the block already moved, and no test read a right-to-left set's entry in
the executor's reach. Each now fails by name.

**A person's set beside Prism3's of the same name** (review of #6534). The build went on if any set of the name was Prism3's,
and the executor builds into the first one on the page, which could be the person's. Now one set of the name that isn't
Prism3's refuses the build, wherever either sits: the person renames theirs and builds again. The test host's whole-file search
returned stand-ins with no marks, so every set read as a person's there; it now returns the sets themselves (`liveSets`).

**The row stays on a person's backdrop.** It moved off anything it overlapped. A run now reads what lies over the row before it
writes, and the row moves only for what is new, moved or resized since.
