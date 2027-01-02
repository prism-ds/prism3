## (2027-01-02) — Theme keeps a style somebody changed by hand, and its description (#678)

**What changed.** A text, color, effect or grid style somebody changed stays when Theme is updated, with the same choices as a variable, and the result names it. Words somebody wrote as a style's description stay too. This ends the three PRs of #678.

**Where.** The writers are handed a stand-in for each style (`styles-kept.ts`) that decides as the first setting would be written, in the same turn. `write-styles.ts` also draws every component's styles, so a change there would have asked every set to update.

**Kept whole.** The stamp has one hash a style, so it knows that one changed and not which setting. **Two things a stand-in has to get right.** `write-styles.ts` reads a shadow back to find a field Figma lost, so a kept one answers with what it was given: otherwise it counts as a failed write, and Theme stays due for good. And the notes of what this window wrote read the real style, or the next update would take the kept one for a change since.

**A description is known by the style's kind and name,** in the record variables use, since a duplicate gives styles new ids.

**Theme no longer writes where the file can't be read.** With one kind of style unreadable, nothing could say what was edited, and Replace it wrote over all of it.
