## (2026-12-26) — An Underline tag is as tall in Figma as in code (#5906)

**What changed.** The projector keeps the Underline tag's line out of the layout at every member, so no border takes
space and no reserve padding is written. `test.ts` reads the whole set for it, and `lint-hit-target.ts` now counts a
border in layout in the height it measures. **Why / what a diff cannot show.** #4599 lays every border out as CSS's
`border-box` does, but code draws this line as an inset shadow. The exception is read off what `applyTagStyle` alone
gives the tag's frame (side weights), so the pill, which shares the part and needs its border in layout for its width,
keeps it. `EDGE_ADDS_NO_SIZE` could not carry it: it names a def and part, and would have moved the pill. The executor
already writes the plan's `strokeInLayout`, so no executor revision is owed. **The trap.** Dropping the reserve from
the plan was not enough: an update in place clears a member frame's padding only where the plan writes it, so a Tag
already in a file would have kept its 1px on 27 of 45 members. The plan states `paddingBottom: 0` instead, and
`component-specs.ts` leaves a 0 out of its rows. Checked on the shim, not measured in a Figma file. The writer gap itself is #6643.
