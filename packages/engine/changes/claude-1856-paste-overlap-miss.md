---
engine: minor
---
The chunked paste now says when a later chunk grows a component set over something else on the page (#1856, owner decision A on 2026-11-20). Chunk 1 places a new set clear of the page's content, but it can only use its own rows' height, and later chunks grow the set down and right without moving it. So every chunk after the first checks the grown set against the page's other top-level nodes and reports each one it covers as a miss, `set -> OVERLAPS '<name>'`, naming the node and moving nothing, because the designer may have placed the set there on purpose. The plugin, which places a set once at its finished height, is unchanged.
