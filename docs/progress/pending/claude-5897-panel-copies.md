## (2026-12-23) — A designer's copy of a usage or spec panel stays (#5897)

**What was wrong.** A panel is found by the tag on its frame, anywhere in the file, and Figma copies a frame's data with it. So a copy of "Badge usage" on a handbook page was deleted at the next redraw or Clean up, or, once edited, renamed "(edited)".

**The fix is in the tag's reader.** Each tag now holds its own frame's id, and `readPanelTag` and `readSpecTag` answer null when it names another frame. Every caller then treats a copy as any layer of the designer's: not removed, renamed, moved with the set, counted, or read as the set's panel. No caller had to learn about copies.

**A panel tagged before this has no id**, and its copy looks the same, so `surelyOwn` is asked before one is removed or renamed. It is Prism3's only on its set's parent, with no other panel of that set there, or when it alone is where Prism3 puts it. The issue suggested also taking the only one with its tag, wherever it is. That is left out: a copy whose original was deleted is exactly that, and a removal can't be taken back by the next run. The cost is an old panel left behind when someone had moved it to another page.

**A stale panel from before still takes an id only when it is redrawn.** Nothing rewrites the tags of panels that are current.

**Trap.** Cutting a panel and pasting it gives it a new id, so it reads as a copy. Where it is pasted back beside its set it is in the new panel's way, and the draw says so by name.

**Named versions.** Draw specs and Clean up's usage panels and specs saved none. Both now do, before the first write, and only when there is something to write. The two titles are DRAFT for the owner.
