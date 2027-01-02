# Title

> One run of text in a label or body style, for a component to nest as its title.

- **ID:** `title`
- **Category:** foundations
- **Status:** draft
- **Also known as:** component-title

## Overview

The title or lead text of a component: one run of text in a label or body style, at one of four sizes and two weights. It wraps. The component that holds it sets the space around it.

- **Purpose:** Set the title or lead text of a composed component in one shared text part.
- **Use when:** As the title or lead text of a component you compose, when no component already draws that text.
- **Avoid when:** As the name of a form field (use FieldLabel), or for text a component already draws, such as the label of a Button. Not for paragraphs of body copy.

## Anatomy

Shown on the default variant: ramp `body`, size `medium`, weight `regular`, surface `default`.

1. **Container** — The box around the text. It adds no padding.
2. **Label** — The text. It fills the width it is given and wraps.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `ramp` | `body`, `label` | once, when authored | The type styles the text uses: body for a sentence, label for a short title over other text. |
| `size` | `medium`, `x-small`, `small`, `large` | once, when authored | The step within the ramp. x-small is for body only. |
| `weight` | `regular`, `bold` | once, when authored | How heavy the text reads. bold is the heaviest weight the brand ships for the ramp. |
| `surface` | `default`, `inverse` | once, when authored | The ground the text sits on: default for a normal page, inverse for a band filled with inverse.background.primary, which is dark on a light page and light on a dark one. On a band filled with foreground.brand it can fall below 4.5:1, in light or dark. |

## Usage guidelines

Use it for the title or lead text of a component you compose: beside a glyph or a marker, or over a body.

### Do

- Use the label ramp for a short title and the body ramp for a sentence
- Set `surface=inverse` on a band filled with `inverse.background.primary`, so the text keeps its contrast
- Let the text wrap

### Don't

- Pick a size or a weight to signal a heading level: the level comes from the page
- Add padding inside it to line it up with a glyph — the component that holds it sets the space around it

## Accessibility

- **Focus:** None. A title is not interactive.
- **Screen readers:** none of its own: the component that holds it renders the element

  Where the title names its component, the component points at it with `aria-labelledby`.

### WCAG

- 1.3.1 Info and Relationships (a title that heads a section is a real heading element, not large or bold text)
- 1.4.3 Contrast (the text color clears 4.5:1 on both surfaces)
- 1.4.4 Resize Text (targets: the text wraps and its box grows)
- 1.4.12 Text Spacing (targets: no fixed height around the text)

### Motion

- **Enter:** none
- **Exit:** none
- **Reduced motion:** None of its own: the text moves only with the component that holds it.

## Content guidelines

Write a title short enough to read at a glance. When the text is a full sentence, punctuate it as one.

- **Labels:** Sentence case, short, with no period after a title. A full sentence, as in a message, keeps its period.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `title` | `text` | — | `wrap`: wraps onto more lines |

## Related components

- **Often used with:** `icon`, `toast`, `list-item`, `banner`
- **Replaces:**
  - a text layer styled by hand inside each component

## Building it in code

- Render the element from the page's structure, whatever the size: `<h2>` to `<h6>` for a title that heads a section, or a `<p>`
- Align text with `text-align: start`, so it follows the reading direction

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `title` | string \| node | — | yes | The text: a short title, or the one sentence a component leads with. |
| `ramp` | enum: 'body' \| 'label' | `body` | no | The type styles the text uses: body for a sentence, label for a short title over other text. |
| `size` | enum: 'x-small' \| 'small' \| 'medium' \| 'large' | `medium` | no | The step within the ramp. x-small is for body only. |
| `weight` | enum: 'regular' \| 'bold' | `regular` | no | How heavy the text reads. bold is the heaviest weight the brand ships for the ramp. |
| `surface` | enum: 'default' \| 'inverse' | `default` | no | The ground the text sits on: default for a normal page, inverse for a band filled with inverse.background.primary, which is dark on a light page and light on a dark one. On a band filled with foreground.brand it can fall below 4.5:1, in light or dark. |

## Specs

Generated from the plan that builds the design-file component: 28 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every variant |
| `container/label` | text | every variant |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`.

**size=medium**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | — | build width 320px (literal) |

**size=x-small**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | — | build width 320px (literal) |

**size=small**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | — | build width 320px (literal) |

**size=large**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | — | build width 320px (literal) |

### Type

Keyed by `size`, `weight`, `ramp`.

| Variants | Part | Text style |
| --- | --- | --- |
| size=medium, weight=regular, ramp=body | `container/label` | `type.body.md.default` |
| size=x-small, weight=regular, ramp=body | `container/label` | `type.body.xs.default` |
| size=small, weight=regular, ramp=body | `container/label` | `type.body.sm.default` |
| size=large, weight=regular, ramp=body | `container/label` | `type.body.lg.default` |
| size=medium, weight=bold, ramp=body | `container/label` | `type.body.md.strong` |
| size=x-small, weight=bold, ramp=body | `container/label` | `type.body.xs.strong` |
| size=small, weight=bold, ramp=body | `container/label` | `type.body.sm.strong` |
| size=large, weight=bold, ramp=body | `container/label` | `type.body.lg.strong` |
| size=medium, weight=regular, ramp=label | `container/label` | `type.label.md.default` |
| size=small, weight=regular, ramp=label | `container/label` | `type.label.sm.default` |
| size=large, weight=regular, ramp=label | `container/label` | `type.label.lg.default` |
| size=medium, weight=bold, ramp=label | `container/label` | `type.label.md.emphasis` |
| size=small, weight=bold, ramp=label | `container/label` | `type.label.sm.emphasis` |
| size=large, weight=bold, ramp=label | `container/label` | `type.label.lg.emphasis` |

### Color

Keyed by `ramp`, `weight`, `surface`.

**ramp=body, weight=regular, surface=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.primary` | — |

**ramp=body, weight=regular, surface=inverse**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.primary` | — |

**ramp=body, weight=bold, surface=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.primary` | — |

**ramp=body, weight=bold, surface=inverse**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.primary` | — |

**ramp=label, weight=regular, surface=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.primary` | — |

**ramp=label, weight=regular, surface=inverse**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.primary` | — |

**ramp=label, weight=bold, surface=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.primary` | — |

**ramp=label, weight=bold, surface=inverse**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.primary` | — |

### Nesting and properties

| Property | Type | Default |
| --- | --- | --- |
| `title text` | text | `Title` |

---

Generated from the `title` component definition.
