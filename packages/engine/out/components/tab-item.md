# Tab.Item

> One trigger in a tab list. Selected, it shows an underline and switches the panel below.

- **ID:** `tab-item`
- **Category:** navigation
- **Status:** draft
- **Also known as:** tab-trigger, tab-item

## Overview

One trigger in a tab list. Selecting a tab shows its panel in place and hides the others; the page and the address do not change. A selected tab carries a 2px underline in the color of its label, and the label is set in the emphasis weight, so the state never rests on color alone. Every tab keeps the width of its bold label, so selecting a tab never moves the tabs beside it. At hover, an unselected tab shows a neutral bar where the selected underline would be. A tab can carry a leading icon and a count.

- **Purpose:** Show one panel in place when selected, as one trigger inside Tabs.
- **Use when:** Only inside Tabs. Use Tabs, which adds one tab per panel and sets the selected one.
- **Avoid when:** Changing the page or the address (a NavItem inside PageNav), or switching a value within the current view (SegmentedControl).

## Anatomy

Shown on the default variant: selection `unselected`, size `medium`.

1. **Container** — The tab body: a column with a minimum height, holding the label row above the underline. It hugs its label and paints nothing itself: no wash at hover or pressed.
2. **Content** — The label row: the optional leading icon, the label and the optional count, centered in the space above the underline.
3. **Leading visual** (optional) — An optional icon before the label.
4. **Label box** — Holds the label at the width of its selected weight: as wide as the widest of the bold reserve and the label, with the label centered.
5. **Reserve** — A zero-height frame that clips the bold copy of the label: it takes the bold width and shows nothing.
6. **Label reserve** — A hidden copy of the label in the selected weight, which holds each tab at its selected width so the tabs don't shift when the selection moves.
7. **Label** — The tab text, one line: regular when unselected, in the emphasis weight when selected.
8. **Count** (optional) — An optional count after the label, the shared count badge.
9. **Indicator** — The 2px bar along the tab's bottom edge. It is always there, so the label sits in the same place in both states. A selected tab paints it in its label's color; an unselected tab paints it in a neutral border color at hover and pressed only, a lighter preview of where the selected bar would go.
10. **Focus ring** — The shared focus ring, drawn inside the whole tab's edge while it has keyboard focus, so it never covers the next tab and stays whole when the list scrolls. It can sit on a different tab from the selected one.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `selection` | `unselected`, `selected` | at runtime | Set by `selected`. Whether this tab is the selected one. Set by the tab list from its value; do not set it on a tab inside a list. |
| `size` | `medium`, `small`, `large` | once, when authored | Tab height, padding and label type. Medium clears 44px on comfortable and spacious density. |

### States

`rest`, `hover`, `pressed`, `focus-visible`, `disabled`

## Usage guidelines

Use inside Tabs only. A tab names one panel of related content; selecting it shows that panel in place.

**In RTL.** The layout mirrors: the start edge is on the right. An icon in the leading visual flips only if it points a direction, such as an arrow.

### Do

- Keep labels short, parallel nouns
- Use nouns, not verbs ("Activity", not "View activity")

### Don't

- Use a tab to go to another page; that is a link in PageNav
- Set selected on a tab inside a list by hand
- Wrap a label onto a second line to make room; shorten it, or reconsider how many tabs the list needs

## Accessibility

- **Keyboard:** Owned by the tab list: arrow keys move between tabs, Home and End go to the first and last, and Tab moves on into the panel.
- **Focus:** The focus ring is drawn inside the focused tab's edge. It marks the focused tab, which can differ from the selected tab when activation is manual.
- **Screen readers:** tab (a \<button role="tab">) inside a role="tablist"; aria-selected on every tab and aria-controls naming its panel

  aria-selected="true" or "false" on every tab, and aria-controls pointing at its panel. An icon-only tab needs a Tooltip in label mode, which names it. A count is part of the accessible name.

### WCAG

