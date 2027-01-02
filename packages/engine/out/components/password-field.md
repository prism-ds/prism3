# PasswordField

> Password field: a text field with a Show button on its label row that reveals the characters.

- **ID:** `password-field`
- **Category:** form
- **Status:** draft
- **Also known as:** password-input, password

## Overview

A single-line field for a secret the user types — a sign-in password, a new password, a PIN typed as text. TextField's anatomy and contract with one added action: a Show/Hide button at the end of the label row that switches the input between masked and plain text. Not for a one-time code in separate boxes (CodeInput), and not for any other single-line text (TextField).

- **Purpose:** Capture a password or other typed secret, with a button that shows or hides the characters.
- **Use when:** Sign-in, sign-up, change-password and PIN fields: any single-line secret the user types.
- **Avoid when:** The text is not a secret (TextField), the code is entered in separate boxes (CodeInput), or the value comes from a known set (Select).

## Anatomy

Shown on the default variant: size `medium`, style `outline`, status `default`.

1. **Label row** — The label and the Show/Hide button on one row, the button at the end. The row is as tall as the label's line; the button stretches to it.
2. **Label cell** — The label's cell. It fills the row up to the button, so a long label wraps before it reaches the button.
3. **Label** — The accessible name, composed rather than re-declared. Its size follows the field's, one step below the input; its label text, required marker, emphasis and weight surface on the field. A fix to FieldLabel still reaches this without a copy. Starts primary and regular. Fills the field's width; a long name wraps at FieldLabel's max width.
4. **Toggle** — The Show/Hide button: a small flush text Button in the emphasis weight, at the end of the label row, at every field size. It reads "Show" on every member; set it to "Hide" for the shown look. Disabled with the field, live when read-only, never colored by status. It stretches to the row, so the row is as tall as the label.
5. **Leading visual** (optional) — An optional purpose glyph before the value, aria-hidden. Absent by default; the caller nominates the icon.
6. **Caret** — The insertion point in a focused, empty field, right before the placeholder, in the value color.
7. **Caret end** — The insertion point on the focused field that holds a value, immediately after the value, in the value's text color. Code draws the native caret where the user is typing.
8. **Placeholder** — The placeholder, in the placeholder color (the disabled color when disabled). Shown on the empty field: rest, hover, focus and disabled. One line; a long one clips at the value row's edge.
9. **Value** — The entered value, on one line: shown when the field is filled or read-only, and a long value scrolls rather than ending in an ellipsis.
10. **Message** (optional) — Helper or validation text, hidden until the field has something to say; it takes the field's status and width, and a long message wraps.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `size` | `medium`, `small`, `large` | once, when authored | TextField's three tiers: the input type and the nested label scale with it. The Show/Hide button is small at every size, so the label row stays one label line tall. Medium is as tall as a medium Button, and medium and large keep a 44px tap area: at compact density, where a medium one is drawn 36px, code extends it 4px above and below. Small is as tall as a small Button (36px at the default density) and does not grow on touch screens, so medium is the size to use for touch. The button's hit area is 44×44 at medium and large and 24×24 at small, in code. |
| `style` | `outline` | once, when authored | — |
| `status` | `default`, `error`, `warning`, `success` | at runtime | Set by `validation`. The validation state, as on TextField: each non-default status swaps the input border and sets the nested message to the matching status; error also sets aria-invalid. The Show/Hide button never takes the status color. |

### States

`rest`, `hover`, `pending`, `filled`, `focus-visible`, `focus-visible-filled`, `disabled`, `read-only`, `empty`

## Usage guidelines

Use for a password, a PIN typed as text, or any other secret a user types. The field nests FieldLabel and a Show/Hide button on the label row, the input box below, and FieldMessage under it. Set `autoComplete` to `current-password` on a sign-in form and `new-password` where the user sets one. Put the rules for a new password in helper text or a list under the field.

**In RTL.** The layout mirrors: the start edge is on the right. An icon in the leading visual flips only if it points a direction, such as an arrow.

### Do

- State the rules for a new password before the user types

### Don't

- Use an eye icon inside the field instead of the Show/Hide button
- Add `aria-pressed` to the button as well as changing its name
- Use this for a one-time code in separate boxes
- Put the password rules in the placeholder

## Accessibility

- **Keyboard:** Tab reaches the Show/Hide button on the label row, then the input. Enter or Space on the button shows or hides the password, and focus stays on the button. Tab order follows the visual order in left-to-right and right-to-left layouts.
- **Focus:** The input takes TextField's 2px focus edge, in place of its border. The button takes Button's own focus ring. Pressing the button never moves focus.
- **Screen readers:** textbox (native `<input type="password">`, switched to `type="text"` while shown), plus a native `<button type="button">`

  The host wires the label, aria-describedby and aria-invalid as TextField does. The button carries aria-controls naming the input and a name that changes ("Show password" / "Hide password"), not aria-pressed. Each change is announced once through the app's shared polite live region: "Your password is shown" / "Your password is hidden". While a modal dialog is open, use the dialog's message region, not the toast's. Clear the message when it no longer applies. Set dir="auto" on the input while it holds a value, so content direction can differ from UI direction; an empty field follows the page. With it, put text-align: -webkit-match-parent and then text-align: match-parent on the input (Chrome reads the first), or English text and digits sit at the left on a right-to-left page.

