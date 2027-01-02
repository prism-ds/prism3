# Switch.Row

> Labeled switch for a setting that applies immediately. Label leads, switch trails.

- **ID:** `switch-row`
- **Category:** form
- **Status:** draft
- **Also known as:** switch, toggle, toggle-switch, on-off, switch-group
- **Builds on:** `checkbox-row`

## Overview

A control for a binary on/off setting that takes effect immediately — no save, no submit; the flip is both the input and the execution command. The labeled row: it nests a Switch.Control (the track and thumb) and carries the setting label, with the whole row as the hit target and the control at the trailing edge. Independent by definition: there is no Switch.Group (checkbox has an optional group, radio a mandatory one, switch none). A settings list of switches is a list of rows, not a selection group. Not a staged binary submitted with a form (Checkbox.Row — if a Save or Submit button commits these same controls, it is a Checkbox.Row; a Save button that commits other fields does not make these switches staged), not an action or view-mode toggle (ToggleButton), not a one-of-two exclusive labeled choice (Radio.Group, or SegmentedControl).

- **Purpose:** Set a binary on/off value that takes effect immediately, with no save step, via a labeled row that nests the track-and-thumb control.
- **Use when:** A single independent setting that applies the moment it is flipped — a notification preference, dark mode, a feature flag — usually in a settings row or list with the label leading.
- **Avoid when:** The change is staged and committed by a Save or Submit button (Checkbox.Row — a Save or Submit button that commits these same controls is the tell; a Save button that commits other fields elsewhere on the screen is not), the toggle reveals a sub-form that must be completed for the data to be valid (Checkbox.Row again), it is a single consent or agreement (Checkbox.Row), it performs an action or sets a view mode rather than holding a setting (ToggleButton), it is a one-of-two exclusive labeled choice (Radio.Group, or SegmentedControl), or a third indeterminate state is needed (Checkbox.Row). Also do not reach for Switch.Row expecting a group: there is no Switch.Group by decision.

## Anatomy

Shown on the default variant: size `medium`, status `default`.

1. **Row** — The setting's text and the switch, centered on each other. Stretched to a panel's width, the switch sits at the trailing edge.
2. **Text stack** — The label and the helper text under it, starting at the label's edge.
3. **Label** — The setting's name, and part of what a person clicks; it stays the same when the switch changes. The row is as wide as its label. In a set width, set the text column and the label to Fill container, and a long label wraps.
4. **Description** (optional) — The optional helper text under the label: what turning the setting on does, in the muted text color, one type step smaller. Hidden by default.
5. **Control** — The switch, centered on the setting's text; it follows the row's size, status and selection.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `size` | `medium`, `small` | once, when authored | Two sizes, not three: switches rarely warrant a large. Scales the row: the label-to-control gap, the row's minimum height, the label's type, and — passed through to the nested control by follow — the track's height and length and the thumb's diameter. |
| `status` | `default`, `error` | at runtime | Set by `validation`. The outcome status. error draws the danger border on the track when a change did not take and the thumb reverted; pair it with a status message that says so. default is neutral. |

### States

`rest`, `hover`, `pressed`, `pending`, `focus-visible`, `disabled`, `read-only`

## Usage guidelines

Use for a binary on/off setting that applies immediately — notifications, dark mode, Wi-Fi, a feature flag in a settings panel. Compose into a list or settings row with the label leading and the switch at the trailing edge. There is no group: a panel of switches is a list of rows, and each switch owns its own independent boolean and fires its own mutation. Default to optimistic updates with revert-and-message on failure, and reach for pending only where an inconsistent intermediate would genuinely harm.

**In RTL.** The layout mirrors: the start edge is on the right. The control flips to point the other way.

### Do

- Apply the change the instant it is toggled — the immediacy is the contract
- Put the label first and the switch at the row's trailing edge; flip to control-leading only when a switch sits inline among other form controls
- Name the setting, not the state, and keep the label the same on and off
- Support read-only for settings a user may review but not change: focusable, in the tab order, at full contrast
- Let thumb position carry the state, with track color and the stroke in support

