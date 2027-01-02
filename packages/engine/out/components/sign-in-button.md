# SignInButton

> Sign in with Apple, Google or Facebook, drawn to each provider's rules.

- **ID:** `sign-in-button`
- **Category:** form
- **Status:** draft
- **Also known as:** social-sign-in-button, social-login-button, continue-with-button

## Overview

A button that signs the user in with their Apple, Google or Facebook account. Each provider sets its own colors, its own mark and its own wording, so those never change with the theme: the button shows the provider's fill, edge and label color for the style picked, and the words "Continue with" and the provider's name. Google also sets its own typeface. The words are one size for all three: 14px at small and medium, 18px at large. The theme sets the height, the corner, the spacing and the focus ring, so every sign-in button in a stack is the same height. Pick the style for the ground the button sits on.

- **Purpose:** Let a user sign in or sign up with their Apple, Google or Facebook account.
- **Use when:** On a sign-in or sign-up screen, one button for each account provider the product supports, stacked at one size.
- **Avoid when:** For signing in with an email and password, use Button. For paying with a wallet such as Apple Pay, use WalletButton. For a social link in a footer, use Link with a provider logo. For a provider outside Apple, Google and Facebook, use Button with the provider's name in the label.

## Anatomy

Shown on the default variant: provider `apple`, style `black`, size `medium`.

1. **Container** — The provider's button: its fill, and a 1px edge where the provider draws one. Hover and pressed lay a light wash over the fill, which never changes.
2. **Mark** — The provider's own glyph at the leading edge, in its own colors, or in white where the button's fill is dark. Only its height and that color are set.
3. **Label** — The provider's wording, in the provider's label color. Google's label is set in Google's own typeface, at the size of the theme's label style; Apple's and Facebook's in that style.
4. **Focus ring** — The shared focus ring, outside the provider's button while it has keyboard focus.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `provider` | `apple`, `google`, `facebook` | once, when authored | Which account the button signs in with. The button calls that provider's own sign-in, which needs the provider's script on the page. |
| `style` | `black`, `white`, `outline`, `light`, `dark`, `neutral`, `blue` | once, when authored | The provider's color style, from its own list: Apple black, white, outline; Google light, dark, neutral; Facebook blue, white. Unset, the first in the provider's list. A style another provider uses is refused. |
| `size` | `medium`, `small`, `large` | once, when authored | The height: 36, 44 or 56px at the default density. In code, small is never under 36px. Give every sign-in button in a group the same size. |

### States

`rest`, `hover`, `pressed`, `pending`, `focus-visible`, `disabled`

## Usage guidelines

Offer the sign-in providers the product supports as a stack of buttons, each the same size, above or below the email sign-in. Pick each provider's style for the ground: dark buttons on light grounds, light ones on dark grounds. Use one wording for every button in the stack.

**In RTL.** The layout mirrors: the start edge is on the right. The mark does not mirror.

### Do

- Give every sign-in button in a stack the same size and width
- Pick dark styles on light grounds and light styles on dark grounds
- Use the same wording for every provider in a stack

### Don't

- Recolor a sign-in button, or set its label in another typeface where the provider fixes one
- Write your own wording, or show the provider's glyph without its words
- Make one provider's button smaller or quieter than the others beside it

## Accessibility

- **Keyboard:** Tab reaches the button; Enter or Space starts the provider's sign-in.
- **Focus:** The shared focus ring, outside the provider's fill, at keyboard focus. On an inverse band, use the inverse focus ring.
- **Screen readers:** button

  A native button named by its visible wording, such as "Continue with Google", translated by the app; the provider's name stays as the provider writes it. Add no label of your own. The glyph is decorative and hidden from assistive tech, because the wording already names the provider.

### WCAG

