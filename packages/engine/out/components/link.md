# Link

> Text that goes to another page, a place on the page or a file. Underlined in running text.

- **ID:** `link`
- **Category:** navigation
- **Status:** draft
- **Also known as:** text-link, anchor, hyperlink

## Overview

Text that goes to another page, a place on the page, a file or another site. A link is always a real anchor with an href; an action in place is a button, however light it looks. The standalone style sits on its own line, below a form, in a footer or beside a control, and shows its underline at hover, pressed and keyboard focus. The inline style is underlined at every state, for a link that sits in body copy, so it is never told apart by color alone. Both come in two weights: emphasis, the starting value, and default, which is lighter, and two tones: interactive, the link color and the starting value, and neutral, the text color, for a quiet link such as a footer list. A neutral inline link keeps its underline at rest. A row in a navigation is a Nav item, not a link. A link inside a paragraph is a text range with that text's own link style rather than this component.

- **Purpose:** Navigate from text to a URL, a fragment or a file, rendered as a real `<a href>`.
- **Use when:** The interaction changes the address or the place on the page: a page, an in-page anchor, a document, another site. Standalone for a link on its own line (below a form, in a footer, beside a control); inline for a link that sits in body copy.
- **Avoid when:** The interaction acts in place without changing the address: submit, open a dialog, toggle, show a password (use Button, or Button.Neutral for a light look). A navigation that needs a button's weight, such as "Continue to checkout", is a Button given an `href`, which renders an `<a>`. A row in a navigation that marks the current page is NavItem. Switching panels in place is Tabs.

## Anatomy

Shown on the default member: style `standalone`, weight `emphasis`, size `medium`, surface `default`, tone `interactive`.

1. **Container** — The link: a row that hugs its label and any icon, with no padding and no fill.
2. **Label** — The link text, in the link color or, at the neutral tone, the text color. Standalone: plain at rest, underlined at hover, pressed and focus. Inline: underlined at every state, at either tone.
3. **Trailing visual** (optional) — An optional icon after the label, in the link color, such as an arrow or the external icon for a link that opens a new tab. Standalone links only; an inline link carries none.
4. **Focus ring** — The shared focus ring, around the whole link while it has keyboard focus. It follows the surface, so an inverse link keeps a ring that reads on the inverse band.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `style` | `standalone`, `inline` | once, when authored | Standalone shows its underline at hover, pressed and focus; inline is underlined at every state, for a link in body copy. |
| `weight` | `emphasis`, `default` | once, when authored | Emphasis is the starting value; choose Default for a lighter weight link. |
| `size` | `medium`, `x-small`, `small`, `large` | once, when authored | The body type size: 12, 14, 16 or 18px. The box is one text line tall; the icon (16px at x-small, small and medium, 20px at large) sits inside it. |
| `surface` | `default`, `inverse` | once, when authored | The ground the link sits on: default for the page, inverse for a band filled with inverse.background.primary, which is dark on a light page and light on a dark one. Not for a band filled with foreground.brand: in light and dark, the focus ring, a link and most outline or text labels can fall below 2:1 there, and a neutral label below 4.5:1. |
| `tone` | `interactive`, `neutral` | once, when authored | Interactive takes the link color; neutral takes the text color, for a quiet link such as a footer list. A neutral inline link keeps its underline at rest. |

### States

`rest`, `hover`, `pressed`, `focus-visible`

## Usage guidelines

Use a link to go somewhere: another page, a place on the page, a file or another site. Use standalone on its own line and inline in body copy. Use the neutral tone for a quiet link, such as a footer list: neutral and standalone. A row in a header, side navigation, drawer or page navigation is a Nav item, not a link. For an action in place, such as submit, open a dialog or toggle, use Button. Keep x-small for dense metadata, such as an order row or a legal line, not running body text. A link inside small print is a text range with that text's own link style. A social follow link, such as a footer row of networks, is a link too, not a sign-in or wallet button: a standalone Link around the network's one-color mark (ProviderLogo at 24px: the -mono mark on a light page, such as social/github-mono, and the -white mark on a dark one, such as social/github-white) with a 44 by 44 target. On a dark page, where a network has no white mark, show its name as text. The link carries the name in aria-label ("Instagram", plus "opens in new tab" when it does), and the mark is aria-hidden. The link's color, hover and focus ring are the theme's; the mark keeps the provider's drawing.

