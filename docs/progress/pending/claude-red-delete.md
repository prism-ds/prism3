## (2026-12-24) — A red brand's Delete no longer looks like its Save (#5976)

**What changed.** Danger is the standard red for every brand that places none itself, and `apartFrom` steps it per mode until it is 15 ΔE from the main button's final color. `RED_HUE_SPAN` is 12. Owner decisions Q-R10.5 B, Q-R10.6 B and Q-BL2.7 A; the last of four fixes from the brand stress test.

**Why / what a diff cannot show.** `dangerPlaced` is the off switch: any danger setting keeps that brand's whole output as it was, down to the ramp a red primary copied, because a brand that set Delete's step picked it on that ramp. Stepping Delete also moves its quiet background, which in dark took the blue focus ring to 2.74:1 on a danger message; the ring now clears that too. Save's outline label and links also get one step lighter in dark on many of these brands, to stay readable on that background, so an outline Delete is measured from the label Save ends on, not the plain pick. Links beside error text stay as they fall (Q-BL2.3 A).

**For whoever re-verifies.** Over 648 reddish brands, Save and Delete were identical in the worst case and are now at least 12 apart in light and dark. High contrast improves but can't reach 15: both colors must clear 7:1.
