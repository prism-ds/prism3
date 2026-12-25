# Switch.Control

> Switch track, thumb and focus ring. Nested by a switch row; no label.

- **ID:** `switch-control`
- **Category:** form
- **Status:** draft
- **Also known as:** switch-track, toggle-control, switch-atom

## Overview

The atomic switch control — the painted pill track, its traveling thumb and the focus ring, and nothing else. Nested by the labeled Switch.Row rather than placed on its own: it carries no label, no description and no hit-target padding, so a standalone use needs an external aria-label. Carries the two-value selection axis (off / on) whose thumb position is the part that varies (off and on differ by thumb position, track color and stroke; in the error status, by thumb position and track color; when disabled, by thumb position and stroke), the off-track border that is load-bearing for WCAG 1.4.11, and the 1px control border.

- **Purpose:** Render the atomic switch control — the painted pill, its traveling thumb and the focus ring — for a host row to nest.
- **Use when:** Inside Switch.Row, the common case. On its own only with an external label and its own ARIA wiring.
- **Avoid when:** You want the labeled case (that is Switch.Row), a staged binary submitted with a form (Checkbox.Row / Checkbox.Control), or a mutually-exclusive one-of-many (Radio.Control). Never place a bare track as the clickable element — the hit target is the labeled row.

## Anatomy

Shown on the default member: selection `off`, size `medium`, status `default`.

1. **Track** — The pill-shaped track, twice as wide as it is tall; a person clicks the whole labeled row, not the track alone.
2. **Thumb** — The thumb, which moves from one end of the track to the other; its position shows the state.
3. **Focus ring** — The shared focus ring, drawn around the track on keyboard focus, never around the moving thumb.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `selection` | `off`, `on` | at runtime | Set by `checked`. The on/off appearance. Driven by the host row — a bare Switch.Control is styled by the coordinate, not wired to state here. The flip is immediate by the Row's contract; this atom only renders the two positions. |
| `size` | `medium`, `small` | once, when authored | Two sizes, not three: switches rarely warrant a large. Scales the track's height and length and the thumb's diameter. All read control.size.*, which moves a step with brand density; icon.size.* would measure the wrong thing. The host row passes its own size through by follow. |
| `status` | `default`, `error` | at runtime | Set by `validation`. The validation status. error draws the danger border on the track at every interaction state; default is neutral. Set by the host row and followed here. |

### States

`rest`, `hover`, `pressed`, `focus-visible`, `disabled`

## Usage guidelines

Do not place this on its own. It is the track-and-thumb Switch.Row nests, so a fix to its border weight or its fill grammar reaches the row without being copied. A standalone use is only for a control with an external label and its own aria wiring.

**In RTL.** The layout mirrors: the start edge is on the right.

### Do

- Let thumb position carry the state; track color and the stroke support it, and a disabled switch keeps only thumb position and the stroke
- Supply an external `aria-label` only when using the control genuinely alone

### Don't

- Place a bare track as the clickable element — the labeled row is the hit target, and a compact small track (16px) is under the SC 2.5.8 minimum on its own
- Double-label a nested control — the host row already provides the accessible name
- Put the focus ring on the thumb — it moves, so the indicator would travel with it
- Hardcode "On"/"Off" text beside the control — thumb position and the role announcement carry it

## Accessibility

- **Keyboard:** None of its own — the atom is not a tab stop. Focus, Space-to-toggle and the tab order belong to the host input; the ring here renders the host's :focus-visible state.
- **Focus:** The nested focus ring surrounds the track on :focus-visible, never the thumb (the thumb moves, so a ring traveling with it reads as two indicators). Offset, keyboard traversal only.
- **Screen readers:** The visual control only — the accessible switch role, name and checked state (announced "on"/"off", never "checked") belong to the host input the Row wires. A standalone use must supply role and name itself.

  When nested in a host row, the host provides the accessible name through aria-labelledby — never double-label. The role is switch, announced "on"/"off"; putting aria-pressed on it corrupts the announcement (that is a toggle button). The native checked state on the host input is what tells assistive technology on from off; nothing drawn in the control carries it. The danger border at status=error is never the only signal: the host row sets aria-invalid and its message names the error.

