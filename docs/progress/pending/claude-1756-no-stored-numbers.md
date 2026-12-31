## (2026-12-31) — No stored motion numbers on a brand (#1756)

Q-MH13 A: curves count as primitives and stay; the stored spring, distance and gesture numbers go. That is the whole of
`motionPersonality.brandOnly` and its `motion.brand.*` leaves, which were outside the token contract and which nothing
read. New input that holds the group, even empty, is refused in the engine as well as at the schema. A saved brand is different:
the first version refused it too, and review found that "remove it" can't be done in Studio, which has no control for
the group. `stored-brand.ts` now drops it on read with one line naming what went, and the web holds the save until the
next edit, as for icon names (#5729). The trap: every shape a build starts refusing needs that repair, and a test that
only builds new input can't see it.

Built ahead of section 4's rows 5 to 9, which each follow a pull request still open when this started.
