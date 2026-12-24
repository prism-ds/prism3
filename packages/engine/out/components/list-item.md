# List.Item

> One list item: a bullet, number or icon at a fixed indent, then text that wraps under itself.

- **ID:** `list-item`
- **Category:** data
- **Status:** draft
- **Also known as:** list-row, bullet-item

## Overview

One item in a List: a marker in a fixed-width column, then short text that wraps under itself rather than under the marker. The marker is a bullet, a number or an icon, and it sits on the first line of the text however many lines the item runs to. The marker column has one width for each type, so the text of every item in a list starts at one edge. Used inside a List; the List sets the type and size of every item it holds.

- **Purpose:** Hold one item inside a List: a marker in a fixed column, then text that wraps under itself.
- **Use when:** Only inside a List. Use the List, which adds its items and sets their marker type and size.
- **Avoid when:** Content a writer edits as normal copy (use a native text list in the text itself), a choice the user makes (Select), a command (a menu), or a navigation link (NavItem).

## Anatomy

Shown on the default member: type `unordered`, size `medium`.

1. **Row** — The item: the marker column, then the text. Top-aligned, so a wrapping item keeps its marker on the first line.
2. **Marker box** — The marker column: one width per type, and one text line tall or as tall as its icon, so the marker sits on the first line and the text of every item in the list starts at one edge.
3. **Bullet** — The bullet: a round dot, in the icon color.
4. **Number** — The item's number, in the item's text style and color; the list counts it.
5. **Icon** — The icon marker, a check by default and swappable, in the icon color. Decorative: the text carries the meaning.
6. **Text cell** — Holds the text. Beside an icon taller than one line, the text starts lower so the icon stays centered on the first line.
7. **Label** — The item text. It fills the rest of the row and wraps under itself, never under the marker.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `type` | `unordered`, `ordered`, `icon` | once, when authored | Which marker the item shows. Set by the List from its own type; do not set it on an item inside a List. |
| `size` | `medium`, `x-small`, `small`, `large` | once, when authored | The text size, 12, 14, 16 or 18px, and the marker sized to it. Set by the List. |

## Usage guidelines

Use inside a List only. Each item is one short phrase or sentence after its marker. For several sentences, write a paragraph instead.

**In RTL.** The layout mirrors: the start edge is on the right. The icon does not mirror.

### Do

- Keep items short and parallel
- Put the words a reader scans for at the start of each item
- Let the List set every item's type and size

### Don't

- Mix types within one list
- Put the meaning of an item in its icon alone
- Make an item a link or a button; a list of links is a navigation, and a list of commands is a menu

## Accessibility

- **Focus:** None. An item is not focusable; a link inside it takes focus on its own.
- **Screen readers:** listitem (a native \<li>), inside the List's list

  None on the item: a native \<li> is a list item. An icon marker is aria-hidden="true". When an icon stands for a state (met, not met), the state is also in the item text or in visually hidden text, never in the icon alone.

### WCAG

- 1.3.1 Info and Relationships (each item is a list item, so its position and the count are announced)
- 1.4.1 Use of Color (an icon marker never carries meaning alone; the text does)
- 1.4.12 Text Spacing (the item wraps and grows; nothing has a fixed height)

### Motion

- **Enter:** None.
- **Exit:** None.
- **Reduced motion:** Nothing moves.

## Content guidelines

One phrase or sentence per item, sentence case, parallel with the items around it.

- **Labels:** Short and parallel: every item the same grammatical shape, sentence case. A phrase needs no closing period; full sentences take one each. Lead with the word that differs from the item before.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `children` | `richText` | 1 sentences | `wrap`: wraps onto more lines |
| `value` | `number` | — | — |

## Related components

- **Often used with:** `list`, `icon`
- **Replaces:**
  - a paragraph with a typed bullet character and spaces before it
  - an icon and a text box laid side by side by hand

## Building it in code

