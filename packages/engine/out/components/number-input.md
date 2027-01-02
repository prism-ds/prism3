# NumberInput

> Number field: a typed number, with minus and plus buttons at its end to nudge it.

- **ID:** `number-input`
- **Category:** form
- **Status:** draft
- **Also known as:** number-field, numeric-input, numeric-stepper, spin-button

## Overview

A form field for typing any number: a weight, a budget, a room's width. The minus and plus buttons inside its trailing end change the number by one step, and can be turned off. A number outside the limits stays as typed and shows the field's error. A unit or currency symbol can sit beside the number. Not for a small count changed by one (Counter), a rough amount (Slider), or digits that are not an amount, such as a postal code (TextField).

- **Purpose:** Capture an exact number the user types, with optional limits, a step, a unit and buttons to nudge it.
- **Use when:** The user knows the number and can type it: a weight, a measurement, a budget, a price, a percent, an age. It may be large, exact, negative or a decimal.
- **Avoid when:** The number is a small count usually changed by one, such as items in a bag (Counter). It is a rough amount where its place in a range matters more than the exact number (Slider). The digits are not an amount, such as a postal code, a phone number or an order number (TextField). It is a card number (CardNumberField) or a one-time code (CodeInput).

## Anatomy

Shown on the default variant: size `medium`, style `outline`, status `default`.

1. **Label** — The accessible name, composed rather than re-declared. Its size follows the field's, one step below the input; its label text, required marker, emphasis and weight surface on the text-field. A fix to FieldLabel still reaches this without a copy. Starts primary and regular. Fills the field's width; a long name wraps at FieldLabel's max width.
2. **Leading visual** (optional) — An optional purpose glyph before the value, aria-hidden. Absent by default; the caller nominates the icon.
3. **Caret** — The insertion point in a focused, empty field, right before the placeholder, in the value color.
4. **Caret end** — The insertion point on the focused field that holds a value, immediately after the value, in the value's text color. Code draws the native caret where the user is typing.
5. **Placeholder** — The placeholder, in the placeholder color (the disabled color when disabled). Shown on the empty field: rest, hover, focus and disabled. One line; a long one clips at the value row's edge.
6. **Value** — The entered value, on one line: shown when the field is filled or read-only, and a long value scrolls rather than ending in an ellipsis.
7. **Prefix** (optional) — A unit or currency symbol before the number, such as $. Quieter than the number, and off by default.
8. **Suffix** (optional) — A unit after the number, such as kg, at the end of the box before the buttons. Off by default.
9. **Decrement** — The minus button, a bare glyph 44px before the plus button, center to center. A read-only field has neither. Its state is the designer's to set: disabled at the lowest number.
10. **Increment** — The plus button, a bare glyph at the end of the box. Its state is the designer's to set: disabled at the highest number.
11. **Message** (optional) — Helper or validation text, hidden until the field has something to say; it takes the field's status and width, and a long message wraps.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `size` | `medium`, `small`, `large` | once, when authored | TextField's three tiers: the input type, the nested label and the padding scale with it, and the buttons' glyphs are 20, 20 and 24px. Medium is as tall as a medium Button, and medium and large keep a 44px tap area: at compact density, where a medium one is drawn 36px, code extends it 4px above and below. Each button's hit area is 44px wide and as tall as the field's tap area, so 44×44px at medium. Small is as tall as a small Button (36px at the default density) and does not grow on touch screens, so medium is the size to use for touch. Where small is used on touch anyway, on a coarse pointer the code sets the small input to 16px, because iOS Safari zooms the page when it focuses an input under 16px. |
| `style` | `outline` | once, when authored | — |
| `status` | `default`, `error`, `warning`, `success` | at runtime | Set by `validation`. The validation state, as on TextField: each non-default status swaps the input border and sets the nested message to the matching status; error also sets aria-invalid. |

### States

`rest`, `hover`, `pending`, `filled`, `focus-visible`, `focus-visible-filled`, `disabled`, `read-only`, `empty`

## Usage guidelines

