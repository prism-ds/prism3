# Select

> Closed control for picking one value from a known set. The menu is the platform's.

- **ID:** `select`
- **Category:** form
- **Status:** draft
- **Also known as:** dropdown, picker, select-menu, listbox, select-panel, exposed-dropdown-menu

## Overview

A control for choosing one value from a known, bounded set — the closed, native-first field: label, a bordered control showing the current value or a placeholder with a trailing chevron, and a helper/validation message below. Composes the shared FieldLabel and FieldMessage. The open menu is the platform's (native or a separate listbox), not modeled here. Single-choice only: a choice of several values is a Checkbox.Group, or a multi-select, not built yet. Not free-form text (TextField), not a small always-visible set (Radio.Group, or SegmentedControl), not a set the user filters by typing (a combobox, not built yet).

- **Purpose:** Choose one value from a known, bounded set, with an associated label and helper/validation message, modeling the closed control.
- **Use when:** One-of-a-known-set choices too numerous or space-costly to show all at once — a country, a status, a category.
- **Avoid when:** The value is free-form text (TextField), the user types to filter a suggestion list (a combobox, not built yet — a different ARIA contract), more than one value may be chosen (Checkbox.Group, or a multi-select, not built yet — this select is single-choice), the set is 7 options or fewer and worth showing at once (Radio.Group, or SegmentedControl), the set runs past about 15 options (a combobox, not built yet), or the choice is a binary that takes effect instantly (Switch.Row).

## Anatomy

Shown on the default member: size `medium`, style `outline`, status `default`.

1. **Label** (optional) — The field's label, set here on the select (its text, required marker and weight); a long label wraps.
2. **Leading visual** (optional) — An optional purpose glyph before the value, aria-hidden. Absent by default; the caller nominates the icon.
3. **Placeholder** — The prompt before a choice is made, in the placeholder color (the disabled color when disabled). Shown on the empty control: rest, hover, focus and disabled. Wraps rather than truncating, and the control grows taller.
4. **Value** — The chosen option, shown when the select is filled or read-only; a long value wraps and the field grows taller.
5. **Chevron glyph** — The downward chevron that shows the field opens a menu, decorative, in the value's color. Its center lines up with a text field's trailing icon.
6. **Message** (optional) — Helper or validation text, hidden until the field has something to say; it takes the field's status and width.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `size` | `medium`, `small`, `large` | once, when authored | Three tiers that scale the value type with the field (small 14px, medium 16px, large 18px, from type.body.sm, md and lg), the nested label one step below it (12 / 14 / 16), and the padding. Medium is as tall as a medium Button, and medium and large keep a 44px tap area: at compact density, where a medium one is drawn 36px, code extends it 4px above and below. Small is as tall as a small Button (36px at the default density) and does not grow on touch screens, so medium is the size to use for touch. Where small is used on touch anyway, on a coarse pointer (@media (pointer: coarse)) the code sets the small control to 16px, because iOS Safari zooms the page when it focuses a control under 16px. The same prop, with the same values, as TextField and Textarea. |
| `style` | `outline` | once, when authored | — |
| `status` | `default`, `error`, `warning`, `success` | at runtime | Set by `validation`. The validation state. Each non-default status swaps the control border to its own boundary (border-only — error → danger, warning → warning, success → success) and sets the nested message to the matching status; default is neutral. The values align with FieldMessage's status axis, so this drives the nested message directly. |

### States

`rest`, `hover`, `pending`, `filled`, `focus-visible`, `focus-visible-filled`, `disabled`, `read-only`, `empty`

## Usage guidelines

Use to choose one value from a known, bounded set where the options are not worth showing all at once. Keep the label (the nested FieldLabel) visible in a form; hide it only where the select's purpose is plain from where it sits, such as a sort order above a list, and it still names the select. Show the constraint in helper text before failure; set validation, which sets the border and the nested message's status together. The open menu is the platform's — prefer a native `<select>` where its OS menu is acceptable. Select fits 8 to about 15 familiar options: at 7 or fewer an always-visible Radio.Group reads better, and past about 15 a filtering combobox (not built yet) scans better. One value only; for several, use a Checkbox.Group. Pick the size with the form: medium is the default, large for a roomy form, small for a dense one that lines up with small Buttons. Use medium for touch: small is under the 44px target and does not grow there. On a touch screen the small control's text renders at 16px, because smaller text makes iOS zoom the page on focus.

**In RTL.** The layout mirrors: the start edge is on the right. An icon in the leading visual flips only if it points a direction, such as an arrow. The chevron glyph does not mirror.