### WCAG

- 1.4.1 Use of Color (thumb position distinguishes on from off, in every state, disabled included)
- 1.4.11 Non-text Contrast (the off-track border, load-bearing, held at rest) / 2.4.13 Focus Appearance (the nested ring, offset, ≥3:1, as intent)
- 4.1.2 Name, Role, Value (carried by the host; this atom is presentational when nested)

### Motion

- **Patterns:** `switch/toggle`
- **Enter:** None. On a change, the thumb travels to its new place and the track changes color on motion.preset.move. The thumb travel is the receipt that the immediate change registered. Translate the thumb (`transform`) toward the inline end: `translateX` does not mirror, so reverse its sign in right-to-left text. Never animate width or layout, and do not spring it.
- **Exit:** None.
- **Reduced motion:** Under prefers-reduced-motion, the thumb takes its new place at once; the track fades to its new color on motion.preset.move.duration-reduced. On an async toggle the thumb snaps to the new position and a spinner cross-fades onto it; if the change fails, the thumb slides back.

## Content guidelines

The atom has no copy of its own; all label, description and error text belongs to the row that composes it.

- **Labels:** None — the atom carries no label. The setting name and its rules live on Switch.Row (switch-row).
- **Errors:** None of its own — the error boundary is the status=error danger border the host row sets; the message is the Row's.

## Related components

- **Built from:** `focus-ring`
- **Instead, consider:** `checkbox-control`, `radio-control`
- **Often used with:** `switch-row`
- **Replaces:**
  - the painted track and thumb inlined in a switch row

## Building it in code

- Nest this from Switch.Row rather than redrawing the track per host
- Let the host row pass selection and state through, and follow its size, so the nested control tracks the row
- A contrast theme removes fills, so on and off can look the same. Under @media (forced-colors: active), draw a checked fill, the radio dot and the on track in Highlight, the check, the dash and the on thumb in HighlightText, and the off thumb and every edge in ButtonText. Draw a disabled control in GrayText, with its check, dash and on thumb in Canvas

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `checked` | boolean | — | no | The on/off appearance. Driven by the host row — a bare Switch.Control is styled by the coordinate, not wired to state here. The flip is immediate by the Row's contract; this atom only renders the two positions. |
| `size` | enum: 'small' \| 'medium' | `medium` | no | Two sizes, not three: switches rarely warrant a large. Scales the track's height and length and the thumb's diameter. All read control.size.*, which moves a step with brand density; icon.size.* would measure the wrong thing. The host row passes its own size through by follow. |
| `disabled` | boolean | `false` | no | The disabled skin — a contrast-exempt fill/border/thumb treatment. Set on the host, followed here. |
| `validation` | enum: 'default' \| 'error' | `default` | no | The validation status. error draws the danger border on the track at every interaction state; default is neutral. Set by the host row and followed here. |
| `aria-label` | string | — | no | Required only for a genuinely standalone control with no host row to name it — the Row provides the accessible name, so a nested control must not double-label. |

## Specs

Generated from the plan that builds the design-file component: 40 members. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `track` | frame | every member |
| `track/thumb` | frame | every member |
| `track/focusRing` | instance | state=focus-visible |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`.

**size=medium**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `track` | `control.size.md.inset` | — | `control.size.md.track` | `control.size.md.width` | — | radius `radius.round`; stroke `border-width.hairline` |
| `track/thumb` | — | — | `control.size.md.thumb` | `control.size.md.thumb` | — | radius `radius.round` |

**size=small**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `track` | `control.size.sm.inset` | — | `control.size.sm.track` | `control.size.sm.width` | — | radius `radius.round`; stroke `border-width.hairline` |
| `track/thumb` | — | — | `control.size.sm.thumb` | `control.size.sm.thumb` | — | radius `radius.round` |

### Color

Keyed by `selection`, `status`, `state`.

**selection=off, status=default, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.foreground.secondary` | `color.field.border.rest` | — | — |
| `track/thumb` | `color.interactive.neutral.indicator.rest` | — | — | — |

