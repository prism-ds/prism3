# Scrim

> The dim backdrop behind a dialog or sheet, filling the screen beneath it.

- **ID:** `scrim`
- **Category:** overlay
- **Status:** draft
- **Also known as:** backdrop, modal-backdrop, overlay-backdrop, dim-layer

## Overview

The backdrop behind a modal layer: a dialog, a bottom sheet or a side panel. It fills the screen beneath the layer, dims the page and marks it as out of reach until the layer closes. Its color follows the mode, darker in dark mode, so there is nothing to choose. Not the wash over a photograph, which is a veil.

- **Purpose:** Dim the page behind a modal layer, a dialog, bottom sheet or side panel, so the layer reads as above it.
- **Use when:** A dialog, bottom sheet or side panel opens over the page and the page beneath must read as out of reach until it closes.
- **Avoid when:** The overlay is a wash over a photograph so text on it stays legible (use a veil), or the floating layer is not modal, such as a popover, menu or tooltip, which sits over the page with no backdrop.

## Anatomy

1. **Surface** — The backdrop itself: one box, one fill, no children, no border and no radius. It fills the screen in use, so its standalone size is nominal and a designer resizes it.

## Usage guidelines

Place a scrim behind a modal layer, a dialog, a bottom sheet or a side panel, so the page beneath is dimmed and out of reach until the layer closes. It fills the screen beneath the layer. Its color follows the mode, so a dark-mode scrim is darker. In code, a modal dialog's native backdrop is the scrim. Use a veil, not a scrim, for a wash over a photograph.

### Do

- Fill the whole screen beneath the modal layer
- Use one scrim behind the topmost modal layer

### Don't

- Use a scrim as a wash over a photograph — that is a veil
- Put content inside the scrim — the modal layer sits above it
- Stack a second scrim behind a nested layer

## Accessibility

- **Focus:** None — the scrim is not focusable. Focus moves into the modal layer above it, and the page beneath is inert until the layer closes.
- **Screen readers:** none — a presentational layer. The scrim conveys no information of its own; the modal layer above it carries the accessible content and the modal semantics.

  Mark the scrim aria-hidden, or use the native ::backdrop of a modal dialog, which needs no markup. The modal semantics belong to the dialog (aria-modal, or showModal()), not to the scrim.

### WCAG

- 1.4.11 Non-text Contrast — the scrim separates the modal layer from the page, but the layer's own edge and controls carry their contrast
- 2.4.3 Focus Order — focus moves into the modal layer and stays there; the page beneath the scrim is inert

## Content guidelines

The scrim holds no copy.

- **Labels:** A scrim carries no text.

## Related components

- **Often used with:** `dialog`
- **Replaces:**
  - a hand-tuned semi-transparent black rectangle behind a modal

## Building it in code

- Use the native ::backdrop of a modal dialog, or mark a scrim element aria-hidden
- Make the page beneath inert while the scrim is shown

## Specs

Generated from the plan that builds the design-file component: 1 variant. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `surface` | frame | every variant |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by nothing: one row covers every variant.

**every variant**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `surface` | — | — | `container.narrow` | `container.narrow` | — | — |

### Color

Keyed by nothing: one row covers every variant.

**every variant**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `surface` | `color.scrim.default` | — | — | — |

---

Generated from the `scrim` component definition.
