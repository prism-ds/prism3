# CodeInput.Cell

> One cell of a code input: a box holding one character of the code. Used only inside a code input.

- **ID:** `code-input-cell`
- **Category:** form
- **Status:** draft
- **Also known as:** code-cell, otp-cell

## Overview

One cell of a code input: a box that shows one character of the code. It is drawn, not typed into: the code input holds one real input, and each cell shows the character at its place. The active cell, where the next character goes, carries the focus edge and the caret. A cell in error takes the danger border. Used only inside a code input, which sets every cell from its input.

- **Purpose:** Show one character of a one-time code inside a code input.
- **Use when:** Only inside a CodeInput. Use the CodeInput, which adds one cell per character and sets the active one.
- **Avoid when:** Anywhere outside a code input: a single character field is a text field, and a code is always one code input.

## Anatomy

Shown on the default variant: size `medium`, style `outline`, status `default`.

1. **Container** — The cell: one box per character, as wide and tall as its size sets. Set to fill, it shares the row with the other cells and stops at 32px wide.
2. **Content** — Centers the character, or the caret on the active empty cell.
3. **Caret** — The insertion point on the active empty cell, in the character's color, as tall as the character.
4. **Digit** — The character, in its size's text style, centered in the cell. Tabular lining figures in code, so every digit is one width and stands at cap height.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `size` | `medium`, `small`, `large`, `x-large` | once, when authored | The cell size and its character size. Set by the code input. |
| `style` | `outline` | once, when authored | — |
| `status` | `default`, `error` | at runtime | Set by `validation`. The validation status. error draws the danger border on the cell at every state but disabled; default is neutral. Set by the code input. |

### States

`rest`, `hover`, `filled`, `focus-visible`, `focus-visible-filled`, `disabled`

## Usage guidelines

Use inside CodeInput only, one cell per character of the code. In a design, add or remove cells in the code input's cell slot and set each cell to match the field: its status to error when the field is in error, its state to disabled when the field is disabled. In code, the code input sets every cell.

### Do

- Set every cell's status to error when the code input is in error
- Set every cell to disabled when the code input is disabled

### Don't

- Place a cell outside a code input
- Build a code input from separate inputs, one per cell

## Accessibility

- **Keyboard:** None of its own: the code input's input takes every key.
- **Focus:** Never focused itself. While the code input's input has focus, the active cell draws the 2px focus edge in place of its border: from the outer edge, at the cell's own radius, with no ring and no gap, and the cell keeps its size (in CSS, an outline of the focus width at a negative offset of the same width, in the focus color), boundary ≥3:1 (1.4.11). It doesn't meet 2.4.13 (AAA). With the underline Field style, the line thickens to 2px and the shared focus ring sits 2px outside the cell.
- **Screen readers:** none: an aria-hidden drawing; the code input's one input carries the role, the name and the value

  aria-hidden="true". A screen reader meets the code input's one input and its whole value, never a cell.

### WCAG

- 1.4.11 Non-text Contrast (targets 3:1 for the cell border against the page)
- 2.4.7 Focus Visible (the focus edge on the active cell)

### Motion

- **Enter:** None.
- **Exit:** None.
- **Reduced motion:** The caret does not blink; the focus edge and borders change at once, with no transition.

## Content guidelines

One character per cell.

- **Labels:** None of its own. The code input's label names the whole code, and a screen reader never meets a cell. A cell shows one character: a digit, or a letter in a code that allows letters.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `digit` | `text` | 1 character | `scroll`: stays on one line, text past the edge is not shown, and the input scrolls as you type; no ellipsis |

## Related components

- **Often used with:** `code-input`
- **Replaces:**
  - one input per character of a one-time code

## Building it in code

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `digit` | string | — | no | The character this cell shows: one digit, or one letter in a code that allows letters. Empty until the user reaches it. |
| `size` | enum: 'small' \| 'medium' \| 'large' \| 'x-large' | `medium` | no | The cell size and its character size. Set by the code input. |
| `isActive` | boolean | `false` | no | Whether this is the cell the next character goes into while the input has focus. Set by the code input. |
| `validation` | enum: 'default' \| 'error' | `default` | no | The validation status. error draws the danger border on the cell at every state but disabled; default is neutral. Set by the code input. |
| `disabled` | boolean | `false` | no | Whether the code input is disabled. Set by the code input. |

## Specs

