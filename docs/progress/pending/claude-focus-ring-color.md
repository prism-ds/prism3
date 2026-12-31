## (2026-12-31) — The focus ring's color can be picked per mode (#1966)

**What changed.** The Focus rows on Surfaces & fills pick a palette step, page and inverse. The engine refuses a pick under 3:1.

**What a diff cannot show.** The engine already took an override on both rings, `inverse.border.focus` included, and only warned under 3:1, so there is no new input. "Its background" is every surface a component draws the ring on. The page alone is too weak: on one example brand `primary.450` passes on the page and is 2.68:1 on Menu's highlight. The automatic ring itself is under 3:1 on a tier the brand sets to a mid gray, so there a pick is held to Automatic's own ratio. Holding it to 3:1 would leave such a brand nothing to pick; leaving the tier out, as the first build did, took a pick at 1.98:1 where Automatic gives 2.93:1.

**Why the check runs last.** A selected nav item's tint is put after every mode resolves, so a check at the end of `resolveMode` would not see it. `ModeResult.autoRing` carries the automatic ring there, and exists only where a brand picks one, so a brand that sets nothing resolves byte for byte as before.

**Trap.** A moved background can strand a pick, and the engine would then refuse the background edit. Surfaces & fills puts the ring back on Automatic, as it does for the contrast floor. An edit on another page, such as a new brand color, is still refused with the ring named.
