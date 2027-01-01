---
engine: minor
---
Adding a brand to a file again keeps what somebody changed on that brand there. Each of an added brand's modes now records
what its design.md gave it, in one new optional field, `customModes[].imported`. When the brand is added again, a page
color, override, anchor, palette swap or non-color setting that differs from the record stays, and everything else takes the
new design.md's value. The result lists each setting it kept (`kept`), and each it couldn't keep because the new design.md
leaves no room for it (`notKept`). On a brand with no record, each setting the design.md gave where the file had none is listed too
(`brought`). `theme_brand` and `export_theme` return the three lists for a brand in `brands`. Nothing the
engine generates changes.