### WCAG

- 1.3.1 Info and Relationships (label, describedby, and the button's aria-controls)
- 1.3.5 Identify Input Purpose (autocomplete current-password or new-password, never off)
- 3.3.1 Error Identification / 3.3.2 Labels or Instructions
- 3.3.8 Accessible Authentication (paste is never blocked, so a password manager can fill the field)
- 4.1.2 Name, Role, Value (the button's name changes Show password / Hide password)
- 1.4.11 Non-text Contrast (TextField's field boundary)
- 2.5.8 Target Size (Minimum) (the button's hit area: 44×44, or 24×24 at small)

### Motion

- **Enter:** none (present on mount)
- **Exit:** none
- **Reduced motion:** Showing or hiding the password is an instant swap of the input type and the button's text, with no animation, so it reads the same under prefers-reduced-motion. The field's own state transitions are TextField's.

## Content guidelines

Label = noun phrase, sentence case, no trailing colon. Button = "Show" / "Hide", with " password" in visually hidden text. Error says what is wrong and how to fix it.

- **Labels:** Noun phrase, sentence case, no trailing colon: "Password", "New password", "Current password".
- **Errors:** What is wrong and how to fix it, such as "Enter a password with at least 12 characters"; never "Invalid password".
- **Empty states:** The label plus an optional placeholder, as on TextField.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `value` | `text` | — | `scroll`: stays on one line, text past the edge is not shown, and the input scrolls as you type; no ellipsis |
| `placeholder` | `text` | — | `scroll`: stays on one line, text past the edge is not shown, and the input scrolls as you type; no ellipsis |

## Related components

- **Built from:** `field-label`, `field-message`, `button`
- **Instead, consider:** `text-field`, `code-input`
- **Often used with:** `list`
- **Replaces:**
  - eye icon inside a password field
  - password field with no way to show the characters
  - `autocomplete="off"` on a password

## Building it in code

- Keep a medium field's tap area at least 44px tall at every density (`size.md.min-height`): where the box is drawn shorter, make the input that tall, transparent and centered on the box
- Set `autoComplete` to `current-password` or `new-password` on every password field
- Let the user paste, so a password manager can fill the field
- Return the field to hidden when its form submits
- Hide the browser's own reveal button (input::-ms-reveal), so the field shows one
- Set `spellcheck="false"` and `autocapitalize="none"`, so nothing checks or changes a password while it shows
- On a touch screen, set the small input's text to 16px (@media (pointer: coarse)), because iOS zooms the page when an input under 16px takes focus

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `label` | string \| node | — | yes | The visible, persistent label (rendered as FieldLabel), usually "Password" or "New password". Required. Never the placeholder. |
| `value` | string | — | no | Controlled value; pair with onChange. |
| `defaultValue` | string | — | no | Uncontrolled initial value. |
| `onChange` | function | — | no | Change handler (also onBlur / onFocus). |
| `placeholder` | string | — | no | An example only; vanishes on input. The password rules belong in helper text or a list under the field, never here. |
| `helpText` | string \| node | — | no | Helper text, read by assistive tech through aria-describedby. Shown under the field as a FieldMessage in its default status. State the rules for a new password here, before the user types. |
| `validation` | enum: 'default' \| 'error' \| 'warning' \| 'success' | `default` | no | The validation state, as on TextField: each non-default status swaps the input border and sets the nested message to the matching status; error also sets aria-invalid. The Show/Hide button never takes the status color. |
| `validationMessage` | string \| node | — | no | The validation text shown at error / warning / success, added to aria-describedby. Say what is wrong and how to fix it (SC 3.3.3). |
| `showMessage` | boolean | `false` | no | Whether the composed FieldMessage is shown. Off by default; turn it on to render the helper or validation message. Never hides a message the field needs. |
| `required` | boolean | `false` | no | Sets required / aria-required, and turns on the FieldLabel's required marker. Where the form shows its own messages, put novalidate on the form and check every field in the submit handler, required checkboxes included. |
| `disabled` | boolean | `false` | no | Native disabled. Disables the Show/Hide button with the field. |
| `readOnly` | boolean | `false` | no | Focusable, copyable and submitted, and passes contrast. The Show/Hide button stays live, so a read-only value can still be shown. |
| `autoComplete` | enum: 'current-password' \| 'new-password' | — | yes | Required (SC 1.3.5): current-password on a sign-in form, new-password where the user sets one, so a password manager fills or offers to generate it. Never off. |
| `leadingIcon` | slot | — | no | An optional leading glyph before the value, aria-hidden and never the accessible name. Hidden by default; the file nominates the swap target. |
| `isPending` | boolean | `false` | no | Async validation in progress; sets aria-busy; does not block typing. |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | TextField's three tiers: the input type and the nested label scale with it. The Show/Hide button is small at every size, so the label row stays one label line tall. Medium is as tall as a medium Button, and medium and large keep a 44px tap area: at compact density, where a medium one is drawn 36px, code extends it 4px above and below. Small is as tall as a small Button (36px at the default density) and does not grow on touch screens, so medium is the size to use for touch. The button's hit area is 44×44 at medium and large and 24×24 at small, in code. |
| `id` | string | — | no | Wiring + form submission; auto-generated with useId if omitted. The Show/Hide button's aria-controls names it. |
| `name` | string | — | no | A real \<input name>, so the field works in a native \<form> and a password manager recognizes it. |

## Specs

Generated from the plan that builds the design-file component: 84 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every variant |
| `container/labelRow` | frame | every variant |
| `container/labelRow/labelCell` | frame | every variant |
| `container/labelRow/labelCell/label` | instance | every variant |
| `container/labelRow/toggle` | instance | every variant |
| `container/control` | frame | every variant |
| `container/control/content` | frame | every variant |
| `container/control/content/leadingVisual` | swap | every variant |
| `container/control/content/entry` | frame | every variant |
| `container/control/content/entry/placeholder` | text | state=rest or hover or focus-visible or disabled |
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
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | 7px (derived: padding + border) / 17px (derived: padding + border) / 7px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/content/entry/caret` | — | — | `control.size.md.line-box` | `border-width.hairline` | — | — |

**size=medium, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | 7px (derived: padding + border) / 17px (derived: padding + border) / 7px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/content/entry/caretEnd` | — | — | `control.size.md.line-box` | `border-width.hairline` | — | — |

**size=medium, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=medium, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=small, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | 5px (derived: padding + border) / 17px (derived: padding + border) / 5px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/content/entry/caret` | — | — | `control.size.sm.line-box` | `border-width.hairline` | — | — |

**size=small, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | 5px (derived: padding + border) / 17px (derived: padding + border) / 5px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/content/entry/caretEnd` | — | — | `control.size.sm.line-box` | `border-width.hairline` | — | — |

**size=small, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=large, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | 9px (derived: padding + border) / 17px (derived: padding + border) / 9px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/content/entry/caret` | — | — | `control.size.lg.line-box` | `border-width.hairline` | — | — |

**size=large, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | 9px (derived: padding + border) / 17px (derived: padding + border) / 9px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/content/entry/caretEnd` | — | — | `control.size.lg.line-box` | `border-width.hairline` | — | — |

**size=large, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/labelRow` | — | `space.100` | — | — | — | — |
| `container/labelRow/toggle` | `space.0` / — / `space.0` / — | — | — | — | — | — |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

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

**status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.hover` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=default, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |

**status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=default, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |

**status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |

**status=default, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |

**status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=error, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |

**status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=error, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |

**status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |

**status=error, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |

**status=warning, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=warning, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=warning, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |

**status=warning, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=warning, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |

**status=warning, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |

**status=warning, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |

**status=success, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=success, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=success, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |

**status=success, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/caret` | `color.field.caret` | — | — | — |
| `container/control/content/entry/placeholder` | — | — | `color.text.secondary` | — |

**status=success, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |
| `container/control/content/entry/caretEnd` | `color.field.caret` | — | — | — |

**status=success, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/entry/placeholder` | — | — | `color.disabled.on-fill` | — |

**status=success, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/entry/value` | — | — | `color.text.primary` | — |

### Nesting and properties

- `container/labelRow/labelCell/label` nests `field-label` at `size=medium, emphasis=primary, weight=regular, state=rest`; `state=disabled` takes `state=disabled`; follows `size`; exposes `emphasis`, `weight`
- `container/labelRow/toggle` nests `button` at `appearance=text, size=small, surface=default, inset=flush, state=rest, leading icon=false, trailing icon=false`; `state=disabled` takes `state=disabled`; exposes `label`
- `container/control/content/leadingVisual` is a swap slot, property `↳ swap leading icon`, shown by `leading icon`
- `container/message` nests `field-message` at `status=default`; follows `status`

| Property | Type | Default |
| --- | --- | --- |
| `placeholder` | text | `Placeholder` |
| `entered text` | text | `••••••••` |
| `leading icon` | boolean | `false` |
| `↳ swap leading icon` | instance swap | — |
| `message` | boolean | `false` |

---

Generated from the `password-field` component definition.
