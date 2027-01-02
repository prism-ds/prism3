# Textarea

> Multi-line text field: label, input area, and helper or validation message.

- **ID:** `textarea`
- **Category:** form
- **Status:** draft
- **Also known as:** text-area, multiline-input, multiline-text-field, textbox, comment-box
- **Builds on:** `text-field`

## Overview

A control for free-form text expected to wrap across multiple lines — comments, descriptions, messages, feedback. Shares the form-field substrate with TextField (label, helper/error, the aria-describedby wiring); differs in the sizing model, the prominence of the character counter, and who owns the Enter key. Not single-line (TextField), not formatted or structured (a rich-text editor, not built yet), not code (a code editor, not built yet), not a value from a known set (Select, or a combobox, not built yet).

- **Purpose:** Capture multi-line free-form text with an associated label, an optional soft character limit, and a stated sizing model.
- **Use when:** Comments, descriptions, messages, feedback, notes, commit-message bodies, a multi-line address — any input that predictably runs past the ~40–60 characters a single-line field shows comfortably, or that legitimately needs user-authored line breaks.
- **Avoid when:** The value is a single line (TextField — and do not substitute a one-row Textarea, the Enter semantics differ), needs formatting or structure such as bold, links, @-mentions or embedded media (a rich-text editor, not built yet — a `<textarea>` holds a plain string and nothing else), is source code (a real code editor, not built yet, for syntax highlighting and bracket matching), or comes from a known set (Select, or a combobox, not built yet). Also avoid reaching for it as a general "big box of text" when the content is genuinely structured — that is the rich-text signal.

## Anatomy

Shown on the default variant: size `medium`, style `outline`, status `default`, footer `none`.

1. **Label** — The accessible name, composed rather than re-declared. Its size follows the field's, one step below the value; its label text, required marker, emphasis and weight surface on the textarea. Starts primary and regular. Fills the field's width; a long name wraps at FieldLabel's max width.
2. **Caret** — The insertion point in a focused, empty field, right before the placeholder, in the value color.
3. **Placeholder** — The placeholder, in the placeholder color (the disabled color when disabled). Shown on the empty field: rest, hover, focus and disabled. Wraps across the field width and reserves the default rows of its own line height.
4. **Value** — The entered value, in the value's text color. Shown on the filled, focused filled and read-only field. Wraps across the field width and reserves the default rows of its own line height.
5. **Grip glyph** (optional) — The resize grip in the bottom-right corner, shown by default; it takes no space, so the field keeps its size with it on or off.
6. **Message** — Helper or validation text, hidden until the field has something to say; it takes the field's status.
7. **Counter** — The character count at the field's end edge, hidden by default; it shows with or without a message.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `size` | `medium`, `small`, `large` | once, when authored | Scales the value type with the field (small 14px, medium 16px, large 18px, from type.body.sm, md and lg), the nested label one step below it (12 / 14 / 16), and the padding. Not the height: that belongs to rows / auto-grow, so the reserved rows grow with the type's line height. small is for fine pointers only: on a coarse pointer (@media (pointer: coarse)) the code sets the small textarea to 16px, because iOS Safari zooms the page when it focuses a field under 16px. The same prop, with the same values, as TextField and Select. |
| `style` | `outline` | once, when authored | — |
| `status` | `default`, `error`, `warning`, `success` | at runtime | Set by `validation`. The validation state. Each non-default status swaps the field border to its own boundary (border-only — error → danger, warning → warning, success → success) and sets the composed message to the matching status; default is neutral. error also sets aria-invalid. The same prop, with the same values, as TextField and Select. |
| `footer` | `none`, `message`, `count`, `both` | once, when authored | Set by `showMessage` and `showCount`. |

### States

`rest`, `hover`, `pending`, `filled`, `focus-visible`, `focus-visible-filled`, `disabled`, `read-only`, `empty`

## Usage guidelines

