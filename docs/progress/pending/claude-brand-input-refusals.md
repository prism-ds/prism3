## (2026-12-22) — A brand input the engine can't use is refused by name (#4031, #4032, #4095, #4538, #4542, #4543, #4699, #5537)

**What changed.** Six inputs that built something other than what the file said, or failed with internal text, are now refused in a sentence that names the field. A seventh fix stops Add a brand from naming `typography.weights` as dropped when only the order differs, and an eighth adds the missing test for an anchor on an interactive column written as an object (the code was already right).

**What a diff cannot show.**
- **#4095 was wider than filed.** The validator skipped `allOf`, and also `not`, `minLength` and `exclusiveMinimum`, all used in `theme-schema.json`. It reads all four now, and throws on any keyword it doesn't know, as it already did for an unknown `type`.
- **#4542 refuses only a name no breakpoint can have.** `zz` is refused. `2xl` on a brand with two breakpoints still builds, with a line in the decisions log, so a saved brand that once had more breakpoints still opens.
- **#4543: a blank name did build.** `''` was read as Inter, `[]` put `system-ui` first, and `['Inter', '']` shipped the blank in the stack.
- **#4032 is checked in `standardToBrandInput`, not the parser.** The parser also runs on engine-native files, to tell the two dialects apart.
- **#4031 now fails where it dropped.** `--- note ---` is a line the YAML reader can't place, so it is refused by line number. So is an indented `---`, which `main` refused too; the engine-native reader still ends the settings there, filed as its own issue.
- **#4538: a saved brand is raised, a hand-written one is refused (owner decision A, 2026-12-22).** Studio's own field saved a minimum viewport of 0, so a brand holding one opens at 1 with a note, as #4206's older shapes do. An imported design.md could also bring a negative one, which gets the same. Type looks the same: a 36px to 48px heading draws at 39.5px on a 375px phone with a 0 or a 1; the 375 default would draw it at 36px. The plugin's main thread reads the file's brand without the panel, so `restoreInput` raises it there too, while the panel's boot read and `holdsInput` keep seeing the 0: one says so, the other still offers the write that saves the 1. A minimum with a maximum of 0 or below has no fix and stays refused.

No committed output moves. All new wording is DRAFT for the owner.
