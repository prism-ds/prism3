# Dialog

> A panel over the page for a short task or a decision. Centered, full screen, a bottom or side sheet.

- **ID:** `dialog`
- **Category:** overlay
- **Status:** draft
- **Also known as:** modal, sheet, bottom-sheet, full-screen-dialog, side-sheet, drawer

## Overview

A modal panel over the page for a short task or a decision the user makes before going on: a confirmation, a short form, or a choice that needs the page behind it for context. The page behind is inert until the dialog closes. Centered by default, at a small, medium or large width; on a small screen a product can open it as a bottom sheet or full screen instead, and on a wide screen as a side sheet at the end edge. A header names the task and holds the close button, the body holds the content, and the footer holds the actions. Not a toast or a banner (they do not interrupt), not a popover or a menu (they sit beside a control and do not trap focus), and not a page of its own for a long form.

- **Purpose:** Interrupt the page for a short task or a decision the user must make before going on.
- **Use when:** A confirmation, a short form or a choice that needs the page behind it for context, and that the user must finish or dismiss before going on.
- **Avoid when:** The message is passing and needs no answer (a toast or a banner), the content belongs beside a control (a popover or a menu), the task is long or has many steps (a page of its own), or the content can sit in the page (an accordion).

## Anatomy

Shown on the default variant: placement `center`, footer `inline`, title `title`.

1. **Panel** — The panel: the surface, its shadow and its corners. It pads the top and bottom; the header, body and footer pad their own sides, so a divider runs edge to edge.
2. **Header** (optional) — The header: the title and description, then the close button at the end edge. Shown by default.
3. **Title box** — The title and the description under it. It fills the header beside the close button.
4. **Title** — The title: the dialog's accessible name. It wraps onto more lines rather than truncating. Shown by default; when hidden, it keeps its text and style and still names the dialog.
5. **Description** — The optional description under the title, in secondary text. Hidden by default.
6. **Close** (optional) — The close button: a neutral FlushIconButton, flush, medium, labeled "Close", always showing the close icon. Shown by default; an alertdialog hides it.
7. **Header divider** (optional) — The rule under the header, edge to edge. Off by default; in code it shows only while the body scrolls.
8. **Body** — The body: a slot that holds whatever the dialog needs, and the part that scrolls. Its inline inset matches the header.
9. **Placeholder** — Placeholder content. Replace it with the text or components the dialog holds.
10. **Footer divider** (optional) — The rule above the footer, edge to edge. Off by default, and absent when there is no footer.
11. **Footer** — The footer: the actions, inset to match the header. Absent when there is no footer.
12. **Actions inline** — The inline footer: a Button group, inline, at the end edge: Cancel, then Save.
13. **Actions stacked** — The stacked footer: a Button group, stacked: Save on top, Cancel under it, both full width.
14. **Actions fill** — The fill footer: a Button group at fill, Cancel then Save, sharing the width equally.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `placement` | `center`, `bottom`, `full`, `end` | once, when authored | Where the panel sits. center on every screen by default; bottom (a bottom sheet) and full (full screen) are for small screens; end (a side sheet) runs the full height of the screen at the end edge, the right in left-to-right text, 480px wide and at most the viewport width less 48px. Set per breakpoint; nothing switches automatically. |
| `footer` | `inline`, `stacked`, `fill`, `none` | once, when authored | How the actions are laid out. inline is a row at the end edge; stacked is full-width buttons, the main action on top; fill is a row whose buttons share the width equally, the main action last; none is for a dialog whose body holds its own actions. |
| `title` | `title`, `both`, `description`, `none` | once, when authored | The heading that names the task. It is the dialog's accessible name, so make it specific: "Delete this address?", not "Are you sure?". It wraps rather than truncating. |

## Usage guidelines

Use a Dialog when the user must make a decision or finish a short task before going on, and needs the page behind for context: a confirmation, a short form, a choice. Center it on every screen by default; on a small screen, open it as a bottom sheet for a short choice within thumb reach, or full screen for a form that needs the whole screen. On a wide screen, open a panel the user works in beside the page, such as sign-in or filters, at the end edge; below 768px, prefer full for a form and bottom for a short list. In a design file, which has no viewport unit, resize an end panel on a small frame to the frame width less 48px, for example 327px on a 375px frame. Use role alertdialog for a confirmation that interrupts, such as deleting something. Turn the title off only when tabs or a heading in the body already name the content, most often in a full-screen dialog or a bottom sheet; the title still names the dialog for assistive technology.

