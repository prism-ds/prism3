# FieldMessage

> Helper or validation caption below a field; status sets its icon and text color.

- **ID:** `field-message`
- **Category:** feedback
- **Status:** draft
- **Also known as:** helper-text, help-text, field-error, validation-message, caption

## Overview

The small icon + caption below a form field. In its default status it is persistent helper guidance (the format shown before failure); its error / warning / success statuses carry a validation result. A shared field part — the same component under every field control, not re-authored per host. Icon + text together, never color alone.

- **Purpose:** Carry helper guidance or a validation result below a form field, as icon + caption.
- **Use when:** Under any field control that needs persistent guidance or an error/warning/success message.
- **Avoid when:** As a standalone alert or toast (use Banner or Toast) — this is field-scoped and associated to one control. Never as the sole color-coded error signal without text.

## Anatomy

Shown on the default variant: status `default`.

1. **Glyph cell** — The status glyph's cell. Where the caption's line is taller than the glyph, it sets the glyph down so the glyph's middle is the first line's middle.
2. **Caption cell** — The caption's column. It fills the row beside the glyph and, where the glyph is taller than the caption's line, sets the caption down so its first line centers on the glyph.
3. **Error glyph** — The error icon, an exclamation in a circle, decorative because the message carries the meaning; the circle tells error from warning when the colors are hard to tell apart.
4. **Warning glyph** — The warning icon, an exclamation in a triangle, decorative because the message carries the meaning.
5. **Success glyph** — The success icon, a check in a circle, decorative because the message carries the meaning.
6. **Label** — The message itself, in the status's text color.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `status` | `default`, `error`, `warning`, `success` | at runtime | default = helper guidance (neutral); error / warning / success = a validation result. The status sets both the caption's text color and the icon to the matching semantic role. |

## Usage guidelines

Place directly below a field to carry persistent helper guidance (default status) or a validation result (error / warning / success). Reuse the same component under every field control so the icon-plus-text, gated-contrast contract holds everywhere. The field wires it into `aria-describedby`.

**In RTL.** The layout mirrors: the start edge is on the right. The error, warning and success glyphs do not mirror.

### Do

- Show the format/constraint in the default status before the user can fail
- Pair the status with an icon so it is never color-only

### Don't

- Signal error with color alone (fails SC 1.4.1)
- Wrap the message in a live region — focus moves to the field, so the error is read twice; the form's error summary is the only region that announces
- Use warning as a hard blocker — it is a soft, non-blocking caution

## Accessibility

- **Screen readers:** none (rendered text; the host associates it via `aria-describedby`)

  The status icon is aria-hidden — the caption text carries the meaning, so a non-default status starts with a visually hidden prefix that names it (errorPrefix, warningPrefix or successPrefix: "Error:", "Warning:", "Success:" by default), announced even where the glyph is not. The default status has no prefix. The prefix is translatable, like the message after it — a hard-coded English prefix before a localized message is a broken reading. The message does not announce itself and is never a live region. On error the host field sets aria-invalid="true" and references the message's id in aria-describedby, and focus moves to the invalid field or to the form's error summary, so the message is read once, with the field. The form's error summary is the only region that announces — a live region on the field fires while focus moves to it and reads the error twice.

### WCAG

