---
engine: patch
---
`matchValue` and `matchPlaces` (`@prism3/engine`, #5563) no longer offer a frame the color of an icon, a selection mark, a text caret or a button label, even when the value is exactly that role's. A black band on a light page has no suggestion now, instead of a near-black meant for a mark. Shapes, icons and text are matched as before, and no token changes.