Use for free-form text expected to exceed one line — comments, descriptions, messages, feedback, multi-line addresses. Pick the sizing model by context: fixed-height-plus-scroll for a field inside a long form (so the form does not reflow as the user types), auto-grow for a composer (so the message box follows the message). Right-size the initial rows to the expected input. Compose FieldLabel above and FieldMessage below exactly as TextField does; the host wires the ids and the `aria-describedby` chain. Pick the size with the form: medium is the default, large for a roomy form, small for a dense one on fine pointers only — on a touch screen the small field renders at 16px, because a smaller field makes iOS zoom the page on focus.

**In RTL.** The layout mirrors: the start edge is on the right. The grip glyph flips to point the other way.

### Do

- Set `maxRows` whenever auto-growing — uncapped growth pushes the submit affordance off-screen on a long paste
- Reserve space in the footer for the validation message and the counter, so an over-limit error does not push the resize handle

### Don't

- Offer horizontal or both resize — it shatters grid and flex layouts and breaks responsive viewports
- Use the native maxlength attribute for substantial text — it silently swallows pasted overflow with no feedback
- Bake submit-on-Enter into the base component — it is a composer opt-in that always keeps a real submit button and a visible line saying Enter submits
- Reach for contenteditable to add formatting — cross the boundary to a real rich-text editor instead, not built yet
- Drop in a one-row Textarea as a "bigger input" — the semantics and the Enter behavior differ from TextField

## Accessibility

