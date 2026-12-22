---
engine: minor
---
Tab.Item and SegmentedControl.Segment hug above a bound minimum height in Figma, where they had a fixed height bound to the same variable (#1758). A one-line label is as tall as before at every size and density, and a taller label now grows the box. The tab's label row and the segment's indicator still fill that height, because a bound minimum height, or a bound minimum width, now counts as a limit a part inside can fill. No other set's plan changes.