- 4.1.2 Name, Role, Value (the tab role and its selected state)
- 1.4.1 Use of Color (selected is the underline as well as the text color)
- 1.4.11 Non-text Contrast (targets 3:1 for the underline against the page)
- 2.4.13 Focus Appearance (the shared focus ring, as intent)
- 2.5.8 Target Size (Minimum) (24×24 — small is 36px tall, 28px at compact density)
- 2.5.5 Target Size (Enhanced) (44×44, as intent — medium clears 44px at comfortable and spacious density and misses it at compact; small clears it only at spacious)

### Motion

- **Enter:** None. On selection the underline slides from the previous tab to this one, on motion.preset.move.
- **Exit:** None.
- **Reduced motion:** Under prefers-reduced-motion the underline snaps to the selected tab, and the incoming panel fades in on motion.preset.crossfade.duration-reduced.

## Content guidelines

One or two words, a noun, sentence case.

- **Labels:** A short noun, one or two words, parallel with the other tabs ("Overview", "Reviews", "Shipping"). Not a verb phrase.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `label` | `text` | 2 words | `grow`: stays on one line, and the component widens |
| `count` | `number` | — | — |

## Related components

- **Built from:** `badge`, `focus-ring`
- **Often used with:** `tabs`, `icon`
- **Replaces:**
  - a styled button that shows and hides a div with no tab semantics

## Building it in code

- Let the tab list set selected from its value
- Set the height as a minimum, so a label that wraps is not cut off

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `label` | string | — | yes | The tab text: a short noun, one or two words. One line; a tab list that runs out of room scrolls first, and a label wraps only when its one tab is still wider than the list. |
| `value` | string | — | yes | The key that ties this tab to its panel. The tab list selects by key, never by position. |
| `selected` | boolean | `false` | no | Whether this tab is the selected one. Set by the tab list from its value; do not set it on a tab inside a list. |
| `leadingIcon` | slot | — | no | An icon before the label. Decorative when a label is present. |
| `count` | number | — | no | A count after the label, drawn as a count badge and read as part of the tab name, such as "Reviews, 12". |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | Tab height, padding and label type. Medium clears 44px on comfortable and spacious density. |
| `disabled` | boolean | `false` | no | Dims the tab and skips it during arrow-key movement. A click on it selects nothing, with aria-disabled too, which blocks nothing by itself. |

## Specs

Generated from the plan that builds the design-file component: 30 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every variant |
| `container/content` | frame | every variant |
| `container/content/leadingVisual` | swap | every variant |
| `container/content/labelBox` | frame | every variant |
| `container/content/labelBox/reserve` | frame | every variant |
| `container/content/labelBox/reserve/labelReserve` | text | every variant |
| `container/content/labelBox/label` | text | every variant |
| `container/content/count` | instance | every variant |
| `container/indicator` | frame | every variant |
| `container/focusRing` | instance | state=focus-visible |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`.

**size=medium**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.0` / `space.0` / `border-width.thick` / `space.0` | — | — | — | — | min height `size.md.height` |
| `container/content` | `space.0` / `space.200` / `space.0` / `space.200` | `space.100` | — | — | — | — |
| `container/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/content/labelBox/reserve` | — | — | `space.0` | — | — | — |
| `container/indicator` | — | — | `border-width.thick` | — | — | top stroke `border-width.none`; right stroke `border-width.none`; bottom stroke `border-width.thick`; left stroke `border-width.none` |

**size=small**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.0` / `space.0` / `border-width.thick` / `space.0` | — | — | — | — | min height `size.sm.height` |
| `container/content` | `space.0` / `space.150` / `space.0` / `space.150` | `space.075` | — | — | — | — |
| `container/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/content/labelBox/reserve` | — | — | `space.0` | — | — | — |
| `container/indicator` | — | — | `border-width.thick` | — | — | top stroke `border-width.none`; right stroke `border-width.none`; bottom stroke `border-width.thick`; left stroke `border-width.none` |

**size=large**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.0` / `space.0` / `border-width.thick` / `space.0` | — | — | — | — | min height `size.lg.height` |
| `container/content` | `space.0` / `space.250` / `space.0` / `space.250` | `space.100` | — | — | — | — |
| `container/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/content/labelBox/reserve` | — | — | `space.0` | — | — | — |
| `container/indicator` | — | — | `border-width.thick` | — | — | top stroke `border-width.none`; right stroke `border-width.none`; bottom stroke `border-width.thick`; left stroke `border-width.none` |