Use when people already know the number and can type it: a weight, a budget, a discount percent. It may be large, exact or a decimal. The field nests FieldLabel above the box and FieldMessage below it, and ends with a minus and a plus button that move the number by one step. Turn the buttons off where nobody would step to the number, such as a price; the arrow keys still work. Show the unit beside the number, as its prefix or its suffix. State the limits in the helper text. A number outside them stays as typed, with an error that says what to enter. Pick the size with the form: medium is the default, large for a roomy form, small for a dense one that lines up with small Buttons. Use medium for touch: small is under the 44px target and does not grow there.

**In RTL.** The layout mirrors: the start edge is on the right. An icon in the leading visual flips only if it points a direction, such as an arrow. The value does not mirror.

### Do

- State the limits in the helper text before anyone meets them
- Show the unit beside the number, and turn the buttons off for a number nobody would step to
- Set the button at its limit to disabled rather than hiding it, so the row does not move

### Don't

- Change the number the user typed to fit the limits or the step; show the error
- Change the number on a mouse wheel or scroll — scrolling the page past the field would change the number
- Put the minus and plus buttons in the Tab order; the arrow keys already step the number
- Hide the minus and plus buttons with `aria-hidden`; they stay in the accessibility tree for pointer and touch users of assistive technology
- Use it for digits that are not an amount, such as a postal code, a phone number or an order number; use TextField

## Accessibility

- **Keyboard:** The field is one Tab stop: focus lands on the input. Up and Down Arrow change the number by one step, Page Up and Page Down by the large step. Home and End go to the lowest and highest number where that limit is set, and move the text cursor where it is not. Left, Right and typing edit the text. The arrow keys work with the buttons turned off. The buttons are for pointer and touch and are outside the Tab order (`tabindex="-1"`).
- **Focus:** The input takes TextField's 2px focus edge, in place of its border. The buttons never take focus from the keyboard, and a press leaves focus where it was.
- **Screen readers:** spinbutton (a native `<input type="text">`), with two buttons outside the Tab order

  The input has role="spinbutton", aria-valuenow, aria-valuemin and aria-valuemax where set, aria-valuetext with the unit, and the label as its name. The host wires aria-describedby and aria-invalid as TextField does. The drawn unit is aria-hidden, because aria-valuetext says it. Each button has aria-controls naming the input and its own name, a verb with the label ("Increase weight"). At a limit the button takes aria-disabled="true" and stays in the accessibility tree. The buttons are never aria-hidden. Every name is translatable. A button press writes the new number to the app's one shared polite live region. While a modal dialog is open, use the dialog's message region, not the toast's. Clear the message when it no longer applies.

### WCAG

