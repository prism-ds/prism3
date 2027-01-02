# FlushIconButton

> Icon-only action inside another component: a bare glyph or a light circle. Needs an accessible name.

- **ID:** `flush-icon-button`
- **Category:** form
- **Status:** draft
- **Also known as:** flush-icon-btn, bare-icon-button
- **Builds on:** `icon-button-neutral`

## Overview

An icon-only button made to sit inside another component, such as the minus and plus of a counter or the close on a card. It has two shapes. Flush has no padding, no fill and no border: the glyph is the whole visible control, so it lines up with the content edge around it, and hover and press change the glyph color only. Round draws a circle around the glyph with a light edge, and hover and press add a soft fill; its diameter matches the height of a counter at the same size. The tone sets the color: neutral, the default, or primary for an action that carries the brand. The flush box is the glyph, 20 or 24px, so in code the hit area extends past it to at least 44×44px. Because there is no visible text, an accessible name is required.

- **Purpose:** Trigger an action inside another component, with a bare glyph that sits flush with the content edge or a glyph in a light circle.
- **Use when:** The minus and plus of a counter, a card's close, or any icon action inside a component. `shape=flush` where the glyph must line up with the content edge; `shape=round` where the buttons stand on their own beside a value. `tone=neutral` for most; `tone=primary` where the action carries the brand.
- **Avoid when:** It stands on its own in a toolbar or a header (use IconButton or IconButton.Neutral, which has a visible box). The action needs the destructive color (use IconButton.Destructive). It would sit inside an element that is already a button, such as an accordion header or a tab. You cannot supply an accessible name.

## Anatomy

Shown on the default variant: shape `flush`, size `medium`, surface `default`, tone `neutral`.

1. **Container** — Flush: the glyph square, with no padding, fill or border; in code, an invisible overlay extends the hit area to at least 44×44px around it. Round: a circle with a light edge, the glyph centered in it.
2. **Icon** — The single icon, and the entire visible control. Rendered aria-hidden; the button owns the accessible name.
3. **Focus ring** — The shared focus ring, offset from the glyph square or the circle as on IconButton.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `shape` | `flush`, `round` | once, when authored | flush is the bare glyph, with no padding, fill or border, for a glyph that lines up with the content edge. round is a circle around the glyph with a light edge and a soft fill on hover and press, for a counter whose buttons stand on their own. |
| `size` | `medium`, `small`, `large` | once, when authored | The glyph size: 20px at small and medium, 24px at large. A flush box is the glyph, with no padding. A round circle is 36, 44 or 56px across at the default density. The hit area in code is at least 44×44px at every size. |
| `surface` | `default`, `inverse` | once, when authored | The ground the button sits on, following IconButton. default for a normal page; inverse for a band filled with inverse.background.primary, which is dark on a light page and light on a dark one; the glyph binds its color.inverse counterpart there, so it keeps contrast. Not for a band filled with foreground.brand: in light and dark, the focus ring, a link and most outline or text labels can fall below 2:1 there, and a neutral label below 4.5:1. Flush has no fill, so the glyph color is all the axis changes. A host that cannot know its ground picks default, and the designer sets inverse on the instance, the same answer the nested focus ring gives. |
| `tone` | `neutral`, `primary` | once, when authored | Neutral takes the neutral icon color, for a close, an overflow menu or a counter's minus and plus. Primary takes the brand's, for an action that carries the brand, such as the add on a list row. |

### States

`rest`, `hover`, `pressed`, `focus-visible`, `disabled`, `inactive`

## Usage guidelines

Use inside another component where the icon is itself the control: the minus and plus of a counter, or the close on a card. Use flush where the glyph must line up with the content edge, such as inside a counter that draws its own box. Use round where the buttons stand on their own beside a value, such as a counter with no box. Keep the neutral tone unless the action carries the brand, such as the add on a list row. For an icon action with its own padded box in a toolbar, use the IconButton of the same color.

**In RTL.** The icon flips only if it points a direction, such as an arrow.

### Do

