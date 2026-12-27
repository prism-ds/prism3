## (2026-12-24) — Undo load between two tabs' brands keeps both (#6193)

**What changed.** On the web, a tab that has fallen behind asks which brand to keep: **Open the newer brand** or **Keep this one**. **Undo load** then goes back to the other. Doing so used to end the offer and save over the brand that was on screen. With the other tab closed, that brand was gone. It is now offered in its turn, so the two swap for as long as the person likes.

**Both answers, not just the one reported.** The issue covers opening the newer brand and then undoing. Keeping this one and then undoing lost this tab's brand in the same way.

**Any other Undo load is still offered once** (Q319.2). After any other load, the brand on screen is an example, a file or an import, and can be loaded again.

**Limit, unchanged.** The offer ends at the next edit, as every Undo load does. An edit made after undoing leaves the other brand with no copy, unless its tab is still open.