**In RTL.** The layout mirrors: the start edge is on the right. The trailing visual flips to point the other way.

### Do

- Write link text that names the destination
- State the format and size of a file link
- Keep opening in a new tab for narrow cases, and say so
- Use the inline style for a link in body copy, so it is underlined at rest
- Use x-small only for dense metadata, such as an order row or a legal line
- Use the neutral tone and the standalone style for a footer list of links

### Don't

- Use a link for an action that does not change the address; that is a button
- Make a disabled link; render plain text instead
- Add an icon to an inline link — it interrupts the sentence the link sits in
- Set running body text in x-small — it is too small to read at length
- Tell a link in running text apart by color alone — a reader who does not see the color difference misses the link
- Build a navigation row from a link; use a Nav item, which marks the current page

## Accessibility

- **Keyboard:** Tab moves to the link; Enter follows it. Space does not activate a link: it scrolls the page.
- **Focus:** The shared focus ring at `:focus-visible`, so a mouse click leaves no ring behind.
- **Screen readers:** link (a real `<a href>`, with the label text inside the anchor)

  Usually none: the anchor and its text carry the role and the name. A link that opens a new tab adds visually hidden "(opens in new tab)" text; the icons are aria-hidden. Where space forces generic text such as "Read more", an aria-label starts with the visible text, then names the destination. It replaces the hidden text, so on a link that opens a new tab, end it with "(opens in new tab)". The hidden text and any aria-label are translated; in right-to-left text the trailing icon moves to the leading edge and directional icons mirror.

### WCAG

- 1.4.1 Use of Color (an inline link is underlined at every state, never told apart by color alone)
- 2.4.4 Link Purpose (the link text names the destination)
- 4.1.2 Name, Role, Value (the link role from a real anchor)
- 1.4.3 Contrast (targets 4.5:1 for the link text against the page)
- 1.4.11 Non-text Contrast (targets 3:1 for an icon against the page)
- 2.4.7 Focus Visible and 2.4.13 Focus Appearance (the shared focus ring, as intent)
- 2.5.8 Target Size (Minimum) (targets 24px through a code-side hit area at x-small and small, whose line is shorter; an inline link in a sentence is exempt)
- 3.2.5 Change on Request (a link that opens a new tab says so)
- 2.4.1 Bypass Blocks (the skip link)

### Motion

- **Enter:** None. At hover and focus the color changes on motion.duration.fast, and a standalone link shows its underline.
- **Exit:** None.
- **Reduced motion:** The color and underline change on motion.duration-reduced.fast.

## Content guidelines

Descriptive text that stands alone, sentence case. Front-load the words that name the destination. File links state format and size.

- **Labels:** Names the destination and makes sense on its own: "Shipping and returns", "Annual report (PDF, 2 MB)". Link the noun phrase, not the whole sentence. Never a bare "click here" or "learn more", and never a raw URL.

### What it holds

Write to the length given; past it, the last column says what the component does.

| Prop | Holds | Length | When it doesn't fit |
| --- | --- | --- | --- |
| `label` | `text` | — | `wrap`: wraps onto more lines |
| `href` | `url` | — | — |

## Related components

- **Built from:** `focus-ring`
- **Instead, consider:** `button`, `breadcrumbs`, `nav-item`
- **Often used with:** `icon`, `text-field`, `breadcrumb-item`, `banner`, `step-item`
- **Replaces:**
  - a click handler on a div or span styled as a link
  - an `<a>` with no `href`, `href="#"` or `javascript:void(0)`
  - `a[role=button]` used for navigation

