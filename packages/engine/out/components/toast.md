# Toast

> A short status message over the page after an action. Announced politely; it never takes focus.

- **ID:** `toast`
- **Category:** feedback
- **Status:** draft
- **Also known as:** snackbar, notification, flag, flash-message

## Overview

A short status message that appears over the page after something the user did, such as "Added to bag" or "Address saved", and goes away by itself. It confirms the user's own action, and the page already shows the change, so missing it costs nothing. It is announced politely and never takes focus. It can carry one action, which also exists elsewhere on the page, and a close button. One toast shows at a time: a new one replaces the one showing. Not a banner (a message the user must see, such as an error, stays in the page until it is resolved), not a dialog (a decision before going on), and not a field message (about one field).

- **Purpose:** Confirm the user's own action with a short status over the page that is safe to miss.
- **Use when:** After an action whose result the page already shows ("Added to bag", "Address saved"), when a brief, polite confirmation helps and missing it costs nothing.
- **Avoid when:** The message is an error, a warning or anything the user must see (a banner); it asks for a decision (a dialog); it is about one field (a field message); or its action has no other route on the page.

## Anatomy

Shown on the default variant: intent `neutral`.

1. **Container** — The toast: the inverse surface, its shadow and its corners. It is never shorter than a medium control, and holds the message on the start side and the action and close button on the end side.
2. **Content** — The glyph and the message. It takes the width the action and close button do not.
3. **Glyph cell** — Holds the glyph, centered on the message's first line.
4. **Title cell** — Holds the title, so the space that centers its first line hides with it.
5. **Title** — The message: a Title, body, small, on the inverse surface. It wraps onto a second line rather than truncating.
6. **Success glyph** — The success glyph, a check in a solid circle, hidden from assistive technology: the message carries the meaning. A neutral toast has no glyph.
7. **Controls** — The action and the close button, at the end edge.
8. **Action** (optional) — The action: a Button, text, small, on the inverse surface, reading "Action" until a designer names it. Off by default.
9. **Close** (optional) — The close button: a neutral FlushIconButton, flush, small, showing the close glyph and named "Dismiss". On by default.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `intent` | `neutral`, `success` | once, when authored | neutral for a plain confirmation, with no glyph. success adds a circled check beside the message. A message the user must not miss, such as an error, is a banner, not a toast. |

## Usage guidelines

Use a Toast to confirm something the user did, when the page already shows the change: "Added to bag", "Address saved", "Code copied". If missing the message would cost the user something, use Banner. A decision before going on is a dialog; a message about one field is a field message.

**In RTL.** The layout mirrors: the start edge is on the right.

### Do

- Confirm the user's own action in a few words
- Use success when the action completed, and neutral otherwise
- Keep the close button
- Make the action also available elsewhere on the page
- Raise the duration for a long or translated message

### Don't

- Show an error or a warning in a toast. Use a banner.
- Use a toast for anything the user must see or act on while a dialog is open. Put it in the dialog.
- Put the only route to an action in a toast — the action goes when the toast does
- Add more than one action — a choice between actions belongs in a dialog
- Move focus to a toast — it would interrupt what the user is doing
- Set a duration under 5 seconds — code raises it to 5, so a slow reader has time for the message

## Accessibility

- **Keyboard:** F6 moves focus into the notifications region, to the newest toast's first control. Tab moves between the action and the close button. Escape or Shift+F6 returns focus to where it was. Enter and Space act on the focused button.
- **Focus:** Showing a toast never moves focus. Focus enters only by F6, and Escape returns it. When a toast closes with focus inside it, focus goes back to where it was before F6, unless the action moves it. If that control is gone, it goes to the main region, given `tabindex="-1"`, or to the open dialog.
- **Screen readers:** The toast sits in one shared `role="status"` live region (polite, `aria-atomic="true"`), inside a landmark labeled "Notifications". While a modal dialog is open, it sits in the dialog's own. The toast itself takes no role and never takes focus.

  The live region is role="status" with aria-atomic="true", present and empty from app start (in a modal dialog, from when it opens). The success glyph is aria-hidden. The close button's accessible name is "Dismiss" and the region's label is "Notifications"; both are translatable. Nothing mirrors in motion.

### WCAG

