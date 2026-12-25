# ChoiceTile

> One option drawn as a box you press anywhere. A radio or a checkbox, set by its group.

- **ID:** `choice-tile`
- **Category:** form
- **Status:** draft
- **Also known as:** choice-card, radio-card, checkbox-card, radio-tile, checkbox-tile, selectable-card

## Overview

One option in a ChoiceTile.Group, drawn as a bordered box where the whole box is the hit target. It holds a visible radio or checkbox, a label, and an optional icon and description. The group decides whether people pick one or several, and the tile shows a radio or a checkbox to match. Selection comes from the group, never from the tile. Not a container with its own links or buttons, not a filter (Tag), and not a view switch (SegmentedControl).

- **Purpose:** Present one option of a choice group as a pressable box with a visible radio or checkbox, a label, and an optional icon and description.
- **Use when:** Only inside a ChoiceTile.Group. Use the ChoiceTile.Group, which adds one tile per option and sets which are selected.
- **Avoid when:** The options are plain and need no comparing (Radio.Row or Checkbox.Row), it is one independent opt-in (Checkbox.Row), it filters a list (Tag), it switches a view at once (SegmentedControl), or the box holds its own links or buttons.

## Anatomy

Shown on the default member: selection `unchecked`, indicator `radio`, size `medium`, status `default`.

1. **Container** — The box, and the whole hit target. A 1px outline when unchecked; a light tint and a 2px outline when checked, drawn inside so nothing moves.
2. **Content** — The control and the text, side by side and top-aligned.
3. **Control cell** — Holds the control on the first line of the text.
4. **Radio control** — The radio, shown when the group takes one choice. It keeps its hover color while the tile is pressed.
5. **Checkbox control** — The checkbox, shown when the group takes several choices. It keeps its hover color while the tile is pressed.
6. **Text stack** — The optional icon above the label and description.
7. **Visual** (optional) — An optional, decorative icon above the label. Hidden by default.
8. **Texts** — The label and the description under it.
9. **Label** — The option's name, at the same weight checked or not. A long label wraps and the tile grows.
10. **Description** (optional) — The optional helper text, in the muted text color at rest, and in the label's color on hover, on press and when checked, so it stays readable on the fill. Hidden by default.
11. **Focus ring** — The shared focus ring, around the whole tile while its control has keyboard focus.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `selection` | `unchecked`, `checked` | at runtime | — |
| `indicator` | `radio`, `checkbox` | once, when authored | — |
| `size` | `medium`, `small`, `large` | once, when authored | Scales the padding, the control, the icon and the type. Set by the group. |
| `status` | `default`, `error` | at runtime | Set by `validation`. Set by the group, never by one tile alone: the group passes its validation status to every tile, and error draws the danger border on each. |

### States

`rest`, `hover`, `pressed`, `focus-visible`, `disabled`, `read-only`

## Usage guidelines

Use inside a ChoiceTile.Group when options need comparing or a large target helps: a delivery method with a price and a wait, or a set of interests with icons. The tile takes more space than a row, so keep Radio.Row and Checkbox.Row for plain form questions.

**In RTL.** The layout mirrors: the start edge is on the right. An icon in the visual flips only if it points a direction, such as an arrow.

### Do

- Give every tile in a group the same parts: an icon on all or none, a description on all or none
- Put the fact that decides the choice in the description, such as the price or the wait

### Don't

- Place a tile outside a group; a lone opt-in is a Checkbox.Row
- Put a link, a button or another control inside a tile — the whole tile is one press, so a second control in it has nowhere to be pressed
- Use the icon alone to say what the option is — people read icons differently, and a screen reader skips this one

## Accessibility

