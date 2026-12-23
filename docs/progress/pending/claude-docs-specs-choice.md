## (2026-12-22) — Docs keeps None, All or Chosen components for specs and usage panels (#5410, #5411, #5412, #5416, #5417, #4876)

**What changed.** Docs › Specs and Docs › Usage panels each have one choice for the file: None, All components or Chosen components. Update file draws the kept specs that are missing or behind, in a Specs row and a last step of its own, and None lets Clean up remove the drawn ones nobody has changed. An agent sets the choice with the new `docs-select`, and `update-file` lists and draws the same specs as the panel (`groups.specs`).

**One set of rules.** `output-choice.ts` answers what is kept for the panel, the main thread and an agent. The chosen list is remembered under None and All, so going back finds it. The exception: picking a component while the file is on None starts a new list.

**An older file.** A Docs record from before the choice has no `specs`. The specs the file already holds then stand as its Chosen list, and a file with none reads as None. The answer is saved by the next in-place update or specs draw, never on open, so a spec deleted after that is drawn again. A record with usage panels added reads as All components for them, which is what it did.

**A spec without a usage panel (#5412)** takes the panel's place. It is drawn from `_Doc-block`, so a file without that template gets it, and the sets it is made from, before the first spec. No usage panel is added. A usage panel drawn later lands on that spot and the spec moves beside it, by the rule that already moved a spec with its set.

**Refusals (#5416).** `draw-specs` for a component the choice leaves out, or for any with None, is refused, says why, and gives the `docs-select` call that adds it. The panel's Draw specs button is off for the same reason and says so.

**Trap.** Nothing used to take usage panels off once added, because Docs saves its whole record on any change and could carry a stale "not added" (#4809). A save that names the choice (`usage`) is a person's, so it alone decides `panels`. A save without it still never lowers the added state.

**A save names a choice only when it is what changed.** Two panels can be open on one file, and Docs sends its whole record, so an old copy could have put a choice back. Every other save leaves both choices out and the file keeps its own.

**Trap for tests.** The shim's file search answers with stand-ins for sets, which have no parent, so a spec found no place to go. Its new `liveSets` option answers with the sets on the pages, and `test-docs-choices.ts` runs strict with it.

**With the cover's add (#5414, #5415).** Update file runs usage panels, style guides, specs, then the cover, and an agent's `update-file` draws the same four. Every main-thread save that isn't about the cover sends no answer for it (`docsBase`), and saving the cover's answer says nothing of the two choices, so neither can undo the other. `test-docs-choices.ts` runs all four in one Update, by a person and by an agent, on a new file and an older one.
