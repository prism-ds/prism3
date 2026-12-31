## (2026-12-31) — One wording for a missing font, a mode that can't be edited, and Start's errors (#5484, round one step 6)

**What changed.** The messages that sit beside a field or a row say the same thing the same way everywhere, in plain words. The words are DRAFT.
- **A missing font** has one sentence for "not on this computer" and one for "not in this Figma" (`FONT_MISSING`, `ui/fonts.ts`). Both end by saying that the brand still saves the font.
- **A mode that can't be edited** names the one mode it is made from, with a button that switches to it (`MODE_NOTE`, `state/mode-label.ts`). It used to say "Light or Dark", and only one of those was right.
- **Start's import and scan errors** say what happened and which line to fix. The engine's own text is behind Details, with Copy (`ui/why.ts`).

**Why / what a diff cannot show.**
- **The engine's text isn't rewritten, only moved.** `PLAIN_IMPORT` knows the common refusals. For any other, the sentence says that the file couldn't be loaded and which line to fix, and Details says why.
- **Details is outside the alert.** A screen reader hears the sentence, not the technical text.
- **`madeFrom` replaces `editableInstead`.** An added brand's high-contrast mode is made from that brand's own Light or Dark, so its button goes there and not to the file's.
- **The run log's "Not in this Figma: …" line is unchanged.** The plugin's writer makes it, and nothing it writes was in scope.
