---
engine: minor
---
A badge in Figma is now the size it is in code (#5637). Badge's edge is an inset outline in code, which adds no size, but the Figma build laid it out as a border: every badge was 2px larger each way, and the 40 members with no edge carried a black stroke at 0% to hold the space. The edge now draws inside the badge and out of layout, and a badge with no edge has no stroke. The dot is 8×8, and a subtle label is still the size of its bold twin. The count badge in Tab and Nav item and the presence dot in Avatar get smaller by the same 2px. An existing file picks this up on its next Update. No token, component name, property or variant changes, and `CONTRACT_VERSION` is unchanged.