- Always give it an accessible name (a verb)
- Space two flush icon buttons at least 44px apart, center to center, so their tap areas don't overlap
- For a delete or remove action, use the neutral tone with a trash icon and confirm the action, or use IconButton.Destructive, which has a visible box

### Don't

- Nest it inside a control whose whole row is already a button, such as an accordion header or a tab
- Add a fill or a wash to the flush shape on hover or press; only the glyph color changes. Use the round shape for a fill
- Use it on its own in a toolbar, where the IconButton of the same color gives the action a visible box

## Accessibility

- **Keyboard:** Native `<button>`: Enter on keydown, Space on keyup. A host may take it out of the tab order (`tabindex="-1"`) where its own keys do the same job, as a counter's arrow keys do.
- **Focus:** An offset `:focus-visible` ring around the glyph square, or around the circle on the round shape.
- **Screen readers:** button (native `<button>`)

  The accessible name is required, a verb naming the action, from exactly one source: aria-label, or aria-labelledby pointing at a Tooltip in label mode, never both. Inside a host that blocks it at a limit, set isInactive, which carries aria-disabled="true", so it stays in the accessibility tree. Never nest it inside another interactive element, such as an accordion header or a tab: a button inside a button is invalid HTML and breaks assistive technology. Under RTL, only a directional glyph flips.

### WCAG

- 4.1.2 Name, Role, Value (the required accessible name)
- 1.4.11 Non-text Contrast (the glyph and the focus ring at 3:1 against the page; the round edge is decorative and is not held to it, since the glyph identifies the control)
- 2.4.7 Focus Visible (a :focus-visible ring, offset from the glyph square)
- 2.5.8 Target Size (Minimum) (24×24, as intent — through the code-side hit area, since the flush glyph box alone is 20 or 24px)
- 2.5.5 Target Size (Enhanced) (44×44, as intent — through the code-side hit area at every size; the flush glyph box alone is 20 or 24px, and the small round circle 36px)

### Motion

- **Enter:** none (present on mount)
- **Exit:** none
- **Reduced motion:** The glyph color change, and the round shape's fill, run on the motion.preset.state preset. A press runs its color change on the motion.preset.press preset, and the release runs on motion.preset.state. Under prefers-reduced-motion the color change stays, on motion.preset.press.duration-reduced into the press and motion.preset.state.duration-reduced otherwise.

## Content guidelines

The accessible name is a verb naming the action ("Close", "Increase quantity"), never the glyph's shape. A Tooltip in label mode is the name, and the button then carries no `aria-label`.

- **Labels:** The accessible name is a verb naming the action ("Close", "Increase quantity"), never the glyph's shape ("X", "plus"). A Tooltip in label mode is the name, through `aria-labelledby`, and the button then carries no `aria-label`.

## Related components

- **Built from:** `focus-ring`
- **Instead, consider:** `icon-button-neutral`, `icon-button`
- **Often used with:** `icon`, `counter`, `number-input`, `dialog`, `toast`, `breadcrumb-item`, `banner`, `popover`
- **Replaces:**
  - an `<svg>` with a click handler and no button
  - an IconButton with its padding overridden to zero

## Building it in code