### Don't

- Use a switch for a binary that is submitted with a form — if a Save or Submit button commits these same controls it is a Checkbox.Row
- Use a switch whose toggle reveals a sub-form that must be filled before the data is valid — a switch applies at once, so the setting would be on before its form is complete
- Put `aria-pressed` on a switch — it corrupts the announcement; `aria-pressed` is a toggle button
- Reach for a Switch.Group — there is none, deliberately: a settings list is a list of rows
- Hardcode "On"/"Off" text beside the label — thumb position and the role announcement already carry it
- Add a third or indeterminate state — role="switch" coerces aria-checked="mixed" to false
- Put the focus ring on the thumb — it moves, so the indicator would travel with it
- Use a switch for a consequential or destructive change — its immediacy is wrong for a costly or hard-to-reverse effect; pair it with a confirmation, or use a Checkbox.Row with an explicit Save
- Use a switch where the user cannot observe the result — immediacy is the contract, so an effect nobody can perceive is a reason to reconsider the control

## Accessibility

- **Keyboard:** Each switch is its own tab stop — like Checkbox.Row, unlike Radio.Row, and there is no group to traverse. Space toggles, which is the canonical W3C activation; some systems also accept Enter. Nothing else: no arrow keys, because a switch is never one of a mutually-related set.
- **Focus:** `:focus-visible` ring on the track, never the thumb — the thumb moves, and a ring that travels with it reads as two indicators. Offset, at least 3:1, keyboard traversal only. A read-only switch stays in the tab order and stays focusable; a disabled one is removed from it.
- **Screen readers:** switch (native `<input type="checkbox" role="switch">`), announced "on"/"off", not "checked" — the role plus the native checked state

  Three roles are often confused: checkbox is role="checkbox" (announced "checked"), switch is role="switch" (announced "on"/"off"), and a toggle button is role="button" + aria-pressed (announced "pressed"). Putting aria-pressed on a switch is a recurring and severe error that corrupts the announcement. Prefer the styled native input — \<input type="checkbox" role="switch"> keeps focus, activation and the accessibility tree. Announce the immediate effect: the native checked state flips on toggle; for an async effect set aria-busy during flight and announce the outcome through the app's one shared polite status region (4.1.3); on a failed change, set status=error and announce the message there, since the danger border alone says nothing. If the toggle changes the page layout (it reveals or removes content), announce that change there too. The control draws no state icon, so the native checked state is the only thing that tells assistive technology on from off: keep it in step with what is shown. Two implementation traps: some platform accessibility layers map aria-pressed buttons and role="switch" to the same toggle-button role — author to the ARIA spec regardless; and shadow-DOM label detachment, where wrapping a web-component switch in a native \<label> does not associate the name with the input inside the shadow root, so set aria-label or aria-labelledby explicitly.

### WCAG

