## (2026-12-28) — A restored version isn't asked about when nobody changed the theme, with Prism3 still open (#6832)

**What changed.** `stopTheme` in `main.ts` compares a file with its value record, not only its stamp, when an older version came back under an open panel. The saved brand is also compared as every build reads it (`markAsRead`), so Prism3's own repair of a stored value isn't another person's brand.

**The cause.** #6806 taught the look at opening to use the record in a file with no stamp. The look before a write still went by what the panel last saw, then the stamp alone. Update an older file, restore the version from before, press Update file: the values had moved back, the stamp was gone, and it asked. It asked after every restore, since each update writes the values and the stamp again.

**A sibling nobody had reported.** Where the restored brand held a value Prism3 moves on reading, such as an 80% radio dot, the panel said "The file's brand changed". The panel knew the brand it wrote, repaired, and the file held the old spelling. A version with a stamp did the same.

**Why not use the record at every look.** The record holds what a link comes to, not the link, so it can't see a link taken off with its color kept. An open panel can. So the record is asked only when what Theme left in the file (`themeData`: stamp, word, record index) isn't what the panel last saw. A hand edit moves none of that. A restore or an undo does. `#6832 not restored/…` holds it.

**What a load showed can be taken back.** Once the record vouches for the file, the panel knows it, so the look after the version saves sees what the record can't, such as a link taken off. That must not happen after an Undo reset pressed during the run, or the next Update file writes the brand on screen over the restored one with no question (the review of #6833). `applyTheme`'s own two notes of the file already skipped then.

**A panel that opened on a change it couldn't vouch for** asks the record again at each press, since restoring the version from before the change brings back the same stamp, word and record.

**What still asks.** A color or a style changed by hand after the restore, or while the version saves. A restored version with another brand than the one on screen. One with no whole record (Q6804-1).

**Assumed, not seen.** That Figma keeps the panel open through a restore, and brings the root's plugin data back with the values. The read-only script on #6832 shows both.
