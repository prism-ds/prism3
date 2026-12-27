---
engine: patch
---
A brand color with a part missing is refused by name. `neutral` needs its `hue` unless the grays are pinned or follow the primary, and its `chroma` unless they are pinned; before, a brand without one built every gray as `#NaNNaNNaN`. `NaN` and `Infinity` are refused in every number field. A contrast ratio that isn't a number now counts as a failed check, and a palette step that isn't a color stops the build with the palette and the step named. No shipped brand's output changes.
