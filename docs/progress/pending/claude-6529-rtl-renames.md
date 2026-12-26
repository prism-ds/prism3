## (2026-12-26) — A rename in a component reaches its right-to-left set (#6529)

**What changed.** A renamed part, property, variant or component is carried over in `rtl/<component>` as it is in the
left-to-right set, in Update file and in the slot and text carries.

**One place, not eight.** The issue proposed looking the ledger up by the component at each caller. Every caller goes through
the ledger's own functions, so those now do it (`sourceIdOf`, which moved into `component-renames.ts` and is re-exported where
it was). An id they give back keeps the set's prefix: `formerDefIds('rtl/tab-item')` is `['rtl/tab']`. Five lookups that read
the ledger directly were changed with them: two in `dryRunSet`, one in `readSingleView`, two in `made-properties.ts`.

**Two more the issue didn't name.** `isRtlName` asks whether the name's component exists, so a set under an old name stopped
being a right-to-left one: it left the block under the header. And `readPresent` listed it under the old name, so the panel
would have offered to add the new one beside it. Both follow the rename now.

**The old entries apply to right-to-left sets too.** Every entry in the ledger is older than the first such set, so none can
match one. That is what a left-to-right set built today gets, so no cut-off was added.

**How it is tested.** `test-rtl-renames.ts` builds a file under old names from a ledger of its own and runs the same edits and
checks in both directions; `test-rtl-main.ts` L does a renamed component through the real `main.ts`, with an entry added to the
engine's ledger for that section only.

**Found on the way, not fixed here.** A variant's own edit on a renamed layer, or on anything inside it, is written over by
Keep in both directions (#6652). A brand that lists a component by its old name is refused whole (#6653).
