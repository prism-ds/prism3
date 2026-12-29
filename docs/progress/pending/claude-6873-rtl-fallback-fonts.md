## (2026-12-29) — The first right-to-left set builds: the fonts Figma stands in are loaded when it names them (#6873)

**What changed.** The first right-to-left set of a run failed on `unloaded font "Noto Sans Symbols2 Regular"` and `"Noto Sans SemiBold"`. An Arabic font has no Latin letters and no asterisk, so Figma draws "Label" and "*" in fonts of its own choosing, and refuses to put a layer in the Arabic mode until those are loaded. `stand-in-faces.ts` reads the refusal, loads each face it names and makes the write again, while it names new ones. The set's mode, a box measured in Arabic, a variant joining a set already in Arabic, the component sheet's right-to-left copy and the style guide's Arabic sample all go through it, and so does the paste (`__faced`).

**Why the refusal and not a list.** No call says which faces Figma will pick, and they follow the characters, the weight and the font, so a typed list would hold until the next word or brand. A quoted name doesn't say where the family ends, so each split of it is tried and only a real one loads.

**A face that can't be loaded** is one miss, and the set is built without the mode: a mode is a property, and #982 says a refused property never stops a set.

**A failed set takes back what it made.** This changes #913, which marked everything in a frame because one undo removed a failed build. An Update file run is now one undo step over many sets (#6722), so that undo takes the good sets too, and the frame stayed after the next set built the same part. A node is removed only when this run made it and everything in it (`WriteTrail.made`). One that holds a layer an update moved in, or somebody's own, is kept whole and marked as before, and so is one Figma won't remove. The cost: the half-built nodes and the build report on them are gone, and the reason is in the verdict and History.

**The title.** A run whose To add tried every set says how many weren't added, and which steps didn't run after it, where it read "Stopped at To add". A run that a person stopped with sets left still says so. The words are DRAFT.

**Trap.** The stand-in host names both faces in one refusal. Whether Figma names them together or one at a time isn't recorded, and the loop handles either. That Figma refuses a variant joining an Arabic set the same way is modeled, not measured.
