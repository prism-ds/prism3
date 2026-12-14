## (2026-12-14) — Button "Locked to edges" applies only where the button draws an edge (#5388)

**What changed.** The owner found text buttons in a brand file on "Locked to edges" with their icons floating in white space: a text button draws no fill and no border, so the edge the icon was pinned to is not there. Owner decision A (2026-12-14): the option applies only where the button draws an edge. `applyButtonLayout` reads, from the def's own keys, which appearances key a container `fill` or `border` at rest, and pins the icon slots only at those (`PartDef.pin.at`, a new optional field, validated by name). Button, Button.Destructive and Button.Neutral pin on filled and outline, never on text, a flush text button included. ToggleButton pins on outline only: its text appearance is bordered only when selected, and the owner chose per appearance (2026-12-14), so the icon does not move as the toggle flips. A pin with no `at` holds at every member, as before.

**Code.** Button's implementation notes gain one line saying the setting applies only to an appearance that draws an edge, and the exported defs carry `pin.at`. The Studio's button-layout specimen draws filled buttons only, so it is unchanged.

**Words.** DRAFT (#5388), for the owner: the option's description ends "It applies only to buttons with a fill or a border: text buttons keep their icons beside the label.", Button's implementation line, and the theme skill's row.

**Tested by** `test.ts`: `#5388 <def>: a text button with "Locked to edges" keeps both icons beside the label` and its filled/outline twin for the three Button defs, four `#5388 schema` arms, and the two arms moved on purpose (`#4353 decision 3 icon placement toggle-button`, `#2350 <def>, #5388` for flush buttons).
