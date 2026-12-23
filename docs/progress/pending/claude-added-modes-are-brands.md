## (2026-12-22) — Every added mode is a brand (#4472 PR 3, #5642 PR 5)

**What changed.** A custom mode with no brand record resolves as its own brand, with its missing light or dark and its high contrast generated. In Figma it is a mode of `brand`, so nothing gives `core` a second mode. Studio lists it in the brand menu and marks what is generated as derived.

**Why / what a diff cannot show.** The record is added on resolve (`modesAsBrands`), not at load, so a design.md, the CLI, the MCP and a saved file all agree and no migration is owed. The names step aside instead of refusing: `promo` beside `promo-dark`, or a mode called `hc`, compiled before and has to keep compiling.

**Found on the way.** Apply Theme's number pass wrote a one-mode plan's value into every mode of the collection. That rule is for `core` (#1729), but it also ran on `radius`, so the update overwrote the old mode it promises to keep, and lost its corners. It is now `core` alone. `test-write-brand.ts` arm N holds the old mode's values.

**Trap: Clean up before the update.** The plan no longer has the old mode on `color`, so Clean up read it as stale while it was still the file's only copy. `unmovedModesOf` holds it back until `brand` has the brand.

**From review.** `unmovedModesOf` also holds back a dark-started mode in a file with Dark off, on the run log too. Adding a brand a custom mode is already named as is refused; refuse or rename is still the owner's to choose. A recorded brand's high-contrast names are reserved before any name is picked.

**Trap: a fixture.** No input makes the old layout any more. `apps/plugin/plain-modes.ts` writes it, and matches what `main`'s plugin wrote apart from ids. `modeFamilyFaces`, `fillAddedModes` and most of `rename-modes.ts` are now reached only by such files, which is #5642 PR 7's to sort out.
