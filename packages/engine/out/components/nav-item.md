# NavItem

> One destination in a navigation, neutral at rest, with a bar on the item for the current page.

- **ID:** `nav-item`
- **Category:** navigation
- **Status:** draft
- **Also known as:** nav-link, navigation-item, header-menu-item, side-nav-link, tab-nav

## Overview

One destination in a navigation: a header, a page navigation, a side navigation or a mobile drawer. The whole item is the link. It is neutral at rest and steps its text color at hover. The current page carries a 2px bar on the item and a bold label, never color alone, and every item keeps the width of its bold label, so marking one current never moves its neighbors. Horizontal items sit in a row with the bar along the bottom edge, a clear gap below the label. Vertical items fill their column, with the bar along the start edge and a light tint behind the current one. A vertical item can open a second level: it shows a chevron and expands in place. A horizontal item can open a menu of links: it shows a small arrow after its label, down when closed and up when open, and stays the same height as the items beside it. Every item in a list shares one height, inset and type, so plain and expandable rows line up.

- **Purpose:** Show one destination in a navigation, with the current page marked by a bar on the item, a bold label and `aria-current="page"`.
- **Use when:** A row of a navigation that has a current location: a header item (horizontal), including one that opens a menu of links, a page navigation item (horizontal, usually through PageNav), or a side navigation or mobile drawer row (vertical), including a row that expands to a second level.
- **Avoid when:** A link in running text, a standalone link or a footer list with no current page (use Link), a breadcrumb ancestor (use Breadcrumbs), a panel that switches in place (use Tabs), a command (use Menu), or an action in a navigation column (use Button). For a row of sibling pages, generate PageNav, which places the items.

## Anatomy

Shown on the default variant: orientation `horizontal`, selection `unselected`, expansion `none`.

1. **Container** — The item: the whole box is the link. Horizontal items hug their label and any arrow; vertical items stretch to their column, the chevron at the end. A current vertical item shows a 2px edge at its start and a light tint.
2. **Content** — The optional leading icon, the label and the optional count.
3. **Leading visual** (optional) — An optional icon before the label: 16px on a horizontal item, 20px on a vertical one.
4. **Label box** — Holds the label at the width of its bold weight, so marking an item current never moves the items beside it.
5. **Reserve** — A zero-height frame that clips the bold copy of the label: it takes the bold width and shows nothing.
6. **Label reserve** — A hidden copy of the label in the bold weight, which holds each item at its current width.
7. **Label** — The destination's name in the neutral text color: regular, or bold on the current item.
8. **Count** (optional) — An optional count after the label, the shared count badge.
9. **Collapsed glyph** — The down arrow of a closed item: at the end of the row on a vertical item with a second level, and after the label and count, smaller, on a horizontal item with a menu.
10. **Expanded glyph** — The up arrow of an open item, in the same place and at the same size as the down arrow.
11. **Bar** — The current page's 2px bar along the bottom edge of a horizontal item, a clear gap below the label. Out of the flow, so the item keeps its size.
12. **Focus ring** — The shared focus ring, drawn inside the item's edge on keyboard focus, so items that touch never clip it. It is a ring, not a bar, so it never reads as the current page.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `orientation` | `horizontal`, `vertical` | once, when authored | Horizontal for a header or a page navigation, vertical for a side navigation or a drawer. Set by the navigation that holds the item. |
| `selection` | `unselected`, `selected` | at runtime | Set by `current`. Marks the page the user is on: the bar, the bold label and aria-current="page". Also set it on a horizontal item whose menu holds the current page, open or closed: the item then carries aria-current="true". Usually set from the route by the navigation that holds the item. |
| `expansion` | `none`, `collapsed`, `expanded` | at runtime | Set by `expanded` and `defaultExpanded`. |

### States

`rest`, `hover`, `pressed`, `focus-visible`

## Usage guidelines

Use Nav items for every destination in a navigation that marks the current page: a header, a page navigation, a side navigation or a mobile drawer. Use horizontal items in a row and vertical items in a column. When a horizontal item opens a menu of links, set its expansion to collapsed, or to expanded to show the menu open; only the arrow changes. Build every row of a drawer from vertical Nav items, plain and expandable alike, so they line up. Use Link for a link in running text, a standalone link on its own line or a footer list with no current page, Tabs to switch panels in place, and Menu for commands.

**In RTL.** The layout mirrors: the start edge is on the right. An icon in the leading visual flips only if it points a direction, such as an arrow. The collapsed and expanded glyphs do not mirror.

### Do

