## (2026-12-29) — An added brand color can be typed (#6787)

**What changed.** A row under Additional brand colors on Brand draws the swatch, the name and a hex field, through the same
`colorField` Primary uses. A value that isn't a hex is put back, as on Primary.

**What a diff cannot show.** The added color rows were the only place a palette's own color was set by swatch alone; the
pinned grays, the pins, the status colors and Start already take a hex. The row used to show its hex as a readout that the
narrow panel hid. Half a row each would cut off a name like `brand-b-primary` at 380, so the hex takes only its own width.
A raw `9ch` width was tried and the chrome CSS build refuses raw lengths, and a failed build leaves the old `dist` behind:
check the build's exit before believing a picture.
