# TextField

> Single-line text field: label, input, and helper or validation message.

- **ID:** `text-field`
- **Category:** form
- **Status:** draft
- **Also known as:** text-input, input, textbox, formfield

## Overview

A single-line control for free-form, non-enumerable text — names, emails, SKUs, short queries. A composed host: label + input + helper/validation message, with the accessibility wiring (id generation, aria-describedby chain, aria-invalid) handled internally. Not multi-line (Textarea), not a known set (Select, or a combobox, not built yet), not numeric-formatted (NumberInput), not suggestion-backed (a combobox, not built yet).

- **Purpose:** Capture a single line of free-form, non-enumerable text with an associated label and helper/validation message.
- **Use when:** Names, emails, titles, SKUs, identifiers, short queries — any single-line text the system cannot offer as a fixed set.
- **Avoid when:** The value comes from a known set (Select, Radio.Group, or a combobox, not built yet), spans multiple lines (Textarea), is a number (NumberInput), is boolean (Checkbox.Row or Switch.Row), is a date (a date picker, not built yet), or needs suggestions (a combobox, not built yet — a suggestion list makes it a combobox, which has a different ARIA contract).

## Anatomy

Shown on the default variant: size `medium`, style `outline`, status `default`.

1. **Label** — The accessible name, composed rather than re-declared. Its size follows the field's, one step below the input; its label text, required marker, emphasis and weight surface on the text-field. A fix to FieldLabel still reaches this without a copy. Starts primary and regular. Fills the field's width; a long name wraps at FieldLabel's max width.
2. **Leading visual** (optional) — An optional purpose glyph before the value, aria-hidden. Absent by default; the caller nominates the icon.
3. **Caret** — The insertion point in a focused, empty field, right before the placeholder, in the value color.
4. **Caret end** — The insertion point on the focused field that holds a value, immediately after the value, in the value's text color. Code draws the native caret where the user is typing.
5. **Placeholder** — The placeholder, in the placeholder color (the disabled color when disabled). Shown on the empty field: rest, hover, focus and disabled. One line; a long one clips at the value row's edge.
6. **Value** — The entered value, on one line: shown when the field is filled or read-only, and a long value scrolls rather than ending in an ellipsis.
7. **Trailing visual** (optional) — An optional trailing affix at the trailing edge (a clear / reveal glyph), aria-hidden as a glyph. Absent by default; the caller nominates the icon. Its interactive behavior is code-only.
8. **Message** (optional) — Helper or validation text, hidden until the field has something to say; it takes the field's status and width, and a long message wraps.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `size` | `medium`, `small`, `large` | once, when authored | Three tiers that scale the input type with the field (small 14px, medium 16px, large 18px, from type.body.sm, md and lg), the nested label one step below it (12 / 14 / 16), and the padding. Medium is as tall as a medium Button, and medium and large keep a 44px tap area: at compact density, where a medium one is drawn 36px, code extends it 4px above and below. Small is as tall as a small Button (36px at the default density) and does not grow on touch screens, so medium is the size to use for touch. Where small is used on touch anyway, on a coarse pointer (@media (pointer: coarse)) the code sets the small input to 16px, because iOS Safari zooms the page when it focuses an input under 16px. The field's edge, outline or underline, is the brand's Field style setting, not a prop. |
| `style` | `outline` | once, when authored | — |
| `status` | `default`, `error`, `warning`, `success` | at runtime | Set by `validation`. The validation state. Each non-default status swaps the input border to its own boundary (border-only — error → danger, warning → warning, success → success) and sets the nested message to the matching status; default is neutral. error also sets aria-invalid. The values align with FieldMessage's status axis, so this drives the nested message directly. |

### States

`rest`, `hover`, `pending`, `filled`, `focus-visible`, `focus-visible-filled`, `disabled`, `read-only`, `empty`

## Usage guidelines

Use for free-form, non-enumerable single-line input — names, titles, SKUs, identifiers, short queries. Always render a visible label; show the format in helper text before failure; keep validation timing with the form library. The field nests FieldLabel above and FieldMessage below; the host wires the ids and `aria-describedby` chain. Pick the size with the form: medium is the default, large for a roomy form, small for a dense one that lines up with small Buttons. Use medium for touch: small is under the 44px target and does not grow there. On a touch screen the small input's text renders at 16px, because smaller text makes iOS zoom the page on focus.

**In RTL.** The layout mirrors: the start edge is on the right. An icon in the leading visual or trailing visual flips only if it points a direction, such as an arrow.

### Do

- Always render a visible, associated label (FieldLabel) — visually-hidden only for search
- Distinguish `readOnly` (copyable, submitted, full-contrast) from disabled (silent, exempt)
- Separate a decorative glyph (`aria-hidden`) from an interactive trailing action (a labeled button)

