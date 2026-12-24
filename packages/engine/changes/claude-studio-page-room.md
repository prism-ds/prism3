---
engine: minor
---
`ICON_NAMES` is written out as a list by `emit-icons.ts`, not read from `ICON_PATHS`, so a bundle that needs only the icon names leaves the drawings out. The names, their order and the drawings are the same.
