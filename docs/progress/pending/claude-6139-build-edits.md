## (2026-12-31) — A build notices what somebody changes while it runs (#6139)

**What changed.** An edit made on a variant while its set is still being built is recorded as an edit, named in the build's result, and kept by the next update. Before, the build recorded the variant as it stood, edit included, so the next update wrote over it. A variant deleted or renamed meanwhile is named too.

**How.** Update file's watch (`run-edits.ts`, #5890) now runs on a build as well: each variant is read as it is finished, and again before its record.

**The trap.** Passing the watch in from outside, as #6139 suggested, is not enough. Where Figma swaps a set's layers for others as it combines it (#1337, #1473), the build puts the property links on the new layers in two repair passes that went around the watch, and 51 of 78 sets then read as edited with nobody there. Those passes go through it now, and a look finds its layers again under their new ids. `test-edits-during-build.ts` holds both directions for every set.

**Words typed before their link.** Linking a label to its property puts the property's words on it. Where somebody typed on a variant after it was drawn and before its links, the build now leaves that label unlinked, as #6146 does for an older variant, and the check names it. An update does the same.

**What still reads as edited.** A nested component somebody renames or changes during the build can make the variants that hold it read as edited, because what an instance takes from its component moves with it.

**What it costs.** Button's 576 variants go from 319,000 to 788,000 property reads in the stand-in, which took 0.4 s more there. It has not been timed in Figma.

**Not covered.** An edit on a variant while that same variant is still being drawn, before its first reading.
