---
engine: minor
---
Checkbox, Radio and Switch control list their axes in one order everywhere (#5577, N5). The Figma shell has listed `selection, size, status` (from `figmaProperties.variantAxes`); the generated docs and `components.ai.json` listed `size, selection, status` (from `variants`). The three defs now declare `variants` in the shell's order, so the docs tables, the "default member" line and the `.ai.json` axes read `selection, size, status`. The shell's order is untouched, so placed sets need no reorder. No token, no contract name and no executor behavior moves; `CONTRACT_VERSION` is unchanged.