- 1.3.1 Info and Relationships (label, describedby)
- 4.1.2 Name, Role, Value (the input is a spinbutton with its value, its unit and any limits; each button is named)
- 2.1.1 Keyboard (the arrow, Page Up, Page Down, Home and End keys change the number; the buttons are not needed)
- 3.3.1 Error Identification / 3.3.2 Labels or Instructions / 3.3.3 Error Suggestion (the limits in the helper text, and an error that names them)
- 4.1.3 Status Messages (a button press announces the new number through the shared polite live region)
- 1.4.11 Non-text Contrast (TextField's field boundary; the glyphs target 3:1 against the page)
- 2.4.7 Focus Visible
- 2.5.8 Target Size (Minimum) (the field, and each button: 44×36px at small, 44×44 at medium and 44×56 at large, through its code-side hit area)
- 2.5.5 Target Size (Enhanced) (44×44, as intent, at medium and large; small is 36px tall)

### Motion

- **Enter:** none (present on mount)
- **Exit:** none
- **Reduced motion:** The number changes in place with no animation, so nothing changes under prefers-reduced-motion. The field's own state transitions are TextField's.

## Content guidelines

Label = what the number measures, sentence case, no trailing colon. Helper states the limits ("From 0.5 to 30 kg"). Error says what to enter. Button names are a verb with the label.

- **Labels:** Noun phrase, sentence case, no trailing colon: what the number measures ("Weight", "Annual budget"). The unit goes beside the number, not in the label. The button names are a verb with the label ("Increase weight").
- **Errors:** What is wrong and how to fix it: "Enter a number from 1 to 20", "Enter 5,000 or less", "Enter a number, such as 5", "Use up to 2 decimal places".
- **Empty states:** The label, the limits in the helper text and an optional placeholder. An empty field is not 0.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `value` | `number` | — | — |
| `prefix` | `text` | — | `grow`: stays on one line, and the component widens |
| `suffix` | `text` | — | `grow`: stays on one line, and the component widens |
| `placeholder` | `text` | — | `scroll`: stays on one line, text past the edge is not shown, and the input scrolls as you type; no ellipsis |

## Related components

- **Built from:** `field-label`, `field-message`, `flush-icon-button`
- **Instead, consider:** `text-field`, `counter`, `slider`
- **Often used with:** `select`, `button`, `icon`
- **Replaces:**
  - `type="number"` for a typed number
  - a text field with the unit typed into it
  - a number moved into range without saying so

## Building it in code

- Keep a medium field's tap area at least 44px tall at every density (`size.md.min-height`): where the box is drawn shorter, make the input that tall, transparent and centered on the box
- Make each button's hit area 44px wide and as tall as the field's tap area, with a transparent `::before` inset outward and centered on the glyph; the two centers are 44px apart, so the areas never overlap
- Keep focus where it is when a button is pressed (`preventDefault()` on mousedown): the buttons are not Tab stops, so focus must not land there
- Use a text input with `role="spinbutton"`, not `type="number"`, and set its input mode so a phone shows the right keyboard
- Read and write numbers with the locale's own marks, format when the field is left, and submit the plain number

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `label` | string \| node | — | yes | The visible, persistent label (rendered as FieldLabel): what the number measures, such as "Weight". Required. Never the placeholder. |
| `value` | number \| null | — | no | Controlled value; pair with onChange. The number itself, never the formatted text. null is an empty field, which is not 0. |
| `defaultValue` | number | — | no | The starting value when the field manages its own state. Empty when not set. |
| `onChange` | function | — | no | Called with the number, or null when the field is empty. Text that is not a number is kept as typed and shown as an error. |
| `min` | number | — | no | The lowest number. No limit when not set. At min the minus button is disabled; a lower number typed in stays and shows the error. |
| `max` | number | — | no | The highest number. No limit when not set. At max the plus button is disabled; a higher number typed in stays and shows the error. |
| `step` | number | `1` | no | How far one press or one arrow key moves the number. It does not limit what can be typed: from a number between steps, the next press goes to the next whole step. |
| `largeStep` | number | — | no | The amount Page Up and Page Down move. Ten steps when not set. |
| `showSteppers` | boolean | `true` | no | Shows the minus and plus buttons. Turn it off where nobody would step to the number, such as a price. The arrow keys still step it. |
| `prefix` | string | — | no | A unit or currency symbol before the number, such as "$". Not part of the value. It is also part of the number's spoken value. |
| `suffix` | string | — | no | A unit after the number, such as "kg". Not part of the value. It is also part of the number's spoken value. |
| `formatOptions` | Intl.NumberFormatOptions | — | no | Decimal places and thousands separators. The number is formatted when the field is left, never while the user types. Turn grouping off for a number that takes no separators. |
| `locale` | string | — | no | The language whose decimal and thousands marks the field reads and writes. The page's language when not set. |
| `placeholder` | string | — | no | An example only; vanishes on input. Rarely needed. The limits belong in helper text, never here. |
| `helpText` | string \| node | — | no | Helper text, read by assistive tech through aria-describedby. Shown under the field as a FieldMessage in its default status. State the limits here before anyone meets them. |
| `validation` | enum: 'default' \| 'error' \| 'warning' \| 'success' | `default` | no | The validation state, as on TextField: each non-default status swaps the input border and sets the nested message to the matching status; error also sets aria-invalid. |
| `validationMessage` | string \| node | — | no | The validation text shown at error / warning / success, added to aria-describedby. Say what is wrong and how to fix it (SC 3.3.3), such as "Enter a number from 1 to 20". |
| `showMessage` | boolean | `false` | no | Whether the composed FieldMessage is shown. Off by default; turn it on to render the helper or validation message below the input. Never hides a message the field needs: turn it on wherever there is helper or validation text. |
| `required` | boolean | `false` | no | Sets required / aria-required, and turns on the FieldLabel's required marker. Where the form shows its own messages, put novalidate on the form and check every field in the submit handler, required checkboxes included. |
| `disabled` | boolean | `false` | no | Native disabled. Disables both buttons with the field. |
| `readOnly` | boolean | `false` | no | Focusable, copyable and submitted, and passes contrast. The buttons are not shown, because the number cannot change. |
| `decrementLabel` | string | — | no | The minus button's accessible name. Defaults to "Decrease" followed by the label, such as "Decrease weight". |
| `incrementLabel` | string | — | no | The plus button's accessible name. Defaults to "Increase" followed by the label. |
| `leadingIcon` | slot | — | no | An optional leading glyph before the number and its prefix, aria-hidden and never the accessible name. Hidden by default; the file nominates the swap target. |
| `isPending` | boolean | `false` | no | Async validation in progress; sets aria-busy; does not block typing. |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | TextField's three tiers: the input type, the nested label and the padding scale with it, and the buttons' glyphs are 20, 20 and 24px. Medium is as tall as a medium Button, and medium and large keep a 44px tap area: at compact density, where a medium one is drawn 36px, code extends it 4px above and below. Each button's hit area is 44px wide and as tall as the field's tap area, so 44×44px at medium. Small is as tall as a small Button (36px at the default density) and does not grow on touch screens, so medium is the size to use for touch. Where small is used on touch anyway, on a coarse pointer the code sets the small input to 16px, because iOS Safari zooms the page when it focuses an input under 16px. |
| `id` | string | — | no | Wiring + form submission; auto-generated with useId if omitted. Both buttons' aria-controls name it. |
| `name` | string | — | no | The form field name. The form submits the plain number, never the formatted text, and nothing when the field is empty. |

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
| `container/control/content/prefix` | text | every variant |
| `container/control/content/entry` | frame | every variant |
| `container/control/content/entry/placeholder` | text | state=rest or hover or focus-visible or disabled |
| `container/control/suffix` | text | every variant |
| `container/control/steppers` | frame | state=rest or hover or filled or focus-visible or focus-visible-filled or disabled |
| `container/control/steppers/decrementSpan` | frame | state=rest or hover or filled or focus-visible or focus-visible-filled or disabled |
| `container/control/steppers/decrementSpan/decrementCell` | frame | state=rest or hover or filled or focus-visible or focus-visible-filled or disabled |
| `container/control/steppers/decrementSpan/decrementCell/decrement` | instance | state=rest or hover or filled or focus-visible or focus-visible-filled or disabled |
| `container/control/steppers/incrementCell` | frame | state=rest or hover or filled or focus-visible or focus-visible-filled or disabled |
| `container/control/steppers/incrementCell/increment` | instance | state=rest or hover or filled or focus-visible or focus-visible-filled or disabled |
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
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 7px (derived: padding + border) / 17px (derived: padding + border) / 7px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 160px (literal) | min height `size.md.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/content/entry/caret` | — | — | `control.size.md.line-box` | `border-width.hairline` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 7px (derived: padding + border) / 17px (derived: padding + border) / 7px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 160px (literal) | min height `size.md.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/content/entry/caretEnd` | — | — | `control.size.md.line-box` | `border-width.hairline` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=small, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.2xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.2xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.2xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 5px (derived: padding + border) / 17px (derived: padding + border) / 5px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 160px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/content/entry/caret` | — | — | `control.size.sm.line-box` | `border-width.hairline` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.2xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 5px (derived: padding + border) / 17px (derived: padding + border) / 5px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 160px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/content/entry/caretEnd` | — | — | `control.size.sm.line-box` | `border-width.hairline` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.2xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.2xs` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=large, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.sm` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.sm` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.sm` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 9px (derived: padding + border) / 17px (derived: padding + border) / 9px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 160px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/content/entry/caret` | — | — | `control.size.lg.line-box` | `border-width.hairline` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.sm` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 9px (derived: padding + border) / 17px (derived: padding + border) / 9px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 160px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/content/entry/caretEnd` | — | — | `control.size.lg.line-box` | `border-width.hairline` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.sm` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/steppers` | `space.0` / `space.0` / `space.0` / `space.075` | — | — | — | — | — |
| `container/control/steppers/decrementSpan` | — | — | `icon.size.sm` | `space.550` | — | — |
| `container/control/steppers/decrementSpan/decrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/steppers/incrementCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 160px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

### Type

Keyed by `size`.

| Variants | Part | Text style |
| --- | --- | --- |
| size=medium | `container/control/content/prefix` | `type.body.md.default` |
| size=medium | `container/control/content/entry/placeholder` | `type.body.md.default` |
| size=medium | `container/control/suffix` | `type.body.md.default` |
| size=medium | `container/control/content/entry/value` | `type.body.md.default` |
| size=small | `container/control/content/prefix` | `type.body.sm.default` |
| size=small | `container/control/content/entry/placeholder` | `type.body.sm.default` |
| size=small | `container/control/suffix` | `type.body.sm.default` |
| size=small | `container/control/content/entry/value` | `type.body.sm.default` |
| size=large | `container/control/content/prefix` | `type.body.lg.default` |
| size=large | `container/control/content/entry/placeholder` | `type.body.lg.default` |
| size=large | `container/control/suffix` | `type.body.lg.default` |
| size=large | `container/control/content/entry/value` | `type.body.lg.default` |

### Color

Keyed by `status`, `state`.

**status=default, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.hover` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=default, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=default, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/prefix` | — | — | `color.disabled.on-fill` | — |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/suffix` | — | — | `color.disabled.on-fill` | — |
| `container/control/steppers/decrementSpan/decrementCell/decrement` | — | — | — | `color.disabled.on-fill` |
| `container/control/steppers/incrementCell/increment` | — | — | — | `color.disabled.on-fill` |

**status=default, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=error, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=error, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/prefix` | — | — | `color.disabled.on-fill` | — |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/suffix` | — | — | `color.disabled.on-fill` | — |
| `container/control/steppers/decrementSpan/decrementCell/decrement` | — | — | — | `color.disabled.on-fill` |
| `container/control/steppers/incrementCell/increment` | — | — | — | `color.disabled.on-fill` |

**status=error, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=warning, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=warning, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=warning, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=warning, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=warning, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=warning, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/prefix` | — | — | `color.disabled.on-fill` | — |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/suffix` | — | — | `color.disabled.on-fill` | — |
| `container/control/steppers/decrementSpan/decrementCell/decrement` | — | — | — | `color.disabled.on-fill` |
| `container/control/steppers/incrementCell/increment` | — | — | — | `color.disabled.on-fill` |

**status=warning, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=success, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=success, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=success, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=success, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=success, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

**status=success, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/prefix` | — | — | `color.disabled.on-fill` | — |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/suffix` | — | — | `color.disabled.on-fill` | — |
| `container/control/steppers/decrementSpan/decrementCell/decrement` | — | — | — | `color.disabled.on-fill` |
| `container/control/steppers/incrementCell/increment` | — | — | — | `color.disabled.on-fill` |

**status=success, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/prefix` | — | — | `color.text.secondary` | — |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/suffix` | — | — | `color.text.secondary` | — |

### Nesting and properties

- `container/label` nests `field-label` at `size=medium, emphasis=primary, weight=regular, state=rest`; `state=disabled` takes `state=disabled`; follows `size`; exposes `emphasis`, `weight`
- `container/control/content/leadingVisual` is a swap slot, property `↳ swap leading icon`, shown by `leading icon`
- `container/control/steppers/decrementSpan/decrementCell/decrement` nests `flush-icon-button` at `shape=flush, size=medium, surface=default, tone=neutral, state=rest`; `state=disabled` takes `state=disabled`; follows `size`; exposes `state`
- `container/control/steppers/incrementCell/increment` nests `flush-icon-button` at `shape=flush, size=medium, surface=default, tone=neutral, state=rest`; `state=disabled` takes `state=disabled`; follows `size`; exposes `state`
- `container/message` nests `field-message` at `status=default`; follows `status`

| Property | Type | Default |
| --- | --- | --- |
| `placeholder` | text | `0` |
| `entered text` | text | `1` |
| `leading icon` | boolean | `false` |
| `↳ swap leading icon` | instance swap | — |
| `prefix` | boolean | `false` |
| `↳ prefix text` | text | `$` |
| `suffix` | boolean | `false` |
| `↳ suffix text` | text | `kg` |
| `steppers` | boolean | `true` |
| `message` | boolean | `false` |

---

Generated from the `number-input` component definition.
