---
engine: minor
---
High contrast light no longer shows loud status backgrounds for a brand with a tinted light page (#6023). The quiet success, warning, danger, info and brand backgrounds are now the palest step on its white page, as they already were for a brand with a white light page. Before, a brand whose light page is a gray step got mint, orange, pink and sky banners on white. Only a brand that sets `surfaces.light.base` to a gray step changes (Harbor, among the examples), and almost always in high contrast light only. In a rare case, a gray main color with the tinted wash on a page of 150 or darker, an outline button's hover tint also gets lighter in every mode, because that tint has one strength for all of them. No token name moves.
