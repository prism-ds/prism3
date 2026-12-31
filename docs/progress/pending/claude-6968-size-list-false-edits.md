## (2026-12-30) — An untouched Banner isn't read as edited at its close button once Flush icon button is updated (#6968)

**What changed.** Since 12-27 Banner's close button sits in a box of its own (`closeCell/close`). In an older file it sits beside the content (`close`). The check asks today's plan
whether what a part holds is Prism3's own, and it looked the part up by its old path, found nothing, and took Prism3's icon for somebody's. `partAt` in `update-plan.ts` now asks the one
part of that name where nothing is planned at the path. With two of the name it can't say which, so the part stays named.

**What the mark cost.** The update has to rebuild that part, so it skipped every Banner whole and switched the set's updates off by itself. A file that went through this keeps them
off after the marks clear, and somebody has to switch them on again.

**The rest of #6968.** The rehearsal ran on `0e732935e`, before #6927. Built from the plans of 12-20 and 12-22, that build gives the log's own fields for Segmented control, Pagination and Banner's action
(`counterAxisSizingMode`, `height`, `layoutSizingVertical`, `minHeight`, with `props` and `strokes` where the log has them). #6927 already clears all three, in a file that carries the marks too. #6958 changes
none of them. Checkbox row, Radio row and Search field's large size did not happen here, on either build.

**The size list isn't the cause.** The same marks come with and without it. What matters is that the nested set is updated and the set around it isn't written in that run.

**The trap for whoever re-verifies.** The stand-in hid all of this. Its instances don't list their size, their properties leave out the component's options, and a part's component is a name with no
fields, so the comparison #6904 added has nothing to compare. `test-moved-part.ts` adds the first two. The names in the file are also cached for two seconds, so a check right after a
rename reads the old ones.
