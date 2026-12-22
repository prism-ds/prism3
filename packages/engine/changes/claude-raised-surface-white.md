---
engine: minor
---
Dialogs, sheets, popovers and menus are white by default in light mode (#3103). An unset `raisedSurface` now reads as `white` instead of `card`, so `color.foreground.raised` holds white in light and high contrast light. A brand that has set `raisedSurface` keeps its choice, and dark modes don't change. To keep the earlier color, set `raisedSurface: card`, or pick Card under Dialog surface in Components. A brand that overrides `foreground.primary` in light and leaves `raisedSurface` unset now gets white panels there instead of its overridden card color. No token name changes. The guidance for `color.foreground.raised` now names popovers and menus as well as dialogs and sheets.