### Don't

- Use the placeholder as the label, or put load-bearing text in it
- Use `type="number"` for numeric input — use NumberInput (email/url/tel stay as type here)
- Bake a validation engine or timing into the field — render the error you are handed
- Signal error with the border color alone — the message carries the text + icon

## Accessibility

- **Keyboard:** Native text editing. Tab focuses the input; interactive affixes (clear / reveal) are separate tab stops with their own accessible names. Escape clears when clearable.
- **Focus:** `:focus-visible` draws the 2px focus edge in place of the border: from the field's outer edge, at its own radius, with no ring and no gap, and the box keeps its size. It takes the focus color, or the status color on an error, warning or success field (in CSS, an outline of the focus width at a negative offset of the same width, in the border's color), boundary ≥3:1 (1.4.11). It doesn't meet 2.4.13 (AAA). With the underline Field style, the line thickens to 2px and the shared focus ring sits 2px outside the field. `forwardRef` must reach the `<input>`, not the wrapper, so consumers can focus on load / focus the first invalid field on submit.
- **Screen readers:** textbox (native `<input>`)

  The host generates ids (useId) and stitches aria-describedby across helper + error, and sets aria-invalid on error — the consumer never hand-manages ids (the most frequent real accessibility failure). placeholder is not the accessible name. Error timing: validate on blur, re-validate on input after the first error, and on submit move focus to one place: the error summary where the form has one, otherwise the first invalid field. The message is read through aria-describedby when focus reaches the field, never through a live region on the field; the form's error summary is the only region that announces. While pending, aria-busy; the field stays focusable. Do not fire validation mid-IME-composition. Set dir="auto" on the input while it holds a value, so content direction can differ from UI direction; an empty field follows the page. With it, put text-align: -webkit-match-parent and then text-align: match-parent on the input (Chrome reads the first), or English text and digits sit at the left on a right-to-left page.

### WCAG

- 1.3.5 Identify Input Purpose (autocomplete — the most field-specific SC)
- 1.3.1 Info and Relationships (label + describedby association)
- 3.3.1 Error Identification / 3.3.2 Labels or Instructions / 3.3.3 Error Suggestion
- 1.4.3 Contrast (value + placeholder) / 1.4.11 Non-text Contrast (field boundary ≥3:1 — the rest, hover and read-only borders are gated on background.secondary, the darkest permissible ground)
- 4.1.2 Name, Role, Value
- 2.5.8 Target Size (Minimum) (the field, and the clear button when clearable: a hit area of at least 24×24 px around its glyph)
- 3.3.7 Redundant Entry / 3.3.8 Accessible Authentication (WCAG 2.2) — page-level criteria: the form and its flow meet them on login and checkout; the field supports them through autocomplete and by allowing paste

### Motion

- **Enter:** none (present on mount)
- **Exit:** none
- **Reduced motion:** State transitions — the border color on focus or status, the helper-to-validation message swap — run on motion.duration.fast with motion.easing-role.default. A validation message must not jolt the layout: reserve its space or grow the height gently. Under prefers-reduced-motion a position change is at once and a color change runs on motion.duration-reduced.fast, so the state stays perceivable. The pending spinner is functional; aria-busy carries its state regardless.

## Content guidelines

Label = noun phrase, sentence case, no trailing colon. Placeholder = example only. Helper carries the format up front. Error says what + how to fix, never "Invalid input".

- **Labels:** Noun phrase, sentence case, ≤3 words, no trailing colon; never the placeholder (see field-label).
- **Errors:** What is wrong and how to fix it (SC 3.3.3); icon + text, not color-only (see field-message).
- **Empty states:** The empty state is the label plus an optional placeholder — there is no separate empty UI.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `value` | `text` | — | `scroll`: stays on one line, text past the edge is not shown, and the input scrolls as you type; no ellipsis |
| `placeholder` | `text` | — | `scroll`: stays on one line, text past the edge is not shown, and the input scrolls as you type; no ellipsis |

## Related components

- **Built from:** `field-label`, `field-message`
- **Instead, consider:** `textarea`, `select`, `checkbox-row`, `switch-row`, `password-field`, `search-field`, `counter`, `card-number-field`, `slider`, `code-input`, `number-input`
- **Often used with:** `icon`, `button`, `spinner`, `tooltip`
- **Replaces:**
  - bare input without label wiring
  - placeholder-as-label
  - `type=number` for formatted numeric

## Building it in code

