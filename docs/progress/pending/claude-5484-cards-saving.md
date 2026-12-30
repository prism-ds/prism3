## (2026-12-30) — Messages about saving are on a card (#5484, step 7)

**What changed.** The four messages that say work isn't being kept moved from the red strip to a Warning card: another tab saved a newer brand, the browser isn't saving, and, in the plugin, this computer isn't keeping the unsaved work or a file review. The words are DRAFT. "Go to Start" on the review's is new: the review is finished there, and the card can be read from any page.

**Why / what a diff cannot show.**
- **It has a place of its own now.** On the strip, "another tab" hid a refused edit made meanwhile, so the refusal was carried in its Details. With the card beside the strip each says its own, and that Details is gone. "The browser isn't saving" was hidden the other way round, by a refused edit, and no longer is.
- **Dismissed, it comes back when it happens again,** as when the browser saves once and then stops. "This brand is open in another tab" can't happen again while it still holds, so once dismissed it stays away until the two tabs hold the same brand again; the strip had no close (found in review). Whether the top bar's "Not saved" should bring either card back is asked on the PR. The browser's leave prompt still stands while edits aren't saved.
- **The two card sections of the chrome suite put sample cards with ids of their own.** They used the list's, and the page now drops one of those as soon as it isn't true, which a page change asks.
