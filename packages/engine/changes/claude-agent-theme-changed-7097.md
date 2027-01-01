---
engine: patch
---
In the Figma plugin, an agent's `apply-theme` no longer replaces a brand, a variable or a style somebody changed since Prism3 last read or wrote the file. It is refused where the panel's Theme asks, with nothing written and no version saved, and the answer's `data.refusals` gives the reason: `theme-brand-moved` or `theme-values-moved`. Sending it again with `replace: true` writes over what that refusal was about; anything changed since then is refused again.
