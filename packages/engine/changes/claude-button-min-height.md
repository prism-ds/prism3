---
engine: minor
---
Button, Button.Destructive, Button.Neutral and ToggleButton hug their height above a minimum (#1758, owner decision A1). Each binds `size.<size>.height` as its Figma frame's minimum height where it bound the same variable as a fixed height, so a label that wraps or is enlarged grows the button instead of spilling out of it. A one-line button keeps its height at every size at the brand's own density. In a mode set to a denser density than the brand's, a button can draw taller than the mode's height, because its padding follows the brand. Updating an existing file rebinds the height on every member of the four sets. No token name moves. The plugin's spec panel draws a bound minimum height, labeled "min height", on every component that has one.
