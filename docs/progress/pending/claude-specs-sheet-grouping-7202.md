## (2027-01-01) — A few edited variants no longer multiply a specs sheet's tables (#7202)

Button's specs sheet took about 30 minutes in real Figma, with 163 tables in one section. Offline, the gap changed on one of its
576 variants took the sheet from 31 tables to 194, and from 2,305 layers to 13,527.

**Why.** A block's tables are told apart by the fewest properties that explain every value (`keyAxes`). One odd value needs all seven,
so each mix became a table, and each was compared with the first table only.

**What changed.** `component-sheet-odd.ts` takes a few odd variants out of a block's rows before the tables are made. They are listed
once, under "Variants unlike the rest", with what the others hold. The tables are then the untouched component's own. Later tables
that list the same rows are also one table, named for all of them: untouched Button goes from 31 tables to 27.

**What decides it.** At most one variant in twenty, a clear majority in each row, and at least half the tables saved. No component
of ours has one as built. The reader's rows (`ReadSpec`) keep every value, so the status and the out-of-date check don't change.

**Two approaches that failed.** Leaving properties out of the full key one at a time stops at the first step in a set of two-value
properties, since each pair then ties. The key is grown from nothing instead. And using the smaller key as it was found also dropped
properties an approved sheet shows, so what is left is keyed again as the reader keys it.

**Left out.** The draw still adds each layer to a sheet on the page. The numbers and a proposal are on the PR.
