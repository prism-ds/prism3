## (2026-12-24) — Every message the strip shows is in one list, by id (#5484)

**What changed.** Step 1 of the message build brief. `state/messages.ts` holds one type for a message and one list: its type, level, words, Details and up to two buttons. `main.ts` picks which one shows and what its buttons do. The strip only draws. Nothing on screen changed.

**Why / what a diff cannot show.**
- The words came from six files. `test-messages.ts` types out what each message said on `main` before the move, so a word that slipped would fail by its id.
- The titles and bodies are today's sentences split where a card will split them, and drawn as one line until it exists. No level is drawn yet. The levels are the ones in the stock-take's table on the issue.
- The saved brand Studio couldn't open draws its own card on Start (`entry.ts`). It reads its words from the list too, and its layout is as it was.
- `replace-brand` is the one confirm in the list, because the strip draws it when the file's brand would replace edits. The brand menu's confirm says the same sentence, from the same entry.
- **The messages about the file's brand, and about work kept beside it, are the plugin's alone,** so the web build drops them. The list costs the web page 30 bytes, gzip.
- #6259's six messages landed while this was written, and are in the list with the rest: 17 in all. A button given nothing to do is not drawn, which is how a first run shows "isn't keeping your unsaved work" with no download.
