---
engine: minor
---
Banner style has a third option, Bold (#3038, owner decisions 2026-12-30). It fills the info, success, warning and danger banners with their solid color, `color.foreground.{tone}`, and draws everything on them in the color made for that fill: words in `color.text.on-{tone}`, the glyph, the close button and every focus ring in `color.icon.on-{tone}`. The edge is transparent, so it shows only in forced colors. The neutral banner keeps its light look. Tinted stays the default, and Tinted and Outlined draw exactly as before. An update that takes a file from Bold to another style gives the title, the link and the close button their own colors back.

Banner's guidance says to keep form controls, such as Counter, out of a Bold status banner (owner, Q-CB1 A).

In a component definition, `hostInkWhen` names the members a host's color is pushed at.

Reader summary:
- `banner`: A third style, Bold, fills the status banners with their solid color. A brand that keeps Tinted or Outlined sees no change.
