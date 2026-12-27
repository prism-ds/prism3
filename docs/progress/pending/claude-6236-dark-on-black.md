## (2026-12-24) — Studio rates colors on black when that is what they sit on (#6236)

**What changed.** When a brand's second surface is plain black, the contrast floor is named `black`, which Studio couldn't look up, so link ratios and every step picker measured on white. Surfaces & fills, Interactive, the ratio tooltips and Contrast now read a ground through one lookup, `groundHexer`, which knows `white` and `black` as the engine does.

**What a diff cannot show.** A plain white second surface in light was right only because white was the fallback. Contrast also left the ground's color out; the issue didn't list it, and the shared lookup fixes it. `groundsOf` in `color-fills.ts` still skips grounds that aren't roles: it serves the neutral tiers, which are never measured on the floor.