## Building it in code

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `label` | string | — | yes | The link text. It names the destination and makes sense read on its own, without the sentence around it. |
| `href` | string | — | yes | The destination: a URL, a fragment such as "#main", or a file. With no href, render plain text rather than a link. |
| `style` | enum: 'standalone' \| 'inline' | `standalone` | no | Standalone shows its underline at hover, pressed and focus; inline is underlined at every state, for a link in body copy. |
| `weight` | enum: 'emphasis' \| 'default' | `emphasis` | no | Emphasis is the starting value; choose Default for a lighter weight link. |
| `size` | enum: 'x-small' \| 'small' \| 'medium' \| 'large' | `medium` | no | The body type size: 12, 14, 16 or 18px. The box is one text line tall; the icon (16px at x-small, small and medium, 20px at large) sits inside it. |
| `tone` | enum: 'interactive' \| 'neutral' | `interactive` | no | Interactive takes the link color; neutral takes the text color, for a quiet link such as a footer list. A neutral inline link keeps its underline at rest. |
| `surface` | enum: 'default' \| 'inverse' | `default` | no | The ground the link sits on: default for the page, inverse for a band filled with inverse.background.primary, which is dark on a light page and light on a dark one. Not for a band filled with foreground.brand: in light and dark, the focus ring, a link and most outline or text labels can fall below 2:1 there, and a neutral label below 4.5:1. |
| `isExternal` | boolean | `false` | no | Opens in a new tab: adds the trailing external icon, visually hidden "(opens in new tab)" text and rel="noopener noreferrer". Keep it for narrow cases. |
| `asChild` | boolean | `false` | no | Merges the link's styling and accessibility onto a router's link child, so one anchor renders and the component depends on no router. |
| `trailingIcon` | slot | — | no | An icon after the label, such as an arrow or the external icon. Not for inline links. |

## Specs

Generated from the plan that builds the design-file component: 256 members. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every member |
| `container/label` | text | every member |
| `container/trailingVisual` | swap | style=standalone |
| `container/focusRing` | instance | state=focus-visible |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`.

**size=medium**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.050` | — | — | — | — |
| `container/trailingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=x-small**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.050` | — | — | — | — |
| `container/trailingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=small**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.050` | — | — | — | — |
| `container/trailingVisual` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

**size=large**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | `space.100` | — | — | — | — |
| `container/trailingVisual` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

### Type

Keyed by `size`, `style`, `weight`, `state`.

