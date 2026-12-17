---
engine: minor
---
Breadcrumb item's Figma text property is renamed from `label` to `current page label` (#3054, owner decision 2026-11-20). It only ever set the current page's text: an ancestor's text is its nested Link's own `label`, which Figma can't bind to the item's property. The usage docs now say where each kind's text is set. An update renames the property in place (`component-renames.ts`), so every placed item keeps its text. The code prop `label` is unchanged. The new name and the docs sentence are DRAFT (#3054).