**selection=off, status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.foreground.secondary` | `color.field.border.hover` | — | — |
| `track/thumb` | `color.interactive.neutral.indicator.hover` | — | — | — |

**selection=off, status=default, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.foreground.secondary` | `color.field.border.hover` | — | — |
| `track/thumb` | `color.interactive.neutral.indicator.pressed` | — | — | — |

**selection=off, status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.foreground.secondary` | `color.field.border.rest` | — | — |
| `track/thumb` | `color.interactive.neutral.indicator.rest` | — | — | — |

**selection=off, status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `track/thumb` | `color.disabled.on-fill` | — | — | — |

**selection=off, status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.foreground.secondary` | `color.border.danger` | — | — |
| `track/thumb` | `color.interactive.neutral.indicator.rest` | — | — | — |

**selection=off, status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.foreground.secondary` | `color.border.danger` | — | — |
| `track/thumb` | `color.interactive.neutral.indicator.hover` | — | — | — |

**selection=off, status=error, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.foreground.secondary` | `color.border.danger` | — | — |
| `track/thumb` | `color.interactive.neutral.indicator.pressed` | — | — | — |

**selection=off, status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.foreground.secondary` | `color.border.danger` | — | — |
| `track/thumb` | `color.interactive.neutral.indicator.rest` | — | — | — |

**selection=off, status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.disabled.fill` | `color.disabled.border` | — | — |
| `track/thumb` | `color.disabled.on-fill` | — | — | — |

**selection=on, status=default, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.interactive.primary.fill.selected` | `color.border.transparent` | — | — |
| `track/thumb` | `color.interactive.primary.on-selected-fill` | — | — | — |

**selection=on, status=default, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.interactive.primary.selected-fill.hover` | `color.border.transparent` | — | — |
| `track/thumb` | `color.interactive.primary.on-selected-fill` | — | — | — |

**selection=on, status=default, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.interactive.primary.selected-fill.pressed` | `color.border.transparent` | — | — |
| `track/thumb` | `color.interactive.primary.on-selected-fill` | — | — | — |

**selection=on, status=default, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.interactive.primary.fill.selected` | `color.border.transparent` | — | — |
| `track/thumb` | `color.interactive.primary.on-selected-fill` | — | — | — |

**selection=on, status=default, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.disabled.fill` | `color.border.transparent` | — | — |
| `track/thumb` | `color.disabled.on-fill` | — | — | — |

**selection=on, status=error, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.interactive.primary.fill.selected` | `color.border.danger` | — | — |
| `track/thumb` | `color.interactive.primary.on-selected-fill` | — | — | — |

**selection=on, status=error, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.interactive.primary.selected-fill.hover` | `color.border.danger` | — | — |
| `track/thumb` | `color.interactive.primary.on-selected-fill` | — | — | — |

**selection=on, status=error, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.interactive.primary.selected-fill.pressed` | `color.border.danger` | — | — |
| `track/thumb` | `color.interactive.primary.on-selected-fill` | — | — | — |

**selection=on, status=error, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.interactive.primary.fill.selected` | `color.border.danger` | — | — |
| `track/thumb` | `color.interactive.primary.on-selected-fill` | — | — | — |

**selection=on, status=error, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `track` | `color.disabled.fill` | `color.border.transparent` | — | — |
| `track/thumb` | `color.disabled.on-fill` | — | — | — |

### Nesting and properties

- `track/focusRing` nests `focus-ring` at `surface=default`

---

Generated from the `switch-control` component definition.