| Members | Part | Text style |
| --- | --- | --- |
| size=medium, style=standalone, weight=emphasis, state=rest | `container/label` | `type.body.md.strong` |
| size=medium, style=standalone, weight=emphasis, state=hover | `container/label` | `type.body.md.strong-link` |
| size=medium, style=standalone, weight=emphasis, state=pressed | `container/label` | `type.body.md.strong-link` |
| size=medium, style=standalone, weight=emphasis, state=focus-visible | `container/label` | `type.body.md.strong-link` |
| size=x-small, style=standalone, weight=emphasis, state=rest | `container/label` | `type.body.xs.strong` |
| size=x-small, style=standalone, weight=emphasis, state=hover | `container/label` | `type.body.xs.strong-link` |
| size=x-small, style=standalone, weight=emphasis, state=pressed | `container/label` | `type.body.xs.strong-link` |
| size=x-small, style=standalone, weight=emphasis, state=focus-visible | `container/label` | `type.body.xs.strong-link` |
| size=small, style=standalone, weight=emphasis, state=rest | `container/label` | `type.body.sm.strong` |
| size=small, style=standalone, weight=emphasis, state=hover | `container/label` | `type.body.sm.strong-link` |
| size=small, style=standalone, weight=emphasis, state=pressed | `container/label` | `type.body.sm.strong-link` |
| size=small, style=standalone, weight=emphasis, state=focus-visible | `container/label` | `type.body.sm.strong-link` |
| size=large, style=standalone, weight=emphasis, state=rest | `container/label` | `type.body.lg.strong` |
| size=large, style=standalone, weight=emphasis, state=hover | `container/label` | `type.body.lg.strong-link` |
| size=large, style=standalone, weight=emphasis, state=pressed | `container/label` | `type.body.lg.strong-link` |
| size=large, style=standalone, weight=emphasis, state=focus-visible | `container/label` | `type.body.lg.strong-link` |
| size=medium, style=standalone, weight=default, state=rest | `container/label` | `type.body.md.default` |
| size=medium, style=standalone, weight=default, state=hover | `container/label` | `type.body.md.default-link` |
| size=medium, style=standalone, weight=default, state=pressed | `container/label` | `type.body.md.default-link` |
| size=medium, style=standalone, weight=default, state=focus-visible | `container/label` | `type.body.md.default-link` |
| size=x-small, style=standalone, weight=default, state=rest | `container/label` | `type.body.xs.default` |
| size=x-small, style=standalone, weight=default, state=hover | `container/label` | `type.body.xs.default-link` |
| size=x-small, style=standalone, weight=default, state=pressed | `container/label` | `type.body.xs.default-link` |
| size=x-small, style=standalone, weight=default, state=focus-visible | `container/label` | `type.body.xs.default-link` |
| size=small, style=standalone, weight=default, state=rest | `container/label` | `type.body.sm.default` |
| size=small, style=standalone, weight=default, state=hover | `container/label` | `type.body.sm.default-link` |
| size=small, style=standalone, weight=default, state=pressed | `container/label` | `type.body.sm.default-link` |
| size=small, style=standalone, weight=default, state=focus-visible | `container/label` | `type.body.sm.default-link` |
| size=large, style=standalone, weight=default, state=rest | `container/label` | `type.body.lg.default` |
| size=large, style=standalone, weight=default, state=hover | `container/label` | `type.body.lg.default-link` |
| size=large, style=standalone, weight=default, state=pressed | `container/label` | `type.body.lg.default-link` |
| size=large, style=standalone, weight=default, state=focus-visible | `container/label` | `type.body.lg.default-link` |
| size=medium, style=inline, weight=emphasis, state=rest | `container/label` | `type.body.md.strong-link` |
| size=medium, style=inline, weight=emphasis, state=hover | `container/label` | `type.body.md.strong-link` |
| size=medium, style=inline, weight=emphasis, state=pressed | `container/label` | `type.body.md.strong-link` |
| size=medium, style=inline, weight=emphasis, state=focus-visible | `container/label` | `type.body.md.strong-link` |
| size=x-small, style=inline, weight=emphasis, state=rest | `container/label` | `type.body.xs.strong-link` |
| size=x-small, style=inline, weight=emphasis, state=hover | `container/label` | `type.body.xs.strong-link` |
| size=x-small, style=inline, weight=emphasis, state=pressed | `container/label` | `type.body.xs.strong-link` |
| size=x-small, style=inline, weight=emphasis, state=focus-visible | `container/label` | `type.body.xs.strong-link` |
| size=small, style=inline, weight=emphasis, state=rest | `container/label` | `type.body.sm.strong-link` |
| size=small, style=inline, weight=emphasis, state=hover | `container/label` | `type.body.sm.strong-link` |
| size=small, style=inline, weight=emphasis, state=pressed | `container/label` | `type.body.sm.strong-link` |
| size=small, style=inline, weight=emphasis, state=focus-visible | `container/label` | `type.body.sm.strong-link` |
| size=large, style=inline, weight=emphasis, state=rest | `container/label` | `type.body.lg.strong-link` |
| size=large, style=inline, weight=emphasis, state=hover | `container/label` | `type.body.lg.strong-link` |
| size=large, style=inline, weight=emphasis, state=pressed | `container/label` | `type.body.lg.strong-link` |
| size=large, style=inline, weight=emphasis, state=focus-visible | `container/label` | `type.body.lg.strong-link` |
| size=medium, style=inline, weight=default, state=rest | `container/label` | `type.body.md.default-link` |
| size=medium, style=inline, weight=default, state=hover | `container/label` | `type.body.md.default-link` |
| size=medium, style=inline, weight=default, state=pressed | `container/label` | `type.body.md.default-link` |
| size=medium, style=inline, weight=default, state=focus-visible | `container/label` | `type.body.md.default-link` |
| size=x-small, style=inline, weight=default, state=rest | `container/label` | `type.body.xs.default-link` |
| size=x-small, style=inline, weight=default, state=hover | `container/label` | `type.body.xs.default-link` |
| size=x-small, style=inline, weight=default, state=pressed | `container/label` | `type.body.xs.default-link` |
| size=x-small, style=inline, weight=default, state=focus-visible | `container/label` | `type.body.xs.default-link` |
| size=small, style=inline, weight=default, state=rest | `container/label` | `type.body.sm.default-link` |
| size=small, style=inline, weight=default, state=hover | `container/label` | `type.body.sm.default-link` |
| size=small, style=inline, weight=default, state=pressed | `container/label` | `type.body.sm.default-link` |
| size=small, style=inline, weight=default, state=focus-visible | `container/label` | `type.body.sm.default-link` |
| size=large, style=inline, weight=default, state=rest | `container/label` | `type.body.lg.default-link` |
| size=large, style=inline, weight=default, state=hover | `container/label` | `type.body.lg.default-link` |
| size=large, style=inline, weight=default, state=pressed | `container/label` | `type.body.lg.default-link` |
| size=large, style=inline, weight=default, state=focus-visible | `container/label` | `type.body.lg.default-link` |

