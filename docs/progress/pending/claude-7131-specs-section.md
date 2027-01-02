## (2027-01-01) — Docs' Specs section has two parts, and Draw specs now asks first (#7131)

**What changed.** The owner's pick from round three, section A, as a first version. Specs shows "Prism3's components" and "A component you select in Figma", both always in view. The first part's choice is whole sentences, with Edit list. The second has a block of one size that names what is selected, or says why it can't be drawn. Draw specs now opens a small dialog that says where the sheet lands and what follows, then shows the progress and the result. The strip at the top of Docs is gone, and so is Options on Specs: its one switch is a line. A file that only uses the library shows the second part alone. All new words are DRAFT. Style guides, Usage, Cover and the manifest are as they were; #7192 takes the whole page.

**None would have changed in silence, by a route nobody had listed.** A file with no saved choice reads the sheets it holds as its Chosen list (`legacySpecs`, for records from before the choice). So one sheet drawn on None, in a file that never saved a choice, came back as Chosen at the next read. The press now reads the file's own sheets first, if nothing has, and writes the choice down before it draws.

**A dialog's promise can be out of date by the time it is kept.** The dialog opened on Only some says that the component joins the list, and somebody may choose None before the press or while the sheet draws. So the press says which of two things was promised (`keep`, the tick, or `list`), and only the tick may move None.

**What the panel can tell** is read in two steps. The selected layer, its parents and its stamps come first, with no page loaded. Whether the component was edited by hand since its sheet needs every variant, so it follows, in slices, and ends when the selection moves. The sheet keeps a short mark of the component to compare with. Bound numbers are left out of the mark, since a theme moves them and nobody's hand did.

**The dialog can be closed while it draws,** since Button's sheet took about 30 minutes in real Figma (#7202). What was asked for is kept outside the page, so the block still says what is being drawn after a visit to Theme. The result waits there until somebody has seen it, with Show on canvas. The plugin says when the sheet is in view (`layers-shown`), and only then does the result go.

**One size, without a number.** The block's line has every sentence it can say behind it, unseen, in the same cell, made by asking the same function (`everyLine`). A new sentence is counted by itself.

**A duplicate of a set** is only explained. Figma can give a copy's variants new ids, and Prism3 reads a record that names an unknown id as its own, so the record doesn't say which of the two sets is the original.
