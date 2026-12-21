## (2026-12-21) — Component property names and order: `entered text`, `↳ required text`, `↳ count`, `↳ body content` (#5577)

**What changed.** The owner's 2026-12-21 decisions on the properties audit, built as renames an update makes in place.
Field label `↳ required marker` → `↳ required text`; `value` → `entered text` on the five fields a person types into;
Textarea `↳ count`; Slider `↳ value text` and `↳ range text`; Pagination.Item `↳ previous label` and `↳ next label`;
Banner's slot `richBody` → `↳ body content` (its layer `body content`), with `rich body` its last switch. `EXECUTOR_REVISION` 89 → 90, reach
`banner`: `planSetProperties` now lists a switch that shows a slot last, the executor runs that function, and it renames
a slot's property where the plan's name is not the layer's.

**Why / what a diff cannot show.**

- **Banner's `body` names two things.** Before #3225 it was the slot; since then it is a switch. With the slot's own
  name moved on, the ledger chain `body` → `richBody` → `↳ body content` also matched today's `body`
  switch, and the dry run would have renamed the switch to `↳ body content`. The dry run now renames a property only
  where the type matches too. The switch arm in `test-update-apply.ts` fails without that check, read in the order Figma lists properties (slots last); the shim lists slots first, which hides it.
- **Part renames are one map, not a chain.** So the #3225 entry points at `body content` directly, beside a new entry
  from `richBody`.
- **Slider's two readouts were `↳ …` under #5476 and plain under #5441.** The #5441 entries are gone: kept beside the new
  ones they are a cycle, and a file from #5476 already holds today's names.
- **Figma names a slot's property for its layer**, and the owner wants the arrow on the row only. So a slot a switch
  shows carries its own property name in the plan (`slotProp`), and both executors rename the property after the
  combine. A member whose slot is made later gets a second property under the layer's name, which is merged into it.
- **`lint-property-order.ts`** types the variant-shown texts from the decision (`VARIANT_SHOWN`) and holds the slot's
  switch last. A text a variant shows that the owner has not named stays a plain root.
- An existing set keeps its order: Figma has no reorder call. The PR lists the drags.
