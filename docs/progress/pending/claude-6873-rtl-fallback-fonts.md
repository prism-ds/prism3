## (2026-12-29) — The first right-to-left set builds: the fonts Figma stands in are loaded when it names them (#6873)

**What changed.** The first right-to-left set of a run failed on `unloaded font "Noto Sans Symbols2 Regular"` and `"Noto Sans SemiBold"`. An Arabic font has no Latin letters and no asterisk, so Figma draws "Label" and "*" in fonts of its own choosing, and refuses to put a layer in the Arabic mode until those are loaded. `stand-in-faces.ts` reads the refusal, loads each face it names and makes the write again, while it names new ones. The set's mode, a box measured in Arabic, a variant joining a set already in Arabic, the component sheet's right-to-left copy and the style guide's Arabic sample all go through it, and so does the paste (`__faced`).

**Why the refusal and not a list.** No call says which faces Figma will pick, and they follow the characters, the weight and the font, so a typed list would hold until the next word or brand. A quoted name doesn't say where the family ends, so each split of it is tried and only a real one loads.

**A face that can't be loaded** when a set goes into Arabic is one miss, and the set is built without the mode: a mode is a property, and #982 says a refused property never stops a set. A variant that can't join a set already in Arabic still stops it, as any refused structure does.

**A failed set still leaves its marked frame, by decision.** The report asked for that litter to go, and two tries at removing it were reviewed and dropped. The first removed what the run had made; the second removed what still read as Prism3 made it. Between them they would have deleted a layer in a nested instance's slot, a new variant edited during an update, a layer added while its variant was still being built, a variant's new name or description, and second words on a nested label. Prism3 can't read back everything a person can change, so it can't prove a node is untouched, and #913's rule stands: delete nothing, and mark it. What is new is that an update which stops says what it left and names the frame; before, only a build did. That line gives no advice on undo, because one undo of an Update file run takes back its other sets too (#6722).

**A variant joining a set already in Arabic** goes into the script and back first, which loads the fonts. So nothing waits between the look for a variant somebody else added (#5894) and the join.

**The title.** A run whose To add tried every set says how many weren't added, and which steps didn't run after it, where it read "Stopped at To add". A run that a person stopped with sets left still says so. The Queue's line on the last update says the same, and the sets the update step finished are still counted. The words are DRAFT.

**Trap.** The stand-in host names both faces in one refusal. Whether Figma names them together or one at a time isn't recorded, and the loop handles either. That Figma refuses a variant joining an Arabic set the same way is modeled, not measured.