### Color

Keyed by `style`, `weight`, `surface`, `tone`, `state`.

**style=standalone, weight=emphasis, surface=default, tone=interactive, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.default` | — |
| `container/trailingVisual` | — | — | — | `color.icon.link.default` |

**style=standalone, weight=emphasis, surface=default, tone=interactive, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.hover` | — |
| `container/trailingVisual` | — | — | — | `color.icon.link.hover` |

**style=standalone, weight=emphasis, surface=default, tone=interactive, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.pressed` | — |
| `container/trailingVisual` | — | — | — | `color.icon.link.pressed` |

**style=standalone, weight=emphasis, surface=default, tone=interactive, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.focused` | — |
| `container/trailingVisual` | — | — | — | `color.icon.link.focused` |

**style=standalone, weight=emphasis, surface=default, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/trailingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |

**style=standalone, weight=emphasis, surface=default, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/trailingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |

**style=standalone, weight=emphasis, surface=default, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/trailingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |

**style=standalone, weight=emphasis, surface=default, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/trailingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |

**style=standalone, weight=emphasis, surface=inverse, tone=interactive, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.default` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.icon.link.default` |

**style=standalone, weight=emphasis, surface=inverse, tone=interactive, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.hover` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.icon.link.hover` |

**style=standalone, weight=emphasis, surface=inverse, tone=interactive, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.pressed` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.icon.link.pressed` |

**style=standalone, weight=emphasis, surface=inverse, tone=interactive, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.focused` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.icon.link.focused` |

**style=standalone, weight=emphasis, surface=inverse, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.rest` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.interactive.neutral.icon.rest` |

**style=standalone, weight=emphasis, surface=inverse, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.hover` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.interactive.neutral.icon.hover` |

**style=standalone, weight=emphasis, surface=inverse, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.pressed` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.interactive.neutral.icon.pressed` |

**style=standalone, weight=emphasis, surface=inverse, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.rest` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.interactive.neutral.icon.rest` |

**style=standalone, weight=default, surface=default, tone=interactive, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.default` | — |
| `container/trailingVisual` | — | — | — | `color.icon.link.default` |

**style=standalone, weight=default, surface=default, tone=interactive, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.hover` | — |
| `container/trailingVisual` | — | — | — | `color.icon.link.hover` |

**style=standalone, weight=default, surface=default, tone=interactive, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.pressed` | — |
| `container/trailingVisual` | — | — | — | `color.icon.link.pressed` |

**style=standalone, weight=default, surface=default, tone=interactive, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.focused` | — |
| `container/trailingVisual` | — | — | — | `color.icon.link.focused` |

**style=standalone, weight=default, surface=default, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/trailingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |

**style=standalone, weight=default, surface=default, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.hover` | — |
| `container/trailingVisual` | — | — | — | `color.interactive.neutral.icon.hover` |

**style=standalone, weight=default, surface=default, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.pressed` | — |
| `container/trailingVisual` | — | — | — | `color.interactive.neutral.icon.pressed` |