- **Keyboard:** The group sets the model. Single: the group is one tab stop, and arrow keys move and select. Multiple: each tile is its own tab stop, and Space toggles it. Never override Enter, which submits the form.
- **Focus:** The ring draws around the whole tile while its input has `:focus-visible`, and appears instantly. The control inside draws no ring of its own.
- **Screen readers:** radio or checkbox, by the group's selectionMode: a native `<input type="radio">` sharing the group's name, or a native `<input type="checkbox">`

  Wrap the native input in the tile's `<label>`, so pressing anywhere selects it. Point the input's `aria-labelledby` at the label text alone and its `aria-describedby` at the description. Without the first, the description is part of the name as well, and a screen reader reads it twice. Hide the icon from assistive tech with `aria-hidden="true"`. Put no links or buttons inside a tile. A tile never carries its own required or invalid state: the group does.

### WCAG

- 1.4.1 Use of Color (a checked tile fills its control and doubles its outline, so color is never the only cue)
- 1.4.3 Contrast (Minimum) (the label and the description, at every state but disabled)
- 1.4.11 Non-text Contrast / 2.4.13 Focus Appearance (the box, the control and the focus ring, as intent)
- 2.5.8 Target Size (Minimum) (the whole tile is the target)
- 3.3.1 Error Identification (the group's, announced once; the danger border is never the only signal)
- 4.1.2 Name, Role, Value (the native input carries the role and checked)

### Motion

- **Enter:** None of its own on mount. The tint and outline change color on motion.duration.fast; the nested control draws its own mark.
- **Exit:** None of its own.
- **Reduced motion:** No layout motion at any setting. Under prefers-reduced-motion, the color change fades on motion.duration-reduced.fast.

## Content guidelines

Labels are short and parallel. The description holds one or two facts, not a paragraph.

- **Labels:** Parallel, brief and in sentence case, with no end punctuation: "Standard", "Express", "Pick up". Put the detail in the description.
- **Errors:** Never on one tile. The group shows one message under the tiles.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `label` | `richText` | — | `wrap`: wraps onto more lines |
| `description` | `text` | — | `wrap`: wraps onto more lines |

## Related components

- **Built from:** `radio-control`, `checkbox-control`, `focus-ring`
- **Often used with:** `choice-tile-group`, `icon`
- **Replaces:**
  - a clickable div styled as a selected card with no radio or checkbox behind it

## Building it in code

- Render one native input per tile, inside the tile's `<label>`, named by the label text alone through `aria-labelledby`
- Let a long word break onto the next line inside the tile, and give the text no minimum width, or the word runs past the edge on a phone
- Derive the checked look from the group's value; never hold it on the tile
- Draw the thicker selected outline inside the box, so selecting a tile moves nothing
- Keep the radio or checkbox in its hover color while the tile is pressed; its resting outline is too faint on the pressed fill

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `value` | string | — | yes | The option's identity in its group. Selection is derived from it: the tile is checked when the group's value is this value (single) or includes it (multiple). |
| `label` | node | — | yes | The option's name, and the accessible name of its radio or checkbox. Keep labels parallel and brief across the group. A long label wraps. |
| `description` | node | — | no | Helper text under the label: the price, the wait, the caveat. Read by assistive tech through aria-describedby. |
| `icon` | slot | — | no | An optional icon above the label. Decorative: the label carries the name. Give every tile in a group an icon, or none. |
| `validation` | enum: 'default' \| 'error' | `default` | no | Set by the group, never by one tile alone: the group passes its validation status to every tile, and error draws the danger border on each. |
| `disabled` | boolean | `false` | no | Native disabled: this option is out of play while the others work. It leaves the tab order and is not submitted. |
| `readOnly` | boolean | `false` | no | Shows the choice without letting it change. A native radio or checkbox has no working readonly, so it needs aria-readonly plus a prevented change, or static text instead. |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | Scales the padding, the control, the icon and the type. Set by the group. |

## Specs

Generated from the plan that builds the design-file component: 120 members. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every member |
| `container/content` | frame | every member |
| `container/content/controlCell` | frame | every member |
| `container/content/controlCell/radioControl` | instance | indicator=radio |
| `container/content/textStack` | frame | every member |
| `container/content/textStack/visual` | swap | every member |
| `container/content/textStack/texts` | frame | every member |
| `container/content/textStack/texts/label` | text | every member |
| `container/content/textStack/texts/description` | text | every member |
| `container/focusRing` | instance | state=focus-visible |
| `container/content/controlCell/checkboxControl` | instance | indicator=checkbox |

Code-only states, with no design-file member: `read-only`.

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`, `selection`.

**size=medium, selection=unchecked**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.150` / `space.200` / `space.150` / `space.200` | — | — | — | — | min height `size.md.min-height`; build width 240px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | — | `space.150` | — | — | — | — |
| `container/content/controlCell` | — | — | — | — | — | min height `type.body.sm.line-box` |
| `container/content/controlCell/radioControl` | — | — | `control.size.md.height` | `control.size.md.height` | — | — |
| `container/content/textStack` | — | `space.075` | — | — | — | — |
| `container/content/textStack/visual` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content/textStack/texts` | — | `space.050` | — | — | — | — |
| `container/content/controlCell/checkboxControl` | — | — | `control.size.md.height` | `control.size.md.height` | — | — |

**size=small, selection=unchecked**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.100` / `space.150` / `space.100` / `space.150` | — | — | — | — | min height `size.sm.height`; build width 240px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | — | `space.100` | — | — | — | — |
| `container/content/controlCell` | — | — | — | — | — | min height `type.body.xs.line-box` |
| `container/content/controlCell/radioControl` | — | — | `control.size.sm.height` | `control.size.sm.height` | — | — |
| `container/content/textStack` | — | `space.075` | — | — | — | — |
| `container/content/textStack/visual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/content/textStack/texts` | — | `space.050` | — | — | — | — |
| `container/content/controlCell/checkboxControl` | — | — | `control.size.sm.height` | `control.size.sm.height` | — | — |

**size=large, selection=unchecked**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` / `space.250` / `space.200` / `space.250` | — | — | — | — | min height `size.lg.height`; build width 240px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | — | `space.150` | — | — | — | — |
| `container/content/controlCell` | — | — | — | — | — | min height `type.body.md.line-box` |
| `container/content/controlCell/radioControl` | — | — | `control.size.lg.height` | `control.size.lg.height` | — | — |
| `container/content/textStack` | — | `space.075` | — | — | — | — |
| `container/content/textStack/visual` | — | — | `icon.size.lg` | `icon.size.lg` | — | — |
| `container/content/textStack/texts` | — | `space.050` | — | — | — | — |
| `container/content/controlCell/checkboxControl` | — | — | `control.size.lg.height` | `control.size.lg.height` | — | — |

**size=medium, selection=checked**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 13px (derived: padding + border) / 17px (derived: padding + border) / 13px (derived: padding + border) / 17px (derived: padding + border) | — | — | — | — | min height `size.md.min-height`; build width 240px (literal); radius `radius.md`; stroke `border-width.thick` |
| `container/content` | — | `space.150` | — | — | — | — |
| `container/content/controlCell` | — | — | — | — | — | min height `type.body.sm.line-box` |
| `container/content/controlCell/radioControl` | — | — | `control.size.md.height` | `control.size.md.height` | — | — |
| `container/content/textStack` | — | `space.075` | — | — | — | — |
| `container/content/textStack/visual` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content/textStack/texts` | — | `space.050` | — | — | — | — |
| `container/content/controlCell/checkboxControl` | — | — | `control.size.md.height` | `control.size.md.height` | — | — |

**size=small, selection=checked**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 9px (derived: padding + border) / 13px (derived: padding + border) / 9px (derived: padding + border) / 13px (derived: padding + border) | — | — | — | — | min height `size.sm.height`; build width 240px (literal); radius `radius.md`; stroke `border-width.thick` |
| `container/content` | — | `space.100` | — | — | — | — |
| `container/content/controlCell` | — | — | — | — | — | min height `type.body.xs.line-box` |
| `container/content/controlCell/radioControl` | — | — | `control.size.sm.height` | `control.size.sm.height` | — | — |
| `container/content/textStack` | — | `space.075` | — | — | — | — |
| `container/content/textStack/visual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/content/textStack/texts` | — | `space.050` | — | — | — | — |
| `container/content/controlCell/checkboxControl` | — | — | `control.size.sm.height` | `control.size.sm.height` | — | — |

**size=large, selection=checked**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 17px (derived: padding + border) / 21px (derived: padding + border) / 17px (derived: padding + border) / 21px (derived: padding + border) | — | — | — | — | min height `size.lg.height`; build width 240px (literal); radius `radius.md`; stroke `border-width.thick` |
| `container/content` | — | `space.150` | — | — | — | — |
| `container/content/controlCell` | — | — | — | — | — | min height `type.body.md.line-box` |
| `container/content/controlCell/radioControl` | — | — | `control.size.lg.height` | `control.size.lg.height` | — | — |
| `container/content/textStack` | — | `space.075` | — | — | — | — |
| `container/content/textStack/visual` | — | — | `icon.size.lg` | `icon.size.lg` | — | — |
| `container/content/textStack/texts` | — | `space.050` | — | — | — | — |
| `container/content/controlCell/checkboxControl` | — | — | `control.size.lg.height` | `control.size.lg.height` | — | — |

### Type

Keyed by `size`.

| Members | Part | Text style |
| --- | --- | --- |
| size=medium | `container/content/textStack/texts/label` | `type.body.sm.default` |
| size=medium | `container/content/textStack/texts/description` | `type.body.xs.default` |
| size=small | `container/content/textStack/texts/label` | `type.body.xs.default` |
| size=small | `container/content/textStack/texts/description` | `type.body.xs.default` |
| size=large | `container/content/textStack/texts/label` | `type.body.md.default` |
| size=large | `container/content/textStack/texts/description` | `type.body.sm.default` |

### Color

Keyed by `selection`, `indicator`, `status`, `state`.

**selection=unchecked, indicator=radio, status=default, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.interactive.neutral.border.rest` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.text.secondary` | — |

**selection=unchecked, indicator=radio, status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.neutral.overlay.hover` | `color.interactive.neutral.border.hover` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.hover` | — |

**selection=unchecked, indicator=radio, status=default, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.neutral.overlay.pressed` | `color.interactive.neutral.border.pressed` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.pressed` | — |

**selection=unchecked, indicator=radio, status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.interactive.neutral.border.rest` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.text.secondary` | — |

**selection=unchecked, indicator=radio, status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.disabled.border` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.disabled.icon` |
| `container/content/textStack/texts/label` | — | — | `color.disabled.text` | — |
| `container/content/textStack/texts/description` | — | — | `color.disabled.text` | — |

**selection=unchecked, indicator=radio, status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.text.secondary` | — |

**selection=unchecked, indicator=radio, status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.neutral.overlay.hover` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.hover` | — |

**selection=unchecked, indicator=radio, status=error, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.neutral.overlay.pressed` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.pressed` | — |

**selection=unchecked, indicator=radio, status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.text.secondary` | — |

**selection=unchecked, indicator=radio, status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.disabled.border` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.disabled.icon` |
| `container/content/textStack/texts/label` | — | — | `color.disabled.text` | — |
| `container/content/textStack/texts/description` | — | — | `color.disabled.text` | — |

**selection=unchecked, indicator=checkbox, status=default, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.interactive.neutral.border.rest` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.text.secondary` | — |

**selection=unchecked, indicator=checkbox, status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.neutral.overlay.hover` | `color.interactive.neutral.border.hover` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.hover` | — |

**selection=unchecked, indicator=checkbox, status=default, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.neutral.overlay.pressed` | `color.interactive.neutral.border.pressed` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.pressed` | — |

**selection=unchecked, indicator=checkbox, status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.interactive.neutral.border.rest` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.text.secondary` | — |

**selection=unchecked, indicator=checkbox, status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.disabled.border` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.disabled.icon` |
| `container/content/textStack/texts/label` | — | — | `color.disabled.text` | — |
| `container/content/textStack/texts/description` | — | — | `color.disabled.text` | — |

**selection=unchecked, indicator=checkbox, status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.text.secondary` | — |

**selection=unchecked, indicator=checkbox, status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.neutral.overlay.hover` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.hover` | — |

**selection=unchecked, indicator=checkbox, status=error, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.neutral.overlay.pressed` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.pressed` | — |

**selection=unchecked, indicator=checkbox, status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.text.secondary` | — |

**selection=unchecked, indicator=checkbox, status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.disabled.border` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.disabled.icon` |
| `container/content/textStack/texts/label` | — | — | `color.disabled.text` | — |
| `container/content/textStack/texts/description` | — | — | `color.disabled.text` | — |

**selection=checked, indicator=radio, status=default, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.rest` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.rest` | — |

**selection=checked, indicator=radio, status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.hover` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.hover` | — |

**selection=checked, indicator=radio, status=default, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.pressed` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.pressed` | — |

**selection=checked, indicator=radio, status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.rest` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.rest` | — |

**selection=checked, indicator=radio, status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.disabled.border` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.disabled.icon` |
| `container/content/textStack/texts/label` | — | — | `color.disabled.text` | — |
| `container/content/textStack/texts/description` | — | — | `color.disabled.text` | — |

**selection=checked, indicator=radio, status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.rest` | — |

**selection=checked, indicator=radio, status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.hover` | — |

**selection=checked, indicator=radio, status=error, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.pressed` | — |

**selection=checked, indicator=radio, status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.rest` | — |

**selection=checked, indicator=radio, status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.disabled.border` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.disabled.icon` |
| `container/content/textStack/texts/label` | — | — | `color.disabled.text` | — |
| `container/content/textStack/texts/description` | — | — | `color.disabled.text` | — |

**selection=checked, indicator=checkbox, status=default, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.rest` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.rest` | — |

**selection=checked, indicator=checkbox, status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.hover` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.hover` | — |

**selection=checked, indicator=checkbox, status=default, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.pressed` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.pressed` | — |

**selection=checked, indicator=checkbox, status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.rest` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.rest` | — |

**selection=checked, indicator=checkbox, status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.disabled.border` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.disabled.icon` |
| `container/content/textStack/texts/label` | — | — | `color.disabled.text` | — |
| `container/content/textStack/texts/description` | — | — | `color.disabled.text` | — |

**selection=checked, indicator=checkbox, status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.rest` | — |

**selection=checked, indicator=checkbox, status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.hover` | — |

**selection=checked, indicator=checkbox, status=error, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.pressed` | — |

**selection=checked, indicator=checkbox, status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.border.danger` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/textStack/texts/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/textStack/texts/description` | — | — | `color.interactive.neutral.text.rest` | — |

**selection=checked, indicator=checkbox, status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.disabled.border` | — | — |
| `container/content/textStack/visual` | — | — | — | `color.disabled.icon` |
| `container/content/textStack/texts/label` | — | — | `color.disabled.text` | — |
| `container/content/textStack/texts/description` | — | — | `color.disabled.text` | — |

### Nesting and properties

- `container/content/controlCell/radioControl` nests `radio-control` at `selection=unchecked, size=medium, status=default, state=rest`; `state=hover` takes `state=hover`, `state=pressed` takes `state=hover`, `state=disabled` takes `state=disabled`; follows `selection`, `size`, `status`
- `container/content/textStack/visual` is a swap slot, property `↳ swap icon`, shown by `icon`
- `container/focusRing` nests `focus-ring` at `surface=default`
- `container/content/controlCell/checkboxControl` nests `checkbox-control` at `selection=unchecked, size=medium, status=default, state=rest`; `state=hover` takes `state=hover`, `state=pressed` takes `state=hover`, `state=disabled` takes `state=disabled`; follows `selection`, `size`, `status`

| Property | Type | Default |
| --- | --- | --- |
| `label` | text | `Choice option` |
| `icon` | boolean | `false` |
| `↳ swap icon` | instance swap | — |
| `description` | boolean | `false` |
| `↳ description text` | text | `Supporting text` |

---

Generated from the `choice-tile` component definition.