**In RTL.** The layout mirrors: the start edge is on the right.

### Do

- Name the task in the title, and the action in the main button
- Keep the close button on a standard dialog
- Put the main action last in an inline or fill footer (Cancel, then Save), and on top when stacked
- Use the fill footer for two buttons that share the width, such as Clear all and Apply, and stacked for long labels
- Put anything the user must see or act on while the dialog is open in the dialog itself, not in a toast
- Let only the body scroll, and keep the footer in view, in a window taller than 480px
- Turn the header off for a menu or drawer panel. Turning off the title and close alone leaves its space.

### Don't

- Use a dialog for a passing message. Use a toast or a banner.
- Open a dialog from a dialog. Replace the content or close the first.
- Put a long, multi-step form in a dialog. Give it a page.
- Focus a destructive button when the dialog opens — Enter would then confirm the destructive action
- Build the backdrop into the panel. It is the page's scrim, behind the dialog.
- Use an end panel for navigation that stays open beside the page. It is a modal dialog and makes the page inert.
- Make an end panel an alertdialog. A confirmation belongs in the center.
- Hide the title of an alertdialog. Its title is the question the user answers.

## Accessibility

- **Keyboard:** Tab and Shift+Tab cycle through the controls inside the dialog. Escape closes it (an alertdialog as Cancel). Enter and Space act on the focused button.
- **Focus:** Moves into the dialog on open (the first control; the title, given `tabindex="-1"`, for long content; or Cancel in an alertdialog), stays inside while it is open, and returns to the control that opened it.
- **Screen readers:** `role="dialog"` with `aria-modal="true"`, or `role="alertdialog"` for a confirmation that needs an answer. A native `<dialog>` opened with `showModal()` provides the dialog role, the modal state, the top layer and an inert page.

  aria-modal="true"; aria-labelledby pointing at the title, a heading that stays in place, visually hidden, when the title is hidden; aria-describedby pointing at the description when there is one. The close button's accessible name is "Close". Hide the dividers from assistive technology.

### WCAG

- 1.3.1 Info and Relationships (the title is a heading and labels the dialog; the description describes it)
- 2.1.1 Keyboard (every action, the close button included, works from the keyboard)
- 2.1.2 No Keyboard Trap (focus is held inside on purpose, and Escape and the close button always let the user out)
- 2.4.3 Focus Order (focus moves in on open, cycles inside, and returns to the opener on close)
- 2.4.6 Headings and Labels (the title names the task)
- 2.4.7 Focus Visible (every control inside shows the shared focus ring)
- 2.4.11 Focus Not Obscured (the footer never covers a focused field, and in a window 480px tall or less the whole panel scrolls, so the field has room to show)
- 1.4.10 Reflow (a bottom sheet or full-screen dialog keeps a 320px screen usable; an end panel is at most the viewport width less 48px)
- 2.5.8 Target Size (Minimum) (the close button is a medium flush icon button, a 20px glyph with a 44×44px hit area in code)
- 4.1.2 Name, Role, Value (role, aria-modal and the accessible name are set)

### Motion

- **Patterns:** `dialog/enter`, `dialog/exit`, `dialog/bottom/enter`, `dialog/bottom/exit`, `dialog/end/enter`, `dialog/end/exit`
- **Enter:** For a centered dialog, the scrim fades in and the panel fades in and scales up from 96% on motion.preset.surface; the content fades in on motion.preset.fade. For a bottom sheet or a full-screen dialog, the scrim fades in and the panel slides up from the bottom edge on motion.preset.surface; the content fades in on motion.preset.fade. For an end panel, the scrim fades in and the panel slides in from the end edge on motion.preset.surface.
- **Exit:** For a centered dialog, the scrim fades out and the panel fades out and scales down to 96% on motion.preset.surface.exit; the content fades out on motion.preset.fade.exit. For a bottom sheet or a full-screen dialog, the scrim fades out and the panel slides back down on motion.preset.surface.exit; the content fades out on motion.preset.fade.exit. For an end panel, the scrim fades out and the panel slides back out on motion.preset.surface.exit.
- **Reduced motion:** Under prefers-reduced-motion, for a centered dialog opening, the scrim fades in on motion.preset.surface.duration-reduced; the panel fades in on motion.preset.surface.duration-reduced, with no scale; the content fades in on motion.preset.fade.duration-reduced. For a centered dialog closing, the scrim fades out on motion.preset.surface.exit.duration-reduced; the panel fades out on motion.preset.surface.exit.duration-reduced, with no scale; the content fades out on motion.preset.fade.exit.duration-reduced. For a bottom sheet or a full-screen dialog opening, the scrim fades in on motion.preset.surface.duration-reduced; the panel fades in on motion.preset.surface.duration-reduced, instead of sliding; the content fades in on motion.preset.fade.duration-reduced. For a bottom sheet or a full-screen dialog closing, the scrim fades out on motion.preset.surface.exit.duration-reduced; the panel fades out on motion.preset.surface.exit.duration-reduced, instead of sliding; the content fades out on motion.preset.fade.exit.duration-reduced. For an end panel opening, the scrim fades in on motion.preset.surface.duration-reduced; the panel fades in on motion.preset.surface.duration-reduced, instead of sliding. For an end panel closing, the scrim fades out on motion.preset.surface.exit.duration-reduced; the panel fades out on motion.preset.surface.exit.duration-reduced, instead of sliding. A fade is not movement, and it keeps the cue that a layer opened or closed.

