## (2026-12-25) — A build tells a designer's property from Prism3's when both have one name (#5930)

**What changed.** The build found a component property by its name. Where a set held two of one name, it could point every Prism3 layer at the designer's, or merge a designer's slot property into Prism3's and delete it. Now it finds Prism3's by the set's record, and where there is none by which of the two Prism3's own layers point at (`own-links.ts`). A second slot property is deleted only if this run made it, or Prism3's own slot layers were on it, and no layer uses it any longer. Any other stays. The check says which second slot is merged and which is kept, an update writes a default on Prism3's property only, and the first record a set gets no longer claims the designer's.

**What a diff cannot show.**
- **It is decided before the first write.** An update can make every slot layer again, each on a new property. Counted after that, the property the placed instances hold their content under has no link left, and a leftover would win.
- **Prism3's layers are found by their place in the plan, not by name.** Figma names a slot's layer for its property, so a designer's slot of Prism3's name has a layer of Prism3's name too. Where the two stand side by side, the other variants say which property is usual.
- **The executor takes the record as an option (`made`)** rather than importing `made-properties.ts`. That file reads the rename ledger, and importing it would make every ledger entry ask for a new executor revision.

- **A delete Figma refuses needs saying at once.** The slots have moved off the leftover by then, so nothing on the set shows it was Prism3's, and the record would leave it out: every later update would then refuse the set over it. So whose it is is read before the write, and recorded after it, on an update, a stopped update and a build. A build gives an older set no record otherwise. A second slot property the record names and no layer uses is deleted by the next write.

**Limits.** With no record, a designer's slot property that only Prism3's own slot layer was pointed at can't be told from what an unfinished run left, so it is merged, as before. Where a designer's slot stands right beside Prism3's in every variant, the first one is taken for Prism3's.

**What the merge with `main` was checked for.**
- **An update now works out its icon-swap defaults before its first write (#6142).** It read them by name, so where a designer's swap had Prism3's name it could compare theirs, or leave Prism3's alone. It asks which is Prism3's first.
- **A build can now join a set somebody else's build made while it ran (#5894).** Which property is Prism3's is asked again of that set, or a designer's slot property on it would be read as one this run made.
- **A label typed on while its link was missing (#6530)** stays unlinked and keeps its words, with a designer's property of that name beside it.
- **The right-to-left sets (#6521)** are read by their own plans, so their mirrored order doesn't change the answer.
- **A record now names its set (#6143),** so it is read even where a designer replaced every property it lists. None of them is then in the record, so which one Prism3 uses is asked of the layers, and a second slot property is never a leftover.
- **An untouched set does what it did.** All 84 sets, nine right-to-left ones and the parts they nest included, were built with no record, built again and updated across a brand change by this branch and by `main`. The layers, properties, results and check lines are the same.

**The revision is 101, and it redraws no set.** `lint-executor-reach.ts` measures that.
