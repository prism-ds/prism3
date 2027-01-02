## (2027-01-01) — A specs sheet's rows go in whole (#7202)

Figma lays a sheet out again for each layer added to it and each size set in it. A specs sheet was put on the page empty and every
layer was made in it, so a section of a hundred rows was laid out again for each cell of the next one.

**What changed.** A row is put together off the sheet and placed in one step. So are a table's title, a stage with its examples, the
frames people write in and the data block. On Button that is 289 layout writes in the sheet where there were 6,539, and 270 for 4,880
on Textarea. The sheets of all 78 components come out the same, layer for layer, with a brand and without one.

**What a person can do meanwhile.** A row used to stand in the sheet while its texts waited for their styles, so the draw kept a list
of what it had put there, to tell a note added to half a row. A sheet now never holds half a row, and that list is gone. An unfinished
sheet left by an earlier build, stopped in the middle of a row, reads as edited, so the next draw keeps it.

**The trap.** Figma puts a new layer on the page that is open. Making a row's texts loose would leave up to fourteen of them
there if the plugin closed at that moment. They go in the row's own frame as they are made, so one layer is left at most, as
before, and the next draw of that component takes it away only while nothing about it has changed: its layers, words, name,
place, size and every look a person can set, a note, a link or an export setting on it included. In doubt it stays. The review
found that an earlier version asked for its layers and words alone, and took a note with it. The row is a layer of the page for
that moment, so the draw treats it as it does the sheet: a shape somebody puts in it stays, whatever happens to the draw, and so
does a text they take out (the review found the first version lost both). And a color's hex is asked of the section, not of the
swatch: a layer outside the sheet can show other modes.

**Not measured.** Only Figma can show the time.
