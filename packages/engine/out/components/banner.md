# Banner

> A persistent message in the page flow about an important state, with an optional action.

- **ID:** `banner`
- **Category:** feedback
- **Status:** draft
- **Also known as:** alert, callout, inline-alert

## Overview

A message that sits in the page flow and stays until the user dismisses it or the condition clears: a page-level error, a service notice, an announcement, or the result of a process that has to stay visible. Because it is part of the page and the tab order, it can carry an action: a button under the text, or a link at the end of the sentence. Four status tones, each with its own glyph shape, so the tone is never carried by color alone, and a neutral tone with no glyph for a message that carries no status. Contained inside a section, or full width at the top of a page. Not a toast (it does not go away by itself), not a field message (that belongs to one field), and not a dialog (it does not block the page).

- **Purpose:** Show a persistent, in-flow message about an important state, with an optional action to resolve it.
- **Use when:** A page or section error, a service or maintenance notice, or a result that has to stay visible until the user acts on it or dismisses it.
- **Avoid when:** The message is a brief confirmation that can go away by itself (a toast), it is about one field (a field message), the user must decide before going on (a dialog), or it is a short status label beside content (a badge).

## Anatomy

Shown on the default member: tone `info`, edge `contained`.

1. **Container** — The banner: the tone's tinted surface (the page color when the brand's Banner style is Outlined) with a 1px edge in the tone's border color, drawn inside so it adds no size. Contained: rounded, edged all round. Full-bleed: a square bar, edged top and bottom only.
2. **Tone glyph** (optional) — The tone glyph, hidden from assistive technology: the text carries the meaning, and the shape tells the tones apart without color. An i in a circle for info, a check in a circle for success, an exclamation in a triangle for warning and in a circle for danger.
3. **Content** — The title, the body and the action, stacked. It fills the row between the glyph and the close button.
4. **Title box** (optional) — The title's row, padded down so its first line centers on the glyph.
5. **Title** — The title: a short heading that names the issue. It wraps rather than truncating.
6. **Body row** (optional) — The body sentence, and the link after its last word. When the line has no room for the link, it moves under the text.
7. **Body text** — The body: what happened and what to do next. It wraps at the width of the banner's content.
8. **Link** (optional) — The inline link: a Link, inline, default weight, medium, after the body's last word. Off by default, and never shown with the action.
9. **Body content** (optional) — The rich body: an empty slot for content a sentence cannot hold, such as a short list. Off by default; turn the body off when it is on.
10. **Actions** (optional) — The action's row under the body, so the space above it hides with it. Off by default.
11. **Action** — The one action, a small text button; a banner holds one action at most.
12. **Close** (optional) — The close button, a bare close icon with no edge or fill, as on a dialog; off by default.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `tone` | `info`, `success`, `warning`, `danger`, `neutral` | at runtime | How serious the message is. Sets the fill, the edge and the glyph. Match it to the message: danger for an error that blocks the user, warning for a risk, success for a finished process, info for other status news, and neutral for a message with no status, such as an announcement or a membership offer. Neutral sits on the secondary background with a neutral edge and shows no glyph. |
| `edge` | `contained`, `full-bleed` | once, when authored | contained is a rounded box with an edge on all four sides, inside a section or card. full-bleed is a bar across the top of the page, for a message about the whole app: square corners, and an edge on the top and bottom only, so it runs edge to edge. |

## Usage guidelines

Use a Banner for an important message the user should see and may need to act on, and that has to stay until it is resolved: a page-level error, a service notice, or the result of a process. Use the neutral tone for a message with no status, such as an announcement or a membership offer. Contain it inside the section it is about, or run it full width at the top of the page for a message about the whole app. Show one banner at a time in a region, the most serious one. Give it one action at most: an inline link at the end of a one-line message that goes somewhere, or a text button under a longer message, or one that does something ("Retry"). The brand's Banner style sets the surface for every banner: Tinted fills it with the tone's tint, Outlined with the page color, and both keep the edge in the tone. It is a brand setting, not a prop.

**In RTL.** The layout mirrors: the start edge is on the right. The tone glyph does not mirror.

