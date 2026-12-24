## (2026-12-24) — A due set's row says what its update does, in "variant" (#6351, part of #5484)

**What changed.** In Updates, a checked set's line reads "4 of 45 variants change" and "No variant changes", where it said "members". A set that is due with no variant to redraw no longer reads "0 of 45 … change": it says what the update does instead, for example "Description to update · 1 usage panel to draw". `test-canonical-names.ts` keeps "members change" and "member changes" out of both apps' strings.

**Why / what a diff cannot show.** The check already knew. Its own line (`previewLine`) lists property changes, moves, the description and the canvas furniture, but the panel was sent only the counts of variants, so a set due for anything else had nothing to say. The words are that line's own, with "variant" put before its counts of moves and renames, which read there after "45 variants". Those and the capital that starts the line are DRAFT, for the owner.

An update that only stamps a set or puts back placed content still reads "No variant changes", which is true and says no more. The agent's own report and the dry run's lines are untouched, "to merge into another member" among them. Studio's web page doesn't grow.