### Type

Keyed by `size`, `selection`.

| Variants | Part | Text style |
| --- | --- | --- |
| size=medium, selection=unselected | `container/content/labelBox/reserve/labelReserve` | `type.label.md.emphasis` |
| size=medium, selection=unselected | `container/content/labelBox/label` | `type.label.md.default` |
| size=small, selection=unselected | `container/content/labelBox/reserve/labelReserve` | `type.label.sm.emphasis` |
| size=small, selection=unselected | `container/content/labelBox/label` | `type.label.sm.default` |
| size=large, selection=unselected | `container/content/labelBox/reserve/labelReserve` | `type.label.lg.emphasis` |
| size=large, selection=unselected | `container/content/labelBox/label` | `type.label.lg.default` |
| size=medium, selection=selected | `container/content/labelBox/reserve/labelReserve` | `type.label.md.emphasis` |
| size=medium, selection=selected | `container/content/labelBox/label` | `type.label.md.emphasis` |
| size=small, selection=selected | `container/content/labelBox/reserve/labelReserve` | `type.label.sm.emphasis` |
| size=small, selection=selected | `container/content/labelBox/label` | `type.label.sm.emphasis` |
| size=large, selection=selected | `container/content/labelBox/reserve/labelReserve` | `type.label.lg.emphasis` |
| size=large, selection=selected | `container/content/labelBox/label` | `type.label.lg.emphasis` |

### Color

Keyed by `selection`, `state`.

**selection=unselected, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |

**selection=unselected, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/indicator` | — | `color.border.secondary` | — | — |

**selection=unselected, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/indicator` | — | `color.border.secondary` | — | — |

**selection=unselected, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |

**selection=unselected, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/content/leadingVisual` | — | — | — | `color.disabled.icon` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.disabled.text` | — |
| `container/content/labelBox/label` | — | — | `color.disabled.text` | — |

**selection=selected, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/content/leadingVisual` | — | — | — | `color.interactive.primary.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.primary.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.primary.text.rest` | — |
| `container/indicator` | — | `color.interactive.primary.indicator.rest` | — | — |

**selection=selected, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/content/leadingVisual` | — | — | — | `color.interactive.primary.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.primary.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.primary.text.hover` | — |
| `container/indicator` | — | `color.interactive.primary.indicator.hover` | — | — |

**selection=selected, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/content/leadingVisual` | — | — | — | `color.interactive.primary.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.primary.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.primary.text.pressed` | — |
| `container/indicator` | — | `color.interactive.primary.indicator.pressed` | — | — |

**selection=selected, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/content/leadingVisual` | — | — | — | `color.interactive.primary.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.primary.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.primary.text.rest` | — |
| `container/indicator` | — | `color.interactive.primary.indicator.rest` | — | — |

**selection=selected, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/content/leadingVisual` | — | — | — | `color.disabled.icon` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.disabled.text` | — |
| `container/content/labelBox/label` | — | — | `color.disabled.text` | — |
| `container/indicator` | — | `color.disabled.border` | — | — |

### Nesting and properties

- `container/content/leadingVisual` is a swap slot, property `↳ swap leading icon`, shown by `leading icon`
- `container/content/count` nests `badge` at `type=count, style=contained, size=medium, emphasis=bold, tone=neutral`
- `container/focusRing` nests `focus-ring` at `surface=default`

| Property | Type | Default |
| --- | --- | --- |
| `label` | text | `Tab` |
| `leading icon` | boolean | `false` |
| `↳ swap leading icon` | instance swap | — |
| `count` | boolean | `false` |

---

Generated from the `tab-item` component definition.
