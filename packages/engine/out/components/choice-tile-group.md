# ChoiceTile.Group

> A question above equal-width tiles, for picking one or several. Duplicate a line to add more.

- **ID:** `choice-tile-group`
- **Category:** form
- **Status:** draft
- **Also known as:** choice-tiles, choice-cards, radio-cards, checkbox-cards, tile-group

## Overview

A labeled set of ChoiceTile options in equal-width columns, for picking exactly one or any number. Its selectionMode decides which: single behaves as a Radio.Group, multiple as a Checkbox.Group. The group owns the value, the name, required and validation, announced once. Use for 2 to 6 options that need comparing or a large target. Past that, or for a plain form question, use Radio.Group, Checkbox.Group or Select.

- **Purpose:** Ask for one choice or several from a small set of comparable options, drawn as equal-width pressable tiles with the group owning the value and validation.
- **Use when:** Two to six options that carry a price, a wait, an icon or another fact to compare, or an onboarding question where a large target helps. Set selectionMode to single or multiple.
- **Avoid when:** The options are plain text in a form (Radio.Group for one, Checkbox.Group for several), there are more than about six (Select for one), the choice switches a view at once (SegmentedControl), it filters a list (Tag.Group), it is one yes-or-no setting (Switch.Row or Checkbox.Row), or each box opens a page or holds its own buttons.

## Anatomy

Shown on the default member: columns `3`, selectionMode `single`, size `medium`, status `default`.

1. **Container** — The group: the question, the tiles, and the message at error. It fills the width it is given.
2. **Label** — The question and the group's accessible name. Its text, required marker, emphasis and weight are set on the group.
3. **Description cell** (optional) — Holds the optional description and the space around it, so both hide together. Hidden by default. The text starts 4px above this box, so it sits 4px under the question; in code, a negative top margin of 4px does the same.
4. **Description** — The optional description under the question, in the secondary text color, one type step smaller. Fills the group's width, so a long one wraps.
5. **Items** — The tiles: a native slot. At one column it holds the tiles, one under another. At two, three and four it holds one line of tiles; duplicate the line to add more.
6. **Line** — One line of equal-width tiles, as many as the columns setting. One column has no line.
7. **Tile1** — The first tile.
8. **Tile2** — The second tile.
9. **Tile3** — The third tile, at three and four columns.
10. **Tile4** — The fourth tile, at four columns.
11. **Stacked tile1** — The first tile, at one column: full width, on top.
12. **Stacked tile2** — The second tile, at one column.
13. **Stacked tile3** — The third tile, at one column.
14. **Message** — The group's error message under the tiles, present only at error.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `columns` | `3`, `1`, `2`, `4` | once, when authored | Tiles across on a wide screen; 1 stacks them at every width. On a small screen 2, 3 and 4 become one column when tiles have descriptions, and two when they have labels only. |
| `selectionMode` | `single`, `multiple` | once, when authored | Whether people pick one tile (radios) or any number (checkboxes). Set here only; every tile reads it. |
| `size` | `medium`, `small`, `large` | once, when authored | Scales the label and every tile together. |
| `status` | `default`, `error` | at runtime | Set by `validation`. The group's validation status. error draws the danger border on every tile, shows validationMessage under them, and sets aria-invalid on the group. Set it here, never on one tile. |

## Usage guidelines

Use for 2 to 6 options that need comparing, or where a large target helps, such as an onboarding question or a delivery method. Set selectionMode to match the question, and choose the columns from the length of the labels: fewer columns for descriptions, more for short labels.

**In RTL.** The layout mirrors: the start edge is on the right.

### Do

- Word the question so it says whether to pick one or several
- Choose one or two columns when tiles have descriptions, and three or four for short labels
- Give an optional single group a "None" option, because a radio cannot be deselected

### Don't

- Use past about six options; Radio.Group, Checkbox.Group or Select scans better
- Use for a choice that changes the view at once; that is a SegmentedControl
- Use to filter a list; that is a Tag.Group
- Pre-select a consent option — agreeing has to be the person's own choice

## Accessibility

- **Keyboard:** Single works as Radio.Group: Tab enters the group once, at the checked tile or the first enabled one, and the next Tab leaves. Arrow keys move and select in reading order, wrapping at the ends, and Home and End go to the first and last that are not disabled. Multiple works as Checkbox.Group: every tile is its own tab stop and Space toggles it, with no arrow keys. Never override Enter, which submits the form.
- **Focus:** The group itself is not focusable. After a validation error, focus the checked tile, or the first enabled one.
- **Screen readers:** radiogroup at single, group at multiple, on the container, with `aria-labelledby` pointing at the FieldLabel; each tile is a native radio or checkbox

  Put `role="radiogroup"` (single) or `role="group"` (multiple) on the container with `aria-labelledby`. The label is mandatory: without it a screen reader announces "radio button, 1 of 3" and never says what is being chosen. At single, the browser gives native radios that share a name their exclusivity and arrow keys, and Home and End are added in script. `aria-required` belongs on a radiogroup only; at multiple, say in the label or the message that a choice is needed. `aria-invalid` and the message sit on the group, never on a tile. The group's `aria-describedby` lists the description first, then the message, so a screen reader says the question, the description, the error, then the tile.

