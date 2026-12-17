---
engine: minor
---
Breadcrumb item's Figma text property is renamed from `label` to `current page label` (#3054, owner decision 2026-11-20). It only ever set the current page's text: an ancestor's text is its nested Link's own `label`, which Figma can't bind to the item's property. An update renames the property in place (`component-renames.ts`), so every placed item keeps its text. The code prop `label` is unchanged. The new name is DRAFT (#3054). The def's contested note names where an ancestor's text is set; consumer docs name no tool (#2411).
