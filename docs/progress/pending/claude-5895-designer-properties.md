## (2026-12-22) — Update file keeps a component property a designer added (#5895)

**What changed.** An update used to delete every property on a set that its plan doesn't have, a designer's own included,
and Figma drops a property's value on every instance with it. Each set now records the properties Prism3 made
(`made-properties.ts`, plugin data `madeProperties`). An update deletes only those. On a set with no record yet, it also
deletes the ones `COMPONENT_RENAMES` names as removed or renamed. It keeps any other and names it, and it now counts and names the ones it removes, published or not.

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
- **Where there is a record, the ledger isn't asked.** It holds plain names, such as `label` and `value`, that a designer
  can give their own property. The record settles it, so the ledger answers only for a set that has none.
- **A second property under one of Prism3's names refuses a recorded set, by name.** The executor finds a property by
  name, so it can wire the designer's, and it merges a second slot property into Prism3's and deletes it (#5577). A build also
  makes such a slot itself for a moment, so with no record, or with a variant still in progress, the merge goes on and is
  named.
- **A record that names nothing on its set is still a record.** A copy whose properties took new ids has one, and so does a
  set where a designer replaced every property Prism3 made; the two look the same. The next update records the plan's
  properties again, and until then the ledger isn't asked. The cost: on a copy, a property Prism3 has since
  retired stays, named, until someone deletes it.
- **A close during an update** can leave a property Prism3 added out of the record. It is kept and never retired. Writing
  the name down first would fix that, but would claim a designer's own property of that name added in between.