- Keep a medium field's tap area at least 44px tall at every density (`size.md.min-height`): where the box is drawn shorter, make the input that tall, transparent and centered on the box
- Emit a real `<input name>` so it works uncontrolled, in a native form, with Server Actions
- Follow the error-timing contract: validate on blur, re-validate on input after the first error, and on submit move focus to the error summary where the form has one, otherwise the first invalid field (the form library runs it; the field renders it)
- Escape acts on the innermost thing only. Where it clears a field, hides a tooltip or closes a menu, call `preventDefault()` on that keydown, or the dialog or popover around it closes too; `stopPropagation()` is not enough

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `label` | string \| node | — | yes | The visible, persistent label (rendered as FieldLabel). Required — a visually-hidden label is the only label-less case, and it still exists in the DOM. Never the placeholder. |
| `value` | string | — | no | Controlled value; pair with onChange. A controlled value with no onChange is read-only by accident. |
| `defaultValue` | string | — | no | Uncontrolled initial value — preferred for form-library ergonomics. |
| `onChange` | function | — | no | Change handler (also onBlur / onFocus). |
| `type` | enum: 'text' \| 'email' \| 'url' \| 'tel' \| 'search' \| 'password' | `text` | no | Attribute-only variants (mobile keyboard + autofill). Not number: numeric input needs NumberInput. search / password are better served by their thin specializations. |
| `placeholder` | string | — | no | An example only ("name@example.com"); vanishes on input; nothing load-bearing lives here. |
| `helpText` | string \| node | — | no | Helper text, read by assistive tech through aria-describedby. Shown under the field as a FieldMessage in its default status. Show the format before failure. |
| `validation` | enum: 'default' \| 'error' \| 'warning' \| 'success' | `default` | no | The validation state. Each non-default status swaps the input border to its own boundary (border-only — error → danger, warning → warning, success → success) and sets the nested message to the matching status; default is neutral. error also sets aria-invalid. The values align with FieldMessage's status axis, so this drives the nested message directly. |
| `validationMessage` | string \| node | — | no | The validation text shown at error / warning / success, added to aria-describedby. For error, say what is wrong and how to fix it (SC 3.3.3), never "Invalid". |
| `showMessage` | boolean | `false` | no | Whether the composed FieldMessage is shown. Off by default; turn it on to render the helper or validation message below the input. Never hides a message the field needs: turn it on wherever there is helper or validation text. |
| `required` | boolean | `false` | no | Sets required / aria-required, and turns on the FieldLabel's required marker. Where the form shows its own messages, put novalidate on the form and check every field in the submit handler, required checkboxes included. |
| `disabled` | boolean | `false` | no | Native disabled — removed from tab order, not submitted, contrast-exempt, and still readable by assistive tech. Reserve for fields irrelevant in the current state. |
| `readOnly` | boolean | `false` | no | Distinct from disabled: focusable, selectable and copyable, submitted with the form, and passes contrast. Use for a value the user may read/copy but not edit (a generated key). The component's live edge. |
| `autoComplete` | string (WHATWG token) | — | no | Satisfies SC 1.3.5 Identify Input Purpose — an accessibility obligation, not a convenience. |
| `inputMode` | enum: 'text' \| 'numeric' \| 'decimal' \| 'tel' \| 'email' \| 'url' \| 'search' | — | no | Selects the mobile virtual keyboard. |
| `prefix` | string | — | no | A leading text affix inside the field, before the value — a currency symbol or a unit ("$", "€"). Not part of the value and aria-hidden, so the label or helper text carries what it means. Follows the locale's placement (a symbol before or after the number). A glyph is leadingIcon, not this. |
| `suffix` | string | — | no | A trailing text affix inside the field, after the value — a unit or a domain ("kg", ".com"). Not part of the value and aria-hidden, so the label or helper text carries what it means. A glyph or a clear / reveal action is trailingIcon / clearable, not this. |
| `leadingIcon` | slot | — | no | An optional leading glyph before the value (a purpose or category mark, such as search), aria-hidden and never the accessible name. Hidden by default; the file nominates the swap target. Signals the field's purpose; validation never mutates it. |
| `trailingIcon` | slot | — | no | An optional trailing glyph at the field's trailing edge — a decorative mark (aria-hidden), or the glyph of a clear / reveal action, which in code is a focusable button with its own accessible name. The decorative-vs-interactive split is load-bearing. As a button, its hit area is at least 24×24 px, drawn around the glyph (16, 18 or 20px by size), and adds no height to the field. Hidden by default; the file nominates the swap target. |
| `clearable` | boolean | `false` | no | Adds a labeled Clear button that announces the cleared state and returns focus to the input (the recurring trap is stranding focus). |
| `isPending` | boolean | `false` | no | Async validation/value — a spinner replaces an adornment without reflow; sets aria-busy; does not block typing unless intended. |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | Three tiers that scale the input type with the field (small 14px, medium 16px, large 18px, from type.body.sm, md and lg), the nested label one step below it (12 / 14 / 16), and the padding. Medium is as tall as a medium Button, and medium and large keep a 44px tap area: at compact density, where a medium one is drawn 36px, code extends it 4px above and below. Small is as tall as a small Button (36px at the default density) and does not grow on touch screens, so medium is the size to use for touch. Where small is used on touch anyway, on a coarse pointer (@media (pointer: coarse)) the code sets the small input to 16px, because iOS Safari zooms the page when it focuses an input under 16px. The field's edge, outline or underline, is the brand's Field style setting, not a prop. |
| `id` | string | — | no | Wiring + form submission; auto-generated with useId if omitted, tying label→input and the aria-describedby chain. |
| `name` | string | — | no | A real \<input name> so the field works uncontrolled, in a native \<form>, with useFormStatus / Server Actions, and the Constraint Validation API. |

