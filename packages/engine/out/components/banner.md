# Banner

> A persistent message in the page flow about an important state, with an optional action.

- **ID:** `banner`
- **Category:** feedback
- **Status:** draft
- **Also known as:** alert, callout, inline-alert

## Overview

A message that sits in the page flow and stays until the user dismisses it or the condition clears: a page-level error, a service notice, an announcement, or the result of a process that has to stay visible. Because it is part of the page and the tab order, it can carry an action: a button beside the text, or under it when the banner is narrow, or a link at the end of the sentence. Four status tones, each with its own glyph shape, so the tone is never carried by color alone, and a neutral tone for a message that carries no status, with no glyph unless you turn one on. Contained inside a section, or full width at the top of a page. Not a toast (it does not go away by itself), not a field message (that belongs to one field), and not a dialog (it does not block the page).

- **Purpose:** Show a persistent, in-flow message about an important state, with an optional action to resolve it.
- **Use when:** A page or section error, a service or maintenance notice, or a result that has to stay visible until the user acts on it or dismisses it.
- **Avoid when:** The message is a brief confirmation that can go away by itself (a toast), it is about one field (a field message), the user must decide before going on (a dialog), or it is a short status label beside content (a badge).

## Anatomy

Shown on the default variant: tone `info`, edge `contained`.

1. **Container** — The banner: the tone's tinted surface (the page color when the brand's Banner style is Outlined, the solid tone when it is Bold) with a 1px edge in the tone's border color, transparent in Bold, drawn inside so it adds no size. Contained: rounded, edged all round. Full-bleed: a square bar, edged top and bottom only.
2. **Tone glyph** (optional) — The tone glyph, hidden from assistive technology: the text carries the meaning, and the shape tells the tones apart without color. An i in a circle for info, a check in a circle for success, an exclamation in a triangle for warning and in a circle for danger.
3. **Neutral glyph** (optional) — The neutral tone's glyph, an i in a circle in the text color, hidden from assistive technology. Off by default.
4. **Content** — The text, and the action beside it or under it. It fills the row between the glyph and the close button.
5. **Text column** — The title and the body, stacked. It keeps at least 200px; when the action does not fit beside that, the action moves under it.
6. **Title box** (optional) — The title's row. The glyph centers on its first line.
7. **Title** — The title: a short heading that names the issue, in the shared Title. It wraps rather than truncating.
8. **Body row** (optional) — The body sentence, with the link on its own line under it. In code the link follows the last word instead.
9. **Body text** — The body: what happened and what to do next. It fills the text column and wraps there.
10. **Link** (optional) — The inline link: a Link, inline, default weight, medium, on its own line under the body text; in code, after the last word. Off by default, and never shown with the action.
11. **Body content** (optional) — The rich body: an empty slot for content a sentence cannot hold, such as a short list. Off by default; turn the body off when it is on.
12. **Actions** (optional) — The action's cell: at the end of the row, centered on the text, or under the text when the banner is narrow. Off by default.
13. **Action** — The one action, a small text button in the banner's text color, with no side padding, so its label lines up with the text above it; a banner holds one action at most.
14. **Close** (optional) — The close button, a bare close icon with no edge or fill, as on a dialog; off by default.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `tone` | `info`, `success`, `warning`, `danger`, `neutral` | at runtime | How serious the message is. Sets the fill, the edge and the glyph. Match it to the message: danger for an error that blocks the user, warning for a risk, success for a finished process, info for other status news, and neutral for a message with no status, such as an announcement or a membership offer. Neutral sits on the secondary background with a neutral edge, and shows no glyph unless icon is set. |
| `edge` | `contained`, `full-bleed` | once, when authored | contained is a rounded box with an edge on all four sides, inside a section or card. full-bleed is a bar across the top of the page, for a message about the whole app: square corners, and an edge on the top and bottom only, so it runs edge to edge. |

## Usage guidelines

Use a Banner for an important message the user should see and may need to act on, and that has to stay until it is resolved: a page-level error, a service notice, or the result of a process. Use the neutral tone for a message with no status, such as an announcement or a membership offer. Contain it inside the section it is about, or run it full width at the top of the page for a message about the whole app. Show one banner at a time in a region, the most serious one. Give it one action at most: an inline link at the end of a one-line message that goes somewhere, or a text button for a longer message, or one that does something ("Retry"). The brand's Banner style sets the surface for every banner: Tinted fills it with the tone's tint, Outlined with the page color, and both keep the edge in the tone. Bold fills it with the solid tone, for a brand that wants its messages to stand out; a neutral banner stays light. It is a brand setting, not a prop. In a Bold brand, recolor what you put in the rich body: its own text, link and icon colors are made for the page.

