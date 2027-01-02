# Breadcrumb.Separator

> The mark between two breadcrumb steps: a chevron or a slash, in the primary icon color.

- **ID:** `_breadcrumb-separator`
- **Category:** navigation
- **Status:** draft
- **Also known as:** breadcrumb-divider, crumb-separator

## Overview

The mark between two steps of a Breadcrumbs trail, after every step but the current page. A chevron that points toward the current page, or a slash. Breadcrumbs chooses one for the whole trail. It is 16px at both breadcrumb sizes, in the primary icon color, and decorative: it is never read aloud or focused. It is left out of the published library, so it cannot be placed from the library.

- **Purpose:** Mark the break between two steps of a Breadcrumbs trail with a chevron or a slash.
- **Use when:** Only inside a Breadcrumb.Item. Use the Breadcrumb.Item, which shows the separator in the look its Breadcrumbs sets.
- **Avoid when:** Always on its own. Use Breadcrumbs; for a plain icon, use an Icon.

## Anatomy

Shown on the default variant: type `chevron`.

1. **Frame** — The mark's box, one 16px icon square. Exactly one glyph shows in it.
2. **Chevron glyph** — A chevron pointing toward the current page.
3. **Slash glyph** — A forward slash.

## Styles

| Axis | Values | Changes | Description |
| --- | --- | --- | --- |
| `type` | `chevron`, `slash` | once, when authored | chevron: a chevron pointing toward the current page. slash: a forward slash. Set by the Breadcrumbs it sits in, for every step at once. |

## Usage guidelines

Part of a Breadcrumb.Item. Choose chevron or slash once, on Breadcrumbs; every step shows the same mark.

**In RTL.** The chevron glyph flips to point the other way. The slash glyph does not mirror.

### Do

- Choose the look once, on Breadcrumbs

### Don't

- Place a separator on its own, or type one as text between links
- Mix chevrons and slashes in one trail

## Accessibility

- **Focus:** None. The mark takes no focus.
- **Screen readers:** none: decorative, drawn by CSS and never in the accessibility tree

  None. The mark is CSS generated content with empty alternative text (content: "/" / ""), so it is never announced.

### WCAG

- 1.3.1 Info and Relationships (the trail's order is the list's, not the separator's)

### Motion

- **Enter:** None.
- **Exit:** None.
- **Reduced motion:** No motion to reduce.

## Content guidelines

The separator holds no copy.

- **Labels:** The mark carries no text.

## Related components

- **Often used with:** `breadcrumb-item`, `breadcrumbs`
- **Replaces:**
  - a "/" or ">" typed as text between breadcrumb links

## Building it in code

### Props

| Name | Type | Default | Required | Description |
| --- | --- | --- | --- | --- |
| `type` | enum: 'chevron' \| 'slash' | `chevron` | no | chevron: a chevron pointing toward the current page. slash: a forward slash. Set by the Breadcrumbs it sits in, for every step at once. |

## Specs

Generated from the plan that builds the design-file component: 2 variants. Values are token names; a px value appears only where the build writes a number.

The token names and px values here are the ones the default brand settings give. A brand's own settings can give others, such as a different minimum width, and a brand may not emit every name on this page. For one brand's names and values, read its `<brand>.component-contracts.json`, or call `get_component` with that brand's input.

### Anatomy

| Part | Kind | In |
| --- | --- | --- |
| `frame` | frame | every variant |
| `frame/chevronGlyph` | instance | type=chevron |
| `frame/slashGlyph` | instance | type=slash |

### Spacing and size

Padding reads top / right / bottom / left when its sides differ.

Keyed by nothing: one row covers every variant.

**every variant**

| Part | Padding | Gap | Height | Width | Min width | Other |
| --- | --- | --- | --- | --- | --- | --- |
| `frame` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `frame/chevronGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |
| `frame/slashGlyph` | — | — | `icon.size.2xs` | `icon.size.2xs` | — | — |

### Color

Keyed by `type`.

**type=chevron**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `frame/chevronGlyph` | — | — | — | `color.icon.primary` |

**type=slash**

| Part | Fill | Stroke | Ink | Icon |
| --- | --- | --- | --- | --- |
| `frame/slashGlyph` | — | — | — | `color.icon.primary` |

### Nesting and properties

- `frame/chevronGlyph` nests `icon/chevron-right`
- `frame/slashGlyph` nests `icon/slash`

---

Generated from the `_breadcrumb-separator` component definition.
