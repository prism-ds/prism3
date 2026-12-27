## (2026-12-27) — The personality words come off Theme › Brand (#6715)

**What changed.** Studio and the plugin no longer draw the Personality row. The engine, the `design.md` format, its schema,
the theme skill and the MCP keep the words. A setting a word fills still says so (#6062), in new DRAFT words that name the
brand file and say to pick on that control.

**Why / what a diff cannot show.** People could not tell what a word does, since it fills settings on other pages (owner
decision, 2026-12-27). Nothing writes `personality` in Studio now, so a brand keeps its words through load, save, export
and Reset, and there is no way in Studio to remove one. Once every setting a word filled is picked by hand, the word stays
in the file and fills nothing; the engine's notes say so. A control's Auto or reset hands the setting back to the word.
`test-words-kept.ts` holds this. The chrome suite's sections 3263 and 3976 held only the row's chips and went with it;
section 39's chip focus ring is now read on Type's italic choice, and section 6057 brings its words in by `design.md`.
