---
engine: minor
---
The definitions of Button, Button.Destructive, Button.Neutral and ToggleButton now describe their minimum width as the engine builds it (#641): the size's height × `buttonMinWidthMultiplier`, rounded up to a multiple of 8px, at the brand's baseline density. Before, the line named a setting that did not exist. The component validator now refuses a definition whose `anatomy.derived` has an unknown key or a blank value. No token name, prop or drawn size changes.
