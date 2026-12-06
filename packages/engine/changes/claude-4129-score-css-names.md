---
engine: minor
---
score_consumption reads CSS custom properties (#4129). A ref written as `--<root>-color-text-primary`, as the shipped `--pds3-color-text-primary`, or as either inside `var()` now scores as a real name when it matches a token, and a new `canonical` field gives the token path each one named. Before, every CSS ref scored as invented. The match runs against the tree's own token paths, so a hyphen inside a name, as in `on-brand`, stays apart from one between names. A new `suggestions` field gives the nearest real name for each invented ref, in the spelling it was written in. Both fields are additive. The output description now says what each rate divides by: `inventedRate` by every ref, `primitiveLeakRate` by the valid ones.
