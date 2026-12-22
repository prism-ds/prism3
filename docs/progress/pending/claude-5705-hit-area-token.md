## (2026-12-22) — The build-ui skill's 44px hit area uses the token (#5705)

**What changed.** The flush button example writes `--flush-hit: var(--<root>-size-md-min-height)`, and the sentence above it names `size.md.min-height` (owner decision A, 2026-12-22). `24px` stays a number, and the skill says why: no size role names it.

**What a diff cannot show.** Four of the five runs with the skill in run 1 of the agent eval copied its raw `44px`. The one that used the token shows it works there. `size.md.min-height` is `max(size.md.height, 44)`, so a brand with taller medium controls gets a larger hit area, and the spacing advice now says to use that brand's number.

**The browser test** gives the example the token's emitted value. If the token goes, or falls under 44px, it fails by name. The example's hit area is still measured at 44 points across. **The next eval run needs a new pin,** because the skill it measures has moved.
