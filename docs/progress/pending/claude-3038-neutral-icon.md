## (2026-12-30) — A neutral banner can show an icon (#3038)

**What changed.** The neutral Banner can show the info glyph, off by default, in every Banner style. In Figma it is a new switch, `neutral icon`; in code it is `icon={true}`. The last of the five PRs on #3038.

**Why a switch of its own.** `icon` is on by default, for the four status tones, and one Figma property has one default for the whole set. A shared switch would have turned the icon on for every neutral banner already placed.

**Why the text's color.** `color.icon.info` would say "info", and this tone carries no status. The glyph takes `color.icon.primary`. Its key is `neutral.indicator`, not `neutral.icon`: Banner Bold pushes the `icon` slot into the action and the close button, so a `neutral.icon` would have recolored their focus rings on a neutral banner.

**A trap.** The two neutral members gain three hidden layers. A hidden cell takes no space, so nothing moves until the switch is on.