### WCAG

- 1.3.1 Info and Relationships (the group role and the shared label)
- 1.4.10 Reflow (the columns drop on a small screen and at 200% text)
- 2.4.13 Focus Appearance (as intent, on each tile)
- 2.5.8 Target Size (Minimum) (each tile is its own target)
- 3.3.1 Error Identification / 3.3.3 Error Suggestion (one message for the group, saying how to fix it)
- 3.3.2 Labels or Instructions (the question, announced once)
- 4.1.2 Name, Role, Value (the group's name; each tile carries its own checked)

### Motion

- **Enter:** None. Each tile and its control animate their own selection, on motion.duration.fast.
- **Exit:** None. Tiles do not animate in or out.
- **Reduced motion:** No layout motion at any setting. Under prefers-reduced-motion, each tile fades its color change on motion.duration-reduced.fast.

## Content guidelines

The label asks the question and the tiles answer it. Errors say what to choose.

- **Labels:** Ask the question or name the decision: "How should we send it?", "What are your interests?". Sentence case, no trailing colon.
- **Errors:** One message for the group, saying what to do: "Choose a delivery option", "Choose at least one interest".
- **Empty states:** Starts with nothing selected. At single a choice cannot be undone, so an optional group needs a "None" option.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `description` | `text` | — | `wrap`: wraps onto more lines |
| `items` | `items`: `choice-tile`, 1 or more | — | `wrap`: the items wrap onto more rows |

## Related components

- **Built from:** `choice-tile`, `field-label`, `field-message`
- **Instead, consider:** `radio-group`, `checkbox-group`
- **Often used with:** `icon`
- **Replaces:**
  - a grid of clickable div cards with a selected class and no group semantics
  - cards that each repeat the same radio name with no shared label

## Building it in code

- Let the group own the value, the name, required and validation; a tile never manages its own
- Lay the tiles out as a grid of equal columns that stretches each line to its tallest tile
- On a small screen use one column when any tile has a description, and two when none does
- Move the arrow keys in reading order, not by row and column

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `label` | string \| node | — | yes | The question, rendered as the nested FieldLabel and the group's accessible name through aria-labelledby. |
| `description` | node | — | no | Helper text for the whole group, shown under the question and read by assistive tech through aria-describedby, before any error. Use it for a detail that applies to every tile; a detail about one option goes on that tile. |
| `items` | slot of `choice-tile`, 1 or more | — | yes | The options, each a ChoiceTile, in order. They fill the columns and wrap onto further lines. |
| `selectionMode` | enum: 'single' \| 'multiple' | `single` | no | Whether people pick one tile (radios) or any number (checkboxes). Set here only; every tile reads it. |
| `columns` | enum: '1' \| '2' \| '3' \| '4' | `3` | no | Tiles across on a wide screen; 1 stacks them at every width. On a small screen 2, 3 and 4 become one column when tiles have descriptions, and two when they have labels only. |
| `value` | string \| string[] | — | no | The controlled selection: one option value at single, an array at multiple. The group owns it, and each tile's checked look is derived from it. Pair with onChange. |
| `defaultValue` | string \| string[] | — | no | Uncontrolled initial selection, in the same shape as value. Start empty to ask for a deliberate choice, and never pre-select a consent option. |
| `onChange` | (value: string \| string[], event) => void | — | no | Fires with the new value, one string at single and an array at multiple. A tile never owns its own. Keep it cheap at single, where selection follows focus. |
| `required` | boolean | `false` | no | Whether a choice must be made. Drives the FieldLabel's required marker and, at single, aria-required on the group. An optional single group needs a "None" option, because a radio cannot be deselected. |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | Scales the label and every tile together. |
| `name` | string | — | no | The shared control name. Required at single, where it makes the options exclusive. Optional at multiple, where it submits the set as one field. |
| `validation` | enum: 'default' \| 'error' | `default` | no | The group's validation status. error draws the danger border on every tile, shows validationMessage under them, and sets aria-invalid on the group. Set it here, never on one tile. |
| `validationMessage` | string \| node | — | no | The error text under the tiles at error, added to the group's aria-describedby after the description. Say how to fix it: "Choose a delivery option", never "Invalid". |
| `disabled` | boolean | `false` | no | Disables the whole set. To take one option out of play, set disabled on its tile. |

## Specs

Generated from the plan that builds the design-file component: 48 members. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every member |
| `container/label` | instance | every member |
| `container/descriptionCell` | frame | every member |
| `container/descriptionCell/descriptionLift` | frame | every member |
| `container/descriptionCell/description` | text | every member |
| `container/items` | slot | every member |
| `container/items/line` | frame | columns=3 or 2 or 4 |
| `container/items/line/tile1` | instance | columns=3 or 2 or 4 |
| `container/items/line/tile2` | instance | columns=3 or 2 or 4 |
| `container/items/line/tile3` | instance | columns=3 or 4 |
| `container/message` | instance | status=error |
| `container/items/stackedTile1` | instance | columns=1 |
| `container/items/stackedTile2` | instance | columns=1 |
| `container/items/stackedTile3` | instance | columns=1 |
| `container/items/line/tile4` | instance | columns=4 |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`.

**size=medium**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.0` | `space.100` | — | — | 120px (literal) | build width 800px (literal) |
| `container/descriptionCell` | `space.0` / `space.0` / `space.100` / `space.0` | computed: minus space.100, so the layers overlap | — | — | — | — |
| `container/descriptionCell/descriptionLift` | — | — | `space.050` | — | — | — |
| `container/items` | — | `space.150` | — | — | — | — |
| `container/items/line` | — | `space.150` | — | — | — | — |

**size=small**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.0` | `space.100` | — | — | 120px (literal) | build width 800px (literal) |
| `container/descriptionCell` | `space.0` / `space.0` / `space.100` / `space.0` | computed: minus space.100, so the layers overlap | — | — | — | — |
| `container/descriptionCell/descriptionLift` | — | — | `space.050` | — | — | — |
| `container/items` | — | `space.150` | — | — | — | — |
| `container/items/line` | — | `space.150` | — | — | — | — |

**size=large**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.0` | `space.100` | — | — | 120px (literal) | build width 800px (literal) |
| `container/descriptionCell` | `space.0` / `space.0` / `space.100` / `space.0` | computed: minus space.100, so the layers overlap | — | — | — | — |
| `container/descriptionCell/descriptionLift` | — | — | `space.050` | — | — | — |
| `container/items` | — | `space.150` | — | — | — | — |
| `container/items/line` | — | `space.150` | — | — | — | — |

### Type

Keyed by `size`.

| Members | Part | Text style |
| --- | --- | --- |
| size=medium | `container/descriptionCell/description` | `type.body.xs.default` |
| size=small | `container/descriptionCell/description` | `type.body.xs.default` |
| size=large | `container/descriptionCell/description` | `type.body.sm.default` |

### Color

Keyed by `columns`, `selectionMode`, `status`.

**columns=3, selectionMode=single, status=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=3, selectionMode=single, status=error**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=3, selectionMode=multiple, status=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=3, selectionMode=multiple, status=error**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=1, selectionMode=single, status=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=1, selectionMode=single, status=error**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=1, selectionMode=multiple, status=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=1, selectionMode=multiple, status=error**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=2, selectionMode=single, status=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=2, selectionMode=single, status=error**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=2, selectionMode=multiple, status=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=2, selectionMode=multiple, status=error**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=4, selectionMode=single, status=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=4, selectionMode=single, status=error**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=4, selectionMode=multiple, status=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

**columns=4, selectionMode=multiple, status=error**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/descriptionCell/description` | — | — | `color.text.secondary` | — |

### Nesting and properties

- `container/label` nests `field-label` at `size=medium, emphasis=primary, weight=bold, state=rest`; follows `size`; exposes `emphasis`, `weight`
- `container/items` is a slot, preferring `choice-tile`
- `container/items/line/tile1` nests `choice-tile` at `selection=unchecked, indicator=radio, size=medium, status=default, state=rest`; `selectionMode=single` takes `indicator=radio`, `selectionMode=multiple` takes `indicator=checkbox`; follows `size`, `status`
- `container/items/line/tile2` nests `choice-tile` at `selection=unchecked, indicator=radio, size=medium, status=default, state=rest`; `selectionMode=single` takes `indicator=radio`, `selectionMode=multiple` takes `indicator=checkbox`; follows `size`, `status`
- `container/items/line/tile3` nests `choice-tile` at `selection=unchecked, indicator=radio, size=medium, status=default, state=rest`; `selectionMode=single` takes `indicator=radio`, `selectionMode=multiple` takes `indicator=checkbox`; follows `size`, `status`
- `container/message` nests `field-message` at `status=error`; follows `status`
- `container/items/stackedTile1` nests `choice-tile` at `selection=unchecked, indicator=radio, size=medium, status=default, state=rest`; `selectionMode=single` takes `indicator=radio`, `selectionMode=multiple` takes `indicator=checkbox`; follows `size`, `status`
- `container/items/stackedTile2` nests `choice-tile` at `selection=unchecked, indicator=radio, size=medium, status=default, state=rest`; `selectionMode=single` takes `indicator=radio`, `selectionMode=multiple` takes `indicator=checkbox`; follows `size`, `status`
- `container/items/stackedTile3` nests `choice-tile` at `selection=unchecked, indicator=radio, size=medium, status=default, state=rest`; `selectionMode=single` takes `indicator=radio`, `selectionMode=multiple` takes `indicator=checkbox`; follows `size`, `status`
- `container/items/line/tile4` nests `choice-tile` at `selection=unchecked, indicator=radio, size=medium, status=default, state=rest`; `selectionMode=single` takes `indicator=radio`, `selectionMode=multiple` takes `indicator=checkbox`; follows `size`, `status`

| Property | Type | Default |
| --- | --- | --- |
| `description` | boolean | `false` |
| `↳ description text` | text | `Supporting text` |
| `items` | slot | — |

---

Generated from the `choice-tile-group` component definition.