- 1.4.1 Use of Color (status is carried by icon + text, never color alone; a non-default status also starts with a visually hidden prefix, so it is named without the glyph)
- 3.3.1 Error Identification / 3.3.3 Error Suggestion (the error status names the problem and the fix — wired by the host)
- 3.3.2 Labels or Instructions (the default status states the format or constraint before the user can fail)
- 1.4.3 Contrast (the caption text clears 4.5:1; the engine gates text.\<role> per mode)
- 1.4.11 Non-text Contrast (the status icon's color, icon.\<role>, is gated at 3:1 per mode)
- 1.3.1 Info and Relationships / 4.1.2 Name, Role, Value (the host associates the message through aria-describedby and sets aria-invalid on error)
- 4.1.3 Status Messages (the form's error summary announces; the message itself is read through aria-describedby when focus reaches its field)

### Motion

- **Patterns:** `fade/in`
- **Enter:** The element fades in on motion.preset.fade. The field grows to hold the message and pushes the content below down (dynamic expansion). Never positioned absolutely to avoid that shift — it would overlap the next field's label.
- **Exit:** None.
- **Reduced motion:** Under prefers-reduced-motion, the element fades in on motion.preset.fade.duration-reduced. The row reserves the glyph's height in every status, so a status change moves nothing; inserting or removing the message still shifts the layout below it.

## Content guidelines

Say what is wrong and how to fix it, with the constraint stated: "Enter a valid email address, like name@example.com", "First name must be 35 characters or less" — never "Invalid" or an error code. Use plain language with no blame ("Enter your first name", not "You forgot to enter your name") and no humor. Reuse the field label's own words, and keep the message identical to its line in any error summary. Use a success status sparingly, for an asynchronous confirmation such as "Username available". In the default status, state the requirement up front so the error never has to.

- **Labels:** Default status carries the format up front ("Use 8+ characters") so the guidance is seen before failure, not only in the error.
- **Errors:** Say what is wrong and how to fix it (SC 3.3.3): "Enter a valid email address, e.g. name@example.com" — specific, human, not "Invalid input", not blaming the user.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `message` | `text` | — | `wrap`: wraps onto more lines |

## Related components

- **Instead, consider:** `toast`, `banner`, `tooltip`
- **Often used with:** `text-field`, `textarea`, `select`, `checkbox-row`, `counter`, `field-label`, `icon`, `checkbox-group`, `radio-group`, `choice-tile-group`, `password-field`, `progress`, `search-field`, `card-number-field`, `number-input`, `slider`, `code-input`

## Building it in code

- Let the host own `aria-describedby` + `aria-invalid`; keep this node presentational
- Render the status prefix as visually hidden text before the message at the error, warning and success statuses, from the errorPrefix, warningPrefix and successPrefix props; render none at the default status

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `status` | enum: 'default' \| 'error' \| 'warning' \| 'success' | `default` | no | default = helper guidance (neutral); error / warning / success = a validation result. The status sets both the caption's text color and the icon to the matching semantic role. |
| `message` | string \| node | — | yes | The message text. For error status, say what is wrong and how to fix it (SC 3.3.3) — "Enter a valid email, e.g. name@example.com", not "Invalid input". |
| `errorPrefix` | string | `Error:` | no | The visually hidden word that starts the message at the error status, so a screen reader names the status where the glyph is silent. "Error:" by default. Pass the translated word. |
| `warningPrefix` | string | `Warning:` | no | The visually hidden word that starts the message at the warning status. "Warning:" by default. Pass the translated word. |
| `successPrefix` | string | `Success:` | no | The visually hidden word that starts the message at the success status. "Success:" by default. Pass the translated word. |
| `icon` | slot | — | no | Overrides the leading status glyph, aria-hidden (the text carries the meaning). Rarely needed: each validation status already picks its own mark — an exclamation in a circle for error, in a triangle for warning, a circled check for success — so this is for a host with a domain-specific status mark, not for supplying the one the status implies. On the default status there is no glyph unless one is supplied here, which is what makes it the only status where this prop adds a node rather than replacing one. |
| `id` | string | — | no | Set by the host so it can reference this node from the field's aria-describedby chain. Auto-generated with useId when composed inside TextField. |

## Specs

Generated from the plan that builds the design-file component: 4 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `message` | frame | every variant |
| `message/captionCell` | frame | every variant |
| `message/captionCell/label` | text | every variant |
| `message/glyphCell` | frame | status=error or warning or success |
| `message/glyphCell/errorGlyph` | instance | status=error |
| `message/glyphCell/warningGlyph` | instance | status=warning |
| `message/glyphCell/successGlyph` | instance | status=success |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by nothing: one row covers every variant.

**every variant**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `message` | — | `space.075` | — | — | — | min height `icon.size.2xs`; build width 320px (literal) |
| `message/captionCell` | computed: max(0, icon.size.2xs − one label line) ÷ 2 / — / — / — | — | — | — | — | — |
| `message/glyphCell` | computed: max(0, one label line − icon.size.2xs) ÷ 2 / — / — / — | — | — | — | — | — |
| `message/glyphCell/errorGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `message/glyphCell/warningGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `message/glyphCell/successGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

### Type

Keyed by nothing: one row covers every variant.

| Variants | Part | Text style |
| --- | --- | --- |
| every variant | `message/captionCell/label` | `type.caption.md.default` |

### Color

Keyed by `status`.

**status=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `message/captionCell/label` | — | — | `color.text.secondary` | — |

**status=error**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `message/glyphCell/errorGlyph` | — | — | — | `color.icon.danger` |
| `message/captionCell/label` | — | — | `color.text.danger` | — |

**status=warning**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `message/glyphCell/warningGlyph` | — | — | — | `color.icon.warning` |
| `message/captionCell/label` | — | — | `color.text.warning` | — |

**status=success**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `message/glyphCell/successGlyph` | — | — | — | `color.icon.success` |
| `message/captionCell/label` | — | — | `color.text.success` | — |

### Nesting and properties

- `message/glyphCell/errorGlyph` nests `icon/status-danger`
- `message/glyphCell/warningGlyph` nests `icon/status-warning`
- `message/glyphCell/successGlyph` nests `icon/status-success`

| Property | Type | Default |
| --- | --- | --- |
| `message` | text | `This is a status message.` |

---

Generated from the `field-message` component definition.