### Do

- Match the tone to how serious the message is
- Name the issue in the title, and say what to do next in the body
- Give the action a verb that says what it does
- Use the neutral tone for an announcement or an offer, which carries no status
- End a one-line message with an inline link when its action goes somewhere

### Don't

- Use a banner for a short confirmation like "Saved". Use a toast.
- Use a banner for one field's validation. Use the field's message.
- Stack banners. Show the most serious one.
- Give a banner a second action, or show the inline link and the action together. Link to the details in the body instead.
- Borrow the info tone for a promotion. Use neutral.
- Mark a banner present at page load as role="alert"
- Let a dismissed banner come back on reload

## Accessibility

- **Keyboard:** The action or the inline link, then the close button, are ordinary Tab stops in reading order. The banner itself takes no focus.
- **Focus:** No focus of its own. After a dismiss, focus moves to the control that caused the banner or to the page heading, given `tabindex="-1"` so it can take focus, never to the page body.
- **Screen readers:** A banner present when the page loads is a region (`<section aria-labelledby>` pointing at the title) and has no live role. A banner inserted after an action is announced through the page's live region: `role="alert"` for danger, `role="status"` for the other tones.

  The glyph is aria-hidden. The inline link is a real link inside the body paragraph, read as part of the sentence. A banner present at load: a section with aria-labelledby pointing at the title, and no role="alert". An inserted banner: announced through a live region that already exists, role="alert" for danger and role="status" otherwise. The close button's accessible name names what it dismisses ("Dismiss error message"), and is translated.

### WCAG