**In RTL.** The layout mirrors: the start edge is on the right. The tone and neutral glyphs do not mirror.

### Do

- Match the tone to how serious the message is
- Name the issue in the title, and say what to do next in the body
- Give the action a verb that says what it does
- Use the neutral tone for an announcement or an offer, which carries no status
- Turn on the neutral tone's icon where it sits among banners that have one, so their text lines up
- End a one-line message with an inline link when its action goes somewhere

### Don't

- Use a banner for a short confirmation like "Saved". Use a toast.
- Use a banner for one field's validation. Use the field's message.
- Stack banners. Show the most serious one.
- Give a banner a second action, or show the inline link and the action together. Link to the details in the body instead.
- Borrow the info tone for a promotion. Use neutral.
- Put a form control such as Counter in a Bold status banner. Its colors are made for the page, so parts of it can't be read on the solid fill.
- Mark a banner present at page load as role="alert"
- Let a dismissed banner come back on reload

## Accessibility

- **Keyboard:** The action or the inline link, then the close button, are ordinary Tab stops in reading order. The banner itself takes no focus.
- **Focus:** No focus of its own. After a dismiss, focus moves to the control that caused the banner or to the page heading, given `tabindex="-1"` so it can take focus, never to the page body.
- **Screen readers:** A banner present when the page loads is a region (`<section aria-labelledby>` pointing at the title) and has no live role. A banner inserted after an action is announced through a live region, the dialog's own inside a modal dialog: `role="alert"` for danger, `role="status"` for the other tones.

  The glyph is aria-hidden. The inline link is a real link inside the body paragraph, read as part of the sentence. A banner present at load: a section with aria-labelledby pointing at the title, and no role="alert". An inserted banner: announced through a live region that already exists, role="alert" for danger and role="status" otherwise. The close button's accessible name names what it dismisses ("Dismiss error message"), and is translated.

### WCAG

