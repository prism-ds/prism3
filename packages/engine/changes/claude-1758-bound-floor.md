---
engine: minor
---
Tab.Item and SegmentedControl.Segment hug above a bound minimum height in Figma, where they had a fixed height bound to the same variable (#1758). A one-line label is as tall as before at every size and density, and a taller label now grows the box. The tab's label row no longer fills the tab: it keeps its own height, centered above the underline, so nothing moves on one line. The segment's indicator still fills the segment, because a bound minimum height on a row, or a bound minimum width, now counts as a limit a part inside can fill. No other set's plan changes. Both defs' height line now says Figma binds the same height as the frame's minimum, where it said Figma draws the height as fixed.
