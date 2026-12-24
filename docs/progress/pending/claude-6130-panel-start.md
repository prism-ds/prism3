## (2026-12-23) — The panel draws without working its component list out first (#6130)

**What changed.** The plugin's panel worked out its component list as it started, by projecting every variant of all 76 sets,
before it could draw. It now reads the list Studio's web build reads, generated from the same definitions, and adds each
component's Queue tile. The read of the file's variables that follows takes each field once and groups the variables by
collection, where each axis filtered the whole list again.

**Why / what a diff cannot show.** The two lists are one: `test-component-catalog.ts` works the old one out and compares every
field, tiles included. For a file holding the Prism3 brand (1,951 variables) the read goes from 49,119 reads to 10,973 and
answers the same, byte for byte. `ui.html` grows by about 29 KB, the list as data, since the definitions stay in the panel for
its other uses.

**For whoever adds a component.** The panel now lists it only once `gen-component-catalog.ts --write` has run. That gate was there
for the web's copy already, and it fails by name.
