## (2026-12-31) — A part whose old record can never match is compared with what Prism3 builds (#6968)

**The log line gave it away.** Every Checkbox row and Radio row read as edited at `content/controlCell/control`, "no recorded field differs", compared by `nodes`. A nested part is compared by its whole hash only where its record
has no hash of what was set on it (`own`, `inst`), and the whole hash holds every field, so it can't differ while no field does. Unless the two were taken at different times. Between #5290 (12-11) and
#5389 (12-15), an update that kept a part wrote the old whole hash on and a new field digest beside it. The hash came from before #3474 (11-06), and moved with the component ever since.

**What changed.** For a nested part whose record holds only the whole hash, the check asks the part itself (`plansOwn` in `update-plan.ts`): is it the variant the plan names, with the plan's values, link, exposure and place in the row, and is every
other field and layer as its component has it (`likeMain`), its size included? Then an update would write nothing else, so there is nothing of anybody's to lose. Any doubt leaves it named.

**What review found.** The first version compared the part with its component alone. Where the plan wants something else on it (a color, words or a component inside it, a binding or a sizing of its own), a part somebody put back to the
component's own look passed, and the update wrote over it. Nor did it ask whether the part's properties are exposed, which both rows plan. Now a plan that says anything the questions don't cover (`ASKED`), or binds what Prism3's component
doesn't, is a no. Those parts stay named, touched or not, as before.

**Why not clear every such record.** That update kept the part because it read as edited then. Whether somebody had edited it is in nothing the record holds, and a real edit leaves the very same record.

**Not found: Search field's 12 large variants.** The set's line only counts them, and the log said nothing about a turned-off size. It now names the layer and the fields, so the next run says why.

**The trap for whoever re-verifies.** `Unlike.look` leaves out a part's size and place, on purpose (#6900), so it can't be the whole question here. And the stand-in's `swapComponent` leaves some of the old variant's fields on the part,
which hides a missing variant check: `other variant` is built with the other control instead.
