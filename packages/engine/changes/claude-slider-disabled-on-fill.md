---
engine: minor
---
A disabled Slider's selected bar and thumb now bind `color.disabled.on-fill` instead of `color.disabled.icon` (#5564). They are darker in light modes and lighter in dark ones, and hold at least 3:1 against the disabled track, where the bar measured as low as 2.11:1 before. The bar and the thumb still share one color. The descriptions of `disabled.on-fill` and `interactive.<color>.on-fill`, and of their inverse twins, now cover the label, icon or mark on the fill. No token name, value or scope changes.
