## (2026-12-28) — A new right-to-left set lands left of its component (#6802)

The right-to-left block was put under everything on its page, so one tall spec sheet sent `rtl/text-field` about 8,000px down. `seatRtl` (`rtl-block.ts`) now places a run's new sets once the run has drawn everything else: left of the page's left-to-right sets, level with their component, 160 clear of every node, with room for the header. {{ENGINE_VERSION}}.

Why left, and not the nearest spot on any side. The first version took the nearest spot, often right of the component, and review showed a later build drawing the usage sheet over it: that column is the usage sheet's and the specs sheet's, and #6811 puts wider sheets in a row under each set, running right. The left of the sets is the one side none of them reaches.

A set that was in the file before the run doesn't move in a build. The build no longer calls `settleRtl`; an update still does, as before. `blockersAt` (`doc-panel.ts`) now counts a right-to-left set that starts above the set's bottom, so a sheet isn't drawn over one somebody put beside the component. It still leaves out one that starts below, which the update moves.

Traps for whoever changes the spot-picking:

- **The header over a block sits 80 above it, closer than the 160 kept between sets.** Testing its strip against the block's own sets finds no spot.
- **The header is as wide as its variant,** so it, not the set, decides how far left a new block starts.
- **`seatLoose` is now empty** but `main.ts` still calls it. #6798 was open on `main.ts`, so the call and the export can go in a later change.
- A right-to-left set built before its component sits where the build put it. The left-to-right set added later clears the block's full width, its header included.
