## (2026-12-21) — Component prose accuracy: unbuilt alternatives, private parts, density, wording (#4530, #4533, #4534, #4535)

**What changed.** Wording only, in 13 component defs and the pages regenerated from them. No prop, token, part or axis moved, so `EXECUTOR_REVISION` and `CONTRACT_VERSION` stay put. The four issues are one concern: shipped component prose that says something other than what is true or house style. The PR body lists every changed string.

**Re-check on current main.** All four still applied except two clauses of #4530. Dialog's "a popover or a menu" is now accurate, since both ship, so it is left as written. List item's "a listbox" is Select, which ships (`lint-component-docs` refuses "not built yet" there), so it names Select instead.

**Left alone.** Code-input-cell's "Used only inside a code input" stays: the cell is public, and the private pages now say what separates them. Field-label's other "KB text-field brief" citation (in its dont and field notes) and Textarea's are the same kind as #4535's but sit outside its three named items.
