## (2026-12-22) — The color family gate also reads the colors a brand setting swaps in (#5564)

**What changed.** Arm 7 of `lint-paint.ts` read defs as authored, so a color a brand setting rebinds was never checked: an
outlined Banner filled with a border color passed. It now reads each component again under every setting option that
changes one of its color bindings. No component changes, and nothing new crosses.

**The settings are found, not listed.** Every option in the lever manifest goes through `brandMaterializer`, and only the
defs whose color bindings move are read. That found one the brief did not name, `buttonTextHover: fill`. Seven options
are typed as known to swap a color, and one that stops doing so fails, so the search can't go empty in silence.

**Limits.** One option at a time, on a minimal brand, never two together. A setting that moves a paint to another node
and changes no binding is not read. Arm 8 (small text) still reads defs as authored.

**Cost.** The gate goes from about 12s to about 17s.