- 4.1.2 Name, Role, Value (the switch role and the native checked state doing the work)
- 1.4.1 Use of Color (thumb position distinguishes on from off, never track color alone; at disabled, thumb position and the off stroke are the only cues)
- 1.4.11 Non-text Contrast (the off-state track must be distinguishable from the background) / 2.4.13 Focus Appearance (as intent)
- 2.5.8 Target Size (Minimum) (as intent: the whole row is the target, as in Checkbox.Row. The row's minimum height is the control height for its size, so every row is at least 24px tall, and the default (medium) row is 44px on comfortable density)
- 4.1.3 Status Messages (the async outcome or error of an immediate change)

### Motion

- **Patterns:** `switch/toggle`
- **Enter:** None. On a change, the thumb travels to its new place and the track changes color on motion.preset.move. The Row adds the async outcome: on an optimistic toggle the thumb moves to the new state at once and a spinner cross-fades onto it while pending; on failure the thumb slides back, the track flashes the error color, and a message says what did not happen, so the reversal is explained.
- **Exit:** None.
- **Reduced motion:** Under prefers-reduced-motion, the thumb takes its new place at once; the track fades to its new color on motion.preset.move.duration-reduced. When a change fails, the thumb snaps back too, and the message still appears.

## Content guidelines

The label names the setting and never changes. The helper text says what turning it on will do. Async failures say what did not happen and that it reverted.

- **Labels:** Names the setting, not the state and not the action — "Airplane mode", "Location services"; not "Airplane mode is on" and not "Turn on airplane mode". A stable noun or adjective phrase that does not change on toggle: a label flipping between Enable and Disable is disorienting and is a common bug. Positive framing is mandatory — the on state is the affirmative, so off never means a double negative. Sentence case, no terminal punctuation. Long labels wrap; the fixed-width track does not shrink. And reject hardcoded adjacent "On"/"Off" text, which is the label rule this control has and its siblings do not: it competes with the track state, produces duplicative screen-reader output, and does not localize. The track plus the `role="switch"` announcement already carries it.
- **Errors:** An outcome failure, not a validation failure: say what did not happen and that it reverted — "Couldn't turn on notifications. Try again." Near the control, as a status message rather than a field error. Never "Invalid input"; there was no input to invalidate.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `label` | `richText` | — | `wrap`: wraps onto more lines |
| `helpText` | `text` | — | `wrap`: wraps onto more lines |

## Related components

- **Built from:** `switch-control`
- **Instead, consider:** `checkbox-row`, `radio-row`, `segmented-control`, `button`, `button-destructive`, `button-neutral`, `text-field`, `checkbox-group`, `radio-group`, `slider`, `toggle-button`
- **Often used with:** `focus-ring`
- **Replaces:**
  - a checkbox misused for an immediate-effect setting
  - two radios standing in for an obvious binary on/off
  - an `aria-pressed` toggle button misused to hold a state setting

## Building it in code

- Announce through the one polite `role="status"` region the whole app shares, never a region of this component's own (Textarea's character count is the one exception). It is on the page and empty from app start; clear your message when it no longer applies. While a modal dialog is open, use the dialog's message region, not the toast's
- In a row with helper text, point the input's `aria-labelledby` at the label text only, so the helper text is not read as part of the name
- Default to optimistic: flip immediately, then revert and say what failed if the effect did not take
- Guard the re-toggle race: until the effect resolves, set `aria-disabled="true"`, which blocks nothing by itself, and cancel the click with `event.preventDefault()`, or the native checkbox still flips. Don't use the native disabled attribute, which drops keyboard focus

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `checked` | boolean | — | no | The binary, with defaultChecked for the uncontrolled form — native naming. onChange is expected to apply the effect immediately: that expectation is the component's contract, and a switch whose change is committed by a later Save button is a Checkbox.Row. For an async effect the controlled value is the server-confirmed source of truth with optimistic local state layered over it. |
| `label` | node | — | no | Rich content, and part of the hit target — the Checkbox.Row label model, inherited. Names the setting as a stable noun or adjective phrase in sentence case ("Airplane mode"), never the state ("Airplane mode is on") and never an action ("Turn on airplane mode"). It does not change on toggle: a label that flips Enable/Disable is disorienting and is a common bug. |
| `helpText` | node | — | no | Helper text, read by assistive tech through aria-describedby. Shown under the label: the consequence of the setting, what turning it on does. |
| `labelPosition` | enum: 'leading' \| 'trailing' | `leading` | no | Where Switch.Row differs structurally from Checkbox.Row and Radio.Row, whose control always leads. Defaults to label-leading because a switch usually sits in a settings row, with the toggle at the row's trailing edge where the eye expects it; flip to control-leading when a switch sits inline among other form controls. A prop and not a variants axis: it changes a row's direction and no color in any variant, so it is an anatomy concern (see the header). |
| `disabled` | boolean | `false` | no | Native disabled: removed from the tab order, not submitted, contrast-exempt. Disables the whole row: the nested switch takes its disabled skin and the label dims. Reserve for a setting that does not apply in the current state. |
| `isPending` | boolean | `false` | no | A first-class state here, because an immediate change can still wait on the network. Locks input (set aria-disabled="true" and cancel the click with event.preventDefault(), or the native checkbox still flips), swaps the thumb for a spinner and announces aria-busy. The practice ships optimistic-by-default — flip instantly, revert and message on failure — with this as the alternative for high-latency or critical toggles where an inconsistent intermediate is genuinely harmful. |
| `readOnly` | boolean | `false` | no | Supported, which is not obvious for a toggle. Enterprise dashboards need users to review permission sets and system config they lack authority to change, and disabling those drops them from the tab order while swapping to static text hides the setting from screen readers. So: aria-readonly="true" with the click canceled by event.preventDefault(), or the native checkbox still flips, focusable and in the tab order, at full WCAG contrast (unlike disabled), and visually distinct from disabled. |
| `validation` | enum: 'default' \| 'error' | `default` | no | The outcome status. error draws the danger border on the track when a change did not take and the thumb reverted; pair it with a status message that says so. default is neutral. |
| `size` | enum: 'small' \| 'medium' | `medium` | no | Two sizes, not three: switches rarely warrant a large. Scales the row: the label-to-control gap, the row's minimum height, the label's type, and — passed through to the nested control by follow — the track's height and length and the thumb's diameter. |

