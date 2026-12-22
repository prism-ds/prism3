---
engine: minor
---
In dark, the label, icon or mark on a solid fill (`interactive.*.on-fill`, `text.on-*`, `icon.on-*`) is white whenever white reaches 4.5:1 on that fill, where it used to need to come within 0.05:1 of black (#5792). Prism3's main button label turns white. Fills, light and high contrast don't change, and no token name moves.
