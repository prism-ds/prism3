# CardRow

> Cards of any kind in equal columns, with an optional title and a View all link.

- **ID:** `card-row`
- **Category:** layout
- **Status:** draft
- **Also known as:** card-group, card-grid, card-collection, product-row, product-grid

## Overview

A row of cards in equal columns: products, articles, places. It takes any card, as many as you give it, and a full row starts a new one, so a short last row keeps its size. The cards grow with the page: two, three or four across on a desktop and never more, two on a tablet, and one or two on a phone. A title and a View all link sit above it, both optional. The space between the cards is the brand's own setting.

- **Purpose:** Lay out cards of one kind in equal columns that adapt to the space, under an optional title and a View all link.
- **Use when:** A set of cards to browse, such as products, articles or places, where every card should be in view.
- **Avoid when:** Plain text items (list), one choice among options (choice-tile-group), a group of images with nothing to read or open (image), or rows of data to compare.

## Anatomy

Shown on the default member: layout `grid`.

1. **Container** — The row: the title line over the cards. It fills the width it is given and never clips, so a focus ring or a shadow on a card shows whole.
2. **Title row** (optional) — The title line: the title, then the link at the end edge. Shown by default.
3. **Title** — The title of the row. It wraps.
4. **End** (optional) — The end of the title line. It holds the View all link. Off by default.
5. **View all** — The link to the full collection: a Link, always underlined.
6. **Items** — The cards: a slot that holds the card grid. Emptying the slot removes the grid too; resetting it brings the grid back.
7. **Card grid: set columns here** — The card grid. Set Columns here: 2, 3 or 4 on a desktop, 2 on a tablet, 1 or 2 on a phone. A new row appears as cards are added.
8. **First card** — A placeholder for a card. Swap it for your own card, or duplicate it: either one keeps filling its column.
9. **Second card** — The second placeholder card.
10. **Third card** — The third placeholder card.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `layout` | `grid` | once, when authored | — |

## Usage guidelines

Use it for a set of cards people browse: products, articles, places. To change how many cards sit side by side, select the card grid inside the row and set Columns: 2, 3 or 4 on a desktop, 2 on a tablet, 1 or 2 on a phone. To add a card, swap a placeholder for your own or duplicate one, so it keeps filling its column. Use a List for plain text items, and ChoiceTile.Group to pick one of several.

**In RTL.** The layout mirrors: the start edge is on the right.

### Do

- Swap a placeholder for your card, or duplicate a card for more
- Select the card grid and set Columns again for each screen size you draw
- Use one kind of card in a row
- Choose a number of cards that fills the last row where you can

### Don't

- Drag a card in from Assets and leave it. It keeps its own width until you set it to Fill.
- Put more than four cards across. On a wide screen the cards grow.
- Mix cards with different jobs in one row. People compare what sits side by side.
- Put View all on a row that already shows everything. The link would lead to the same cards.

## Accessibility

- **Keyboard:** Tab moves to View all, then through the cards in order. The row adds no keys of its own.
- **Focus:** None of its own. The link and each card show their own focus ring, which the row never clips.
- **Screen readers:** A list (`<ul>`) named by its title. Each card is a list item with its own content and link.

  `aria-labelledby` on the list points at the title; with no title, `aria-label` names it. View all carries the title as visually hidden text, so it reads "View all new arrivals".

### WCAG

- 1.3.1 Info and Relationships (the cards are a list, and the title is a real heading that names it)
- 1.3.2 Meaningful Sequence (the cards read in the order they are given, across and then down)
- 1.4.10 Reflow (targets: at 320px the row is one or two columns and never scrolls sideways)
- 2.4.3 Focus Order (focus moves to View all, then through the cards in order)
- 2.4.4 Link Purpose (View all is read with the title after it)

### Motion

- **Enter:** None of its own.
- **Exit:** None of its own.
- **Reduced motion:** Nothing moves.

## Content guidelines

Keep the title short. Write "View all" in full and let the hidden text add what: "View all new arrivals".

