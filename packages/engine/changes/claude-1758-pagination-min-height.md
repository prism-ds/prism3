---
engine: minor
---
Pagination.Item hugs its height above a minimum (#1758, owner decision A1). It binds `size.<size>.height` as its Figma frame's minimum height where it bound the same variable as a fixed height, so larger text grows the cell instead of spilling out of it. A one-line cell keeps its height at every size and density. Updating an existing file rebinds the height on every member of the set except one edited by hand, which is kept as it is. Tab.Item and SegmentedControl.Segment now state that their height is a floor in code: `min-block-size`, never `height`. No token name or prop changes.
