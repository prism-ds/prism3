## (2026-12-23) — Updates no longer lists a Cover it has just bound (#6185)

**What changed.** With a Cover in the file, Updates said "Cover: to bind its colors and fonts to the theme" on every check. Figma lists a text layer's bound field (`boundVariables.fontFamily`) as an array of aliases, one per run (`VariableAlias[]` in its typings). `boundId` in `cover-frame.ts` read a single alias, so a bound font always read as unbound: the check was due, and the write bound it again. It now reads the array. The colors were never wrong: a paint holds one alias.

**The trap: covers already in files.** A cover's fingerprint reads each font through the same function, so every cover drawn in Figma so far recorded its fonts by face, not by variable. Correcting the reading alone would have turned each of them into "Cover (edited)", which Update never refreshes again. `isEdited` therefore accepts either reading, and the next refresh records the new one. The new reading also closes a second effect of the bug: a theme that moved the display face read as a hand edit.

**The check and the write agree on a font that isn't installed.** The write keeps the placeholder font when the brand's won't load, but the check still called it due, forever. The check now asks whether the face loads.

**The stand-ins.** The cover test's host and `component-shim.ts` listed a single alias, which is why nothing showed. Both now list an array for a text layer's text fields.

**Not a bug.** The issue asks whether "About this library" goes out of date when only a set is added or only the Cover changes. It shows the engine, the token contract, the date and the latest release's changes, and never lists or counts the file's components, so it doesn't.