### Do

- Keep a label on every select, visually hidden only where the context makes its purpose plain
- Show a muted placeholder as a prompt, never as the label or a real option
- Set validation (error, warning or success); it sets the border and the nested message's status together

### Don't

- Use the placeholder as the label, or put a real, selectable option in it
- Model the open menu as a state of this control — it is a separate listbox / popover surface
- Signal a status with the border color alone — the nested message carries the text + icon
- Reach for a select when the user types to filter (a combobox, not built yet) or the set is two mutually-exclusive options (Radio.Group)

## Accessibility

- **Keyboard:** The closed control is one Tab stop; Space / Enter / Down open it. Inside the open list (not modeled here) arrows move, typeahead jumps, Enter commits, Escape closes and returns focus to the control. SC 1.4.13 (the list stays open while hovered and Escape dismisses it) and SC 2.1.1 (every option, including scrolled ones, is reachable without a pointer) apply to that open list, which the platform or a listbox component owns, so this closed control does not claim them.
- **Focus:** `:focus-visible` draws the 2px focus edge on the control in place of its border: from the outer edge, at the control's own radius, with no ring and no gap, and the box keeps its size. It takes the focus color, or the status color on an error, warning or success field (in CSS, an outline of the focus width at a negative offset of the same width, in the border's color), boundary ≥3:1 (1.4.11). It doesn't meet 2.4.13 (AAA). With the underline Field style, the line thickens to 2px and the shared focus ring sits 2px outside the field. The control is the focus target; `forwardRef` reaches it so a form can focus the first invalid field on submit.
- **Screen readers:** Trigger: a native `<select>`, or a `<button type="button" role="combobox">` with `aria-haspopup="listbox"`, `aria-expanded` and `aria-controls`. Never a plain button: its `<label for>` replaces its text, so the chosen value is lost. Popup: `role="listbox"` with `role="option"` children carrying `aria-selected` — the platform's or a listbox component's, not modeled here.

  The host generates ids, ties the label to the control and the message into aria-describedby, and sets aria-invalid on error. The placeholder is not the accessible name. A custom control mirrors the native listbox contract (aria-expanded, aria-activedescendant); prefer the native \<select> where its OS menu is acceptable, because it already meets that contract.

### WCAG

- 1.3.5 Identify Input Purpose (autocomplete on a select collecting user information, such as a country)
- 1.3.1 Info and Relationships (label + describedby association)
- 3.3.1 Error Identification / 3.3.2 Labels or Instructions / 3.3.3 Error Suggestion
- 1.4.3 Contrast (value + placeholder) / 1.4.11 Non-text Contrast (control boundary ≥3:1 — the rest, hover and read-only borders are gated on background.secondary, the darkest permissible ground)
- 4.1.2 Name, Role, Value (role, and the expanded state of the popup) / 2.5.8 Target Size (Minimum)

### Motion

- **Enter:** The open list (the platform's or a listbox component's): an opacity fade with a small vertical translate (translateY(-4px) → 0) on motion.duration.fast with motion.easing-role.enter, anchored to the control. The chevron rotates on open under the same rule.
- **Exit:** The open list closes faster than it opens — a fade without translate on motion.duration.instant with motion.easing-role.exit — so dismissal reads as instant.
- **Reduced motion:** Under prefers-reduced-motion, drop the translate and scale and keep an opacity fade on motion.duration-reduced.instant both ways; the chevron rotation follows the same rule. The closed control's border and state changes follow text-field's, motion.duration.fast, and run on motion.duration-reduced.fast under reduced motion.

## Content guidelines

Label = noun phrase, sentence case, no trailing colon. Placeholder = the plain null state ("Country"), not an instruction, and omittable when the label suffices. Error says what + how to fix, never "Invalid".

- **Labels:** Noun phrase, sentence case, ≤3 words, no trailing colon; never the placeholder (see field-label).
- **Errors:** What is wrong and how to fix it (SC 3.3.3); icon + text, not color-only (carried by the nested field-message).
- **Empty states:** The label plus an optional placeholder that names the thing to choose ("Country"), never an instruction. No option is pre-selected unless a safe default exists.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `value` | `text` | — | `wrap`: wraps onto more lines |
| `placeholder` | `text` | — | `wrap`: wraps onto more lines |

## Related components

- **Built from:** `field-label`, `field-message`
- **Instead, consider:** `text-field`, `radio-group`, `checkbox-group`, `segmented-control`, `textarea`, `radio-row`, `tabs`, `counter`, `menu`
- **Often used with:** `icon`
- **Replaces:**
  - a bare `<select>` with no label wiring
  - placeholder-as-label

