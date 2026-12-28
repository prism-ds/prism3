## (2026-12-28) — A new right-to-left set lands next to its component (#6802)

The right-to-left block was put under everything on its page, so one tall spec sheet sent `rtl/text-field` about 8,000px down. `seatRtl` (`rtl-block.ts`) now places a run's new sets once the run has drawn everything else: at the nearest spot beside the component, 160 clear of every node, never higher than the component, with room for the header. {{ENGINE_VERSION}}.

A set that was in the file before the run doesn't move in a build. The build no longer calls `settleRtl`; an update still does, as before, when a set or a usage panel grows over the block.

Traps for whoever changes the spot-picking:

- **Measure distance from the set, not from the set with its header.** The header is as wide as its variant, so a box around both reads a far spot as touching the component.
- **The header over a block sits 80 above it, closer than the 160 kept between sets.** Testing its strip against the block's own sets finds no spot.
- **`seatLoose` is now empty** but `main.ts` still calls it. #6798 was open on `main.ts`, so the call and the export can go in a later change.
- A right-to-left set built before its component sits where the build put it. The left-to-right set added later clears the block's full width, its header included.
