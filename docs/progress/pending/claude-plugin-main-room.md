## (2026-12-24) — The plugin packs its component definitions whole, not only their sentences, 110 KB (#4869)

**What changed.** `release/main.js` goes from 2,491,130 to 2,381,075 B, under a ceiling that doesn't move, and the panel loses the same. #5945 packed the definitions' long sentences. What was left around them, property names, short values and braces, weighed as much. A part of a section that is plain data is now written as its JSON, packed with the same phrase table, and parsed when its section is first read. `dist/` keeps every definition as written, for the gates that read it.

**Why it is safe.** `dataOf` in `pack-def-text.mjs` takes only literals. Anything worked out, named, spread, or that JSON would change (`undefined`, `-0`) stays code, with the data inside it packed. The as-built record hashes a definition's JSON, and all 76 give the same bytes.

**What a diff cannot show.** The first version made the first read of every definition 60 ms slower in QuickJS. The unpacker was at fault, not `JSON.parse`: it looked each character up in a string and added to the text as it went. Looking characters up by code and joining once made it faster than before this change, launch included. 18 lead characters pack smallest: 11 saved 94 KB, 16 saved 109, 18 saves 110 and 22 saves 107.

**For the next lane.** The four field definitions launch reads whole stay plain (`READ_AT_LAUNCH`), about 62 KB of source.
