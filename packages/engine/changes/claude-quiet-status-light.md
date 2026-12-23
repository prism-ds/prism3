---
engine: minor
---
On a tinted light page, quiet status backgrounds are the status color at 10% strength over the page (#5976). The quiet success, warning, danger, info and brand backgrounds were a ramp step that grew more vivid as the page grew darker, so banners and badges read as mint, orange, pink and sky. Only a brand that sets `surfaces.light.base` to a gray step changes (Harbor, among the examples), and only in light. In token files they are now 8-digit colors that name their fill and `opacity.10`, as they already are in dark, and in Figma an alias of the solid fill at 10. Status text, links and button text on them keep their contrast, so some go a step darker. A brand that set its own background keeps it. No token name moves.