- **Keyboard:** Native multi-line editing with undo/redo, spellcheck and IME. Enter inserts a newline — that is the contract `aria-multiline` advertises and the default. `submitOnEnter` inverts it for composers, and then Shift+Enter inserts the newline, a real submit button still exists, and the swap is stated visibly near the field.
- **Focus:** `:focus-visible` draws Text field's 2px focus edge in place of the border: from the outer edge, at the field's own radius, with no ring and no gap, and the box keeps its size. It takes the focus color, or the status color on an error, warning or success field (in CSS, an outline of the focus width at a negative offset of the same width, in the border's color), boundary ≥3:1 (1.4.11). It doesn't meet 2.4.13 (AAA). With the underline Field style, the line thickens to 2px and the shared focus ring sits 2px outside the field. `forwardRef` must reach the `<textarea>` itself, not the wrapper. Auto-resize must not move the caret or scroll the viewport — the measurement is synchronous with input, and it must also run on programmatic value changes (a reset, or AI-inserted text), which is the common auto-grow bug.
- **Screen readers:** textbox (native `<textarea>`), with the implicit `aria-multiline="true"`

  The counter is the central problem and it is two nodes, not one: the visual counter is aria-hidden and updates instantly, while a separate visually-hidden node carries announcements. Two channels — the static limit folded into aria-describedby so tabbing in announces the ceiling, and a threshold-based polite live region that speaks only near the limit, updated after a pause in typing (per-keystroke counting makes the field unusable), and is assertive once, when the limit is first passed. Over-limit sets aria-invalid and is announced, never color-only. aria-busy while content streams. Preserve the native aria-multiline; do not reconstruct a textarea from contenteditable, which loses undo/redo, spellcheck, reliable IME and form submission. Set dir="auto" while the field holds a value, so content direction can differ from UI direction; an empty field follows the page. With it, put text-align: -webkit-match-parent and then text-align: match-parent on the textarea (Chrome reads the first), or English text and digits sit at the left on a right-to-left page. Do not run counting or auto-grow measurement mid-IME-composition.

### WCAG

- 4.1.3 Status Messages (the counter and over-limit live region — the most Textarea-specific SC)
- 1.4.4 Resize Text / 1.4.10 Reflow (the field, counter and resize handle must survive 200% zoom and 320px without colliding or clipping)
- 3.3.2 Labels or Instructions (the "Shift+Enter for a new line" instruction whenever Enter submits)
- 1.3.5 Identify Input Purpose / 1.3.1 Info and Relationships (inherited substrate wiring)
- 3.3.1 Error Identification / 3.3.3 Error Suggestion (over-limit states the overage and how to fix it)
- 1.4.3 Contrast / 1.4.11 Non-text Contrast (field boundary ≥3:1 — the rest, hover and read-only borders are gated on background.secondary, the darkest permissible ground) / 4.1.2 Name, Role, Value
- 2.5.8 Target Size (Minimum) (as intent: the resize handle is the browser's own control, sized by the browser, so Textarea does not set its target)

### Motion

- **Enter:** none (present on mount)
- **Exit:** none
- **Reduced motion:** State transitions follow text-field's: motion.duration.fast with motion.easing-role.default. AUTO-GROW HAS NO HEIGHT TRANSITION: the height changes instantly on each keystroke, because an eased height lags behind the typing and reflows the layout below on every frame; if a transition is used at all it stays at or under motion.duration.fast and drops under prefers-reduced-motion. While the user drags the resize handle, strip every transition off the node, or the edge lags behind the cursor.

## Content guidelines

Counter reads "240 / 280" or "40 characters remaining"; over-limit reads "12 characters over the limit" — constructive and numeric, never "Too long." If Enter submits, say so near the field.

- **Labels:** Noun phrase, sentence case, no trailing colon — the substrate discipline (see field-label).
- **Errors:** What is wrong and how to fix it, with the number: "Description must be under 500 characters. Remove 24 to continue." (SC 3.3.3). May replace the helper text to conserve vertical space, provided it still carries the original constraint.
- **Empty states:** Label plus an optional placeholder. The placeholder may model the expected shape ("Describe the issue, including steps to reproduce") but still vanishes on the first keystroke — and the recall cost is higher here than on a single-line field, because a user may write several paragraphs, tab away, and come back to a prompt that is long gone. Nothing load-bearing lives in it.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `value` | `text` | — | `wrap`: wraps onto more lines |
| `placeholder` | `text` | — | `wrap`: wraps onto more lines |
| `maxLength` | `number` | — | — |

## Related components

- **Built from:** `field-label`, `field-message`
- **Instead, consider:** `text-field`, `select`
- **Often used with:** `button`, `icon`, `spinner`
- **Replaces:**
  - a one-row textarea used as a tall input
  - a contenteditable div used for plain multi-line text

## Building it in code

- Enforce a character limit softly (allow over, flag invalid, block submit) and count by grapheme, not by string length
- Announce the over-limit through the live region and `aria-invalid` — color alone is not a signal
- Normalize \r\n to \n on paste before counting or storing, and resize once per paste rather than once per inserted line
- Keep a read-only textarea scrollable and selectable, so the whole value stays reachable — far more text is hidden here than in a single-line field

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `label` | string \| node | — | yes | The visible, persistent label (rendered as FieldLabel). Required — a visually-hidden label is the only label-less case, and it still exists in the DOM. Never the placeholder. The same prop as TextField's. |
| `value` | string | — | no | Controlled value; pair with onChange. The same prop as TextField's. |
| `onChange` | function | — | no | Change handler (also onBlur / onFocus). The same prop as TextField's. |
| `placeholder` | string | — | no | An example only; vanishes on input; nothing load-bearing lives here. The same prop as TextField's. |
| `helpText` | string \| node | — | no | Helper text, read by assistive tech through aria-describedby. Shown under the field as a FieldMessage in its default status. Show the format and any length limit before failure. The same prop as TextField's. |
| `showMessage` | boolean | `false` | no | Whether the composed FieldMessage is shown. Off by default; turn it on to render the helper or validation message below the field. The same prop as TextField's. Never hides a message the field needs. |
| `rows` | number | `3` | no | Initial and minimum height, in lines not pixels — a line count recomputes against the current line-height when the user raises their font size, where a pixel floor does not. Also a content cue: two rows signals brevity, six signals "write more". cols is dead on the web; width comes from CSS. |
| `resize` | enum: 'none' \| 'vertical' \| 'auto' | `vertical` | no | The sizing model in one prop, so two props cannot contradict each other. vertical (the drag handle) for standalone form fields; auto (grow within minRows/maxRows) for composers; none where layout stability wins. Never horizontal or both — altering the inline dimension shatters grid and flex layouts for no user gain. |
| `minRows` | number | — | no | Auto-grow floor, in lines. Only meaningful with resize="auto". |
| `maxRows` | number | — | no | Auto-grow cap, in lines; beyond it the field scrolls. Always set this when auto-growing — an uncapped field pushes the submit button off-screen on a long paste, which is a shipped failure in the field, not a hypothetical. |
| `maxLength` | number | — | no | Character limit, counted by grapheme (Intl.Segmenter) rather than UTF-16 code unit — a flag emoji costs 4 units and a ZWJ family up to 11, so a .length limit hits non-Latin and emoji users artificially early. Enforce soft: allow the overflow, set aria-invalid, show the counter in error, block submit. Never the native hard maxlength, which silently truncates pasted overflow with no signal to anyone, at users included. |
| `showCount` | boolean | `false` | no | The character counter — first-class here, unlike on TextField. Only ever with a real limit: a counter on an unlimited field implies a cap that does not exist. |
| `spellCheck` | boolean | — | no | Native passthrough; worth surfacing because structured input often wants it off. |
| `submitOnEnter` | boolean | `false` | no | Composer opt-in: Enter submits, Shift+Enter inserts a newline. Not the base default — Enter inserting a newline is the platform contract a multi-line field advertises via aria-multiline, and hijacking it silently can lose a screen-reader user a drafted message. Whenever true, pair it with a real visible submit button and a visible "Shift+Enter for a new line" hint (SC 3.3.2). A composer that submits on Enter by default is its own specialization, a message composer, not this base field. |
| `validation` | enum: 'default' \| 'error' \| 'warning' \| 'success' | `default` | no | The validation state. Each non-default status swaps the field border to its own boundary (border-only — error → danger, warning → warning, success → success) and sets the composed message to the matching status; default is neutral. error also sets aria-invalid. The same prop, with the same values, as TextField and Select. |
| `validationMessage` | string \| node | — | no | The validation text shown at error / warning / success, added to aria-describedby. For error, say what is wrong and how to fix it, with the number when it is a length limit (SC 3.3.3), never "Invalid". |
| `required` | boolean | `false` | no | Sets required / aria-required, and turns on the FieldLabel's required marker. Where the form shows its own messages, put novalidate on the form and check every field in the submit handler, required checkboxes included. The same prop as TextField's. |
| `disabled` | boolean | `false` | no | Native disabled — removed from tab order, not submitted, contrast-exempt, and still readable by assistive tech. Reserve for fields irrelevant in the current state. The same prop as TextField's. |
| `readOnly` | boolean | `false` | no | Distinct from disabled: focusable, selectable and copyable, submitted with the form, and passes contrast. Use for text the user may read or copy but not edit (a submitted message, a generated summary). The same prop as TextField's. |
| `isPending` | boolean | `false` | no | Content arriving asynchronously, such as a draft streaming into the field: sets aria-busy; does not block typing unless intended. The same prop as TextField's. |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | Scales the value type with the field (small 14px, medium 16px, large 18px, from type.body.sm, md and lg), the nested label one step below it (12 / 14 / 16), and the padding. Not the height: that belongs to rows / auto-grow, so the reserved rows grow with the type's line height. small is for fine pointers only: on a coarse pointer (@media (pointer: coarse)) the code sets the small textarea to 16px, because iOS Safari zooms the page when it focuses a field under 16px. The same prop, with the same values, as TextField and Select. |
| `id` | string | — | no | Wiring + form submission; auto-generated with useId if omitted, tying label→textarea and the aria-describedby chain. The same prop as TextField's. |
| `name` | string | — | no | A real \<textarea name> so the field works uncontrolled, in a native \<form>, with useFormStatus / Server Actions, and the Constraint Validation API. The same prop as TextField's. |

## Specs

Generated from the plan that builds the design-file component: 336 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every variant |
| `container/label` | instance | every variant |
| `container/body` | frame | every variant |
| `container/body/control` | frame | every variant |
| `container/body/control/placeholder` | text | state=rest or hover or focus-visible or disabled |
| `container/body/control/gripGlyph` | instance | every variant |
| `container/body/control/value` | text | state=filled or focus-visible-filled or read-only |
| `container/body/control/caret` | frame | state=focus-visible |
| `container/body/footer` | frame | footer=message or count or both |
| `container/body/footer/messageCell` | frame | footer=message or both |
| `container/body/footer/messageCell/message` | instance | footer=message or both |
| `container/body/footer/counterCell` | frame | footer=count or both |
| `container/body/footer/counterCell/counter` | text | footer=count or both |

Code-only states, with no design-file variant: `pending`, `empty`.

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`, `state`.

**size=medium, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.100` / `space.200` / `space.100` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=medium, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.100` / `space.200` / `space.100` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=medium, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.100` / `space.200` / `space.100` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=medium, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | 9px (derived: padding + border) / 17px (derived: padding + border) / 9px (derived: padding + border) / 17px (derived: padding + border) | — | — | — | 120px (literal) | radius `radius.md`; stroke `focus.ring.width` |
| `container/body/control/caret` | — | — | `control.size.md.line-box` | `border-width.hairline` | — | — |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=medium, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | 9px (derived: padding + border) / 17px (derived: padding + border) / 9px (derived: padding + border) / 17px (derived: padding + border) | — | — | — | 120px (literal) | radius `radius.md`; stroke `focus.ring.width` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=medium, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.100` / `space.200` / `space.100` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=medium, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.100` / `space.200` / `space.100` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=small, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.075` / `space.200` / `space.075` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=small, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.075` / `space.200` / `space.075` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=small, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.075` / `space.200` / `space.075` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=small, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | 7px (derived: padding + border) / 17px (derived: padding + border) / 7px (derived: padding + border) / 17px (derived: padding + border) | — | — | — | 120px (literal) | radius `radius.md`; stroke `focus.ring.width` |
| `container/body/control/caret` | — | — | `control.size.sm.line-box` | `border-width.hairline` | — | — |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=small, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | 7px (derived: padding + border) / 17px (derived: padding + border) / 7px (derived: padding + border) / 17px (derived: padding + border) | — | — | — | 120px (literal) | radius `radius.md`; stroke `focus.ring.width` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=small, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.075` / `space.200` / `space.075` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=small, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.075` / `space.200` / `space.075` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=large, state=rest**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.150` / `space.200` / `space.150` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=large, state=hover**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.150` / `space.200` / `space.150` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=large, state=filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.150` / `space.200` / `space.150` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=large, state=focus-visible**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | 13px (derived: padding + border) / 17px (derived: padding + border) / 13px (derived: padding + border) / 17px (derived: padding + border) | — | — | — | 120px (literal) | radius `radius.md`; stroke `focus.ring.width` |
| `container/body/control/caret` | — | — | `control.size.lg.line-box` | `border-width.hairline` | — | — |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=large, state=focus-visible-filled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | 13px (derived: padding + border) / 17px (derived: padding + border) / 13px (derived: padding + border) / 17px (derived: padding + border) | — | — | — | 120px (literal) | radius `radius.md`; stroke `focus.ring.width` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=large, state=disabled**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.150` / `space.200` / `space.150` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

**size=large, state=read-only**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | build width 320px (literal) |
| `container/body/control` | `space.150` / `space.200` / `space.150` / `space.200` | — | — | — | 120px (literal) | radius `radius.md`; stroke `border-width.hairline` |
| `container/body/control/gripGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `container/body/footer` | `space.100` / — / — / — | `space.100` | — | — | — | — |

### Type

Keyed by `size`.

| Variants | Part | Text style |
| --- | --- | --- |
| size=medium | `container/body/control/placeholder` | `type.body.md.default` |
| size=medium | `container/body/control/value` | `type.body.md.default` |
| size=medium | `container/body/footer/counterCell/counter` | `type.caption.md.default` |
| size=small | `container/body/control/placeholder` | `type.body.sm.default` |
| size=small | `container/body/control/value` | `type.body.sm.default` |
| size=small | `container/body/footer/counterCell/counter` | `type.caption.md.default` |
| size=large | `container/body/control/placeholder` | `type.body.lg.default` |
| size=large | `container/body/control/value` | `type.body.lg.default` |
| size=large | `container/body/footer/counterCell/counter` | `type.caption.md.default` |

### Color

Keyed by `status`, `footer`, `state`.

**status=default, footer=none, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=none, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.hover` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=none, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=none, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=none, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=none, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |

**status=default, footer=none, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=message, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=message, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.hover` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=message, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=message, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=message, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=message, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |

**status=default, footer=message, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=default, footer=count, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=count, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.hover` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=count, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=count, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=count, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=count, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |
| `container/body/footer/counterCell/counter` | — | — | `color.disabled.text` | — |

**status=default, footer=count, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=both, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=both, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.hover` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=both, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=both, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=both, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.focus` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=default, footer=both, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |
| `container/body/footer/counterCell/counter` | — | — | `color.disabled.text` | — |

**status=default, footer=both, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.field.border.rest` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=none, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=none, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=none, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=none, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=none, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=none, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |

**status=error, footer=none, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=message, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=message, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=message, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=message, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=message, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=message, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |

**status=error, footer=message, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=error, footer=count, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=count, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=count, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=count, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=count, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=count, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |
| `container/body/footer/counterCell/counter` | — | — | `color.disabled.text` | — |

**status=error, footer=count, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=both, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=both, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=both, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=both, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=both, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=error, footer=both, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |
| `container/body/footer/counterCell/counter` | — | — | `color.disabled.text` | — |

**status=error, footer=both, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.danger` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=none, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=none, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=none, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=none, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=none, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=none, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |

**status=warning, footer=none, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=message, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=message, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=message, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=message, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=message, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=message, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |

**status=warning, footer=message, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=warning, footer=count, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=count, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=count, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=count, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=count, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=count, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |
| `container/body/footer/counterCell/counter` | — | — | `color.disabled.text` | — |

**status=warning, footer=count, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=both, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=both, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=both, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=both, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=both, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=warning, footer=both, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |
| `container/body/footer/counterCell/counter` | — | — | `color.disabled.text` | — |

**status=warning, footer=both, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.warning` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=none, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=none, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=none, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=none, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=none, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=none, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |

**status=success, footer=none, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=message, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=message, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=message, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=message, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=message, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=message, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |

**status=success, footer=message, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |

**status=success, footer=count, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=count, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=count, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=count, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=count, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=count, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |
| `container/body/footer/counterCell/counter` | — | — | `color.disabled.text` | — |

**status=success, footer=count, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=both, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=both, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=both, state=filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=both, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/caret` | `color.field.caret` | — | — | — |
| `container/body/control/placeholder` | — | — | `color.text.secondary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=both, state=focus-visible-filled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

**status=success, footer=both, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `container/body/control/placeholder` | — | — | `color.disabled.on-fill` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.disabled.on-fill` |
| `container/body/footer/counterCell/counter` | — | — | `color.disabled.text` | — |

**status=success, footer=both, state=read-only**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/body/control` | `color.field.fill` | `color.border.success` | — | — |
| `container/body/control/value` | — | — | `color.text.primary` | — |
| `container/body/control/gripGlyph` | — | — | — | `color.icon.secondary` |
| `container/body/footer/counterCell/counter` | — | — | `color.text.secondary` | — |

### Nesting and properties

- `container/label` nests `field-label` at `size=medium, emphasis=primary, weight=regular, state=rest`; `state=disabled` takes `state=disabled`; follows `size`; exposes `emphasis`, `weight`
- `container/body/control/gripGlyph` nests `icon/resize-grip`
- `container/body/footer/messageCell/message` nests `field-message` at `status=default`; follows `status`

| Property | Type | Default |
| --- | --- | --- |
| `placeholder` | text | `Placeholder` |
| `entered text` | text | `Entered text` |
| `↳ count` | text | `0 / 200` |
| `resize handle` | boolean | `true` |

---

Generated from the `textarea` component definition.
