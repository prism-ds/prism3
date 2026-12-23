---
engine: minor
---
A new component, Title (#2456): one run of text in a label or body style, for other components to nest as their title. It
has a `ramp` (label or body), four sizes, two weights, and an inverse `surface` for a band filled with
`inverse.background.primary`. The label ramp has no extra-small size, so the set has 28 members. Bold is the heaviest
weight the brand ships for the ramp. A brand with one body weight keeps every member, and its regular and bold body text look the same. No component nests Title yet, and no existing
component changes. The component contract is 7.1.0.

For component authors: `weightIntent.group` can list more than one type category, and each style resolves against its own
category's weights. The definition check no longer asks for a binding that only excluded members would read. `titleRow()`
builds the row that centers a glyph on the first line of a nested Title.