## Specs

Generated from the plan that builds the design-file component: 84 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every variant |
| `container/label` | instance | every variant |
| `container/control` | frame | every variant |
| `container/control/content` | frame | every variant |
| `container/control/content/leadingVisual` | swap | every variant |
| `container/control/content/entry` | frame | every variant |
| `container/control/content/entry/placeholder` | text | state=rest or hover or focus-visible or disabled |
| `container/control/trailingVisual` | swap | every variant |
| `container/message` | instance | every variant |
| `container/control/content/entry/value` | text | state=filled or focus-visible-filled or read-only |
| `container/control/content/entry/caret` | frame | state=focus-visible |
| `container/control/content/entry/caretEnd` | frame | state=focus-visible-filled |

Code-only states, with no design-file variant: `pending`, `empty`.

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`, `state`.

**size=medium, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 7px (derived: padding + border) / 17px (derived: padding + border) / 7px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/content/entry/caret` | — | — | `control.size.md.line-box` | `border-width.hairline` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 7px (derived: padding + border) / 17px (derived: padding + border) / 7px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/content/entry/caretEnd` | — | — | `control.size.md.line-box` | `border-width.hairline` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=small, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 5px (derived: padding + border) / 17px (derived: padding + border) / 5px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/content/entry/caret` | — | — | `control.size.sm.line-box` | `border-width.hairline` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 5px (derived: padding + border) / 17px (derived: padding + border) / 5px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/content/entry/caretEnd` | — | — | `control.size.sm.line-box` | `border-width.hairline` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=large, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 9px (derived: padding + border) / 17px (derived: padding + border) / 9px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/content/entry/caret` | — | — | `control.size.lg.line-box` | `border-width.hairline` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 9px (derived: padding + border) / 17px (derived: padding + border) / 9px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/content/entry/caretEnd` | — | — | `control.size.lg.line-box` | `border-width.hairline` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/trailingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

### Type

Keyed by `size`.

| Variants | Part | Text style |
| --- | --- | --- |
| size=medium | `container/control/content/entry/placeholder` | `type.body.md.default` |
| size=medium | `container/control/content/entry/value` | `type.body.md.default` |
| size=small | `container/control/content/entry/placeholder` | `type.body.sm.default` |
| size=small | `container/control/content/entry/value` | `type.body.sm.default` |
| size=large | `container/control/content/entry/placeholder` | `type.body.lg.default` |
| size=large | `container/control/content/entry/value` | `type.body.lg.default` |

### Color

Keyed by `status`, `state`.

**status=default, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.hover` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=default, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=default, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/trailingVisual` | — | — | — | `color.disabled.on-fill` |

**status=default, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=error, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=error, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/trailingVisual` | — | — | — | `color.disabled.on-fill` |

**status=error, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=warning, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=warning, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=warning, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=warning, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=warning, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=warning, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/trailingVisual` | — | — | — | `color.disabled.on-fill` |

**status=warning, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=success, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=success, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=success, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=success, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=success, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

**status=success, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/trailingVisual` | — | — | — | `color.disabled.on-fill` |

**status=success, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/trailingVisual` | — | — | — | `color.icon.primary` |

### Nesting and properties

- `container/label` nests `field-label` at `size=medium, emphasis=primary, weight=regular, state=rest`; `state=disabled` takes `state=disabled`; follows `size`; exposes `emphasis`, `weight`
- `container/control/content/leadingVisual` is a swap slot, property `↳ swap leading icon`, shown by `leading icon`
- `container/control/trailingVisual` is a swap slot, property `↳ swap trailing icon`, shown by `trailing icon`
- `container/message` nests `field-message` at `status=default`; follows `status`

| Property | Type | Default |
| --- | --- | --- |
| `placeholder` | text | `Placeholder` |
| `entered text` | text | `Entered text` |
| `leading icon` | boolean | `false` |
| `↳ swap leading icon` | instance swap | — |
| `trailing icon` | boolean | `false` |
| `↳ swap trailing icon` | instance swap | — |
| `message` | boolean | `false` |

---

Generated from the `text-field` component definition.
