## (2026-12-27) — Banner's title is the shared Title, nested (#2456)

**What changed.** Banner nests `Title` (body, medium, bold) where it had a text of its own, the last of the three hosts. It isn't exposed
(Q-TR7 A), so the `↳ title text` property goes and the words are edited on the layer; the code prop stays `title`. Nothing carries typed
words over: nobody has placed a banner (owner decision, 2026-12-26). `EXECUTOR_REVISION` doesn't move.

**The obstacle written down for this one had gone.** `title-row.ts` said the projector couldn't size the glyph's cell beside Banner's
hugging body. Since #5047 the body fills its column and the row lines up by baseline, so Banner keeps its own cells and doesn't use
`titleRow`. Its title was already a layer in a box of its own, and only that layer changes. The helper lost the three fields only
Banner was to use (`column`, `trailing`, `optional`) and the trial host that tested them.

**The panel's order needed holding.** A switch with no property under it is listed after the groups, so a new Banner would have shown
`title` below `body`, against the owner's own order (#5577, question 3 A). `panelFirst` is now a list, `icon` then `title`. The
projection hands more than one to `propertyOrder`, which the executor already reads, so no executor code changes.

**The layer that goes and the one that comes are both named `title`.** Toast's and List item's changed names. Update handles it: an
edited variant keeps its text layer and is named, through a second run and a stop at any pause (`test-first-line.ts`).

**A banner somebody edited on a sheet holds Banner.** No set nests Banner, so the only ones Prism3 draws are the examples on its usage
and spec sheets, set aside or duplicated ones too. `item-edits.ts` reads them as it reads List item's. Unlike List item's, an edited
sheet whose examples are untouched doesn't hold it: Prism3 types nothing on an example. Toast still has this gap (#6701).

**For whoever checks it again.** `apps/plugin/banner-own-text.ts` is Banner before this; its plan was byte-identical to `main`'s when this
was written. Whether Figma reads a row's first baseline through a nested instance, as it does through a frame, needs a live file.