## Building it in code

- Keep a medium field's tap area at least 44px tall at every density (`size.md.min-height`): where the box is drawn shorter, make the control that opens it that tall, transparent and centered on the box
- Prefer the native control where its OS menu is acceptable — it already meets the listbox contract

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `label` | string \| node | — | yes | The persistent label, rendered as the nested FieldLabel. Required, even when hidden: a select always carries a programmatic name. Never the placeholder. |
| `hideLabel` | boolean | `false` | no | Hides the label visually and keeps it in the accessibility tree, so the select keeps its name. For a select whose purpose is plain from where it sits, such as a sort order above a list. Never display: none. |
| `value` | string | — | no | The displayed text — the selected option's label, or the placeholder when nothing is chosen. Controlled: pair with onChange. When it holds the placeholder the text takes the muted placeholder color; a chosen value takes the full-contrast text color — the same empty-vs-value polarity text-field uses. This is an internal, content-driven distinction, not a variant a designer picks. |
| `defaultValue` | string | — | no | Uncontrolled initial value: the option chosen when the select first renders. |
| `placeholder` | string | — | no | The null state shown before a choice is made — plainly the thing to choose ("Country"), not an instruction ("Select a country from the list"), and omittable when the label suffices. Muted, and never load-bearing — it is not the label, not a real option, and it vanishes once a value is chosen. |
| `options` | array | — | no | The bounded set of choices. Select fits 8 to about 15 familiar options: at 7 or fewer an always-visible Radio.Group reads better, and past about 15 a filtering combobox (not built yet) scans better. |
| `onChange` | function | — | no | Fires with the newly chosen value (also onBlur / onFocus). A controlled value with no onChange is read-only by accident. |
| `helpText` | string \| node | — | no | Helper text, read by assistive tech through aria-describedby. Shown under the field as the nested FieldMessage in its default status. Show the constraint before failure. |
| `validation` | enum: 'default' \| 'error' \| 'warning' \| 'success' | `default` | no | The validation state. Each non-default status swaps the control border to its own boundary (border-only — error → danger, warning → warning, success → success) and sets the nested message to the matching status; default is neutral. The values align with FieldMessage's status axis, so this drives the nested message directly. |
| `validationMessage` | string \| node | — | no | The validation text shown at error / warning / success. For error, say what is wrong and how to fix it (SC 3.3.3), never "Invalid". |
| `showMessage` | boolean | `false` | no | Whether the composed FieldMessage is shown. Off by default; turn it on to render the helper or validation message below the control. Never hides a message the field needs: an error still sets aria-invalid and the message carries the reason, so turn it on wherever there is something to say. |
| `leadingIcon` | slot | — | no | An optional leading glyph before the value (a category or status mark), aria-hidden. Hidden by default; the file nominates the swap target. Signals the field's purpose; validation never mutates it. |
| `required` | boolean | `false` | no | Sets required / aria-required, and turns on the FieldLabel's required marker. Where the form shows its own messages, put novalidate on the form and check every field in the submit handler, required checkboxes included. Set aria-invalid="false" until then, because a browser reports an empty required select as invalid. |
| `disabled` | boolean | `false` | no | Native disabled — removed from tab order, not submitted, contrast-exempt. Reserve for a choice irrelevant in the current state. |
| `readOnly` | boolean | `false` | no | Distinct from disabled: focusable, submitted with the form, and at full contrast, with the value shown and not changeable. Native \<select> has no readonly attribute, only disabled, so a read-only select is the \<button type="button" role="combobox"> with aria-readonly="true", which takes focus and never opens, and a hidden input that submits the value. |
| `autoComplete` | string (WHATWG token) | — | no | Satisfies SC 1.3.5 Identify Input Purpose — an accessibility obligation, not a convenience. Set it on a select that collects the user's own information, such as country. |
| `isPending` | boolean | `false` | no | Async options are loading — a spinner replaces the chevron and the control sets aria-busy. Not an empty state: the option list is still arriving. The same name Button and TextField use. |
| `id` | string | — | no | Wiring + form submission; auto-generated with useId if omitted, tying the label to the control and stitching the aria-describedby chain to the message. |
| `name` | string | — | no | A real control name so the field works uncontrolled, in a native form, and with Server Actions. |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | Three tiers that scale the value type with the field (small 14px, medium 16px, large 18px, from type.body.sm, md and lg), the nested label one step below it (12 / 14 / 16), and the padding. Medium is as tall as a medium Button, and medium and large keep a 44px tap area: at compact density, where a medium one is drawn 36px, code extends it 4px above and below. Small is as tall as a small Button (36px at the default density) and does not grow on touch screens, so medium is the size to use for touch. Where small is used on touch anyway, on a coarse pointer (@media (pointer: coarse)) the code sets the small control to 16px, because iOS Safari zooms the page when it focuses a control under 16px. The same prop, with the same values, as TextField and Textarea. |

