---
engine: minor
---
High contrast light no longer shows loud status backgrounds for a brand with a tinted light page (#6023). The quiet success, warning, danger, info and brand backgrounds are now the palest step on its white page, as they already were for a brand with a white light page. Before, a brand whose light page is a gray step got mint, orange, pink and sky banners on white. Only high contrast light changes, and only for a brand that sets `surfaces.light.base` to a gray step (Harbor, among the examples). No token name moves.