Generated from the plan that builds the design-file component: 48 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every variant |
| `container/content` | frame | every variant |
| `container/content/digit` | text | state=filled or focus-visible-filled |
| `container/content/caret` | frame | state=focus-visible |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`, `state`.

**size=medium, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 48px (literal); build height 56px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=medium, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 48px (literal); build height 56px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=medium, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 48px (literal); build height 56px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=medium, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 1px (derived: padding + border) | — | — | — | 32px (literal) | build width 48px (literal); build height 56px (literal); radius `radius.md`; stroke `focus.ring.width` |
| `container/content` | `space.0` | — | — | — | — | — |
| `container/content/caret` | — | — | `icon.size.sm` | `border-width.hairline` | — | — |

**size=medium, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 1px (derived: padding + border) | — | — | — | 32px (literal) | build width 48px (literal); build height 56px (literal); radius `radius.md`; stroke `focus.ring.width` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=medium, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 48px (literal); build height 56px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=small, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 44px (literal); build height 44px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=small, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 44px (literal); build height 44px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=small, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 44px (literal); build height 44px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=small, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 1px (derived: padding + border) | — | — | — | 32px (literal) | build width 44px (literal); build height 44px (literal); radius `radius.md`; stroke `focus.ring.width` |
| `container/content` | `space.0` | — | — | — | — | — |
| `container/content/caret` | — | — | `icon.size.2xs` | `border-width.hairline` | — | — |

**size=small, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 1px (derived: padding + border) | — | — | — | 32px (literal) | build width 44px (literal); build height 44px (literal); radius `radius.md`; stroke `focus.ring.width` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=small, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 44px (literal); build height 44px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=large, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 56px (literal); build height 64px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=large, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 56px (literal); build height 64px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=large, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 56px (literal); build height 64px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=large, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 1px (derived: padding + border) | — | — | — | 32px (literal) | build width 56px (literal); build height 64px (literal); radius `radius.md`; stroke `focus.ring.width` |
| `container/content` | `space.0` | — | — | — | — | — |
| `container/content/caret` | — | — | `icon.size.md` | `border-width.hairline` | — | — |

**size=large, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 1px (derived: padding + border) | — | — | — | 32px (literal) | build width 56px (literal); build height 64px (literal); radius `radius.md`; stroke `focus.ring.width` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=large, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 56px (literal); build height 64px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=x-large, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 68px (literal); build height 72px (literal); radius `radius.lg`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=x-large, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 68px (literal); build height 72px (literal); radius `radius.lg`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=x-large, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 68px (literal); build height 72px (literal); radius `radius.lg`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=x-large, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 1px (derived: padding + border) | — | — | — | 32px (literal) | build width 68px (literal); build height 72px (literal); radius `radius.lg`; stroke `focus.ring.width` |
| `container/content` | `space.0` | — | — | — | — | — |
| `container/content/caret` | — | — | `icon.size.xl` | `border-width.hairline` | — | — |

**size=x-large, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | 1px (derived: padding + border) | — | — | — | 32px (literal) | build width 68px (literal); build height 72px (literal); radius `radius.lg`; stroke `focus.ring.width` |
| `container/content` | `space.0` | — | — | — | — | — |

**size=x-large, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | 32px (literal) | build width 68px (literal); build height 72px (literal); radius `radius.lg`; stroke `border-width.hairline` |
| `container/content` | `space.0` | — | — | — | — | — |

### Type

Keyed by `size`.

| Variants | Part | Text style |
| --- | --- | --- |
| size=medium | `container/content/digit` | `type.title.sm.strong` |
| size=small | `container/content/digit` | `type.body.md.default` |
| size=large | `container/content/digit` | `type.title.md.strong` |
| size=x-large | `container/content/digit` | `type.title.2xl.strong` |

### Color

Keyed by `status`, `state`.

**status=default, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.field.fill` | `color.field.border.rest` | — | — |

**status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.field.fill` | `color.field.border.hover` | — | — |

**status=default, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/content/digit` | — | — | `color.text.primary` | — |

**status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.field.fill` | `color.border.focus` | — | — |
| `container/content/caret` | `color.field.caret` | — | — | — |

**status=default, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.field.fill` | `color.border.focus` | — | — |
| `container/content/digit` | — | — | `color.text.primary` | — |

**status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.disabled.fill` | `color.disabled.border` | — | — |

**status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.field.fill` | `color.border.danger` | — | — |

**status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.field.fill` | `color.border.danger` | — | — |

**status=error, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.field.fill` | `color.border.danger` | — | — |
| `container/content/digit` | — | — | `color.text.primary` | — |

**status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.field.fill` | `color.border.danger` | — | — |
| `container/content/caret` | `color.field.caret` | — | — | — |

**status=error, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.field.fill` | `color.border.danger` | — | — |
| `container/content/digit` | — | — | `color.text.primary` | — |

**status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.disabled.fill` | `color.disabled.border` | — | — |

### Nesting and properties

| Property | Type | Default |
| --- | --- | --- |
| `digit` | text | `7` |

---

Generated from the `code-input-cell` component definition.
