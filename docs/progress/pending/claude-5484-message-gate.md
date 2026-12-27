## (2026-12-24) — A gate holds every message to the list, in plain words (#5484)

**What changed.** Step 2 of the message build brief. `lint-messages` fails by name when a message goes around the list, when a warning that lasts gives nothing to do, when a sentence holds an error class, an arrow or a token path, and when a toast is a warning. The lines said in Figma's own toast are now a list too (`notices.ts`), with one caller of `figma.notify`, and the panel's toasts joined the first list. Nothing on screen changed.

**Why / what a diff cannot show.**
- **It reads each message twice,** once with a plain sample and once with raw technical text in every string it is given. Six of today's messages put a caller's text in their title, and look clean until the wrong refusal arrives.
- **An exception covers only the reading with raw text.** The first version excused the whole message, so its own fixed words went unread too.
- **A line in Figma's toast is said by its id** (`sayNotice('file-held', …)`), so one that isn't in the list doesn't compile.
- **19 exceptions are written down,** each with why. They are today's words, which are the owner's, and change with the card. One that is no longer needed fails, so the count only goes down.
- **Two lists, because the main thread can't load the page's types.** An id in both fails.
- **It does not read the messages beside a field or a row,** about 100 of them, nor History's lines. They join family by family.
