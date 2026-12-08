---
engine: patch
---
The chunked component paste ships a smaller script per chunk (#2884, owner decision A). Code a chunk can never run is left out of it: the property and reference passes outside the last chunk, the create-the-set step outside the first, the stop for a missing set inside the first, and the instance swap, glyph, centered and inset steps wherever the chunk's own parts use none of them. Every part, property and binding a paste writes is unchanged. The largest single-variant chunk drops from 37,656 B to 32,492 B, so it sits 5,308 B under the 37,800 B ceiling instead of 144 B, and most sets now paste in fewer chunks. No emission changes.
