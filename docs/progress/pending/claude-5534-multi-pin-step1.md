## (2026-12-18) — The engine ramp takes extra pins, snapped by L* and refused when they cannot be placed (#5534)

**What changed.** Step 1 of the #5534 build plan. `RampOpts.pins` takes up to three extra colors beside the base anchor. `placePins` snaps each to the step nearest its CIE L* (the Univers targets, `snapStep`) and refuses the list with a code and a DRAFT message per reason: `cap`, `hue` (off-family ΔE00 above 10), `same-step` (two pins, or a pin and the base, on one step), `order`, `role-500`, `no-step`, `gamut`. An accepted pin is pinned exactly at its step and becomes a knot in the lightness curve; one on 500 replaces the role knot, and one on 025 or 950 replaces the endpoint knot. The base anchor keeps `autoPlaceStep` (owner decision 3a). `color.ts` exports `lstar`. No input field reaches the pin list yet (the input is step 2), so every committed artifact is unchanged.

**Order breaks come from the knot clamp itself.** `clampKnots` now returns each knot it lowered and the knot that bound it. `placePins` builds the knots the ramp would use and refuses a pin the clamp would lower, so the validator and the builder cannot disagree about order. An order break between the base and the role or endpoint knots alone is still today's M-02 throw. When the binding knot is not a pin (the 500 role knot or an endpoint), the message names that step instead of a color; that wording is new and DRAFT.

**A pin refused on its own is left out of the checks between pins**, so each case produces one refusal (the spike's validator could report `hue` and `same-step` for one pin).

**The tests' expected values are literals:** the ramps main built before pins (captured at 431fc60e for the spike's three bases and two unanchored ramps) and the messages from the spike report. Mutations: dropping the 500 check fails `#5534 refusal role-500`; making the knot clamp a no-op fails `#5534 refusal order`.

**Not covered here.** A pin can still lower the 500 role knot (a 450 pin darker in OKLCH L than the pivot); with the hue limit no measured set does this, and nothing refuses it yet.