- 4.1.3 Status Messages (the message is announced through a live region without moving focus)
- 2.2.1 Timing Adjustable (a toast with no action shows for at least 5 seconds, pausing on hover, focus and a hidden window; a toast with an action does not time out)
- 1.4.1 Use of Color (success has a glyph shape and its text, not color alone)
- 1.4.3 Contrast (Minimum) (the message clears 4.5:1 on the inverse surface)
- 1.4.11 Non-text Contrast (the success glyph and the focus ring clear 3:1 on the inverse surface)
- 2.1.1 Keyboard (F6 reaches the action and the close button; the action also exists elsewhere on the page)
- 2.4.3 Focus Order (focus enters the region only when the user moves it there, and Escape returns it)
- 2.4.11 Focus Not Obscured (Minimum) (the page keeps a focused control clear of the toast)
- 2.5.8 Target Size (Minimum) (the close button is a 20px glyph; it passes by spacing, its 24px circle clear of every other target, and targets 44×44px through a code-side hit area; the action's code-side hit area is at least 44 wide and never less than 24 tall, and the two areas never overlap)

### Motion

- **Patterns:** `toast/enter`, `toast/exit`
- **Enter:** The toast fades in and slides up by motion.distance.nudge on motion.preset.fade.
- **Exit:** The toast fades out on motion.preset.fade.exit. A replacement plays the exit, then the enter.
- **Reduced motion:** Under prefers-reduced-motion, the toast fades in on motion.preset.fade.duration-reduced, with no slide. The toast fades out on motion.preset.fade.exit.duration-reduced.

## Content guidelines

Short and factual: the outcome, not a conversation. The glyph carries the tone, so the text stays plain. Name the action by what it does.

- **Labels:** State the outcome in a few words, in sentence case, with no period: "Added to bag", "Address saved". The action is one verb or a short verb phrase: "Undo", "View bag".

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `message` | `text` | — | `wrap`: wraps onto more lines |

## Related components

- **Built from:** `button`, `flush-icon-button`, `title`
- **Instead, consider:** `dialog`, `field-message`, `banner`
- **Replaces:**
  - an `alert()` after a save
  - a status message that moves focus
  - a timed message with no pause

## Building it in code

- While a modal dialog is open the page behind it is inert: its live regions are silent, and neither F6 nor a press reaches anything there. Keep a live region inside the dialog, empty when it opens, and write messages into it. It is the dialog's message region, not the toast's
- A toast shows above an open dialog's scrim, in its usual place on the screen: not in the panel, and without waiting. Give each modal `<dialog>` a toast region of its own, outside the panel: a `<section aria-label="Notifications" popover="manual">` holding an empty `role="status"`, shown with `showPopover()` right after `showModal()` and hidden with `hidePopover()` when it closes (left open, it draws under the scrim the next time). Clear the popover's default box and place it as the page's region. Move a showing toast into the top dialog's region, and on again when that dialog closes or is removed, without playing its entrance again
- Where a toast in its usual place would overlap the open dialog's pinned footer, raise its region by the distance from the footer's top edge to the bottom of the window, so it sits one margin above the footer, in the same corner. Where the two wouldn't overlap, leave it. Check again when the window, the footer or the toast changes size
- While a toast covers part of a dialog that scrolls (the body, or the whole panel in a window 480px tall or less), hold that part at its current height, and give its end the same padding and `scroll-padding-bottom`: what the toast covers, plus 16px. A control with focus can then scroll clear of the toast. If it was under the toast already, scroll it into view. Undo both when the toast closes
- While a dialog is open: call `preventDefault()` on an Escape keydown in the toast, or the dialog closes too. F6 goes to the top dialog's region. A press in the toast counts as inside the dialog. The main region is inert, so focus that would go there goes to the dialog (`tabindex="-1"`)
- Extend the action and the close button toward 44×44px, and stop each halfway across the gap between them, so a tap on one never presses the other
- Give the panel a transparent edge, outline: 1px solid transparent; outline-offset: -1px. A contrast theme removes its fill and shadow, and draws that line in a visible color
- Set `overflow-wrap: anywhere` on the text, so a file name or an email address breaks instead of running out of its box or widening the page

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `message` | string | — | yes | The status, a few words stating the outcome ("Added to bag"). It wraps onto a second line rather than truncating. |
| `intent` | enum: 'neutral' \| 'success' | `neutral` | no | neutral for a plain confirmation, with no glyph. success adds a circled check beside the message. A message the user must not miss, such as an error, is a banner, not a toast. |
| `action` | { label: string; onAction: function } | — | no | At most one action, a text button named by one verb ("Undo", "View bag"). The same action must also exist elsewhere on the page. A toast with an action does not close by itself. |
| `duration` | number | `6000` | no | How long a toast with no action shows, in milliseconds. Never less than 5000; a shorter value is raised to 5000. Raise it for a longer or translated message. Ignored when there is an action. |
| `dismissible` | boolean | `true` | no | Shows the close button, named "Dismiss". On by default: it is the one exit a user can count on. |
| `onDismiss` | function | — | no | Called when the toast closes for any reason: the close button, the timer, the next toast replacing it, or the action. |

## Specs

Generated from the plan that builds the design-file component: 2 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every variant |
| `container/content` | frame | every variant |
| `container/content/titleCell` | frame | every variant |
| `container/content/titleCell/title` | instance | every variant |
| `container/controls` | frame | every variant |
| `container/controls/action` | instance | every variant |
| `container/controls/close` | instance | every variant |
| `container/content/glyphCell` | frame | intent=success |
| `container/content/glyphCell/successGlyph` | instance | intent=success |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by nothing: one row covers every variant.

**every variant**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.100` / `space.100` / `space.100` / `space.200` | `space.100` | — | — | — | min height `size.md.height`; build width 360px (literal); radius `radius.xl` |
| `container/content` | — | `space.150` | — | — | — | — |
| `container/content/titleCell` | computed: max(0, icon.size.sm − one title line) ÷ 2 / — / — / — | — | — | — | — | — |
| `container/controls` | — | `space.050` | — | — | — | — |
| `container/content/glyphCell` | computed: max(0, one title line − icon.size.sm) ÷ 2 / — / — / — | — | — | — | — | — |
| `container/content/glyphCell/successGlyph` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

### Color

Keyed by `intent`.

**intent=neutral**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.inverse.background.primary` | — | — | — |

**intent=success**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.inverse.background.primary` | — | — | — |
| `container/content/glyphCell/successGlyph` | — | — | — | `color.inverse.icon.success` |

### Nesting and properties

- `container/content/titleCell/title` nests `title` at `ramp=body, size=small, weight=regular, surface=inverse`
- `container/controls/action` nests `button` at `appearance=text, size=small, surface=inverse, inset=default, state=rest, leading icon=false, trailing icon=false`
- `container/controls/close` nests `flush-icon-button` at `shape=flush, size=small, surface=inverse, tone=neutral, state=rest`
- `container/content/glyphCell/successGlyph` nests `icon/status-success-solid`

| Property | Type | Default |
| --- | --- | --- |
| `action` | boolean | `false` |
| `close` | boolean | `true` |

---

Generated from the `toast` component definition.
