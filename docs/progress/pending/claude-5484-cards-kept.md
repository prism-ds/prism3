## (2026-12-30) — Kept work, and the file's own brand, are offered on a card (#5484, step 7)

**What changed.** In the plugin, the offer of work kept on this computer, the note that it was discarded, the two that say it can't be opened or read, and the offer of the file's own brand moved from the red strip to cards. The words are DRAFT, most of them round one's.

**Why / what a diff cannot show.**
- **An Info card goes by itself after ten seconds** (owner, 2026-12-24), and an offer is Info. So it comes back where a brand is chosen or written: on Start, and as Updates opens. The work itself stays kept for its 30 days. The note after Discard comes back the same way, since only it holds Undo (found in review: it was lost for good). Whether an offer should go by itself at all is asked on the PR.
- **Dismiss is new beside Discard.** On the strip the only way to clear the offer was to discard the work. For work made in another file, "Not now" stays the closing button, and holds for the session.
- **The next offer in the same words is a new card.** Two things kept in one minute read the same, and the cards leave a dismissed message away while its words are the same. The chrome case with a duplicate file found it: the second offer never showed.
- **They can stand beside other messages now.** On the strip they waited behind a refused edit or a note. While the file's brand can't be opened none is offered, and while the question about replacing a brand is up they step aside for it.
- **That question is the one thing of theirs left on the strip:** it is a confirm, which the card's rules leave out.
