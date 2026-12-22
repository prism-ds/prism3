---
engine: minor
---
Icons in Toggle button, Tag, Tab, Segment, Pagination item, Accordion indicator and Sign-in button are 16, 18 and 20px at
small, medium and large, where they were 16, 20 and 24px (#4017, owner decision 2026-12-22), so each has the icon size of a
button or a field beside it. Medium binds `icon.size.xs` and large `icon.size.sm`. Where a control hugs its content it is
2px narrower per icon at medium and 4px at large, unless its minimum width already holds it. Heights do not change, with two
exceptions. A tag under Tag style Underline hugs its content, so it is 24px tall at medium and about 29px at large, where
it was 26 and 32px; at large the brand's label line now sets it. An accordion header is 2px shorter at medium on spacious density and 3px at large on compact. The medium
and large accordion titles lose their 2px top padding, so the first line stays centered on the smaller icon. Icon-only buttons, Link and
Wallet button keep their sizes, and no token or component name moves.
