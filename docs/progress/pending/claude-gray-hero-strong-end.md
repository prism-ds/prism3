## (2026-12-23) — A black, white or gray brand gets a main button that stands out (#5976)

**What changed.** Where the hero's chroma is 0.015 or less, `modes.ts` anchors the action color at step 900 in light and 050 in dark, or on the hero where it is further out, and the focus ring draws from the info palette. Owner decisions Q-R10.4 B, Q-BL2.4 A, Q-BL2.5 A and Q-BL2.7 A; the second of four fixes from the brand stress test.

**Why / what a diff cannot show.** The line is 0.015 and not `ACHROMATIC_C` (0.0001), which asks whether a color has a hue to measure: a near-black with a trace of blue is gray to the eye and used to get a mid-gray button in dark. At 0.03 slate and stone brands would lose their tint. The steps are one past the strong gray button's 800 and 150, so a brand with both still shows two buttons.

**For whoever re-verifies.** The rule is off for any brand that names its action palette, even `primary` or another gray: the owner's condition is that a setting wins exactly as before. An added brand's gray hero counts too, through its mode's palette swap. This PR also closes the review notes on #6202 and #6021: the hover and pressed check now reads the inverse band's labels, and holds `darkFillStates`' last line.
