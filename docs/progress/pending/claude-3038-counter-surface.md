## (2026-12-30) — Counter gets a surface option, for a dark band (#3038)

**What changed.** Counter has `surface`, `default` or `inverse`, last on its axes: 18 variants become 36. The two buttons and the focus ring follow it by name. Fourth of the five PRs on #3038, and independent of the others.

**Why an axis after all.** The owner had decided (Q-CC29c B, #3554) that Counter would take its dark colors from a host through Banner Bold's mechanism, in place of a one-off axis. That mechanism passes a color from a host to what it nests, and nothing nests a Counter, so nothing could tell it what it sits on. The owner chose the axis on 2026-12-30 (Q3 A). It also settles the dark field's fill and edge, because `color.inverse.field.*` already exists.

**No new binding.** The definition binds only the default colors; the projector rewrites each to its `color.inverse` counterpart, the disabled on-fill glyph included.

**The limit.** Field label and Field message have no inverse version. Both are off by default in Figma, and the guidance says to leave them off on a dark band.
