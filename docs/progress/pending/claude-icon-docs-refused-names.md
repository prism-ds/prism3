## (2026-12-22) — The Icon docs say a replaced icon name is refused (#5123)

**What changed.** Icon's `name` description said an old icon name still resolves with a warning. Since #5131 it is refused. The description now says that, and says when to use a glyph's own component and when to use `name`. The taxonomy note says icons are named by role. The wording is the owner's (2026-12-22, Q2 A), with "once the code library ships" beside `SearchIcon`, which doesn't exist yet. No name, value or contract moves.

**The check.** A `#5123` arm in `test.ts` reads the component docs, every brand's `.ai.json`, the guides and the skills for a sentence that says an old icon name still works. It reads phrasing, so a claim worded another way can pass. A second arm holds the refusal sentence on the prop itself. Release notes and change notes are left out, because they record what was true then. The claim was in no other definition, guide, skill or sidecar.

**What comes due in Update file.** Icon alone, and only between two plugin builds of the same engine version, where any change to a def's text counts. Its Figma description and its drawing don't move, so once a fold moves the version Icon reads as current. No set that nests an icon is affected.

**Left in place.** The taxonomy note stays in `notes.contested`, with its question in front of the approved answer, as the notes beside it are written.

**One list grew.** The `#2714` register arm refuses an all-caps word it doesn't know, so `CMS` joined its acronyms. The approved wording uses it.