## Specs

Generated from the plan that builds the design-file component: 84 members. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every member |
| `container/label` | instance | every member |
| `container/control` | frame | every member |
| `container/control/content` | frame | every member |
| `container/control/content/leadingVisual` | swap | every member |
| `container/control/content/placeholder` | text | state=rest or hover or focus-visible or disabled |
| `container/control/chevronCell` | frame | every member |
| `container/control/chevronCell/chevronGlyph` | instance | every member |
| `container/message` | instance | every member |
| `container/control/content/value` | text | state=filled or focus-visible-filled or read-only |

Code-only states, with no design-file member: `pending`, `empty`.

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
| `container/control/chevronCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=medium, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=medium, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=medium, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 7px (derived: padding + border) / 17px (derived: padding + border) / 7px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=medium, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 7px (derived: padding + border) / 17px (derived: padding + border) / 7px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=medium, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=medium, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.075` / `space.200` / `space.075` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=small, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=small, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=small, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=small, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 5px (derived: padding + border) / 17px (derived: padding + border) / 5px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=small, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 5px (derived: padding + border) / 17px (derived: padding + border) / 5px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=small, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=small, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.050` / `space.200` / `space.050` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.xs` | `icon.size.xs` | — | — |

**size=large, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |

**size=large, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |

**size=large, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |

**size=large, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 9px (derived: padding + border) / 17px (derived: padding + border) / 9px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |

**size=large, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | 9px (derived: padding + border) / 17px (derived: padding + border) / 9px (derived: padding + border) / 17px (derived: padding + border) | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `focus.ring.width` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |

**size=large, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |

**size=large, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/control` | `space.100` / `space.200` / `space.100` / `space.200` | `space.100` | — | — | 120px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/control/content` | — | `space.100` | — | — | — | — |
| `container/control/content/leadingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/control/chevronCell/chevronGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |

### Type

Keyed by `size`.

| Members | Part | Text style |
| --- | --- | --- |
| size=medium | `container/control/content/placeholder` | `type.body.md.default` |
| size=medium | `container/control/content/value` | `type.body.md.default` |
| size=small | `container/control/content/placeholder` | `type.body.sm.default` |
| size=small | `container/control/content/value` | `type.body.sm.default` |
| size=large | `container/control/content/placeholder` | `type.body.lg.default` |
| size=large | `container/control/content/value` | `type.body.lg.default` |

### Color

Keyed by `status`, `state`.

**status=default, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.hover` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=default, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=default, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.disabled.on-fill` |

**status=default, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=error, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=error, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.disabled.on-fill` |

**status=error, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=warning, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=warning, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=warning, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=warning, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=warning, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=warning, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.disabled.on-fill` |

**status=warning, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=success, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=success, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=success, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=success, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/placeholder` | — | — | `color.text.secondary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=success, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

**status=success, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.disabled.on-fill` |
| `container/control/content/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.disabled.on-fill` |

**status=success, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/control/content/leadingVisual` | — | — | — | `color.icon.primary` |
| `container/control/content/value` | — | — | `color.text.primary` | — |
| `container/control/chevronCell/chevronGlyph` | — | — | — | `color.icon.primary` |

### Nesting and properties

- `container/label` nests `field-label` at `size=medium, emphasis=primary, weight=regular, state=rest`; `state=disabled` takes `state=disabled`; follows `size`; exposes `emphasis`, `weight`
- `container/control/content/leadingVisual` is a swap slot, property `↳ swap leading icon`, shown by `leading icon`
- `container/control/chevronCell/chevronGlyph` nests `icon/chevron-down`
- `container/message` nests `field-message` at `status=default`; follows `status`

| Property | Type | Default |
| --- | --- | --- |
| `placeholder` | text | `Placeholder` |
| `value` | text | `Selected option` |
| `leading icon` | boolean | `false` |
| `↳ swap leading icon` | instance swap | — |
| `label` | boolean | `true` |
| `message` | boolean | `false` |

---

Generated from the `select` component definition.
