## (2026-12-21) — Decided notes leave `contested`, and four wording fixes in component defs (#4390, #4420, #4552, #4687)

**What changed.** The focus-edge, name-wrap and off-fill decisions, and five more like them, moved from `notes.contested` to `notes.evolution`. `validateComponentDef` now refuses a contested entry with an owner-decision marker anywhere in it, unless the entry says it is held for the owner. Popover's two focus rules moved to `docs.implementation`, as Dialog's is. Pagination and Code input now end their summary with the items-size sentence. Button and Button.Neutral say in `avoidWhen` that an action beside a destructive one is neutral.

**What a diff cannot show.** The marker check needs its exemption: Banner's held entry cites an earlier decision (Q-N3 B) and is still open, and Tag's hit target is "open by owner decision C". The switch entry #4390 names was replaced by #5472's, which is also decided, so that one moved. Several notes record a decision with no marker ("owner, 2026-09-28"), and the check does not see them.

**The items-size scan** now reads the anatomy instead of an `items` slot prop, in the gate and in the summary cap. That finds ten hosts where the prop found eight. Code input is the second new one; the issue named only Pagination. The gate keeps its own copy of the rule, so a change to the cap's helper cannot narrow what the gate checks.