- **Labels:** A title that names what the cards have in common, in a few words and sentence case: "New arrivals", "More like this".

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `items` | `region`, in the `items` part | — | `grow`: the component grows taller |
| `title` | `text` | — | `wrap`: wraps onto more lines |

## Related components

- **Built from:** `image`, `link`
- **Instead, consider:** `list`, `choice-tile-group`
- **Often used with:** `badge`, `button`, `skeleton`
- **Replaces:**
  - a frame of cards with a typed width each
  - a wrapping row whose last cards stretch

## Building it in code

- Render a `<ul>` as a CSS grid with `repeat(var(--columns), minmax(0, 1fr))`, and take the gap across and down from `grid.<breakpoint>.card-gap`
- Set the 768 and 1024 steps with container queries on the space the row sits in, page margins included, never on the viewport
- Let the row fill the page between its margins with no maximum width, and keep the same number of columns as it grows
- Give the media in a card an `aspect-ratio`, so the cards scale with their columns
- Leave `overflow` alone, so a card's focus ring and shadow show whole

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `items` | slot | — | yes | The cards, in order. Any card, all of one kind. There is no maximum. |
| `columns` | enum: '2' \| '3' \| '4' | `3` | no | Cards across once the row has 1024px of space or more. A row with 768px or more shows two. |
| `smallColumns` | enum: '1' \| '2' | `1` | no | Cards across while the row has less than 768px of space, as on a phone. One gives text room; two suits product images. |
| `title` | string \| node | — | no | The title above the cards. It names the list for assistive technology. |
| `headingLevel` | enum: 2 \| 3 \| 4 \| 5 \| 6 | `2` | no | The heading level of the title, matched to where the row sits in the page outline. |
| `viewAll` | { href: string; label?: string } | — | no | A link at the end of the title line, to the full collection. Its label is View all, and assistive technology also reads the title after it. It needs a title. |
| `aria-label` | string | — | no | The name of the list when there is no title. |

## Specs

Generated from the plan that builds the design-file component: 1 member. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every member |
| `container/titleRow` | frame | every member |
| `container/titleRow/title` | text | every member |
| `container/titleRow/end` | frame | every member |
| `container/titleRow/end/viewAll` | instance | every member |
| `container/items` | slot | every member |
| `container/items/Card grid: set Columns here` | frame | every member |
| `container/items/Card grid: set Columns here/firstCard` | instance | every member |
| `container/items/Card grid: set Columns here/secondCard` | instance | every member |
| `container/items/Card grid: set Columns here/thirdCard` | instance | every member |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by nothing: one row covers every member.

**every member**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.200` | — | — | — | build width 960px (literal) |
| `container/titleRow` | — | `space.250` | — | — | — | — |
| `container/titleRow/end` | — | `space.250` | — | — | — | — |
| `container/items/Card grid: set Columns here` | — | — | — | — | — | column gap `grid.md.card-gap`; row gap `grid.md.card-gap` |

### Type

Keyed by nothing: one row covers every member.

| Members | Part | Text style |
| --- | --- | --- |
| every member | `container/titleRow/title` | `type.title.lg.strong` |

### Color

Keyed by `layout`.

**layout=grid**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/titleRow/title` | — | — | `color.text.primary` | — |

### Nesting and properties

- `container/titleRow/end/viewAll` nests `link` at `style=inline, weight=default, size=medium, surface=default, tone=interactive, state=rest`
- `container/items` is a slot
- `container/items/Card grid: set Columns here/firstCard` nests `image` at `ratio=4:3, status=empty`
- `container/items/Card grid: set Columns here/secondCard` nests `image` at `ratio=4:3, status=empty`
- `container/items/Card grid: set Columns here/thirdCard` nests `image` at `ratio=4:3, status=empty`

| Property | Type | Default |
| --- | --- | --- |
| `title` | boolean | `true` |
| `↳ title text` | text | `Card row title` |
| `↳ view all` | boolean | `false` |
| `items` | slot | — |

---

Generated from the `card-row` component definition.
