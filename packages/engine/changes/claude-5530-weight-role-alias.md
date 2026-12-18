---
engine: patch
---
A per-mode weight override records `aliasOf` (#5530). Where a mode moves a weight role (`modeLevers.<mode>.weights`), its `$extensions.prism3.modes.<mode>` entry now names the `font.weight.<n>` primitive it aliases, as the per-mode family overrides already do, so the overlay has provenance to copy. No committed artifact moves: no example on main moves a weight per mode.
