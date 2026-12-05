## (2026-12-05) — The Animation styles table names Figma's animations plainly (#4717)

Found by #4694's Mac re-check: on a real host an animation entry's `name` is a localization key (`motion.preset_name.opacity`), not a label. The JOB 130 Mac check (#4943) then saw it on the Animation styles table: 32 Plays cells read "motion.preset_name.opacity · motion.preset_name.scale". Owner decision A on #4717 (2026-12-04): plain names from the styleId, Position, Scale, Rotation, Size, Opacity, Path, Text stagger, and an unknown key falls back to the styleId.

**One cause.** The Plays cell joins the style's `entries`, and `readCatalog` filled them from `e.name`. The cell and the entry names are the same mapping, so one change fixes both. `readCatalog` now passes each name through `animationKindLabel`: the key's snake-case tail becomes the styleId (`text_stagger` → `TextStagger`), the styleId looks up its plain name, and an id not on the list prints as itself. A name that isn't a key prints as read, so a host that someday gives a label shows it unchanged.

**Test.** Section 45 of `test-style-guide.ts` now expects "Opacity · Position" in the Plays cell, typed by hand, and its hand-built catalog passes the names `readCatalog` gives. A new arm, `45 #4717 kind names`, draws one style holding all seven keys, an unknown key (`wobble_spin`) and a name that is no key, and reads the cell against a typed string. Two mutations fail it by name: printing the raw key, and dropping the styleId fallback.

**Existing files.** A table drawn before this held the raw keys, so it reads as changed and Update file lists it as due. Running Update file with Style guides ticked redraws it with the plain names.

**Out of scope.** #4943's header count and play-all items are untouched.
