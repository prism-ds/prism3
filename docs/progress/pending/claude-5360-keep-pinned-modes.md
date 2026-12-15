## (2026-12-14) — Clean up keeps any stale mode a layer still pins (#5360)

**What changed.** #5356 kept an old brand mode a layer still pins and named it with its layers. The owner decided on 2026-12-14 that the same holds for every stale mode Clean up offers, so a breakpoint the brand dropped from `layout` is kept too while a layer pins it. Removing a pinned mode drops the pin, and the layer falls back to the collection's default mode with no word in the run log. The kept line is the one #5356 added ("Kept the old 2xl mode on layout — 1 layer still uses it (…)"), so no new words.

**Built in** `apps/plugin/src/prune-figma.ts`: the mode arm's pin check no longer asks `supersededBrandMode`. And `apps/plugin/src/main.ts`: the plan is read once with no pins, the pins are looked for only for the modes it offers, and the plan is read again with them. A file with no stale mode still reads no pins.

**Tested by** `test-prune-main.ts`'s `#5360` arms: prism3 applied with five breakpoints, then four, leaves `layout`'s 2xl stale. A frame pins it, so Clean up keeps it and names the frame, the confirm leaves it and the pin, and once unpinned it is offered. Mutation: the pin check back to old brand modes only fails `#5360 main/prune keeps a pinned breakpoint` by name.