## Content guidelines

Titles are specific and in sentence case. Body text is short and states the consequence of an action, especially one that cannot be undone. Buttons are named by what they do.

- **Labels:** The title names the task or asks the question ("Delete this address?"), never "Warning" or "Are you sure?". The main action echoes the title's verb ("Delete address"), not "OK" or "Yes". Sentence case.
- **Dialogs:** A confirmation asks about the action in its title ("Delete this address?"). The body states what is lost and whether it can be undone. The destructive button repeats the verb ("Delete address") beside Cancel or a named way out ("Keep address"), and focus starts on that way out. Leave the close button off an alertdialog, so the user answers it.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `title` | `text` | — | `wrap`: wraps onto more lines |
| `description` | `text` | 2 sentences | `wrap`: wraps onto more lines |
| `children` | `region`, in the `body` part | — | `scroll`: the region scrolls |
| `actions` | `items`: `button` or `button-destructive` or `button-neutral`, 1 to 3 | — | — |

## Related components

- **Built from:** `flush-icon-button`, `divider`, `button-group`
- **Instead, consider:** `accordion`, `toast`, `banner`, `popover`
- **Often used with:** `button`, `button-neutral`, `button-destructive`, `text-field`, `select`, `checkbox-group`, `radio-group`
- **Replaces:**
  - a div overlay with a z-index and a hand-written focus trap
  - a backdrop built from a veil

## Building it in code

