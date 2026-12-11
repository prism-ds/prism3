## (2026-12-10) — The Updates drawer's Theme row slides over to what Theme would change (#5198 slice 2)

Slice 2 of #5198 (part of #4992), built to the q4-theme-slide board and the owner's answers to Q5198.1–.7 (2026-12-10).
The Queue's Theme row gets a chevron that slides over, Figma-style, to Variables and styles, then to one collection's
changed values with old → new.

- **The record.** Apply Theme now stamps a record of every value it wrote, per collection and per mode, and a print of
  every style, beside the brand input and the emission print (`apps/plugin/src/theme-record.ts`). It is stored in parts
  under `themeRecord.<n>`, because one shared-plugin-data entry is capped at 100 kB and the record runs to about 66 kB.
  An index written last names the part count and the print the record was taken with. A record whose print is not the
  file's stamped print reads as none, so a write that stops part-way (which clears the print, #3697 M3) leaves no record.
  The agent paste stamps the same record: `mcp-paste.ts` works the parts out in Node, each part is its own `record
  values n/m` script under the ceiling, and `persist brand` writes the index. In ledger mode it writes nothing, because
  the file then holds no shared data for the plugin to read, and the parts would have ridden every later script's ledger.
- **The diff.** The main thread compares the record with the record of the plans it would write for the panel's brand,
  and posts the result on `file-due` as `themeDetail` (Q5198.4 A: old is what Prism3 last wrote, never read from the
  file's variables). A variable lists when its resolved value moved in any mode. The pair shown is the first mode that
  changed, and the other changed modes are named under it (Q5198.1). A value only the new emission writes is Added
  (Q5198.3 A). A style lists as Changed when anything it writes but its description moved.
- **The drawer.** The chevron is drawn only while Theme is due and a record lists something (Q5198.5 A, Q5198.7 A). The
  slide-over takes the Queue's place under the same tab and over the same foot. It has back, the level's title and its
  counts. A color shows two swatches, a number or string shows "16 → 18", and a style shows "Changed" alone (Q5198.2).
  There are no checkboxes. Escape steps back one level, then closes at the Queue (Q5198.6 A), and focus returns to the
  control that opened the level.
- **Reading, not a decision.** A description, scope or alias that moves under an unchanged value is not listed. A due
  Theme whose record lists nothing (only descriptions moved) therefore shows no chevron, the same as a file with no
  record. This is asked on #5198.
- **Icons.** Tabler's `palette`, `hash` and `letter-t` are vendored for the board's tiles. Color, effect, grid and
  animation style kinds, which the board does not draw, use stand-in tiles until slice 3.
- Tests: `apps/plugin/test-theme-record.ts` (new), two arms in `test-mcp-paste.ts`'s interrupted section, and
  `test:chrome` §5198-S2.
