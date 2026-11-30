---
engine: patch
---
A name a brand writes is looked up among a table's own keys, never the ones a plain object inherits (#4727). A brand curve or glyph named `constructor` is no longer refused as one of Prism3's own, and an inherited name such as `easing.toString`, `spring.constructor` or `delay.constructor` in a preset slot, an easing role, or an icon map target is refused as unknown instead of let through. No emitted artifact changes.