- Return focus to the control that opened the dialog, or to the nearest one that makes sense if it is gone
- When the window is 480px tall or less (@media (max-height: 480px)), let the whole panel scroll, header and footer included: put overflow-y: auto on the panel, and let the body take its full height with no scroll of its own. At 400% zoom a 1280×800 screen is 320×200 CSS px, where a pinned header and footer leave the body no height, and the field with focus can't be seen
- Close on the backdrop only when the press started there, so selecting text never closes the dialog. Put the padding on an element inside the `<dialog>`: a press on its own padding looks like a press on the backdrop
- Stop the page behind from scrolling while the dialog is open
- Keep the close button at the end edge when the header shows no title and no description, with justify-content: flex-end on the header row: nothing beside the button pushes it there
- While a modal dialog is open the page behind it is inert: its live regions are silent, and neither F6 nor a press reaches anything there. Keep a live region inside the dialog, empty when it opens, and write messages into it. It is the dialog's message region, not the toast's
- A toast shows above an open dialog's scrim, in its usual place on the screen: not in the panel, and without waiting. Give each modal `<dialog>` a toast region of its own, outside the panel: a `<section aria-label="Notifications" popover="manual">` holding an empty `role="status"`, shown with `showPopover()` right after `showModal()` and hidden with `hidePopover()` when it closes (left open, it draws under the scrim the next time). Clear the popover's default box and place it as the page's region. Move a showing toast into the top dialog's region, and on again when that dialog closes or is removed, without playing its entrance again
- Where a toast in its usual place would overlap the open dialog's pinned footer, raise its region by the distance from the footer's top edge to the bottom of the window, so it sits one margin above the footer, in the same corner. Where the two wouldn't overlap, leave it. Check again when the window, the footer or the toast changes size
- While a toast covers part of a dialog that scrolls (the body, or the whole panel in a window 480px tall or less), hold that part at its current height, and give its end the same padding and `scroll-padding-bottom`: what the toast covers, plus 16px. A control with focus can then scroll clear of the toast. If it was under the toast already, scroll it into view. Undo both when the toast closes
- Give the panel a transparent edge, outline: 1px solid transparent; outline-offset: -1px. A contrast theme removes its fill and shadow, and draws that line in a visible color
- Where a script closes it on Escape, ignore a keydown whose `defaultPrevented` is true: something inside has already used that Escape
- Set `overflow-wrap: anywhere` on the text, so a file name or an email address breaks instead of running out of its box or widening the page
- Move the panel's padding and gaps one step on the spacing scale with the brand's density: a centered panel's padding is 24px at the default density, 20px at compact and 32px at spacious, and below 480px it is 16, 12 and 20px

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `open` | boolean | `false` | no | Whether the dialog is showing. Opening it moves focus into it and makes the page behind it inert. |
| `onOpenChange` | function | — | no | Called with false on every attempt to close: the close button, Escape, a backdrop click on a standard dialog, or an action that closes it. Keep open in step with it. |
| `title` | node | — | yes | The heading that names the task. It is the dialog's accessible name, so make it specific: "Delete this address?", not "Are you sure?". It wraps rather than truncating. |
| `hideTitle` | boolean | `false` | no | Hides the title from view and keeps it as the dialog's accessible name, for a dialog whose tabs or body name the content, such as a full-screen dialog on a small screen. An alertdialog always shows its title. Never display: none. |
| `description` | node | — | no | One or two sentences under the title that say what the dialog is for or what an action will do. Linked as the dialog's accessible description. |
| `children` | node | — | yes | The body content. The body scrolls while the header and footer stay in place. In a window 480px tall or less, the whole panel scrolls instead. |
| `actions` | slot of `button` or `button-destructive` or `button-neutral`, 1 to 3 | — | no | The footer buttons, one to three Button elements, laid out by a Button group. Inline and fill, the main action last (Cancel, then Save); stacked, the main action first. Fill suits two. Name each by what it does. |
| `role` | enum: 'dialog' \| 'alertdialog' | `dialog` | no | dialog for a task or form. alertdialog for a confirmation that interrupts and needs an answer: it hides the close button, a backdrop click does not close it, and focus starts on the least destructive action. |
| `placement` | enum: 'center' \| 'bottom' \| 'full' \| 'end' | `center` | no | Where the panel sits. center on every screen by default; bottom (a bottom sheet) and full (full screen) are for small screens; end (a side sheet) runs the full height of the screen at the end edge, the right in left-to-right text, 480px wide and at most the viewport width less 48px. Set per breakpoint; nothing switches automatically. |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | The width of a centered panel. The recommended widths are 400px (small), 560px (medium, the default) and 720px (large); in a design file the designer sets the width. On a small screen a centered panel is as wide as the screen less its margins. Bottom and full panels are full width, and an end panel is 480px wide, at most the viewport width less 48px, so all three ignore it. |
| `footer` | enum: 'inline' \| 'stacked' \| 'fill' \| 'none' | `inline` | no | How the actions are laid out. inline is a row at the end edge; stacked is full-width buttons, the main action on top; fill is a row whose buttons share the width equally, the main action last; none is for a dialog whose body holds its own actions. |

## Specs

Generated from the plan that builds the design-file component: 64 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `panel` | frame | every variant |
| `panel/header` | frame | every variant |
| `panel/header/titleBox` | frame | title=title or both or description |
| `panel/header/titleBox/title` | text | title=title or both |
| `panel/header/close` | instance | every variant |
| `panel/headerDivider` | instance | every variant |
| `panel/body` | slot | every variant |
| `panel/body/placeholder` | text | every variant |
| `panel/footerDivider` | instance | footer=inline or stacked or fill |
| `panel/footer` | frame | footer=inline or stacked or fill |
| `panel/footer/actionsInline` | instance | footer=inline |
| `panel/header/titleBox/description` | text | title=both or description |
| `panel/footer/actionsStacked` | instance | footer=stacked |
| `panel/footer/actionsFill` | instance | footer=fill |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `placement`.

**placement=center**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `panel` | `space.300` / `space.0` / `space.300` / `space.0` | `space.200` | — | — | — | build width 560px (literal); radius `radius.2xl` |
| `panel/header` | `space.0` / `space.300` / `space.0` / `space.300` | `space.200` | — | — | — | — |
| `panel/header/titleBox` | — | `space.100` | — | — | — | — |
| `panel/body` | `space.0` / `space.300` / `space.0` / `space.300` | — | — | — | — | — |
| `panel/footer` | `space.0` / `space.300` / `space.0` / `space.300` | — | — | — | — | — |

