## (2027-01-02) — A specs sheet says what is set inside a component in plain words, and lists no size for a hidden text (#7262)

Drawn from a library copy, Dialog's sheet said "Sets inside it: icon: boundVariables, name", and listed its description, which is off
by default, at 52 × 112.

**What is set inside** was Figma's own list of changed fields, printed as it came. The sheet now says "color variable", "words" or
"gap", and leaves out a layer's name and other fields a reader can't use. Figma gives every binding as `boundVariables`, so the reader
now names the field that is bound, and only where the component's own layer has another variable. "What differs" uses the same words.

**A hidden text's size** is the one it last had, since Figma lays out nothing that doesn't show. It's listed only where the same text
shows at that size in another variant, or where it is held to a variable. A hidden frame or icon set to a size keeps it: nothing says
that isn't a real one. The sheet's own list of what it leaves out has a line for this.

**The trap.** The test model never showed either. It lists no overridden fields inside a copy, and our hidden layers' sizes are all
variables, so the tests type the layers as Figma gave them. The 78 components we build have the same plan as before, but for that line.
