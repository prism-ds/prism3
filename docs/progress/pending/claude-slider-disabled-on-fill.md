## (2026-12-21) — The disabled Slider's bar and thumb take the on-fill color (#5564)

**What changed.** `disabled.indicator` on Slider and Slider.Thumb binds `color.disabled.on-fill`, not `color.disabled.icon` (owner decision D4). The descriptions of `disabled.on-fill` and `interactive.<c>.on-fill` cover "the label, icon or mark on the fill" (D4, D8), and their inverse twins say the same. The Switch thumb keeps its bindings. No token name, value or scope moved.

**What a diff cannot show.** `disabled.icon` is measured against the page, so nothing held it on the disabled track: over 11 corpus brands × 4 modes it read 2.11 to 3.75 there, under 3:1 in 22 of 44 cells. `disabled.on-fill` is measured against `disabled.fill`, the track's own role, and reads 3.04 to 5.49. The two new rows in `test.ts`'s slider contrast table read both roles off the projected plan. WCAG exempts a disabled control, so that 3:1 is this repo's own floor.

**Bar against thumb.** Color never told them apart: both were `disabled.icon` before and both are `disabled.on-fill` now, 1.00:1 either way, as the enabled pair is at rest. The thumb reads by its size and shape.