- Mark the page the user is on as the current item
- Use each destination's page title as its label
- Build every row of a drawer from vertical Nav items
- Move items that do not fit in a horizontal row into a More disclosure
- Mark a horizontal item as current when the current page is inside its menu, open or closed
- Make a section's own page the first link in its menu, so the whole item can be one button

### Don't

- Mix Accordion headers and Link rows in one drawer; they do not line up
- Disable an item; leave the destination out instead
- Make more than one item current at the page level
- Use a Nav item for an action in place; that is a button

## Accessibility

- **Keyboard:** Tab moves through the items in order; Enter follows a link. Space or Enter opens or closes a second level or a menu, and Escape closes an open menu and returns focus to its button. Tabbing out of the menu, or a press outside it, closes it too, and focus stays where it went. An item that is both a page and a menu has two Tab stops, the link and then the arrow button. No arrow keys.
- **Focus:** The shared focus ring, drawn inside the item's edge at `:focus-visible`. It is a ring, not a bar, so it never reads as the current page.
- **Screen readers:** listitem holding a link (a real `<a href>` that fills the item); an item that only opens a second level or a menu is a button with `aria-expanded`

  aria-current="page" on the current page's link, never on the list item; aria-current="true" for the section the current page sits inside. A second level is a button with aria-expanded and aria-controls naming the nested list, never role=menu. A horizontal item that only opens a menu is one button with aria-expanded and aria-controls; one that is also a page is a link plus a separate arrow button named for the section, such as "Products menu". Neither takes aria-haspopup: the menu is a list of links. When the current page is inside that menu, the item carries aria-current="true", open or closed, and the page's own link inside keeps aria-current="page". A count is part of the item's name. The chevron and icons are aria-hidden. The label and the arrow button's name are translated; in right-to-left text the vertical edge moves to the right and the chevron and icon swap sides.

### WCAG