- Size the marker column in rem, wide enough for the list's longest number, so "10." never runs into the text when text is at 200%
- Draw the bullet with a border, not a background, which a contrast theme removes

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `children` | node | — | yes | The item text: a short phrase or sentence. It wraps under itself. Inline content such as a link is allowed; a block such as a second list is a nested list, indented by this item's marker column, so it starts at this item's text edge. |
| `type` | enum: 'unordered' \| 'ordered' \| 'icon' | `unordered` | no | Which marker the item shows. Set by the List from its own type; do not set it on an item inside a List. |
| `size` | enum: 'x-small' \| 'small' \| 'medium' \| 'large' | `medium` | no | The text size, 12, 14, 16 or 18px, and the marker sized to it. Set by the List. |
| `value` | number | — | no | In an ordered list, the number this item shows; the items after it count on from it. Leave it unset to let the list count. |
| `icon` | slot | — | no | The marker glyph when type is icon. A check by default. Decorative: the item text carries the meaning. |

## Specs

Generated from the plan that builds the design-file component: 12 members. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `row` | frame | every member |
| `row/markerBox` | frame | every member |
| `row/markerBox/bullet` | frame | type=unordered |
| `row/textCell` | frame | every member |
| `row/textCell/label` | text | every member |
| `row/markerBox/number` | text | type=ordered |
| `row/markerBox/icon` | swap | type=icon |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`, `type`.

**size=medium, type=unordered**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | `control.size.md.line-box` | `space.300` | — | — |
| `row/markerBox/bullet` | — | — | `space.100` | `space.100` | — | radius `radius.round` |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=x-small, type=unordered**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | `type.body.xs.line-box` | `space.200` | — | — |
| `row/markerBox/bullet` | — | — | `space.075` | `space.075` | — | radius `radius.round` |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=small, type=unordered**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | `control.size.sm.line-box` | `space.250` | — | — |
| `row/markerBox/bullet` | — | — | `space.075` | `space.075` | — | radius `radius.round` |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=large, type=unordered**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | `control.size.lg.line-box` | `space.400` | — | — |
| `row/markerBox/bullet` | — | — | `space.100` | `space.100` | — | radius `radius.round` |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=medium, type=ordered**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | `control.size.md.line-box` | `space.300` | — | — |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=x-small, type=ordered**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | `type.body.xs.line-box` | `space.200` | — | — |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=small, type=ordered**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | `control.size.sm.line-box` | `space.250` | — | — |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=large, type=ordered**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | `control.size.lg.line-box` | `space.400` | — | — |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=medium, type=icon**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | — | `space.500` | — | — |
| `row/markerBox/icon` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=x-small, type=icon**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | — | `space.300` | — | — |
| `row/markerBox/icon` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=small, type=icon**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | — | `space.400` | — | — |
| `row/markerBox/icon` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

**size=large, type=icon**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | — | `space.0` | — | — | 120px (literal) | build width 320px (literal) |
| `row/markerBox` | computed: max(0, one label line − icon.size.lg) ÷ 2 / — / — / — | — | — | `space.600` | — | — |
| `row/markerBox/icon` | — | — | `icon.size.lg` | `icon.size.lg` | — | — |
| `row/textCell` | computed: max(0, icon.size.lg − one label line) ÷ 2 / — / — / — | — | — | — | — | — |

### Type

Keyed by `size`.

| Members | Part | Text style |
| --- | --- | --- |
| size=medium | `row/textCell/label` | `type.body.md.default` |
| size=medium | `row/markerBox/number` | `type.body.md.default` |
| size=x-small | `row/textCell/label` | `type.body.xs.default` |
| size=x-small | `row/markerBox/number` | `type.body.xs.default` |
| size=small | `row/textCell/label` | `type.body.sm.default` |
| size=small | `row/markerBox/number` | `type.body.sm.default` |
| size=large | `row/textCell/label` | `type.body.lg.default` |
| size=large | `row/markerBox/number` | `type.body.lg.default` |

### Color

Keyed by `type`.

**type=unordered**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `row/markerBox/bullet` | `color.icon.primary` | — | — | — |
| `row/textCell/label` | — | — | `color.text.primary` | — |

**type=ordered**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `row/markerBox/number` | — | — | `color.text.primary` | — |
| `row/textCell/label` | — | — | `color.text.primary` | — |

**type=icon**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `row/markerBox/icon` | — | — | — | `color.icon.primary` |
| `row/textCell/label` | — | — | `color.text.primary` | — |

### Nesting and properties

- `row/markerBox/icon` is a swap slot, property `swap icon`, default `check`

| Property | Type | Default |
| --- | --- | --- |
| `label` | text | `List item` |
| `number` | text | `1.` |
| `swap icon` | instance swap | — |

---

Generated from the `list-item` component definition.