- 1.4.3 Contrast (Minimum) (each style's label color on its fill is the provider's, and each clears 4.5:1 at rest and focus-visible; the Facebook styles fall short at hover and pressed, under the wash)
- 1.4.11 Non-text Contrast (the provider picks each style for its ground: dark buttons on light grounds, light ones on dark grounds)
- 2.4.7 Focus Visible (the focus ring outside the provider's fill)
- 2.5.3 Label in Name (the visible wording is the accessible name)
- 2.5.8 Target Size (Minimum) (24×24 — in code every size is at least 36px tall at every density, and at least 140px wide; in the design file, small's minimum is 28px in a mode with its own compact density)
- 4.1.2 Name, Role, Value (a native button)

### Motion

- **Enter:** None of its own.
- **Exit:** None.
- **Reduced motion:** The hover and pressed wash changes on the motion.preset.state preset. A subtle press (scale 0.98), as on Button, and its wash run on the motion.preset.press preset and give tactile feedback; the release runs on motion.preset.state. Under prefers-reduced-motion, resolve the scale to none and keep the wash change, on motion.preset.press.duration-reduced into the press and motion.preset.state.duration-reduced otherwise, so the state stays perceivable.

## Content guidelines

Pick one wording from the provider's list and use it on every button in the stack. Translate the words around the provider's name; never translate the name.

- **Labels:** The provider's own wording only, from its list: Continue with, Sign in with or Sign up with Apple or Google; Continue with or Login with Facebook. Never your own text, and never the provider's name alone.

## Related components

- **Built from:** `provider-logo`, `focus-ring`
- **Often used with:** `button`, `text-field`, `password-field`, `divider`
- **Replaces:**
  - a hand-drawn social sign-in button
  - a provider logo pasted into a Button

## Building it in code

- Keep the button inactive until the provider's script has loaded. Before that, a press does nothing

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `provider` | enum: 'apple' \| 'google' \| 'facebook' | — | yes | Which account the button signs in with. The button calls that provider's own sign-in, which needs the provider's script on the page. |
| `style` | enum: 'black' \| 'white' \| 'outline' \| 'light' \| 'dark' \| 'neutral' \| 'blue' | — | no | The provider's color style, from its own list: Apple black, white, outline; Google light, dark, neutral; Facebook blue, white. Unset, the first in the provider's list. A style another provider uses is refused. |
| `size` | enum: 'small' \| 'medium' \| 'large' | `medium` | no | The height: 36, 44 or 56px at the default density. In code, small is never under 36px. Give every sign-in button in a group the same size. |
| `wording` | string | `continue` | no | The provider's wording, from its own list, translated by the app: Apple continue, sign-in, sign-up; Google continue, sign-in, sign-up; Facebook continue, login. The provider's name is never translated. A wording the provider does not offer is refused. |
| `fullWidth` | boolean | `false` | no | Fill the column instead of hugging the label. The button never drops under 140px wide. |
| `onClick` | (event: MouseEvent) => void | — | no | Called before the provider's sign-in starts, for analytics or to set isPending. The sign-in itself is the provider's. isPending sets aria-disabled, which blocks nothing by itself: cancel the click with event.preventDefault(), and don't start the sign-in again. |
| `isPending` | boolean | `false` | no | While the provider's sign-in is in flight: keeps focus (aria-disabled, not native disabled), sets aria-busy, ignores a second click, and writes the busy message into a role="status" region outside the button that is already on the page and empty. The provider's mark and words stay as drawn. |
| `disabled` | boolean | `false` | no | Native disabled, reserved for a sign-in the view does not offer right now; it leaves the tab order. |

## Specs

Generated from the plan that builds the design-file component: 96 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `container` | frame | every variant |
| `container/mark` | instance | every variant |
| `container/label` | text | every variant |
| `container/focusRing` | instance | state=focus-visible |

Code-only states, with no design-file variant: `pending`, `disabled`.

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by `size`, `provider`.

**size=medium, provider=apple**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.100` / `space.200` / `space.100` / `space.150` | `space.100` | — | — | 140px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/mark` | — | — | `icon.size.xs` | — | — | — |

**size=small, provider=apple**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.050` / `space.200` / `space.050` / `space.150` | `space.100` | — | — | 140px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/mark` | — | — | `icon.size.2xs` | — | — | — |

**size=large, provider=apple**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.100` / `space.300` / `space.100` / `space.200` | `space.150` | — | — | 140px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/mark` | — | — | `icon.size.sm` | — | — | — |

**size=medium, provider=google**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.100` / `space.150` / `space.100` / `space.150` | `space.100` | — | — | 140px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/mark` | — | — | `icon.size.xs` | — | — | — |

**size=small, provider=google**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.050` / `space.150` / `space.050` / `space.150` | `space.100` | — | — | 140px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/mark` | — | — | `icon.size.2xs` | — | — | — |

**size=large, provider=google**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.100` / `space.150` / `space.100` / `space.150` | `space.100` | — | — | 140px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/mark` | — | — | `icon.size.sm` | — | — | — |

**size=medium, provider=facebook**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.100` / `space.200` / `space.100` / `space.150` | `space.100` | — | — | 140px (literal) | min height `size.md.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/mark` | — | — | `icon.size.xs` | — | — | — |

**size=small, provider=facebook**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.050` / `space.200` / `space.050` / `space.150` | `space.100` | — | — | 140px (literal) | min height `size.sm.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/mark` | — | — | `icon.size.2xs` | — | — | — |

**size=large, provider=facebook**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `container` | `space.100` / `space.300` / `space.100` / `space.200` | `space.150` | — | — | 140px (literal) | min height `size.lg.height`; radius `radius.md`; stroke `border-width.hairline` |
| `container/mark` | — | — | `icon.size.sm` | — | — | — |

### Type

Keyed by `size`, `provider`.

| Variants | Part | Text style |
| --- | --- | --- |
| size=medium, provider=apple | `container/label` | `type.label.md.emphasis` |
| size=small, provider=apple | `container/label` | `type.label.md.emphasis` |
| size=large, provider=apple | `container/label` | `type.label.lg.emphasis` |
| size=medium, provider=facebook | `container/label` | `type.label.md.emphasis` |
| size=small, provider=facebook | `container/label` | `type.label.md.emphasis` |
| size=large, provider=facebook | `container/label` | `type.label.lg.emphasis` |

### Color

Keyed by `provider`, `style`, `state`.

**provider=apple, style=black, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=apple, style=black, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=apple, style=black, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=apple, style=black, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=apple, style=white, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=apple, style=white, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=apple, style=white, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=apple, style=white, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=google, style=neutral, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=google, style=neutral, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=google, style=neutral, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=google, style=neutral, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=facebook, style=white, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=facebook, style=white, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=facebook, style=white, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=facebook, style=white, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=facebook, style=blue, state=rest**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=facebook, style=blue, state=hover**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=facebook, style=blue, state=pressed**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

**provider=facebook, style=blue, state=focus-visible**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `container` | — | `color.border.transparent` | — | — |

### Nesting and properties

- `container/mark` nests `provider-logo` at `name=provider/apple`; `provider=apple, style=black` takes `name=provider/apple`, `provider=apple, style=white` takes `name=provider/apple`, `provider=apple, style=outline` takes `name=provider/apple`, `provider=google, style=light` takes `name=provider/google`, `provider=google, style=dark` takes `name=provider/google`, `provider=google, style=neutral` takes `name=provider/google`, `provider=facebook, style=blue` takes `name=provider/facebook`, `provider=facebook, style=white` takes `name=provider/facebook-blue`
- `container/focusRing` nests `focus-ring` at `surface=default`

---

Generated from the `sign-in-button` component definition.