- 1.3.1 Info and Relationships (each destination is a list item in a named navigation)
- 1.4.1 Use of Color (the current page carries a bar and a bold label, not only a color)
- 1.4.3 Contrast (targets 4.5:1 for the label against the page, at rest and when current)
- 1.4.11 Non-text Contrast (targets 3:1 for the current-page line, horizontal and vertical, on background.primary, background.secondary, background.tertiary, foreground.primary, foreground.secondary, foreground.tertiary and foreground.raised; the vertical line is measured against its selection tint on each)
- 2.4.4 Link Purpose (the label is the destination's name)
- 2.4.7 Focus Visible (the shared focus ring, distinct from the bar)
- 2.4.8 Location (the current page is marked)
- 2.5.8 Target Size (Minimum) (the whole item is the target, at least 44px tall on comfortable and spacious density; a separate arrow button is about 40px wide, 34px on compact)
- 4.1.2 Name, Role, Value (the link role, and the expanded state of a second level or a menu)

### Motion

- **Enter:** None. At hover and press the text color steps on motion.duration.fast. A second level opens with Accordion's height motion and the chevron turns with it. A horizontal item's arrow turns up on motion.preset.move, and its menu plays the popover/open pattern.
- **Exit:** None. A second level closes with Accordion's height motion. A horizontal item's arrow turns back on motion.preset.move, and its menu plays the popover/close pattern.
- **Reduced motion:** The color changes on motion.duration-reduced.fast, and a second level opens and closes without the height motion. The arrow swaps without turning, and a horizontal item's menu fades only, with no scale.

## Content guidelines

Page titles, one to three words, sentence case. Horizontal labels stay on one line; vertical labels wrap to two lines at most.

- **Labels:** One to three words, noun-led, matching the destination's page title, in sentence case: "Orders", "Account settings". Never write "current" or "you are here" into the label.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `label` | `text` | 3 words | `wrap`: wraps onto more lines |
| `href` | `url` | — | — |
| `count` | `number` | — | — |

## Related components

- **Built from:** `badge`, `focus-ring`
- **Instead, consider:** `link`
- **Often used with:** `page-nav`, `icon`, `tabs`
- **Replaces:**
  - a body link reused as a navigation row with a current state
  - a drawer built from Accordion headers and Link rows
  - role="menu" or roving tabindex on a site navigation
  - a current page told apart by color alone

## Building it in code

- Put aria-current on the link, not the list item
- Use a disclosure button for a second level, not a menu
- Open a horizontal item's menu on click, Enter or Space, never on hover alone; Escape closes it and returns focus to the button
- When an item is both a page and a menu, render the link and a separate arrow button named for the section
- Put `aria-current="true"` on the item whose menu holds the current page, and `aria-current="page"` on that page's link inside
- A contrast theme hides the current page's mark. Under @media (forced-colors: active), draw its bar, underline or border in CanvasText, and any transparent border on the other items in Canvas

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `label` | string | — | yes | The destination's name, as its page titles itself. One to three words. |
| `href` | string | — | yes | The destination's address. The current item keeps its href, so it stays a link. An item that only opens a second level or a menu is a button and has none. |
| `current` | boolean | `false` | no | Marks the page the user is on: the bar, the bold label and aria-current="page". Also set it on a horizontal item whose menu holds the current page, open or closed: the item then carries aria-current="true". Usually set from the route by the navigation that holds the item. |
| `orientation` | enum: 'horizontal' \| 'vertical' | `horizontal` | no | Horizontal for a header or a page navigation, vertical for a side navigation or a drawer. Set by the navigation that holds the item. |
| `expanded` | boolean | — | no | For an item that opens something: whether a vertical item's second level, or a horizontal item's menu, is open. Leave it unset on an item that opens nothing; it then shows no arrow. |
| `defaultExpanded` | boolean | `false` | no | Whether a vertical item's second level or a horizontal item's menu starts open, when the item manages its own state. |
| `onExpandedChange` | function | — | no | Called with the new value when a person opens or closes the second level or the menu. |
| `children` | slot | — | no | The second level: further Nav items, revealed when the item expands. Vertical items only. |
| `leadingIcon` | slot | — | no | An icon before the label, 16px on a horizontal item and 20px on a vertical one. Decorative: the label carries the meaning. Common in a side navigation. |
| `count` | number | — | no | A count after the label, drawn as a count badge and read as part of the item's name, such as "Inbox, 3 unread". |
| `asChild` | boolean | `false` | no | Merges the item's styling and accessibility onto a router's link child, so one anchor renders and the component depends on no router. |

## Specs

Generated from the plan that builds the design-file component: 48 variants. Values are token names; a px value appears only where the build writes a number.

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
| `container/focusRing` | instance | state=focus-visible |
| `container/collapsedGlyph` | instance | expansion=collapsed |
| `container/expandedGlyph` | instance | expansion=expanded |
| `container/bar` | frame | 12 of 48 variants |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `orientation`, `selection`.

**orientation=horizontal, selection=unselected**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.100` | — | — | — | min height `size.md.min-height`; stroke `border-width.none` |
| `container/content` | — | `space.100` | — | — | — | — |
| `container/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/content/labelBox/reserve` | — | — | `space.0` | — | — | — |
| `container/collapsedGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/expandedGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**orientation=horizontal, selection=selected**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.100` | — | — | — | min height `size.md.min-height`; stroke `border-width.none` |
| `container/content` | — | `space.100` | — | — | — | — |
| `container/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/content/labelBox/reserve` | — | — | `space.0` | — | — | — |
| `container/bar` | — | — | `border-width.thick` | — | — | — |
| `container/collapsedGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/expandedGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**orientation=vertical, selection=unselected**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.150` / `space.200` / `space.150` / `space.200` | `space.100` | — | — | — | min height `size.md.min-height`; stroke `border-width.none` |
| `container/content` | — | `space.100` | — | — | — | — |
| `container/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/content/labelBox/reserve` | — | — | `space.0` | — | — | — |
| `container/collapsedGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/expandedGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**orientation=vertical, selection=selected**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.150` / `space.200` / `space.150` / `space.200` | `space.100` | — | — | — | min height `size.md.min-height`; top stroke `border-width.none`; right stroke `border-width.none`; bottom stroke `border-width.none`; left stroke `border-width.thick` |
| `container/content` | — | `space.100` | — | — | — | — |
| `container/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/content/labelBox/reserve` | — | — | `space.0` | — | — | — |
| `container/collapsedGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/expandedGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

### Type

Keyed by `selection`.

| Variants | Part | Text style |
| --- | --- | --- |
| selection=unselected | `container/content/labelBox/reserve/labelReserve` | `type.label.md.emphasis` |
| selection=unselected | `container/content/labelBox/label` | `type.label.md.default` |
| selection=selected | `container/content/labelBox/reserve/labelReserve` | `type.label.md.emphasis` |
| selection=selected | `container/content/labelBox/label` | `type.label.md.emphasis` |

### Color

Keyed by `orientation`, `selection`, `expansion`, `state`.

**orientation=horizontal, selection=unselected, expansion=none, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |

**orientation=horizontal, selection=unselected, expansion=none, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |

**orientation=horizontal, selection=unselected, expansion=none, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |

**orientation=horizontal, selection=unselected, expansion=none, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |

**orientation=horizontal, selection=unselected, expansion=collapsed, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=horizontal, selection=unselected, expansion=collapsed, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.hover` |

**orientation=horizontal, selection=unselected, expansion=collapsed, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.pressed` |

**orientation=horizontal, selection=unselected, expansion=collapsed, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=horizontal, selection=unselected, expansion=expanded, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=horizontal, selection=unselected, expansion=expanded, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.hover` |

**orientation=horizontal, selection=unselected, expansion=expanded, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.pressed` |

**orientation=horizontal, selection=unselected, expansion=expanded, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=horizontal, selection=selected, expansion=none, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/bar` | `color.interactive.primary.indicator.rest` | — | — | — |

**orientation=horizontal, selection=selected, expansion=none, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/bar` | `color.interactive.primary.indicator.hover` | — | — | — |

**orientation=horizontal, selection=selected, expansion=none, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/bar` | `color.interactive.primary.indicator.pressed` | — | — | — |

**orientation=horizontal, selection=selected, expansion=none, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/bar` | `color.interactive.primary.indicator.rest` | — | — | — |

**orientation=horizontal, selection=selected, expansion=collapsed, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/bar` | `color.interactive.primary.indicator.rest` | — | — | — |

**orientation=horizontal, selection=selected, expansion=collapsed, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/bar` | `color.interactive.primary.indicator.hover` | — | — | — |

**orientation=horizontal, selection=selected, expansion=collapsed, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/bar` | `color.interactive.primary.indicator.pressed` | — | — | — |

**orientation=horizontal, selection=selected, expansion=collapsed, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/bar` | `color.interactive.primary.indicator.rest` | — | — | — |

**orientation=horizontal, selection=selected, expansion=expanded, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/bar` | `color.interactive.primary.indicator.rest` | — | — | — |

**orientation=horizontal, selection=selected, expansion=expanded, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/bar` | `color.interactive.primary.indicator.hover` | — | — | — |

**orientation=horizontal, selection=selected, expansion=expanded, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/bar` | `color.interactive.primary.indicator.pressed` | — | — | — |

**orientation=horizontal, selection=selected, expansion=expanded, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/bar` | `color.interactive.primary.indicator.rest` | — | — | — |

**orientation=vertical, selection=unselected, expansion=none, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |

**orientation=vertical, selection=unselected, expansion=none, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |

**orientation=vertical, selection=unselected, expansion=none, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |

**orientation=vertical, selection=unselected, expansion=none, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |

**orientation=vertical, selection=unselected, expansion=collapsed, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=vertical, selection=unselected, expansion=collapsed, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.hover` |

**orientation=vertical, selection=unselected, expansion=collapsed, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.pressed` |

**orientation=vertical, selection=unselected, expansion=collapsed, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=vertical, selection=unselected, expansion=expanded, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=vertical, selection=unselected, expansion=expanded, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.hover` |

**orientation=vertical, selection=unselected, expansion=expanded, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.pressed` |

**orientation=vertical, selection=unselected, expansion=expanded, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=vertical, selection=selected, expansion=none, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.rest` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |

**orientation=vertical, selection=selected, expansion=none, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.hover` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |

**orientation=vertical, selection=selected, expansion=none, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.pressed` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |

**orientation=vertical, selection=selected, expansion=none, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.rest` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |

**orientation=vertical, selection=selected, expansion=collapsed, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.rest` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=vertical, selection=selected, expansion=collapsed, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.hover` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.hover` |

**orientation=vertical, selection=selected, expansion=collapsed, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.pressed` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.pressed` |

**orientation=vertical, selection=selected, expansion=collapsed, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.rest` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/collapsedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=vertical, selection=selected, expansion=expanded, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.rest` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

**orientation=vertical, selection=selected, expansion=expanded, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.hover` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.hover` |

**orientation=vertical, selection=selected, expansion=expanded, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.pressed` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.pressed` |

**orientation=vertical, selection=selected, expansion=expanded, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.subtle-fill.selected` | `color.interactive.primary.indicator.rest` | — | — |
| `container/content/leadingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |
| `container/content/labelBox/reserve/labelReserve` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/content/labelBox/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/expandedGlyph` | — | — | — | `color.interactive.neutral.icon.rest` |

### Nesting and properties

- `container/content/leadingVisual` is a swap slot, property `↳ swap leading icon`, shown by `leading icon`
- `container/content/count` nests `badge` at `type=count, style=contained, size=medium, emphasis=bold, tone=neutral`
- `container/focusRing` nests `focus-ring` at `surface=default`
- `container/collapsedGlyph` nests `icon/chevron-down`
- `container/expandedGlyph` nests `icon/chevron-up`

| Property | Type | Default |
| --- | --- | --- |
| `label` | text | `Nav item` |
| `leading icon` | boolean | `false` |
| `↳ swap leading icon` | instance swap | — |
| `count` | boolean | `false` |

---

Generated from the `nav-item` component definition.