## Specs

Generated from the plan that builds the design-file component: 4 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `row` | frame | every variant |
| `row/textStack` | frame | every variant |
| `row/textStack/label` | text | every variant |
| `row/textStack/description` | text | every variant |
| `row/controlCell` | frame | every variant |
| `row/controlCell/control` | instance | every variant |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`.

**size=medium**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | `space.100` / `space.0` / `space.100` / `space.0` | — | — | — | — | min height `size.md.height` |
| `row/textStack` | `space.0` / `space.150` / `space.0` / `space.0` | `space.050` | — | — | — | — |
| `row/controlCell` | — | — | `type.body.sm.line-box` | — | — | — |
| `row/controlCell/control` | — | — | `control.size.md.track` | — | — | — |

**size=small**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `row` | `space.075` / `space.0` / `space.075` / `space.0` | — | — | — | — | min height `size.sm.height` |
| `row/textStack` | `space.0` / `space.100` / `space.0` / `space.0` | `space.050` | — | — | — | — |
| `row/controlCell` | — | — | `type.body.xs.line-box` | — | — | — |
| `row/controlCell/control` | — | — | `control.size.sm.track` | — | — | — |

### Type

Keyed by `size`.

| Variants | Part | Text style |
| --- | --- | --- |
| size=medium | `row/textStack/label` | `type.body.sm.default` |
| size=medium | `row/textStack/description` | `type.body.xs.default` |
| size=small | `row/textStack/label` | `type.body.xs.default` |
| size=small | `row/textStack/description` | `type.body.xs.default` |

### Color

Keyed by `status`.

**status=default**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `row/textStack/label` | — | — | `color.text.primary` | — |
| `row/textStack/description` | — | — | `color.text.secondary` | — |

**status=error**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `row/textStack/label` | — | — | `color.text.primary` | — |
| `row/textStack/description` | — | — | `color.text.secondary` | — |

### Nesting and properties

- `row/controlCell/control` nests `switch-control` at `selection=off, state=rest, status=default`; follows `size`, `status`; exposes `selection`, `state`

| Property | Type | Default |
| --- | --- | --- |
| `label` | text | `Switch label` |
| `help` | boolean | `false` |
| `↳ help text` | text | `Supporting text` |

---

Generated from the `switch-row` component definition.
