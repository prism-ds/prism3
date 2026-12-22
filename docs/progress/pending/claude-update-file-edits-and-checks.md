## (2026-12-22) — Update file stops reading a removed setting as a hand edit, and says when a write to an icon was dropped (#5648, #5498, #5622, #5718, #2845)

**What changed.** Five defects in Update file, none in the component executor.

- **A hand edit on a setting that no longer exists (#5648)** is no edit. The member reads current at the next check.
- **The check after the write reads standalone components (#5498):** the icons, the provider logos, Scrim. A dropped fill
  or ink is named, where the run said `✓`.
- **A confirm whose `previewHash` no check gave (#5622)** says so, instead of "the file changed since the check". DRAFT
  wording. Only an agent's confirm reads it.
- **A Nav item with a label and a lost icon (#5718)** keeps its line until a run has given its verdict.
- **A refused named version leaves the page as it was (#2845).** That held already; an arm now says so.

**Why / what a diff cannot show.** #5648's cause was two spellings of one state. With the setting gone, the instance still
lists `componentProperties` among its overrides, so its own properties read as an empty list, where the record, written
before anyone touched it, held no list at all. Leaving the empty list out of the hash would have been one line, and wrong:
every record already in a file that holds an empty list would then read as edited. So the comparison accepts either
spelling and the record's format does not move.

**The icon's ink is its own small check.** The shared read-back (`diffAnatomy`) states that it can't address the vectors
Figma's importer made, so matching a component by its right name still passed an icon that kept its old color.

**The trap in #5718.** The kept entry must not hold the label. A later run would write it over whatever the person has
typed since, so the label stays only as the name the line gives the item (`named`), never as a value.

**Closed without a change:** #5684's arm landed with #5724 (`pagination height/written` fails under its mutation), and
#5272 with #5661.
