---
engine: patch
---
The `prism3-build-ui` skill says `score_consumption` takes CSS custom properties as written (#5084): a `--pds3-…` or `--<root>-…` name, or either inside `var()`, in `refs` and in a pair's `fg` and `bg`. It names the two fields that come back, `canonical` (the token path each custom property resolved to) and `suggestions` (the nearest real name for an invented one, in the spelling written). No emitted artifact changes.
