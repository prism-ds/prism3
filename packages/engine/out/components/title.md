# Title

> One run of text in a label or body style, for a component to nest as its title.

- **ID:** `title`
- **Category:** foundations
- **Status:** draft
- **Also known as:** component-title

## Overview

The title or lead text of a component, as a part of its own: one run of text in a label or body style, at one of four sizes and two weights. It wraps, and it sets no space around itself; the component that holds it does. On a dark or brand-filled surface it takes the inverse ink.

- **Purpose:** Set the title or lead text of a composed component in one shared text part.
- **Use when:** As the title or lead text of a component you compose, beside a glyph or a marker or over a body, when no component already draws that text.
- **Avoid when:** As the name of a form field (use FieldLabel), or for text a component already draws, such as the title of a Banner or the text of a List.Item. Not for paragraphs of body copy.

## Anatomy

Shown on the default member: ramp `label`, size `medium`, weight `regular`, surface `default`.

1. **Container** — The box around the text. It adds no padding, so a host can center a glyph on the first line.
2. **Label** — The text. It fills the width it is given and wraps.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `ramp` | `label`, `body` | once, when authored | Which type styles the text uses. label is the tight style of a short title over other text; body is the reading style of a sentence. The component that holds the title sets it. |
| `size` | `medium`, `x-small`, `small`, `large` | once, when authored | The step within the ramp. x-small is for body only: the label styles have no step that small. |
| `weight` | `regular`, `bold` | once, when authored | How heavy the text reads. regular is the brand's reading weight, and bold the heaviest weight the brand ships for the ramp. |
| `surface` | `default`, `inverse` | once, when authored | The ground the text sits on: default for a normal page, inverse for a dark or brand-filled band. The component that holds the title sets it. |

## Usage guidelines

Use it for the title or lead text of a component you compose: beside a glyph or a marker, or over a body. Pick the ramp by the job (label for a short title over other text, body for a sentence), then the size and weight. Set surface to inverse on a dark or brand-filled band. The space around it belongs to the component that holds it.

### Do

- Use the label ramp for a short title and the body ramp for a sentence
- Set `surface=inverse` on a dark or brand-filled band, so the text keeps its contrast
- Let the text wrap

### Don't

- Pick a size or a weight to signal a heading level: the level comes from the page
- Add padding inside it to line it up with a glyph
- Nest one title in another to mix styles

## Accessibility

- **Focus:** None. A title is not interactive.
- **Screen readers:** none of its own: the component that holds it renders the element

  Where the title names its component, the component points at it with `aria-labelledby`. Size and weight never stand in for a heading: a title that heads a section renders as `<h2>` to `<h6>`, at the level the page needs, whatever its size.

### WCAG

- 1.3.1 Info and Relationships (a title that heads a section is a real heading element, not large or bold text)
- 1.4.3 Contrast (the ink is gated at 4.5:1 on both surfaces)
- 1.4.4 Resize Text (targets: the text wraps and its box grows)
- 1.4.12 Text Spacing (targets: no fixed height around the text)

### Motion

- **Enter:** none
- **Exit:** none
- **Reduced motion:** None of its own: the text moves only with the component that holds it.

## Content guidelines

Write a title in sentence case, short enough to read at a glance, with no period. When the text is a full sentence, punctuate it as one.

- **Labels:** Sentence case, short, with no period after a title. A full sentence, as in a message, keeps its period.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `title` | `text` | — | `wrap`: wraps onto more lines |

## Related components

- **Instead, consider:** `field-label`
- **Often used with:** `banner`, `toast`, `list-item`, `icon`
- **Replaces:**
  - a text layer styled by hand inside each component

## Building it in code

- Render the element from the page's structure: a heading at the right level, a `<p>`, or the text of the host's own element. The size never decides it.
- Align text with `text-align: start`, so it follows the reading direction

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `title` | string \| node | — | yes | The text: a short title, or the one sentence a component leads with. Sentence case. It wraps. |
| `ramp` | enum: 'label' \| 'body' | `label` | no | Which type styles the text uses. label is the tight style of a short title over other text; body is the reading style of a sentence. The component that holds the title sets it. |
| `size` | enum: 'x-small' \| 'small' \| 'medium' \| 'large' | `medium` | no | The step within the ramp. x-small is for body only: the label styles have no step that small. |
| `weight` | enum: 'regular' \| 'bold' | `regular` | no | How heavy the text reads. regular is the brand's reading weight, and bold the heaviest weight the brand ships for the ramp. |
| `surface` | enum: 'default' \| 'inverse' | `default` | no | The ground the text sits on: default for a normal page, inverse for a dark or brand-filled band. The component that holds the title sets it. |

## Specs

Generated from the plan that builds the design-file component: 28 members. Values are token names; a px value appears only where the build writes a number.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every member |
| `container/label` | text | every member |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`.

**size=medium**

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

**size=x-small**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | — | — | — | build width 320px (literal) |

### Type

Keyed by `size`, `weight`, `ramp`.

| Members | Part | Text style |
| --- | --- | --- |
| size=medium, weight=regular, ramp=label | `container/label` | `type.label.md.default` |
| size=small, weight=regular, ramp=label | `container/label` | `type.label.sm.default` |
| size=large, weight=regular, ramp=label | `container/label` | `type.label.lg.default` |
| size=medium, weight=bold, ramp=label | `container/label` | `type.label.md.emphasis` |
| size=small, weight=bold, ramp=label | `container/label` | `type.label.sm.emphasis` |
| size=large, weight=bold, ramp=label | `container/label` | `type.label.lg.emphasis` |
| size=medium, weight=regular, ramp=body | `container/label` | `type.body.md.default` |
| size=x-small, weight=regular, ramp=body | `container/label` | `type.body.xs.default` |
| size=small, weight=regular, ramp=body | `container/label` | `type.body.sm.default` |
| size=large, weight=regular, ramp=body | `container/label` | `type.body.lg.default` |
| size=medium, weight=bold, ramp=body | `container/label` | `type.body.md.strong` |
| size=x-small, weight=bold, ramp=body | `container/label` | `type.body.xs.strong` |
| size=small, weight=bold, ramp=body | `container/label` | `type.body.sm.strong` |
| size=large, weight=bold, ramp=body | `container/label` | `type.body.lg.strong` |

### Color

Keyed by `ramp`, `weight`, `surface`.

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

### Nesting and properties

| Property | Type | Default |
| --- | --- | --- |
| `title text` | text | `Title` |

---

Generated from the `title` component definition.
