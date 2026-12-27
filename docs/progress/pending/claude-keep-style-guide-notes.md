## (2026-12-25) — A redrawn style guide keeps the notes and links people put on its rows (#6524)

**What changed.** A run draws every row of a sheet again, and a note or link on an old row went with it, unsaid. Each is now written onto the new version of the same row before the old one goes. One that can't be is named in the run's result.

**What a diff cannot show.**
- **Copied, not moved.** Nothing is written to the old rows, so every way a run can end early is safe without any code to undo it. The price is that a run refused halfway through the swap leaves two copies, so a note already there is never written again.
- **A row can change section.** On the Modes sheet, a role that starts to differ between brands goes from one section to the other. The sections are drawn one at a time, so a run stopped between the two would have lost the note. The section a row goes to is drawn first.
- **Two sections can swap rows,** and then neither can be drawn first. The old block a note is on stays until its note is written. The next run already copes with an old block left beside new ones, because a refused swap leaves the same thing.
- **A record by layer id goes stale on a copy.** A duplicated row or sheet has new ids, so a layer the record doesn't know goes by its name, and a palette's step by the word under it.
- **Reads, not writes, were the cost.** Asking every layer for its notes and links took a row from 163 reads to 303, against a ceiling of 175. Figma lists a layer's own links in `overrides`, asked once a row, and only notes are read layer by layer: 168. The print's walk is one search now, which paid for it.
- **Annotations aren't in Figma's typed list of overridden fields.** Links and prototype links are. That is why only notes are read off each layer.
- **The release build refuses the text `node:` anywhere in `main.js`,** so an object field can't be called `node`. Only `build:release` shows it.

**Not checked in Figma.** Writing a note back onto a layer inside an instance, a link on a text a component property fills, and reading Dev Mode links from the design editor. Figma's docs say nothing on any of them.
