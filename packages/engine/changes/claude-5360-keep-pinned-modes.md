---
engine: minor
---
Plugin: Clean up keeps every stale mode a layer still pins, not only an old brand mode (#5360, owner decision 2026-12-14). A mode Clean up would offer, such as a breakpoint the brand dropped from `layout`, is kept while a layer pins it as its explicit mode for that collection, and the review text names it with its layers on the line #5356 added, before and after the removal, so no layer falls back to the collection's default mode. Clean up reads the pins only for the modes it would offer, so a file with no stale mode reads none. The executor is unchanged, and no emitted token or projected component surface moves.