- Extend its hit area in code to at least 44×44px at every size, with a transparent `::before` inset outward and centered on the glyph, so the target clears 44px while the box stays glyph-sized
- A contrast theme draws an `aria-disabled` control exactly like an enabled one. Under @media (forced-colors: active), set its text, icon and edge to GrayText

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `icon` | slot | — | yes | The single icon. Rendered aria-hidden: the button owns the name. |
| `aria-label` | string | — | one of `aria-label` or `aria-labelledby` | The accessible name when no Tooltip names the button, a verb naming the action ("Close", "Increase quantity"). There is no visible text, so a name is required at the type level: this or aria-labelledby, never both. |
| `aria-labelledby` | string | — | one of `aria-label` or `aria-labelledby` | The id of a Tooltip in label mode that names the button, so the name is announced once. Set this or aria-label, never both. |
| `onClick` | function | — | no | Action handler, not called while disabled or inactive. isInactive sets aria-disabled, which blocks nothing by itself: cancel the click with event.preventDefault(), so a submit button doesn't submit. |
| `type` | enum: 'button' \| 'submit' \| 'reset' | `button` | no | Defaults to 'button', as Button does. The platform default is 'submit', so a flush icon button inside a form would submit it. |
| `shape` | enum: 'flush' \| 'round' | `flush` | no | flush is the bare glyph, with no padding, fill or border, for a glyph that lines up with the content edge. round is a circle around the glyph with a light edge and a soft fill on hover and press, for a counter whose buttons stand on their own. |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | The glyph size: 20px at small and medium, 24px at large. A flush box is the glyph, with no padding. A round circle is 36, 44 or 56px across at the default density. The hit area in code is at least 44×44px at every size. |
| `surface` | enum: 'default' \| 'inverse' | `default` | no | The ground the button sits on, following IconButton. default for a normal page; inverse for a band filled with inverse.background.primary, which is dark on a light page and light on a dark one; the glyph binds its color.inverse counterpart there, so it keeps contrast. Not for a band filled with foreground.brand: in light and dark, the focus ring, a link and most outline or text labels can fall below 2:1 there, and a neutral label below 4.5:1. Flush has no fill, so the glyph color is all the axis changes. A host that cannot know its ground picks default, and the designer sets inverse on the instance, the same answer the nested focus ring gives. |
| `tone` | enum: 'neutral' \| 'primary' | `neutral` | no | Neutral takes the neutral icon color, for a close, an overflow menu or a counter's minus and plus. Primary takes the brand's, for an action that carries the brand, such as the add on a list row. |
| `isInactive` | boolean | `false` | no | Focusable disabled for a relevant but blocked action, such as a counter at its minimum. It keeps its place in the tab order and the accessibility tree, and carries aria-disabled rather than the native attribute. Put the reason in visible text near the button and point aria-describedby at it; a tooltip may repeat it. |
| `disabled` | boolean | `false` | no | Native disabled, reserved for a button irrelevant to the view; it leaves the tab order. |

## Specs

Generated from the plan that builds the design-file component: 120 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every variant |
| `container/icon` | swap | every variant |
| `container/focusRing` | instance | state=focus-visible |

Code-only states, with no design-file variant: `inactive`.

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`, `shape`.

**size=medium, shape=flush**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | `icon.size.sm` | `icon.size.sm` | — | radius `radius.none`; stroke `border-width.hairline` |
| `container/icon` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=small, shape=flush**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | `icon.size.sm` | `icon.size.sm` | — | radius `radius.none`; stroke `border-width.hairline` |
| `container/icon` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, shape=flush**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | `icon.size.md` | `icon.size.md` | — | radius `radius.none`; stroke `border-width.hairline` |
| `container/icon` | — | — | `icon.size.md` | `icon.size.md` | — | — |

**size=medium, shape=round**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | `size.md.height` | `size.md.height` | — | radius `radius.round`; stroke `border-width.hairline` |
| `container/icon` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=small, shape=round**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | `size.sm.height` | `size.sm.height` | — | radius `radius.round`; stroke `border-width.hairline` |
| `container/icon` | — | — | `icon.size.sm` | `icon.size.sm` | — | — |

**size=large, shape=round**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | — | — | `size.lg.height` | `size.lg.height` | — | radius `radius.round`; stroke `border-width.hairline` |
| `container/icon` | — | — | `icon.size.md` | `icon.size.md` | — | — |

### Color

Keyed by `shape`, `surface`, `tone`, `state`.

**shape=flush, surface=default, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.interactive.neutral.icon.rest` |

**shape=flush, surface=default, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.interactive.neutral.icon.hover` |

**shape=flush, surface=default, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.interactive.neutral.icon.pressed` |

**shape=flush, surface=default, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.interactive.neutral.icon.rest` |

**shape=flush, surface=default, tone=neutral, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.disabled.icon` |

**shape=flush, surface=default, tone=primary, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.interactive.primary.icon.rest` |

**shape=flush, surface=default, tone=primary, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.interactive.primary.icon.hover` |

