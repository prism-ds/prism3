## (2026-12-24) — A build tells a designer's property from Prism3's when both have one name (#5930)

**What changed.** The build found a component property by its name. Where a set held two of one name, it could point every Prism3 layer at the designer's, or merge a designer's slot property into Prism3's and delete it. Now it finds Prism3's by the set's record, and where there is none by which of the two Prism3's own layers point at (`own-links.ts`). A second slot property is deleted only if this run made it, or Prism3's own slot layers were on it, and no layer uses it any longer. Any other stays. The check says which second slot is merged and which is kept, an update writes a default on Prism3's property only, and the first record a set gets no longer claims the designer's.

**What a diff cannot show.**
- **It is decided before the first write.** An update can make every slot layer again, each on a new property. Counted after that, the property the placed instances hold their content under has no link left, and a leftover would win.
- **Prism3's layers are found by their place in the plan, not by name.** Figma names a slot's layer for its property, so a designer's slot of Prism3's name has a layer of Prism3's name too. Where the two stand side by side, the other variants say which property is usual.
- **The executor takes the record as an option (`made`)** rather than importing `made-properties.ts`. That file reads the rename ledger, and importing it would make every ledger entry ask for a new executor revision.

**Limits.** With no record, a designer's slot property that only Prism3's own slot layer was pointed at can't be told from what an unfinished run left, so it is merged, as before. Where a designer's slot stands right beside Prism3's in every variant, the first one is taken for Prism3's.
