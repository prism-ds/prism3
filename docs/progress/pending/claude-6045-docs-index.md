## (2026-12-23) — READMEs and plans match the code again, and the docs have an index (#6045)

**The privacy line first.** Studio's README said it makes no network calls at runtime. It makes one, on purpose (#3138): when a brand names a font the browser can't draw, it asks Google Fonts, which receives the font's name and the viewer's IP address. The README now says so.

**Also corrected, each against the code or the tracker:**
- `packages/engine/README.md`: the CLI and MCP server run with nothing installed, but the tests and `regen.ts` need `npm ci`. A test now holds the tool table to the tools `mcp.ts` serves. A contrast count that no longer matched is gone.
- `apps/plugin/README.md`: Run, the two plugins and Releasing come first, then the scope notes. The sections moved whole. "All 23 map" is now "every registered def maps", because the count was 76 and will move again.
- `docs/22`: marked done, its three open decisions marked closed, its component build marked wired, and two wrong locations fixed.
- `docs/06` says it was adopted, not that it is a proposal.
- `docs/09` §5, `docs/14` and `docs/36` carry a one-line status saying what is no longer true. Their text stays as written.

**New: `docs/README.md`.** One row for each numbered doc, marked Current, Proposal or Done. Two arms in `packages/engine/test.ts` hold it: every numbered doc has one row and a status the page defines, and the engine README's tool table matches the tools `mcp.ts` serves. Neither can tell whether a status is right; that is a reader's judgment.

**Not done.** The issue proposes moving 04, 16, 24, 25 and 33 to an archive folder, for the owner to confirm. They stay in place, marked Done.

**A correction to the #6042 entry.** It says no page tells anyone to run the whole gate list locally. One still does: `.claude/commands/review-pr.md`, step 6, when `main` has changed a file the PR touches. Whether that case should stay is the owner's to settle.

No emitted token moves and no engine version change.