- 4.1.3 Status Messages (a banner inserted after an action is announced without moving focus)
- 1.3.1 Info and Relationships (the title is a heading at the level the page outline needs, and it labels the region)
- 1.4.1 Use of Color (each status tone has its own glyph shape, the neutral tone carries no status, the text says what happened, and the inline link is underlined)
- 1.4.3 Contrast (the title, the body and the inline link clear 4.5:1 on every tone's fill, measured in every mode of the example brands)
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

## Related components

- **Built from:** `button`, `flush-icon-button-neutral`, `link`
- **Instead, consider:** `dialog`, `field-message`, `badge`, `toast`
- **Often used with:** `list`, `button-neutral`
- **Replaces:**
  - a colored div with an icon and `role="alert"` on a message present at load
  - an error shown as a toast that disappears

## Building it in code

- Move focus to a sensible place after a dismiss
- While a modal dialog is open the page behind it is inert: its live regions are silent, and neither F6 nor a press reaches anything there. Keep a live region inside the dialog, empty when it opens, and write messages into it
- Set `overflow-wrap: anywhere` on the text, so a file name or an email address breaks instead of running out of its box or widening the page

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `tone` | enum: 'info' \| 'success' \| 'warning' \| 'danger' \| 'neutral' | `info` | no | How serious the message is. Sets the fill, the edge and the glyph. Match it to the message: danger for an error that blocks the user, warning for a risk, success for a finished process, info for other status news, and neutral for a message with no status, such as an announcement or a membership offer. Neutral sits on the secondary background with a neutral edge and shows no glyph. |
| `edge` | enum: 'contained' \| 'full-bleed' | `contained` | no | contained is a rounded box with an edge on all four sides, inside a section or card. full-bleed is a bar across the top of the page, for a message about the whole app: square corners, and an edge on the top and bottom only, so it runs edge to edge. |
| `title` | node | — | no | A short heading that names the issue ("Payment failed"), with no period at the end. When present, it labels the banner's region. |
| `children` | node | — | yes | The body: what happened and what to do next, in one or two sentences. Usually plain text; it can hold a short list or other rich content instead. Never repeat the title. |
| `headingLevel` | enum: 2 \| 3 \| 4 \| 5 \| 6 | `2` | no | The heading level of the title, matched to where the banner sits in the page outline, so the outline stays in order. |
| `icon` | node \| false | — | no | Replaces the tone glyph, or false to hide it in a dense layout. The glyph is hidden from assistive technology either way. |
| `actions` | node, never with link | — | no | One text Button that resolves the message (Button.Neutral when the file has it), under the body. Name it by what it does ("Retry", "Update billing"). A banner carries one action at most, so a banner with actions takes no link. |
| `link` | { label: string; href: string }, never with actions | — | no | A link at the end of the body sentence, for a one-line message whose action goes somewhere ("Faster checkout by becoming a member. Join"). It renders as an inline Link, underlined, appended to the body paragraph, and wraps under the text when the line has no room. A banner carries one action at most, so a banner with a link takes no actions. Name the outcome where it fits ("Become a member"). |
| `dismissible` | boolean | `false` | no | Whether the banner shows a close button. Set it together with onDismiss. Leave a banner about a condition that still blocks the user not dismissible. |
| `onDismiss` | function | — | no | Called when the close button is pressed. Remove the banner, store the dismissal so it does not return on reload, and move focus to a sensible place. |
| `announce` | enum: 'auto' \| 'none' | `auto` | no | Whether a banner inserted after the page loads is announced: auto announces it through the page's live region, assertively for danger and politely otherwise. A banner present when the page loads is never announced; it is read in order. |

## Specs

Generated from the plan that builds the design-file component: 10 members. Values are token names; a px value appears only where the build writes a number.

The token names here are the ones the default brand settings bind. A brand's own settings can bind others, and a brand may not emit every name on this page. For one brand's names, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every member |
| `container/toneGlyph` | instance | tone=info or success or warning or danger |
| `container/content` | frame | every member |
| `container/content/titleBox` | frame | every member |
| `container/content/titleBox/title` | text | every member |
| `container/content/bodyRow` | frame | every member |
| `container/content/bodyRow/bodyText` | text | every member |
| `container/content/bodyRow/link` | instance | every member |
| `container/content/body content` | slot | every member |
| `container/content/actions` | frame | every member |
| `container/content/actions/action` | instance | every member |
| `container/close` | instance | every member |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `edge`, `tone`.

**edge=contained, tone=info**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 480px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/toneGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content` | — | `space.050` | — | — | — | — |
| `container/content/titleBox` | `space.050` / — / — / — | — | — | — | — | — |
| `container/content/bodyRow` | — | `space.050` | — | — | — | — |
| `container/content/bodyRow/bodyText` | — | — | — | — | — | max width 412px (literal) |
| `container/content/actions` | `space.150` / — / — / — | — | — | — | — | — |

**edge=full-bleed, tone=info**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 960px (literal); radius `radius.none`; top stroke `border-width.hairline`; right stroke `border-width.none`; bottom stroke `border-width.hairline`; left stroke `border-width.none` |
| `container/toneGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content` | — | `space.050` | — | — | — | — |
| `container/content/titleBox` | `space.050` / — / — / — | — | — | — | — | — |
| `container/content/bodyRow` | — | `space.050` | — | — | — | — |
| `container/content/bodyRow/bodyText` | — | — | — | — | — | max width 892px (literal) |
| `container/content/actions` | `space.150` / — / — / — | — | — | — | — | — |

**edge=contained, tone=success**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 480px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/toneGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content` | — | `space.050` | — | — | — | — |
| `container/content/titleBox` | `space.050` / — / — / — | — | — | — | — | — |
| `container/content/bodyRow` | — | `space.050` | — | — | — | — |
| `container/content/bodyRow/bodyText` | — | — | — | — | — | max width 412px (literal) |
| `container/content/actions` | `space.150` / — / — / — | — | — | — | — | — |

**edge=full-bleed, tone=success**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 960px (literal); radius `radius.none`; top stroke `border-width.hairline`; right stroke `border-width.none`; bottom stroke `border-width.hairline`; left stroke `border-width.none` |
| `container/toneGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content` | — | `space.050` | — | — | — | — |
| `container/content/titleBox` | `space.050` / — / — / — | — | — | — | — | — |
| `container/content/bodyRow` | — | `space.050` | — | — | — | — |
| `container/content/bodyRow/bodyText` | — | — | — | — | — | max width 892px (literal) |
| `container/content/actions` | `space.150` / — / — / — | — | — | — | — | — |

**edge=contained, tone=warning**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 480px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/toneGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content` | — | `space.050` | — | — | — | — |
| `container/content/titleBox` | `space.050` / — / — / — | — | — | — | — | — |
| `container/content/bodyRow` | — | `space.050` | — | — | — | — |
| `container/content/bodyRow/bodyText` | — | — | — | — | — | max width 412px (literal) |
| `container/content/actions` | `space.150` / — / — / — | — | — | — | — | — |

**edge=full-bleed, tone=warning**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 960px (literal); radius `radius.none`; top stroke `border-width.hairline`; right stroke `border-width.none`; bottom stroke `border-width.hairline`; left stroke `border-width.none` |
| `container/toneGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content` | — | `space.050` | — | — | — | — |
| `container/content/titleBox` | `space.050` / — / — / — | — | — | — | — | — |
| `container/content/bodyRow` | — | `space.050` | — | — | — | — |
| `container/content/bodyRow/bodyText` | — | — | — | — | — | max width 892px (literal) |
| `container/content/actions` | `space.150` / — / — / — | — | — | — | — | — |

**edge=contained, tone=danger**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 480px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/toneGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content` | — | `space.050` | — | — | — | — |
| `container/content/titleBox` | `space.050` / — / — / — | — | — | — | — | — |
| `container/content/bodyRow` | — | `space.050` | — | — | — | — |
| `container/content/bodyRow/bodyText` | — | — | — | — | — | max width 412px (literal) |
| `container/content/actions` | `space.150` / — / — / — | — | — | — | — | — |

**edge=full-bleed, tone=danger**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 960px (literal); radius `radius.none`; top stroke `border-width.hairline`; right stroke `border-width.none`; bottom stroke `border-width.hairline`; left stroke `border-width.none` |
| `container/toneGlyph` | — | — | `icon.size.md` | `icon.size.md` | — | — |
| `container/content` | — | `space.050` | — | — | — | — |
| `container/content/titleBox` | `space.050` / — / — / — | — | — | — | — | — |
| `container/content/bodyRow` | — | `space.050` | — | — | — | — |
| `container/content/bodyRow/bodyText` | — | — | — | — | — | max width 892px (literal) |
| `container/content/actions` | `space.150` / — / — / — | — | — | — | — | — |

**edge=contained, tone=neutral**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 480px (literal); radius `radius.md`; stroke `border-width.hairline` |
| `container/content` | — | `space.050` | — | — | — | — |
| `container/content/titleBox` | `space.050` / — / — / — | — | — | — | — | — |
| `container/content/bodyRow` | — | `space.050` | — | — | — | — |
| `container/content/bodyRow/bodyText` | — | — | — | — | — | max width 448px (literal) |
| `container/content/actions` | `space.150` / — / — / — | — | — | — | — | — |

**edge=full-bleed, tone=neutral**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.200` | `space.150` | — | — | `container.min` | build width 960px (literal); radius `radius.none`; top stroke `border-width.hairline`; right stroke `border-width.none`; bottom stroke `border-width.hairline`; left stroke `border-width.none` |
| `container/content` | — | `space.050` | — | — | — | — |
| `container/content/titleBox` | `space.050` / — / — / — | — | — | — | — | — |
| `container/content/bodyRow` | — | `space.050` | — | — | — | — |
| `container/content/bodyRow/bodyText` | — | — | — | — | — | max width 928px (literal) |
| `container/content/actions` | `space.150` / — / — / — | — | — | — | — | — |

### Type

Keyed by nothing: one row covers every member.

| Members | Part | Text style |
| --- | --- | --- |
| every member | `container/content/titleBox/title` | `type.label.md.emphasis` |
| every member | `container/content/bodyRow/bodyText` | `type.body.md.default` |

### Color

Keyed by `tone`, `edge`.

**tone=info, edge=contained**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.info-subtle` | `color.border.info` | — | — |
| `container/toneGlyph` | — | — | — | `color.icon.info` |
| `container/content/titleBox/title` | — | — | `color.text.primary` | — |
| `container/content/bodyRow/bodyText` | — | — | `color.text.primary` | — |

**tone=info, edge=full-bleed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.info-subtle` | `color.border.info` | — | — |
| `container/toneGlyph` | — | — | — | `color.icon.info` |
| `container/content/titleBox/title` | — | — | `color.text.primary` | — |
| `container/content/bodyRow/bodyText` | — | — | `color.text.primary` | — |

**tone=success, edge=contained**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.success-subtle` | `color.border.success` | — | — |
| `container/toneGlyph` | — | — | — | `color.icon.success` |
| `container/content/titleBox/title` | — | — | `color.text.primary` | — |
| `container/content/bodyRow/bodyText` | — | — | `color.text.primary` | — |

**tone=success, edge=full-bleed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.success-subtle` | `color.border.success` | — | — |
| `container/toneGlyph` | — | — | — | `color.icon.success` |
| `container/content/titleBox/title` | — | — | `color.text.primary` | — |
| `container/content/bodyRow/bodyText` | — | — | `color.text.primary` | — |

**tone=warning, edge=contained**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.warning-subtle` | `color.border.warning` | — | — |
| `container/toneGlyph` | — | — | — | `color.icon.warning` |
| `container/content/titleBox/title` | — | — | `color.text.primary` | — |
| `container/content/bodyRow/bodyText` | — | — | `color.text.primary` | — |

**tone=warning, edge=full-bleed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.warning-subtle` | `color.border.warning` | — | — |
| `container/toneGlyph` | — | — | — | `color.icon.warning` |
| `container/content/titleBox/title` | — | — | `color.text.primary` | — |
| `container/content/bodyRow/bodyText` | — | — | `color.text.primary` | — |

**tone=danger, edge=contained**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.danger-subtle` | `color.border.danger` | — | — |
| `container/toneGlyph` | — | — | — | `color.icon.danger` |
| `container/content/titleBox/title` | — | — | `color.text.primary` | — |
| `container/content/bodyRow/bodyText` | — | — | `color.text.primary` | — |

**tone=danger, edge=full-bleed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.danger-subtle` | `color.border.danger` | — | — |
| `container/toneGlyph` | — | — | — | `color.icon.danger` |
| `container/content/titleBox/title` | — | — | `color.text.primary` | — |
| `container/content/bodyRow/bodyText` | — | — | `color.text.primary` | — |

**tone=neutral, edge=contained**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.primary` | `color.border.tertiary` | — | — |
| `container/content/titleBox/title` | — | — | `color.text.primary` | — |
| `container/content/bodyRow/bodyText` | — | — | `color.text.primary` | — |

**tone=neutral, edge=full-bleed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.foreground.primary` | `color.border.tertiary` | — | — |
| `container/content/titleBox/title` | — | — | `color.text.primary` | — |
| `container/content/bodyRow/bodyText` | — | — | `color.text.primary` | — |

### Nesting and properties

- `container/toneGlyph` holds `icon/status-info-solid`, `icon/status-success-solid`, `icon/status-warning-solid`, `icon/status-danger-solid`, by member; it is not a swap
- `container/content/bodyRow/link` nests `link` at `style=inline, weight=default, size=medium, surface=default, tone=interactive, state=rest`
- `container/content/body content` is a slot
- `container/content/actions/action` nests `button` at `appearance=text, size=small, surface=default, inset=default, state=rest, leading icon=false, trailing icon=false`
- `container/close` nests `flush-icon-button-neutral` at `shape=flush, size=small, surface=default, state=rest`

| Property | Type | Default |
| --- | --- | --- |
| `title` | boolean | `true` |
| `↳ title text` | text | `Title` |
| `body` | boolean | `true` |
| `↳ body text` | text | `Body text. Say what happened and what to do next.` |
| `↳ link` | boolean | `false` |
| `icon` | boolean | `true` |
| `actions` | boolean | `false` |
| `close` | boolean | `false` |
| `rich body` | boolean | `false` |
| `↳ body content` | slot | — |

---

Generated from the `banner` component definition.
