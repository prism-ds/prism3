## (2026-12-27) — Style guide sheets: two notes under the header, no side column (#3928)

**What changed.** Each sheet has "How to choose" and "Watch for" under its header, and is 1720 wide instead of 2200 (owner
decision Q-VB3 B). "How to read these" is one card, first on Semantic tokens. A file with the earlier sheets moves over on its
next Update file.

**Why / what a diff cannot show.** A layer in an instance takes no width of its own, and a file keeps the parts it has. So the
header part a file already has is not made again: its layers are told, in the component, to fill the width they are put at.

**Only a section can be due,** so a sheet laid out the way before borrows its first unchanged one, and the run that draws it lays
out the whole page. The sheet is marked last, after the row is placed. Marked with its own layout, a run Figma refused between
that and the row left the sheets apart, the card out of its place, and nothing due.

**The words were checked against three brands' emission,** and some from the options page changed. "A shadow can't show on a
black page" is said of a dark page, since high contrast has a light mode too. Black and white alpha don't run from light to dark.
Sentences about roles, shadows, text style families or patterns are left out where the file has none.

**Below a row of sheets, things move once.** A run of chosen tables moved what sits under the sheets by each sheet's growth in
turn, which was small while one grew at a time. Here they all grow together, so it is the growth of the tallest.

**What to know when this meets #6694** (Docs as one page): it changes which sheets are picked, and names them as they are named
here. This adds no sheet and renames none. The card isn't a sheet and isn't listed.

**A change to a side text is told by what Prism3 writes, not by a list of edits.** The first version counted four fields, so
larger words, another font, a stroke or a new layer name went with the column and nothing said so. Now everything Figma lists on
the text counts but the words and the sizes, and the column's own look, name and order count too. Figma lists a run of set-apart
words as `styledTextSegments`, and may list it for words Prism3 wrote, so that one counts only where the text has more than one run.
The notes and the card follow the same rule when a page's last sheet goes.

**Figma hugs and fills in auto layout alone.** A person can turn it off on a column, a sheet or its body, and each of those lines
refused the whole run. On a sheet it refused every run after too.
