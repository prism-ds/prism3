## (2026-12-23) — The four slowest plugin suites stop waiting on timers and repeating set-up (#6153)

**The cause was mostly in the tests.** `test-style-guide.ts`, `test-update-apply.ts`, `test-write-components.ts` and `test-canvas-furniture.ts` took 89% of the shim time. A profile of each (numbers on #6153) found:

- **Real timers.** The component writer yields through `setTimeout(0)` every 4 members, and Node holds each for about 1.5 ms: 14,000 to 34,000 of them a suite. `apps/plugin/fast-yield.ts` answers a zero-delay timer with `setImmediate`, still a macrotask, in the three suites that drive the writer whole. A wait with a length is untouched, and the arm that proves the writer's default yield runs on Node's own timers (`onRealTimers`).
- **67.5 s in one arm.** `#5789 slot named/link missing` sat through the whole retry back-off in real time. It now passes its own `yieldTo`; the schedule is still held by `#1664` on a virtual clock.
- **A brand theme per component.** The `#1812` arm resolves each lever with `materializerFor`, one theme per brand. The side it compares against still goes through `materializeForBrand`, so the arm also holds that the two agree.
- **The same projection again and again.** `projectOnce` keeps a def's plans in the write-components arms, deep-frozen: arms share an input and no state, because a write to it throws.
- **A `get` trap on every stand-in node** in the style guide suite, there only to refuse reads of a removed node. `remove()` now installs it on that node's own handler.

**No assertion changed.** The labels each suite prints are the same before and after, and three plugin faults per suite fail the same arms in both.

**What is left is shipped code.** Over half of the style guide suite is the table fingerprint, which reads the whole table for every cell (#6119), and another tenth is planning the tables (#6126). Those are their own PRs.

**Tried and dropped:** a larger young heap for Node gained 0 to 5 s a suite.

Nothing shipped moves: every file is a test or its stand-in.