**style=standalone, weight=default, surface=default, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.rest` | — |
| `container/trailingVisual` | — | — | — | `color.interactive.neutral.icon.rest` |

**style=standalone, weight=default, surface=inverse, tone=interactive, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.default` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.icon.link.default` |

**style=standalone, weight=default, surface=inverse, tone=interactive, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.hover` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.icon.link.hover` |

**style=standalone, weight=default, surface=inverse, tone=interactive, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.pressed` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.icon.link.pressed` |

**style=standalone, weight=default, surface=inverse, tone=interactive, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.focused` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.icon.link.focused` |

**style=standalone, weight=default, surface=inverse, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.rest` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.interactive.neutral.icon.rest` |

**style=standalone, weight=default, surface=inverse, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.hover` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.interactive.neutral.icon.hover` |

**style=standalone, weight=default, surface=inverse, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.pressed` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.interactive.neutral.icon.pressed` |

**style=standalone, weight=default, surface=inverse, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.rest` | — |
| `container/trailingVisual` | — | — | — | `color.inverse.interactive.neutral.icon.rest` |

**style=inline, weight=emphasis, surface=default, tone=interactive, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.default` | — |

**style=inline, weight=emphasis, surface=default, tone=interactive, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.hover` | — |

**style=inline, weight=emphasis, surface=default, tone=interactive, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.pressed` | — |

**style=inline, weight=emphasis, surface=default, tone=interactive, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.focused` | — |

**style=inline, weight=emphasis, surface=default, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.rest` | — |

**style=inline, weight=emphasis, surface=default, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.hover` | — |

**style=inline, weight=emphasis, surface=default, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.pressed` | — |

**style=inline, weight=emphasis, surface=default, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.rest` | — |

**style=inline, weight=emphasis, surface=inverse, tone=interactive, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.default` | — |

**style=inline, weight=emphasis, surface=inverse, tone=interactive, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.hover` | — |

**style=inline, weight=emphasis, surface=inverse, tone=interactive, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.pressed` | — |

**style=inline, weight=emphasis, surface=inverse, tone=interactive, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.focused` | — |

**style=inline, weight=emphasis, surface=inverse, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.rest` | — |

**style=inline, weight=emphasis, surface=inverse, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.hover` | — |

**style=inline, weight=emphasis, surface=inverse, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.pressed` | — |

**style=inline, weight=emphasis, surface=inverse, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.rest` | — |

**style=inline, weight=default, surface=default, tone=interactive, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.default` | — |

**style=inline, weight=default, surface=default, tone=interactive, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.hover` | — |

**style=inline, weight=default, surface=default, tone=interactive, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.pressed` | — |

**style=inline, weight=default, surface=default, tone=interactive, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.text.link.focused` | — |

**style=inline, weight=default, surface=default, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.rest` | — |

**style=inline, weight=default, surface=default, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.hover` | — |

**style=inline, weight=default, surface=default, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.pressed` | — |

**style=inline, weight=default, surface=default, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.interactive.neutral.text.rest` | — |

**style=inline, weight=default, surface=inverse, tone=interactive, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.default` | — |

**style=inline, weight=default, surface=inverse, tone=interactive, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.hover` | — |

**style=inline, weight=default, surface=inverse, tone=interactive, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.pressed` | — |

**style=inline, weight=default, surface=inverse, tone=interactive, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.text.link.focused` | — |

**style=inline, weight=default, surface=inverse, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.rest` | — |

**style=inline, weight=default, surface=inverse, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.hover` | — |

**style=inline, weight=default, surface=inverse, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.pressed` | — |

**style=inline, weight=default, surface=inverse, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container/label` | — | — | `color.inverse.interactive.neutral.text.rest` | — |

### Nesting and properties

- `container/trailingVisual` is a swap slot, property `↳ swap trailing icon`, shown by `trailing icon`
- `container/focusRing` nests `focus-ring` at `surface=default`; follows `surface`

| Property | Type | Default |
| --- | --- | --- |
| `label` | text | `Link text` |
| `trailing icon` | boolean | `false` |
| `↳ swap trailing icon` | instance swap | — |

---

Generated from the `link` component definition.
