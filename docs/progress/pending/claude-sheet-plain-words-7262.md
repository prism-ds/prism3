## (2027-01-02) — A specs sheet says what is set inside a component in plain words, and lists no size a hidden text only happens to have (#7262)

Drawn from a library copy, Dialog's sheet said "Sets inside it: icon: boundVariables, name", and listed its description, which is off
by default, at 52 × 112.

**What is set inside** was Figma's own list of changed fields, printed as it came. Each field a person can change on a layer now has a
word, a layer's name is left out, and a field Figma adds later reads "something else" until it has one: a test lays the words beside
Figma's typings. Figma gives every binding as `boundVariables`, so the reader names the field that is bound, and only where the
component's own layer has another variable. That also ends two older faults: a width set inside went unsaid where the layer's color had
a variable, and a color the component itself binds was listed as set here.

**A hidden text's size.** Figma lays out nothing that doesn't show, and says FIXED of every side of a hidden text. So the older fields
have to agree: a text stretched to its row, or as wide as its words, has no size of its own. One somebody set keeps it. The first
version left out every hidden text's raw size. The review found that it lost real ones, and that a cell then said "None".

**Each sheet is due once more** (`SPEC_FORMAT` 6). Update file goes by what a sheet was drawn from, which a new wording doesn't change, so
earlier sheets would have kept the old words. The same goes for the merged tables and "Other variants" (#7212, #7222).

**The trap.** The test model shows neither fault. It lists no overridden fields inside a copy, and our hidden layers' sizes are all
variables. So the tests type the layers as Figma gives them. The 78 components we build have the same plan as before.
