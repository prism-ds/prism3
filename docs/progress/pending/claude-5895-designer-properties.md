## (2026-12-22) — Update file keeps a component property a designer added (#5895)

**What changed.** An update used to delete every property on a set that its plan doesn't have, a designer's own included,
and Figma drops a property's value on every instance with it. Each set now records the properties Prism3 made
(`made-properties.ts`, plugin data `madeProperties`). An update deletes only those, or ones `COMPONENT_RENAMES` names as
removed or renamed. It keeps any other and names it, and it now counts and names the ones it removes, published or not.

**What a diff can't show.**

- **The record holds Figma's key, name and id.** So a property a designer deleted and made again, or renamed, is theirs.
  A rename Prism3 makes keeps the id, which is how the record follows it.
- **A set from before the record has none.** Its next update records the properties the plan has and keeps the rest.
  So a property an older Prism3 made and a brand setting has since dropped stays, named, until someone deletes it.
- **Changing a property's type deletes it too**, so the same rule holds: with no proof it's Prism3's, the set is refused
  by name. That refuses no older file: read over all 83 versions of `component-axes.json`, one property has ever changed
  type, Banner's `body` (#5577), and that goes through its slot rename.
- **The build calls a property no layer uses an ORPHAN and reports it.** For a kept property that would make every
  update "1 to check", so `update-apply.ts` takes that miss out. The executor is unchanged.
- **Not covered:** the executor merges a second slot property under a slot's own name (#5577) and deletes the spare. That
  needs the executor slot, and it only reaches a designer's slot property that has exactly that name.
