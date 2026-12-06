## (2026-12-06) — A later paste chunk that grows a set over a neighbor reports it by name (#1856)

**The limit.** The chunked paste places a new set in chunk 1, and chunk 1 knows only its own rows' height. Chunks 2 onward grow the set down and right and never move it. So a node below chunk 1's rows, but inside the finished set's box, was covered silently, where the plugin (which places once, at the finished height) pushes the set past it. The owner chose option 2 on 2026-11-20: report it, move nothing.

**The fix.** `PAYLOAD_PLACE_LATER` in `packages/engine/anatomy-paste.ts` now carries `__over`, which each later chunk runs after the resize: it checks the grown set's box against every other top-level node on the page and pushes `set -> OVERLAPS '<name>' (the grown set covers it; nothing was moved, so move one of them clear)` for each one it meets. Edges that only touch are not an overlap, and hidden nodes count, as they do for placement. Chunk 1 ships a no-op, since it placed the set clear a moment before. The miss wording is DRAFT, for the owner.

**Size.** Chunk 1 grows 27 B, every later chunk 307 B. Over the 74 projected sets the paste goes from 759 to 774 chunks (30,732,896 B to 31,425,484 B). The worst later indivisible unit (provider-logo, one variant) goes from 37,231 B to 37,538 B, under the 37,800 B unit ceiling with 262 B to spare.

**Held by.** `test.ts` arm (l) under #1809: `intro` at x -560..-160 anchors the set at 0,0; `caption` at 100..300 x 250..290 sits below chunk 1's 132 rows and inside the finished 496x348. Every number is typed by hand. Chunk 1 reports no overlap, the last chunk reports exactly the caption's miss, nothing moves, and the plugin on the same page pushes the set to 460,0.

**Mutation (measured).** With `__over`'s body emptied, `test.ts` fails by name on `#1856 a later chunk that grows the set over its neighbor reports the miss by name`.