**shape=flush, surface=default, tone=primary, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.interactive.primary.icon.pressed` |

**shape=flush, surface=default, tone=primary, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.interactive.primary.icon.rest` |

**shape=flush, surface=default, tone=primary, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.disabled.icon` |

**shape=flush, surface=inverse, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.neutral.icon.rest` |

**shape=flush, surface=inverse, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.neutral.icon.hover` |

**shape=flush, surface=inverse, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.neutral.icon.pressed` |

**shape=flush, surface=inverse, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.neutral.icon.rest` |

**shape=flush, surface=inverse, tone=neutral, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.inverse.disabled.icon` |

**shape=flush, surface=inverse, tone=primary, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.primary.icon.rest` |

**shape=flush, surface=inverse, tone=primary, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.primary.icon.hover` |

**shape=flush, surface=inverse, tone=primary, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.primary.icon.pressed` |

**shape=flush, surface=inverse, tone=primary, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.primary.icon.rest` |

**shape=flush, surface=inverse, tone=primary, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |
| `container/icon` | — | — | — | `color.inverse.disabled.icon` |

**shape=round, surface=default, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.interactive.neutral.icon.rest` |

**shape=round, surface=default, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.neutral.overlay.hover` | `color.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.interactive.neutral.icon.hover` |

**shape=round, surface=default, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.neutral.overlay.pressed` | `color.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.interactive.neutral.icon.pressed` |

**shape=round, surface=default, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.interactive.neutral.icon.rest` |

**shape=round, surface=default, tone=neutral, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.disabled.border` | — | — |
| `container/icon` | — | — | — | `color.disabled.icon` |

**shape=round, surface=default, tone=primary, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.interactive.primary.icon.rest` |

**shape=round, surface=default, tone=primary, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.overlay.hover` | `color.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.interactive.primary.icon.hover` |

**shape=round, surface=default, tone=primary, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.interactive.primary.overlay.pressed` | `color.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.interactive.primary.icon.pressed` |

**shape=round, surface=default, tone=primary, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.interactive.primary.icon.rest` |

**shape=round, surface=default, tone=primary, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.disabled.border` | — | — |
| `container/icon` | — | — | — | `color.disabled.icon` |

**shape=round, surface=inverse, tone=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.inverse.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.neutral.icon.rest` |

**shape=round, surface=inverse, tone=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.inverse.interactive.neutral.overlay.hover` | `color.inverse.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.neutral.icon.hover` |

**shape=round, surface=inverse, tone=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.inverse.interactive.neutral.overlay.pressed` | `color.inverse.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.neutral.icon.pressed` |

**shape=round, surface=inverse, tone=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.inverse.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.neutral.icon.rest` |

**shape=round, surface=inverse, tone=neutral, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.inverse.disabled.border` | — | — |
| `container/icon` | — | — | — | `color.inverse.disabled.icon` |

**shape=round, surface=inverse, tone=primary, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.inverse.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.primary.icon.rest` |

**shape=round, surface=inverse, tone=primary, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.inverse.interactive.primary.overlay.hover` | `color.inverse.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.primary.icon.hover` |

**shape=round, surface=inverse, tone=primary, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | `color.inverse.interactive.primary.overlay.pressed` | `color.inverse.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.primary.icon.pressed` |

**shape=round, surface=inverse, tone=primary, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.inverse.border.secondary` | — | — |
| `container/icon` | — | — | — | `color.inverse.interactive.primary.icon.rest` |

**shape=round, surface=inverse, tone=primary, state=disabled**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.inverse.disabled.border` | — | — |
| `container/icon` | — | — | — | `color.inverse.disabled.icon` |

### Nesting and properties

- `container/icon` is a swap slot, property `swap icon`
- `container/focusRing` nests `focus-ring` at `surface=default`; follows `surface`

| Property | Type | Default |
| --- | --- | --- |
| `swap icon` | instance swap | — |

---

Generated from the `flush-icon-button` component definition.
