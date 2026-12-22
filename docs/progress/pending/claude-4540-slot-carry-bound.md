## (2026-12-22) — A slot carry over the size bound keeps what an interrupted run kept (#4540)

**What changed.** `keepCarry` (`apps/plugin/src/slot-carry.ts`) no longer clears the set's entry when the merged capture is over `CARRY_MAX_BYTES` or the host refuses it. It keeps the instances the entry already held and this run still wants: as this run read them, or as the entry has them when that is still too large or refused. With no such instance it clears, as before. The bound did not move, no message changed, and `EXECUTOR_REVISION` stays put (`lint-executor-revision`: this file is outside what the executor reaches).

**Confirmed first.** The issue was filed unconfirmed. On `main` at `03ea25fa` the shim reproduces it: a run closed part-way through a Checkbox group, one over-bound instance placed, a second run closed, and the third run left the three instances the first run had reached on the default "Option".

**Why every kept instance, not only the ones the fresh read misses.** The second run also reaches members the first did not. The entry held those too, so narrowing to what the fresh read can't find would drop them the moment the second run is closed.

**The tradeoff.** An instance the first run kept, edited since to a size that no longer fits, is kept as the first run read it: older content in place of none. The next run's own read still wins while the instance has its rows. And if the host refuses even the narrowed write, the entry is left whole, which after a partial fill can name an instance already filled; losing the unfilled ones was judged worse.
