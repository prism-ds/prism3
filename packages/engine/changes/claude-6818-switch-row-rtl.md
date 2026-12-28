---
engine: minor
---
Switch row can be listed in `rtlComponents` (#6818). It gets a right-to-left Figma set, `rtl/switch-row`, of 4 variants (two sizes, default and error), with the switch at the left of its label. It nests a hidden `_rtl/switch-control` of 16 variants, whose thumb sits at the left when on and at the right when off, at rest and disabled. The thirteen components with their parts come to 421 variants. No token moves, and a brand that doesn't list it sees no change.