- 4.1.3 Status Messages (a banner inserted after an action is announced without moving focus)
- 1.3.1 Info and Relationships (the title is a heading at the level the page outline needs, and it labels the region)
- 1.4.1 Use of Color (each status tone has its own glyph shape, the neutral tone carries no status, the text says what happened, and the inline link is underlined)
- 1.4.3 Contrast (the title, the body, the action and the inline link clear 4.5:1 on every tone's fill, measured in every mode of the example brands)
- 1.4.11 Non-text Contrast (the edge clears 3:1 against the page and the glyph 3:1 against the fill, measured in every mode of the example brands)
- 2.4.3 Focus Order (the action or the link is in the tab order, and a dismiss moves focus to a surviving element)
- 2.4.4 Link Purpose (In Context) (the inline link sits in the sentence that gives it its purpose)
- 2.5.8 Target Size (Minimum) (the close button is a 20px glyph; it passes by spacing, its 24px circle clear of every other target, and targets 44×44px through a code-side hit area, which on a full-bleed banner stops at the banner's end edge: 42 wide at the default density, 36 at compact)
- 2.2.1 Timing Adjustable (the reason errors go in a banner, which stays, rather than a toast, which goes away)

### Motion

- **Enter:** Fades in on motion.preset.fade. A banner inserted at the top of a page reserves its space, so the content below does not jump.
- **Exit:** Collapses its height and fades on motion.preset.fade.exit, so the content below moves up smoothly.
- **Reduced motion:** Under prefers-reduced-motion it fades only, on motion.preset.fade.duration-reduced to appear and motion.preset.fade.exit.duration-reduced to go, and its height changes at once when it is dismissed.

## Content guidelines

Titles are short, specific and in sentence case, with no period. The body states the consequence and the fix in one or two sentences; for more, link to the details. Action labels are verbs.

- **Labels:** Title: names the issue up front, in sentence case and with no period ("Payment failed", not "Error"). Body: what happened and what to do next, in one or two sentences, never repeating the title. Action: a verb of one or two words ("Retry", "Update billing"). Inline link: the outcome it leads to, short enough to end the sentence ("Become a member").
- **Errors:** Say what went wrong, whether anything was lost, and how to fix it. Use danger only for an error that blocks the user.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `title` | `text` | — | `wrap`: wraps onto more lines |
| `children` | `richText` | 2 sentences | `wrap`: wraps onto more lines |

## Related components

- **Built from:** `button`, `flush-icon-button`, `link`, `title`
- **Instead, consider:** `dialog`, `field-message`, `badge`, `toast`
- **Often used with:** `list`
- **Replaces:**
  - a colored div with an icon and `role="alert"` on a message present at load
  - an error shown as a toast that disappears

## Building it in code

- Move focus to a sensible place after a dismiss
- While a modal dialog is open the page behind it is inert: its live regions are silent, and neither F6 nor a press reaches anything there. Keep a live region inside the dialog, empty when it opens, and write messages into it. It is the dialog's message region, not the toast's
- Set `overflow-wrap: anywhere` on the text, so a file name or an email address breaks instead of running out of its box or widening the page
- Put the inline link after the last word of the body. The design file shows it on its own line under the text; code does not.

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `tone` | enum: 'info' \| 'success' \| 'warning' \| 'danger' \| 'neutral' | `info` | no | How serious the message is. Sets the fill, the edge and the glyph. Match it to the message: danger for an error that blocks the user, warning for a risk, success for a finished process, info for other status news, and neutral for a message with no status, such as an announcement or a membership offer. Neutral sits on the secondary background with a neutral edge, and shows no glyph unless icon is set. |
| `edge` | enum: 'contained' \| 'full-bleed' | `contained` | no | contained is a rounded box with an edge on all four sides, inside a section or card. full-bleed is a bar across the top of the page, for a message about the whole app: square corners, and an edge on the top and bottom only, so it runs edge to edge. |
| `title` | node | — | no | A short heading that names the issue ("Payment failed"), with no period at the end. When present, it labels the banner's region. |
| `children` | node | — | yes | The body: what happened and what to do next, in one or two sentences. Usually plain text; it can hold a short list or other rich content instead. Never repeat the title. |
| `headingLevel` | enum: 2 \| 3 \| 4 \| 5 \| 6 | `2` | no | The heading level of the title, matched to where the banner sits in the page outline, so the outline stays in order. |
| `icon` | node \| boolean | — | no | A node replaces the tone glyph, and false hides it in a dense layout. The neutral tone shows no glyph by default: true gives it the info glyph, in the text color. The glyph is hidden from assistive technology in every case. |
| `actions` | node, never with link | — | no | One flush text Button that resolves the message, with its label in the banner's text color on every tone. The label keeps that color on hover, focus and press. Never show it disabled: leave the action out until it can run. It sits at the end of the row, centered on the text, while the text keeps 200px, and moves under the text when the banner is narrower, where its label lines up with the text. Name it by what it does ("Retry", "Update billing"). A banner carries one action at most, so a banner with actions takes no link. |
| `link` | { label: string; href: string }, never with actions | — | no | A link at the end of the body sentence, for a one-line message whose action goes somewhere ("Faster checkout by becoming a member. Join"). It renders as an inline Link, underlined, appended to the body paragraph, and wraps with it. The design file shows it on its own line under the body text; in code it follows the last word. A banner carries one action at most, so a banner with a link takes no actions. Name the outcome where it fits ("Become a member"). |
| `dismissible` | boolean | `false` | no | Whether the banner shows a close button. Set it together with onDismiss. Leave a banner about a condition that still blocks the user not dismissible. |
| `onDismiss` | function | — | no | Called when the close button is pressed. Remove the banner, store the dismissal so it does not return on reload, and move focus to a sensible place. |
| `announce` | enum: 'auto' \| 'none' | `auto` | no | Whether a banner inserted after the page loads is announced: auto announces it through a live region, assertively for danger and politely otherwise. A banner present when the page loads is never announced; it is read in order. |

## Specs

Generated from the plan that builds the design-file component: 10 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every variant |
| `container/iconCell` | frame | tone=info or success or warning or danger |
| `container/iconCell/iconLine` | text | tone=info or success or warning or danger |
| `container/iconCell/toneGlyph` | instance | tone=info or success or warning or danger |
| `container/content` | frame | every variant |
| `container/content/textColumn` | frame | every variant |
| `container/content/textColumn/titleBox` | frame | every variant |
| `container/content/textColumn/titleBox/title` | instance | every variant |
| `container/content/textColumn/bodyRow` | frame | every variant |
| `container/content/textColumn/bodyRow/bodyText` | text | every variant |
| `container/content/textColumn/bodyRow/link` | instance | every variant |
| `container/content/textColumn/body content` | slot | every variant |
| `container/content/actions` | frame | every variant |
| `container/content/actions/action` | instance | every variant |
| `container/closeCell` | frame | every variant |
| `container/closeCell/closeLine` | text | every variant |
| `container/closeCell/close` | instance | every variant |
| `container/neutralIconCell` | frame | tone=neutral |
| `container/neutralIconCell/neutralIconLine` | text | tone=neutral |
| `container/neutralIconCell/neutralGlyph` | instance | tone=neutral |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `edge`.

**edge=contained**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 480px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/iconCell` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/iconCell/toneGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content` | — | `space.150` | — | — | — | row gap `space.150` |
| `container/content/textColumn` | — | `space.050` | — | — | 200px (literal) | — |
| `container/content/textColumn/titleBox` | `space.0` / — / — / — | — | — | — | — | — |
| `container/content/textColumn/bodyRow` | — | `space.050` | — | — | — | — |
| `container/closeCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/neutralIconCell` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/neutralIconCell/neutralGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |

**edge=full-bleed**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 960px (literal); radius `radius.none`; top stroke `border-width.hairline`; right stroke `border-width.none`; bottom stroke `border-width.hairline`; left stroke `border-width.none` |
| `container/iconCell` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/iconCell/toneGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content` | — | `space.150` | — | — | — | row gap `space.150` |
| `container/content/textColumn` | — | `space.050` | — | — | 200px (literal) | — |
| `container/content/textColumn/titleBox` | `space.0` / — / — / — | — | — | — | — | — |
| `container/content/textColumn/bodyRow` | — | `space.050` | — | — | — | — |
| `container/closeCell` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |
| `container/neutralIconCell` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/neutralIconCell/neutralGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |

### Type

Keyed by nothing: one row covers every variant.

| Variants | Part | Text style |
| --- | --- | --- |
| every variant | `container/iconCell/iconLine` | `type.body.md.default` |
| every variant | `container/content/textColumn/bodyRow/bodyText` | `type.body.md.default` |
| every variant | `container/closeCell/closeLine` | `type.body.md.default` |
| every variant | `container/neutralIconCell/neutralIconLine` | `type.body.md.default` |

### Color

Keyed by `tone`, `edge`.

**tone=info, edge=contained**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.info-subtle` | `color.border.info` | — | — |
| `container/iconCell/iconLine` | — | — | `color.text.primary` | — |
| `container/iconCell/toneGlyph` | — | — | — | `color.icon.info` |
| `container/content/textColumn/bodyRow/bodyText` | — | — | `color.text.primary` | — |
| `container/content/actions/action` | — | — | `color.text.primary` | — |
| `container/closeCell/closeLine` | — | — | `color.text.primary` | — |

**tone=info, edge=full-bleed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.info-subtle` | `color.border.info` | — | — |
| `container/iconCell/iconLine` | — | — | `color.text.primary` | — |
| `container/iconCell/toneGlyph` | — | — | — | `color.icon.info` |
| `container/content/textColumn/bodyRow/bodyText` | — | — | `color.text.primary` | — |
| `container/content/actions/action` | — | — | `color.text.primary` | — |
| `container/closeCell/closeLine` | — | — | `color.text.primary` | — |

**tone=success, edge=contained**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.success-subtle` | `color.border.success` | — | — |
| `container/iconCell/iconLine` | — | — | `color.text.primary` | — |
| `container/iconCell/toneGlyph` | — | — | — | `color.icon.success` |
| `container/content/textColumn/bodyRow/bodyText` | — | — | `color.text.primary` | — |
| `container/content/actions/action` | — | — | `color.text.primary` | — |
| `container/closeCell/closeLine` | — | — | `color.text.primary` | — |

**tone=success, edge=full-bleed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.success-subtle` | `color.border.success` | — | — |
| `container/iconCell/iconLine` | — | — | `color.text.primary` | — |
| `container/iconCell/toneGlyph` | — | — | — | `color.icon.success` |
| `container/content/textColumn/bodyRow/bodyText` | — | — | `color.text.primary` | — |
| `container/content/actions/action` | — | — | `color.text.primary` | — |
| `container/closeCell/closeLine` | — | — | `color.text.primary` | — |

**tone=warning, edge=contained**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.warning-subtle` | `color.border.warning` | — | — |
| `container/iconCell/iconLine` | — | — | `color.text.primary` | — |
| `container/iconCell/toneGlyph` | — | — | — | `color.icon.warning` |
| `container/content/textColumn/bodyRow/bodyText` | — | — | `color.text.primary` | — |
| `container/content/actions/action` | — | — | `color.text.primary` | — |
| `container/closeCell/closeLine` | — | — | `color.text.primary` | — |

**tone=warning, edge=full-bleed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.warning-subtle` | `color.border.warning` | — | — |
| `container/iconCell/iconLine` | — | — | `color.text.primary` | — |
| `container/iconCell/toneGlyph` | — | — | — | `color.icon.warning` |
| `container/content/textColumn/bodyRow/bodyText` | — | — | `color.text.primary` | — |
| `container/content/actions/action` | — | — | `color.text.primary` | — |
| `container/closeCell/closeLine` | — | — | `color.text.primary` | — |

**tone=danger, edge=contained**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.danger-subtle` | `color.border.danger` | — | — |
| `container/iconCell/iconLine` | — | — | `color.text.primary` | — |
| `container/iconCell/toneGlyph` | — | — | — | `color.icon.danger` |
| `container/content/textColumn/bodyRow/bodyText` | — | — | `color.text.primary` | — |
| `container/content/actions/action` | — | — | `color.text.primary` | — |
| `container/closeCell/closeLine` | — | — | `color.text.primary` | — |

**tone=danger, edge=full-bleed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.danger-subtle` | `color.border.danger` | — | — |
| `container/iconCell/iconLine` | — | — | `color.text.primary` | — |
| `container/iconCell/toneGlyph` | — | — | — | `color.icon.danger` |
| `container/content/textColumn/bodyRow/bodyText` | — | — | `color.text.primary` | — |
| `container/content/actions/action` | — | — | `color.text.primary` | — |
| `container/closeCell/closeLine` | — | — | `color.text.primary` | — |

**tone=neutral, edge=contained**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.primary` | `color.border.tertiary` | — | — |
| `container/neutralIconCell/neutralIconLine` | — | — | `color.text.primary` | — |
| `container/neutralIconCell/neutralGlyph` | — | — | — | `color.icon.primary` |
| `container/content/textColumn/bodyRow/bodyText` | — | — | `color.text.primary` | — |
| `container/content/actions/action` | — | — | `color.text.primary` | — |
| `container/closeCell/closeLine` | — | — | `color.text.primary` | — |

**tone=neutral, edge=full-bleed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.primary` | `color.border.tertiary` | — | — |
| `container/neutralIconCell/neutralIconLine` | — | — | `color.text.primary` | — |
| `container/neutralIconCell/neutralGlyph` | — | — | — | `color.icon.primary` |
| `container/content/textColumn/bodyRow/bodyText` | — | — | `color.text.primary` | — |
| `container/content/actions/action` | — | — | `color.text.primary` | — |
| `container/closeCell/closeLine` | — | — | `color.text.primary` | — |

### Nesting and properties

- `container/iconCell/toneGlyph` holds `icon/status-info-solid`, `icon/status-success-solid`, `icon/status-warning-solid`, `icon/status-danger-solid`, by variant; it is not a swap
- `container/content/textColumn/titleBox/title` nests `title` at `ramp=body, size=medium, weight=bold, surface=default`
- `container/content/textColumn/bodyRow/link` nests `link` at `style=inline, weight=default, size=medium, surface=default, tone=interactive, state=rest`
- `container/content/textColumn/body content` is a slot
- `container/content/actions/action` nests `button` at `appearance=text, size=small, surface=default, inset=flush, state=rest, leading icon=false, trailing icon=false`
- `container/closeCell/close` nests `flush-icon-button` at `shape=flush, size=small, surface=default, tone=neutral, state=rest`
- `container/neutralIconCell/neutralGlyph` nests `icon/status-info-solid`

| Property | Type | Default |
| --- | --- | --- |
| `icon` | boolean | `true` |
| `title` | boolean | `true` |
| `body` | boolean | `true` |
| `↳ body text` | text | `Body text. Say what happened and what to do next.` |
| `↳ link` | boolean | `false` |
| `actions` | boolean | `false` |
| `close` | boolean | `false` |
| `neutral icon` | boolean | `false` |
| `rich body` | boolean | `false` |
| `↳ body content` | slot | — |

---

Generated from the `banner` component definition.
