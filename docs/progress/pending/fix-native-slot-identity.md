## (2026-12-22) — Update finds a native slot by its content property, so Banner's slot is kept (#5753, #5047, supersedes #5789)

**The cause, from the live trace on #5789.** Figma keeps a slot's layer named for its content property. The build renames Banner's
property to `↳ body content` (#5577), and the layer follows, while the plan's part stays `body content`. Every search by the part's name
missed it. Update built a plain frame, took the real slot out and made another, in all 10 members, and the read-back listed 10
`ABSENT` notes. The same miss is #5753: a fresh build does link `rich body` to the slot, and its read-back then looked for the wrong name
and called the link lost.

**The fix.** `layerPart` (`anatomy-readback.ts`) says which part a layer is: its name, or for a SLOT its content property's name with the
arrow dropped. The executor, the read-back, the dry run, the verify, the drawn check and the two slot carries all read through it. The layer is
**not** renamed back: naming a slot's layer renames its property, so that would undo the arrow.

**Records.** A file main built stores its record under `content/↳ body content`. `plainPaths` reads those paths without the arrow, and
the hashes keep the layer's own name, so no such file reads as edited by hand. A slot's property is now renamed before the ledger's layer
renames, because the layer follows it.

**What comes due.** Banner, alone (`EXECUTOR_REVISION` 94). It isn't drawn differently: comparing the two executors' fresh builds, only the
record's slot path and the 10 false notes differ. On an update the old one also replaced the slot, so the reach gate names the set.

**The paste script** wires after the rename, so there the link was never written, not just misread. `wireRefsFor` fixes it.

**From #5789.** A frame the update adds goes into the member before kept layers move in, so a slot never leaves its component, where it
would lose its `visible` link. It isn't what kept or lost the slot's id; `#5047 slot link/stopped run` is the arm that holds it.

**Why the tests missed it.** The stand-in let a slot's layer and its property hold different names, and `world(…, { allowMisses: [] })`
collects a build's misses rather than refusing them, so 10 misses on Banner went unread. The stand-in now ties the two names together as
the trace read them. One part is assumed, not measured: that renaming one member's slot layer renames a property the other members share.
Nothing in the executor depends on it.