**placement=bottom**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `panel` | `space.200` / `space.0` / `space.200` / `space.0` | `space.200` | — | — | — | build width 360px (literal); top-left radius `radius.2xl`; top-right radius `radius.2xl`; bottom-right radius `radius.none`; bottom-left radius `radius.none` |
| `panel/header` | `space.0` / `space.200` / `space.0` / `space.200` | `space.200` | — | — | — | — |
| `panel/header/titleBox` | — | `space.100` | — | — | — | — |
| `panel/body` | `space.0` / `space.200` / `space.0` / `space.200` | — | — | — | — | — |
| `panel/footer` | `space.0` / `space.200` / `space.0` / `space.200` | — | — | — | — | — |

**placement=full**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `panel` | `space.200` / `space.0` / `space.200` / `space.0` | `space.200` | — | — | — | build width 360px (literal); build height 640px (literal); radius `radius.none` |
| `panel/header` | `space.0` / `space.200` / `space.0` / `space.200` | `space.200` | — | — | — | — |
| `panel/header/titleBox` | — | `space.100` | — | — | — | — |
| `panel/body` | `space.0` / `space.200` / `space.0` / `space.200` | — | — | — | — | — |
| `panel/footer` | `space.0` / `space.200` / `space.0` / `space.200` | — | — | — | — | — |

**placement=end**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `panel` | `space.300` / `space.0` / `space.300` / `space.0` | `space.200` | — | — | — | build width 480px (literal); build height 800px (literal); radius `radius.none` |
| `panel/header` | `space.0` / `space.300` / `space.0` / `space.300` | `space.200` | — | — | — | — |
| `panel/header/titleBox` | — | `space.100` | — | — | — | — |
| `panel/body` | `space.0` / `space.300` / `space.0` / `space.300` | — | — | — | — | — |
| `panel/footer` | `space.0` / `space.300` / `space.0` / `space.300` | — | — | — | — | — |

### Type

Keyed by nothing: one row covers every variant.

| Variants | Part | Text style |
| --- | --- | --- |
| every variant | `panel/header/titleBox/title` | `type.label.lg.emphasis` |
| every variant | `panel/body/placeholder` | `type.body.md.default` |
| every variant | `panel/header/titleBox/description` | `type.body.md.default` |

### Color

Keyed by `placement`, `footer`, `title`.

**placement=center, footer=inline, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=inline, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=inline, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=inline, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=stacked, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=stacked, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=stacked, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=stacked, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=fill, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=fill, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=fill, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=fill, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=none, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=none, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=none, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=center, footer=none, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=inline, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=inline, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=inline, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=inline, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=stacked, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=stacked, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=stacked, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=stacked, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=fill, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=fill, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=fill, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=fill, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=none, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=none, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=none, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=bottom, footer=none, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=inline, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=inline, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=inline, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=inline, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=stacked, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=stacked, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=stacked, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=stacked, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=fill, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=fill, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=fill, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=fill, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=none, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=none, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=none, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=full, footer=none, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=inline, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=inline, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=inline, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=inline, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=stacked, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=stacked, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=stacked, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=stacked, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=fill, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=fill, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=fill, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=fill, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=none, title=title**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=none, title=both**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/title` | — | — | `color.text.primary` | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=none, title=description**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/header/titleBox/description` | — | — | `color.text.secondary` | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

**placement=end, footer=none, title=none**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `panel` | `color.foreground.raised` | — | — | — |
| `panel/body/placeholder` | — | — | `color.text.primary` | — |

### Nesting and properties

- `panel/header/close` nests `flush-icon-button` at `shape=flush, size=medium, surface=default, tone=neutral, state=rest`
- `panel/headerDivider` nests `divider` at `orientation=horizontal, inset=none, labeled=false, emphasis=subtle`
- `panel/body` is a slot
- `panel/footerDivider` nests `divider` at `orientation=horizontal, inset=none, labeled=false, emphasis=subtle`
- `panel/footer/actionsInline` nests `button-group` at `layout=inline`
- `panel/footer/actionsStacked` nests `button-group` at `layout=stacked`
- `panel/footer/actionsFill` nests `button-group` at `layout=fill`

| Property | Type | Default |
| --- | --- | --- |
| `header` | boolean | `true` |
| `↳ title text` | text | `Dialog title` |
| `↳ description text` | text | `Supporting text` |
| `↳ close` | boolean | `true` |
| `dividers` | boolean | `false` |
| `body` | slot | — |

---

Generated from the `dialog` component definition.
