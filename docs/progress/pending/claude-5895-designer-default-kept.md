## (2026-12-23) — Update file leaves a designer's default alone when it has one of Prism3's names (#5895 follow-up)

**What changed.** A designer deletes one of Prism3's properties and adds their own under the same name and type. An update
kept the property and set its default back to Prism3's, with no line saying so. Where the set's record says which
properties are Prism3's, the default now stays, and the check and the result name the property as kept.

**What a diff can't show.**

- **Only a set whose record names something on it.** With an empty record, someone's own can't be told from a copy's,
  whose properties took new ids, so the default is still set back there. With no record at all the plan's names count as
  Prism3's, as before. #5929 covers saying so.
- **The property is named whether or not its default differs.** A swap's default is a node id, which the check can't
  compare with the plan. The build uses the property either way, so naming it is true for all three types.
- **The apply reads the check's answer** (`keptProperties`), not the record again. Read by key, the record doesn't hold a
  property the ledger has just renamed, so Prism3's own swap would have kept an old default.
- **The build reports a kept text default as DRIFTED** (review of #5975), since it isn't the plan's. That made every such
  update "1 to check", so `update-apply.ts` takes that miss out, as it does a kept property's ORPHAN. The first tests
  read the result's lines and never its headline.
