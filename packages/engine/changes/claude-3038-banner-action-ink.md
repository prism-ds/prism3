---
engine: minor
---
Banner's action is drawn in the banner's own text color, `color.text.primary`, on every tone, Tinted and Outlined (#3038, owner decisions 2026-12-22). It keeps that color at rest, hover, focus and press, and is never shown disabled. The action is now always the standard Button, small and flush. Before, it was Button.Neutral in a file that had it and the brand-colored Button in one that did not. In code, override the nested Button's label color in all four states. The label clears 4.5:1 on every banner fill in every example brand and mode, 10.55:1 at the lowest.

In a component definition, `hostInk` takes `label` beside `icon`: the words of a nested component take the host's ink for that slot. `figmaProperties.panelFirst` names the switch a set's panel lists first. Banner uses both, so a new Banner's panel starts with `icon` (#5577). An existing set keeps the order it has, since Figma can't move a property.

In the plugin, an update moves an existing Banner to the new action in place. Words, colors and switches set on a placed banner's action are put back if Figma drops them, and any it refuses is named. A label recolored in the Banner set itself is now read as a hand edit and kept.

Reader summary:
- `banner`: The action's label is the banner's text color on every tone, and stays that color on hover and press. A new panel lists `icon` first.
