## (2026-12-31) — Color sample no longer changes which palettes the Overview shows (#7027)

**What changed.** The Overview's palette section shows the brand's solid palettes whatever Color sample says. Before, any choice but the default added black, white and the see-through scales, and Transparency took the section away.

**Why.** The planner told a see-through color by the swatch it was to be drawn with (`display`), and the option writes that same field for every row. The row now says it itself (`sheer`), from the color.

**It also stayed out of date.** Docs plans the sheets with the default options to say what is due, so a file with another Color sample held palettes that plan didn't: the sheet read as behind after every update. The test asks for that too.

**`EXECUTOR_REVISION` 133** is its gate's ask, since `style-guide.ts` changed. It names no set, so no component reads as due.
