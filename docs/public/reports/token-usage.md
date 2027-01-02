# Token usage

Where each token is bound: by which component, on which part, and at which variants and states. 317 of 972 emitted tokens are bound by at least one component.

Two sources feed each entry. **Keys** are the binding keys in the component definition. **Parts** are where the design-file projection draws the token; "where" lists the axis values a part is bound at, leaves out any axis bound at every value, and counts the variants. A key marked "not drawn" names the token but no member draws it; another key on the row does.

Generated from the component definitions and the emission by `packages/engine/emit-analysis-reports.ts`; `regen.ts --check` fails when this page is stale. The same data for agents: [token-usage.json](token-usage.json). All reports: [index](index.md).

## Contents

- [By token](#by-token)
- [By component](#by-component)
- [Tokens no component binds](#tokens-no-component-binds)

## By token

### `border-width.hairline`

Type: dimension. Bound by 32 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `border-width` | surface | every variant (50 of 50) |
| banner | `border-width`, `edge.contained.edge-side` | container | every variant (10 of 10) |
| button | `border-width` | container | every variant (576 of 576) |
| button-destructive | `border-width` | container | every variant (576 of 576) |
| button-neutral | `border-width` | container | every variant (576 of 576) |
| card-number-field | `border-width.disabled`, `border-width.empty` (not drawn), `border-width.filled`, `border-width.hover`, `border-width.pending` (not drawn), `border-width.read-only`, `border-width.rest`, `caret-width` | caret | state: focus-visible (12 of 84) |
|  |  | caretEnd | state: focus-visible-filled (12 of 84) |
|  |  | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| choice-tile | `unchecked.border-width` | container | selection: unchecked (60 of 120) |
| code-input-cell | `border-width.disabled`, `border-width.filled`, `border-width.hover`, `border-width.rest`, `caret-width` | caret | state: focus-visible (8 of 48) |
|  |  | container | state: disabled, filled, hover, rest (32 of 48) |
| counter | `ghost.inline.border-width.disabled`, `ghost.inline.border-width.focus-visible`, `ghost.inline.border-width.rest`, `outline.block.border-width.disabled`, `outline.block.border-width.rest`, `outline.inline.border-width.disabled`, `outline.inline.border-width.rest` | control | every variant (30 of 36) |
| divider | `horizontal.false.height`, `horizontal.line.height`, `horizontal.line.width` (not drawn), `rule.stroke`, `vertical.false.width`, `vertical.line.height` (not drawn), `vertical.line.width` | container | labeled: false (10 of 14) |
|  |  | leadingRule | inset: none · labeled: true (4 of 14) |
|  |  | rule | labeled: false (10 of 14) |
|  |  | trailingRule | inset: none · labeled: true (4 of 14) |
| flush-icon-button | `border-width` | container | every variant (120 of 120) |
| icon-button | `border-width` | container | every variant (216 of 216) |
| icon-button-destructive | `border-width` | container | every variant (216 of 216) |
| icon-button-neutral | `border-width` | container | every variant (216 of 216) |
| menu | `border-width` | panel | every variant (1 of 1) |
| number-input | `border-width.disabled`, `border-width.empty` (not drawn), `border-width.filled`, `border-width.hover`, `border-width.pending` (not drawn), `border-width.read-only`, `border-width.rest`, `caret-width` | caret | state: focus-visible (12 of 84) |
|  |  | caretEnd | state: focus-visible-filled (12 of 84) |
|  |  | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| pagination-item | `border-width` | container | every variant (87 of 87) |
| password-field | `border-width.disabled`, `border-width.empty` (not drawn), `border-width.filled`, `border-width.hover`, `border-width.pending` (not drawn), `border-width.read-only`, `border-width.rest`, `caret-width` | caret | state: focus-visible (12 of 84) |
|  |  | caretEnd | state: focus-visible-filled (12 of 84) |
|  |  | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| popover | `border-width` | panel | every variant (1 of 1) |
| provider-logo | `tile.border-width` | glyph | name: payment/affirm, payment/amazon-pay, payment/apple-pay, payment/diners-club, payment/discover, payment/google-pay, payment/klarna, payment/maestro, payment/mastercard, payment/paypal, payment/visa (11 of 90) |
| search-field | `border-width.disabled`, `border-width.empty` (not drawn), `border-width.filled`, `border-width.hover`, `border-width.pending` (not drawn), `border-width.read-only`, `border-width.rest`, `caret-width` | caret | state: focus-visible (12 of 84) |
|  |  | caretEnd | state: focus-visible-filled (12 of 84) |
|  |  | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| select | `border-width.disabled`, `border-width.empty` (not drawn), `border-width.filled`, `border-width.hover`, `border-width.pending` (not drawn), `border-width.read-only`, `border-width.rest` | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| sign-in-button | `border-width` | container | every variant (96 of 96) |
| step-item | `connector-thickness`, `marker-stroke` | connectorH | orientation: horizontal (8 of 16) |
|  |  | connectorV | orientation: vertical (8 of 16) |
|  |  | marker | every variant (16 of 16) |
| switch-control | `border-width` | track | every variant (40 of 40) |
| tabs | `baseline-height` | baseline | every variant (6 of 6) |
| tag | `unselected.border-width` | container | selection: unselected (30 of 45) |
| text-field | `border-width.disabled`, `border-width.empty` (not drawn), `border-width.filled`, `border-width.hover`, `border-width.pending` (not drawn), `border-width.read-only`, `border-width.rest`, `caret-width` | caret | state: focus-visible (12 of 84) |
|  |  | caretEnd | state: focus-visible-filled (12 of 84) |
|  |  | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| textarea | `border-width.disabled`, `border-width.empty` (not drawn), `border-width.filled`, `border-width.hover`, `border-width.pending` (not drawn), `border-width.read-only`, `border-width.rest`, `caret-width`, `grip-inset` | caret | state: focus-visible (48 of 336) |
|  |  | control | state: disabled, filled, hover, read-only, rest (240 of 336) |
|  |  | gripGlyph | every variant (336 of 336) |
| toggle-button | `unselected.border-width` | container | selection: unselected (60 of 120) |
| toggle-icon-button | `unselected.border-width` | container | selection: unselected (30 of 60) |
| wallet-button | `border-width` | container | every variant (68 of 68) |

### `border-width.heavy`

Type: dimension. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `halo-width` | hoverHalo | every variant (15 of 15) |
| progress | `stop-size`, `track-height` | dotGlyph | shape: linear · size: medium · type: determinate (3 of 12) |
|  |  | track | shape: linear · size: medium (4 of 12) |
| slider | `size.medium.thickness` | bar | size: medium (40 of 120) |
|  |  | spaceEnd | size: medium (40 of 120) |
|  |  | spaceStart | size: medium · type: range (20 of 120) |
|  |  | track | size: medium (40 of 120) |

### `border-width.none`

Type: dimension. Bound by 6 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| banner | `edge.full-bleed.edge-side` | container | edge: full-bleed (5 of 10) |
| counter | `ghost.block.border-width.disabled`, `ghost.block.border-width.focus-visible`, `ghost.block.border-width.rest` | control | appearance: ghost (18 of 36) |
| nav-item | `edge-none`, `edge-start.horizontal.selected`, `edge-start.horizontal.unselected`, `edge-start.vertical.unselected` | container | every variant (48 of 48) |
| step-item | `connector-side` | connectorH | orientation: horizontal (8 of 16) |
|  |  | connectorV | orientation: vertical (8 of 16) |
| tab-item | `indicator-none` | indicator | every variant (30 of 30) |
| tabs | `baseline-none` | baseline | every variant (6 of 6) |

### `border-width.thick`

Type: dimension. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-control | `border-width` | control | every variant (90 of 90) |
| choice-tile | `checked.border-width` | container | selection: checked (60 of 120) |
| nav-item | `bar-height`, `edge-start.vertical.selected` | bar | orientation: horizontal · selection: selected (12 of 48) |
|  |  | container | orientation: vertical · selection: selected (12 of 48) |
| pagination-item | `underline-height` | balance | labeled: false · selection: selected · state: focus-visible, rest · style: underline · type: page (6 of 87) |
|  |  | underline | labeled: false · selection: selected · state: focus-visible, rest · style: underline · type: page (6 of 87) |
| radio-control | `border-width` | control | every variant (60 of 60) |
| slider | `size.small.thickness` | bar | size: small (40 of 120) |
|  |  | spaceEnd | size: small (40 of 120) |
|  |  | spaceStart | size: small · type: range (20 of 120) |
|  |  | track | size: small (40 of 120) |
| tab-item | `indicator-height` | container | every variant (30 of 30) |
|  |  | indicator | every variant (30 of 30) |
| tag | `selected.border-width` | container | selection: selected · type: select (15 of 45) |
| toggle-button | `selected.border-width` | container | selection: selected (60 of 120) |
| toggle-icon-button | `selected.border-width` | container | selection: selected (30 of 60) |

### `border-width.x-heavy`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| slider | `size.large.thickness` | bar | size: large (40 of 120) |
|  |  | spaceEnd | size: large (40 of 120) |
|  |  | spaceStart | size: large · type: range (20 of 120) |
|  |  | track | size: large (40 of 120) |

### `color.background.primary`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `overlay` | presenceRing | every variant (30 of 30) |
| badge | `danger.status.contained.surface.fill`, `info.status.contained.surface.fill`, `neutral.status.contained.surface.fill`, `success.status.contained.surface.fill`, `warning.status.contained.surface.fill` | surface | emphasis: surface · style: contained · type: status (10 of 50) |

### `color.background.secondary`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| image | `fill` | frame | status: empty, error, loaded (21 of 28) |

### `color.border.danger`

Type: color. Bound by 14 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `danger.status.contained.subtle.border` | surface | emphasis: subtle · style: contained · tone: danger · type: status (2 of 50) |
| banner | `danger.border` | container | tone: danger (2 of 10) |
| card-number-field | `error.border.empty` (not drawn), `error.border.filled`, `error.border.focus-visible`, `error.border.focus-visible-filled`, `error.border.hover`, `error.border.read-only`, `error.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: error (18 of 84) |
| checkbox-control | `error.checked.border.focus-visible`, `error.checked.border.hover`, `error.checked.border.pressed`, `error.checked.border.rest`, `error.indeterminate.border.focus-visible`, `error.indeterminate.border.hover`, `error.indeterminate.border.pressed`, `error.indeterminate.border.rest`, `error.unchecked.border.focus-visible`, `error.unchecked.border.hover`, `error.unchecked.border.pressed`, `error.unchecked.border.rest` | control | state: focus-visible, hover, pressed, rest · status: error (36 of 90) |
| choice-tile | `error.checked.border.focus-visible`, `error.checked.border.hover`, `error.checked.border.pressed`, `error.checked.border.rest`, `error.unchecked.border.focus-visible`, `error.unchecked.border.hover`, `error.unchecked.border.pressed`, `error.unchecked.border.rest` | container | state: focus-visible, hover, pressed, rest · status: error (48 of 120) |
| code-input-cell | `error.border.filled`, `error.border.focus-visible`, `error.border.focus-visible-filled`, `error.border.hover`, `error.border.rest` | container | state: filled, focus-visible, focus-visible-filled, hover, rest · status: error (20 of 48) |
| number-input | `error.border.empty` (not drawn), `error.border.filled`, `error.border.focus-visible`, `error.border.focus-visible-filled`, `error.border.hover`, `error.border.read-only`, `error.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: error (18 of 84) |
| password-field | `error.border.empty` (not drawn), `error.border.filled`, `error.border.focus-visible`, `error.border.focus-visible-filled`, `error.border.hover`, `error.border.read-only`, `error.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: error (18 of 84) |
| radio-control | `error.checked.border.focus-visible`, `error.checked.border.hover`, `error.checked.border.pressed`, `error.checked.border.rest`, `error.unchecked.border.focus-visible`, `error.unchecked.border.hover`, `error.unchecked.border.pressed`, `error.unchecked.border.rest` | control | state: focus-visible, hover, pressed, rest · status: error (24 of 60) |
| search-field | `error.border.empty` (not drawn), `error.border.filled`, `error.border.focus-visible`, `error.border.focus-visible-filled`, `error.border.hover`, `error.border.read-only`, `error.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: error (18 of 84) |
| select | `error.border.empty` (not drawn), `error.border.filled`, `error.border.focus-visible`, `error.border.focus-visible-filled`, `error.border.hover`, `error.border.read-only`, `error.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: error (18 of 84) |
| switch-control | `error.off.border.focus-visible`, `error.off.border.hover`, `error.off.border.pressed`, `error.off.border.rest`, `error.on.border.focus-visible`, `error.on.border.hover`, `error.on.border.pressed`, `error.on.border.rest` | track | state: focus-visible, hover, pressed, rest · status: error (16 of 40) |
| text-field | `error.border.empty` (not drawn), `error.border.filled`, `error.border.focus-visible`, `error.border.focus-visible-filled`, `error.border.hover`, `error.border.read-only`, `error.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: error (18 of 84) |
| textarea | `error.border.empty` (not drawn), `error.border.filled`, `error.border.focus-visible`, `error.border.focus-visible-filled`, `error.border.hover`, `error.border.read-only`, `error.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: error (72 of 336) |

### `color.border.focus`

Type: color. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-number-field | `border.focus-visible`, `border.focus-visible-filled` | control | state: focus-visible, focus-visible-filled · status: default (6 of 84) |
| code-input-cell | `border.focus-visible`, `border.focus-visible-filled` | container | state: focus-visible, focus-visible-filled · status: default (8 of 48) |
| counter | `outline.border.focus-visible` | control | appearance: outline · state: focus-visible · surface: default (3 of 36) |
| focus-ring | `border` | ring | surface: default (1 of 2) |
| number-input | `border.focus-visible`, `border.focus-visible-filled` | control | state: focus-visible, focus-visible-filled · status: default (6 of 84) |
| password-field | `border.focus-visible`, `border.focus-visible-filled` | control | state: focus-visible, focus-visible-filled · status: default (6 of 84) |
| search-field | `border.focus-visible`, `border.focus-visible-filled` | control | state: focus-visible, focus-visible-filled · status: default (6 of 84) |
| select | `border.focus-visible`, `border.focus-visible-filled` | control | state: focus-visible, focus-visible-filled · status: default (6 of 84) |
| text-field | `border.focus-visible`, `border.focus-visible-filled` | control | state: focus-visible, focus-visible-filled · status: default (6 of 84) |
| textarea | `border.focus-visible`, `border.focus-visible-filled` | control | state: focus-visible, focus-visible-filled · status: default (24 of 336) |

### `color.border.info`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `info.status.contained.subtle.border` | surface | emphasis: subtle · style: contained · tone: info · type: status (2 of 50) |
| banner | `info.border` | container | tone: info (2 of 10) |

### `color.border.primary`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| divider | `subtle.border` | leadingRule | emphasis: subtle · inset: none · labeled: true (2 of 14) |
|  |  | rule | emphasis: subtle · labeled: false (5 of 14) |
|  |  | trailingRule | emphasis: subtle · inset: none · labeled: true (2 of 14) |
| provider-logo | `tile.border` | glyph | name: payment/affirm, payment/amazon-pay, payment/apple-pay, payment/diners-club, payment/discover, payment/google-pay, payment/klarna, payment/maestro, payment/mastercard, payment/paypal, payment/visa (11 of 90) |
| tabs | `border` | baseline | every variant (6 of 6) |

### `color.border.secondary`

Type: color. Bound by 6 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| divider | `bold.border` | leadingRule | emphasis: bold · inset: none · labeled: true (2 of 14) |
|  |  | rule | emphasis: bold · labeled: false (5 of 14) |
|  |  | trailingRule | emphasis: bold · inset: none · labeled: true (2 of 14) |
| flush-icon-button | `neutral.round.border`, `primary.round.border` | container | shape: round · state: focus-visible, hover, pressed, rest · surface: default (24 of 120) |
| menu | `border` | panel | every variant (1 of 1) |
| pagination-item | `selected.border.page.border.focus-visible`, `selected.border.page.border.rest` | container | labeled: false · selection: selected · state: focus-visible, rest · style: border · type: page (6 of 87) |
| popover | `border` | panel | every variant (1 of 1) |
| tab-item | `unselected.border.hover`, `unselected.border.pressed` | indicator | selection: unselected · state: hover, pressed (6 of 30) |

### `color.border.success`

Type: color. Bound by 9 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `success.status.contained.subtle.border` | surface | emphasis: subtle · style: contained · tone: success · type: status (2 of 50) |
| banner | `success.border` | container | tone: success (2 of 10) |
| card-number-field | `success.border.empty` (not drawn), `success.border.filled`, `success.border.focus-visible`, `success.border.focus-visible-filled`, `success.border.hover`, `success.border.read-only`, `success.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: success (18 of 84) |
| number-input | `success.border.empty` (not drawn), `success.border.filled`, `success.border.focus-visible`, `success.border.focus-visible-filled`, `success.border.hover`, `success.border.read-only`, `success.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: success (18 of 84) |
| password-field | `success.border.empty` (not drawn), `success.border.filled`, `success.border.focus-visible`, `success.border.focus-visible-filled`, `success.border.hover`, `success.border.read-only`, `success.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: success (18 of 84) |
| search-field | `success.border.empty` (not drawn), `success.border.filled`, `success.border.focus-visible`, `success.border.focus-visible-filled`, `success.border.hover`, `success.border.read-only`, `success.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: success (18 of 84) |
| select | `success.border.empty` (not drawn), `success.border.filled`, `success.border.focus-visible`, `success.border.focus-visible-filled`, `success.border.hover`, `success.border.read-only`, `success.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: success (18 of 84) |
| text-field | `success.border.empty` (not drawn), `success.border.filled`, `success.border.focus-visible`, `success.border.focus-visible-filled`, `success.border.hover`, `success.border.read-only`, `success.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: success (18 of 84) |
| textarea | `success.border.empty` (not drawn), `success.border.filled`, `success.border.focus-visible`, `success.border.focus-visible-filled`, `success.border.hover`, `success.border.read-only`, `success.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: success (72 of 336) |

### `color.border.tertiary`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `neutral.status.contained.subtle.border` | surface | emphasis: subtle · style: contained · tone: neutral · type: status (2 of 50) |
| banner | `neutral.border` | container | tone: neutral (2 of 10) |
| divider | `separator.rule.border` | (not drawn) | — |
| step-item | `line`, `upcoming.border` | connectorH | orientation: horizontal (8 of 16) |
|  |  | connectorV | orientation: vertical (8 of 16) |
|  |  | marker | status: upcoming (4 of 16) |

### `color.border.transparent`

Type: color. Bound by 18 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | (projection only) | hoverHalo | state: disabled, focus-visible, pressed, rest (12 of 15) |
| button | (projection only) | container | appearance: filled, text (432 of 576) |
| button-destructive | (projection only) | container | appearance: filled, text (432 of 576) |
| button-neutral | (projection only) | container | appearance: filled, text (432 of 576) |
| checkbox-control | (projection only) | control | selection: checked, indeterminate (36 of 90) |
| counter | (projection only) | control | appearance: ghost (18 of 36) |
| flush-icon-button | (projection only) | container | shape: flush (60 of 120) |
| icon-button | (projection only) | container | appearance: filled, ghost (144 of 216) |
| icon-button-destructive | (projection only) | container | appearance: filled, ghost (144 of 216) |
| icon-button-neutral | (projection only) | container | appearance: filled, ghost (144 of 216) |
| nav-item | (projection only) | container | every variant (36 of 48) |
| pagination-item | (projection only) | container | every variant (81 of 87) |
| sign-in-button | (projection only) | container | style: black, blue, neutral, white (60 of 96) |
| step-item | (projection only) | marker | status: complete, current, error (12 of 16) |
| switch-control | (projection only) | track | selection: on (12 of 40) |
| toggle-button | (projection only) | container | appearance: text · selection: unselected (30 of 120) |
| toggle-icon-button | (projection only) | container | appearance: ghost · selection: unselected (15 of 60) |
| wallet-button | (projection only) | container | style: any, black, blue, gold, purple, silver, white (50 of 68) |

### `color.border.warning`

Type: color. Bound by 9 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `warning.status.contained.subtle.border` | surface | emphasis: subtle · style: contained · tone: warning · type: status (2 of 50) |
| banner | `warning.border` | container | tone: warning (2 of 10) |
| card-number-field | `warning.border.empty` (not drawn), `warning.border.filled`, `warning.border.focus-visible`, `warning.border.focus-visible-filled`, `warning.border.hover`, `warning.border.read-only`, `warning.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: warning (18 of 84) |
| number-input | `warning.border.empty` (not drawn), `warning.border.filled`, `warning.border.focus-visible`, `warning.border.focus-visible-filled`, `warning.border.hover`, `warning.border.read-only`, `warning.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: warning (18 of 84) |
| password-field | `warning.border.empty` (not drawn), `warning.border.filled`, `warning.border.focus-visible`, `warning.border.focus-visible-filled`, `warning.border.hover`, `warning.border.read-only`, `warning.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: warning (18 of 84) |
| search-field | `warning.border.empty` (not drawn), `warning.border.filled`, `warning.border.focus-visible`, `warning.border.focus-visible-filled`, `warning.border.hover`, `warning.border.read-only`, `warning.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: warning (18 of 84) |
| select | `warning.border.empty` (not drawn), `warning.border.filled`, `warning.border.focus-visible`, `warning.border.focus-visible-filled`, `warning.border.hover`, `warning.border.read-only`, `warning.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: warning (18 of 84) |
| text-field | `warning.border.empty` (not drawn), `warning.border.filled`, `warning.border.focus-visible`, `warning.border.focus-visible-filled`, `warning.border.hover`, `warning.border.read-only`, `warning.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: warning (18 of 84) |
| textarea | `warning.border.empty` (not drawn), `warning.border.filled`, `warning.border.focus-visible`, `warning.border.focus-visible-filled`, `warning.border.hover`, `warning.border.read-only`, `warning.border.rest` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest · status: warning (72 of 336) |

### `color.disabled.border`

Type: color. Bound by 24 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `disabled.border` | container | appearance: outline · inset: default · state: disabled · surface: default (12 of 576) |
| button-destructive | `disabled.border` | container | appearance: outline · inset: default · state: disabled · surface: default (12 of 576) |
| button-neutral | `disabled.border` | container | appearance: outline · inset: default · state: disabled · surface: default (12 of 576) |
| card-number-field | `disabled.border` | control | state: disabled (12 of 84) |
| checkbox-control | `disabled.border` | control | selection: unchecked · state: disabled (6 of 90) |
| choice-tile | `disabled.border` | container | state: disabled (24 of 120) |
| code-input-cell | `disabled.border` | container | state: disabled (8 of 48) |
| counter | `disabled.border` | control | appearance: outline · state: disabled · surface: default (3 of 36) |
| flush-icon-button | `disabled.border` | container | shape: round · state: disabled · surface: default (6 of 120) |
| icon-button | `disabled.border` | container | appearance: outline · state: disabled · surface: default (6 of 216) |
| icon-button-destructive | `disabled.border` | container | appearance: outline · state: disabled · surface: default (6 of 216) |
| icon-button-neutral | `disabled.border` | container | appearance: outline · state: disabled · surface: default (6 of 216) |
| number-input | `disabled.border` | control | state: disabled (12 of 84) |
| password-field | `disabled.border` | control | state: disabled (12 of 84) |
| radio-control | `disabled.border` | control | state: disabled (12 of 60) |
| search-field | `disabled.border` | control | state: disabled (12 of 84) |
| select | `disabled.border` | control | state: disabled (12 of 84) |
| switch-control | `disabled.border` | track | selection: off · state: disabled (4 of 40) |
| tab-item | `disabled.border` | indicator | selection: selected · state: disabled (3 of 30) |
| tag | `disabled.border` | container | state: disabled (9 of 45) |
| text-field | `disabled.border` | control | state: disabled (12 of 84) |
| textarea | `disabled.border` | control | state: disabled (48 of 336) |
| toggle-button | `disabled.border` | container | state: disabled (18 of 120) |
| toggle-icon-button | `disabled.border` | container | state: disabled (9 of 60) |

### `color.disabled.fill`

Type: color. Bound by 19 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `disabled.fill` | container | appearance: filled · inset: default · state: disabled · surface: default (12 of 576) |
| button-destructive | `disabled.fill` | container | appearance: filled · inset: default · state: disabled · surface: default (12 of 576) |
| button-neutral | `disabled.fill` | container | appearance: filled · inset: default · state: disabled · surface: default (12 of 576) |
| card-number-field | `disabled.fill` | control | state: disabled (12 of 84) |
| checkbox-control | `disabled.fill`, `unchecked.fill.disabled` | control | state: disabled (18 of 90) |
| code-input-cell | `disabled.fill` | container | state: disabled (8 of 48) |
| counter | `disabled.fill` | control | appearance: outline · state: disabled · surface: default (3 of 36) |
| icon-button | `disabled.fill` | container | appearance: filled · state: disabled · surface: default (6 of 216) |
| icon-button-destructive | `disabled.fill` | container | appearance: filled · state: disabled · surface: default (6 of 216) |
| icon-button-neutral | `disabled.fill` | container | appearance: filled · state: disabled · surface: default (6 of 216) |
| number-input | `disabled.fill` | control | state: disabled (12 of 84) |
| password-field | `disabled.fill` | control | state: disabled (12 of 84) |
| radio-control | `checked.fill.disabled`, `unchecked.fill.disabled` | control | state: disabled (12 of 60) |
| search-field | `disabled.fill` | control | state: disabled (12 of 84) |
| select | `disabled.fill` | control | state: disabled (12 of 84) |
| slider | `disabled.fill` | track | state: disabled (24 of 120) |
| switch-control | `disabled.fill` | track | state: disabled (8 of 40) |
| text-field | `disabled.fill` | control | state: disabled (12 of 84) |
| textarea | `disabled.fill` | control | state: disabled (48 of 336) |

### `color.disabled.icon`

Type: color. Bound by 15 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `disabled.icon` | leadingVisual | appearance: outline, text · leading: true · state: disabled · surface: default (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: disabled · surface: default · trailing: true (18 of 576) |
| button-destructive | `disabled.icon` | leadingVisual | appearance: outline, text · leading: true · state: disabled · surface: default (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: disabled · surface: default · trailing: true (18 of 576) |
| button-neutral | `disabled.icon` | leadingVisual | appearance: outline, text · leading: true · state: disabled · surface: default (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: disabled · surface: default · trailing: true (18 of 576) |
| choice-tile | `disabled.icon` | visual | state: disabled (24 of 120) |
| flush-icon-button | `disabled.icon` | icon | state: disabled · surface: default (12 of 120) |
| icon-button | `disabled.icon` | icon | appearance: ghost, outline · state: disabled · surface: default (12 of 216) |
| icon-button-destructive | `disabled.icon` | icon | appearance: ghost, outline · state: disabled · surface: default (12 of 216) |
| icon-button-neutral | `disabled.icon` | icon | appearance: ghost, outline · state: disabled · surface: default (12 of 216) |
| menu-item | `disabled.icon` | checkGlyph | state: disabled (3 of 15) |
|  |  | chevronGlyph | intent: default · state: disabled · type: submenu (1 of 15) |
|  |  | leadingVisual | state: disabled (3 of 15) |
| pagination-item | `disabled.icon` | nextGlyph | selection: unselected · state: disabled · style: border · type: next (6 of 87) |
|  |  | previousGlyph | selection: unselected · state: disabled · style: border · type: previous (6 of 87) |
| segmented-control-segment | `disabled.icon` | leadingVisual | selection: unselected · state: disabled (3 of 30) |
| tab-item | `disabled.icon` | leadingVisual | state: disabled (6 of 30) |
| tag | `disabled.icon` | checkGlyph | selection: selected · state: disabled · type: select (3 of 45) |
|  |  | closeGlyph | selection: unselected · state: disabled · type: dismissible (3 of 45) |
|  |  | leadingVisual | state: disabled (9 of 45) |
| toggle-button | `disabled.icon` | leadingVisual | leading: true · state: disabled (12 of 120) |
| toggle-icon-button | `disabled.icon` | icon | state: disabled (12 of 60) |

### `color.disabled.on-fill`

Type: color. Bound by 20 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `disabled.indicator` | disc | state: disabled (3 of 15) |
| button | `disabled.icon.on-fill`, `disabled.label.on-fill` | label | appearance: filled · inset: default · state: disabled · surface: default (12 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: disabled · surface: default (6 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: disabled · surface: default · trailing: true (6 of 576) |
| button-destructive | `disabled.icon.on-fill`, `disabled.label.on-fill` | label | appearance: filled · inset: default · state: disabled · surface: default (12 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: disabled · surface: default (6 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: disabled · surface: default · trailing: true (6 of 576) |
| button-neutral | `disabled.icon.on-fill`, `disabled.label.on-fill` | label | appearance: filled · inset: default · state: disabled · surface: default (12 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: disabled · surface: default (6 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: disabled · surface: default · trailing: true (6 of 576) |
| card-number-field | `disabled.icon.on-fill`, `disabled.label.on-fill` | leadingVisual | state: disabled (12 of 84) |
|  |  | placeholder | state: disabled (12 of 84) |
| checkbox-control | `disabled.icon.on-fill` | glyph | selection: checked, indeterminate · state: disabled (12 of 90) |
| counter | `disabled.icon.on-fill`, `disabled.label.on-fill` | decrement | appearance: outline · state: disabled · surface: default (3 of 36) |
|  |  | increment | appearance: outline · state: disabled · surface: default (3 of 36) |
|  |  | value | appearance: outline · state: disabled · surface: default (3 of 36) |
| icon-button | `disabled.icon.on-fill` | icon | appearance: filled · state: disabled · surface: default (6 of 216) |
| icon-button-destructive | `disabled.icon.on-fill` | icon | appearance: filled · state: disabled · surface: default (6 of 216) |
| icon-button-neutral | `disabled.icon.on-fill` | icon | appearance: filled · state: disabled · surface: default (6 of 216) |
| number-input | `disabled.icon.on-fill`, `disabled.indicator.on-fill`, `disabled.label.on-fill` | decrement | state: disabled (12 of 84) |
|  |  | increment | state: disabled (12 of 84) |
|  |  | leadingVisual | state: disabled (12 of 84) |
|  |  | placeholder | state: disabled (12 of 84) |
|  |  | prefix | state: disabled (12 of 84) |
|  |  | suffix | state: disabled (12 of 84) |
| password-field | `disabled.icon.on-fill`, `disabled.label.on-fill` | leadingVisual | state: disabled (12 of 84) |
|  |  | placeholder | state: disabled (12 of 84) |
| radio-control | `disabled.indicator.on-fill` | dot | selection: checked · state: disabled (6 of 60) |
| search-field | `disabled.icon.on-fill`, `disabled.label.on-fill` | leadingVisual | state: disabled (12 of 84) |
|  |  | placeholder | state: disabled (12 of 84) |
|  |  | trailingVisual | state: disabled (12 of 84) |
| segmented-control-segment | `disabled.icon.on-fill`, `disabled.label.on-fill` | label | selection: selected · state: disabled (3 of 30) |
|  |  | labelReserve | selection: selected · state: disabled (3 of 30) |
|  |  | leadingVisual | selection: selected · state: disabled (3 of 30) |
| select | `disabled.icon.on-fill`, `disabled.label.on-fill` | chevronGlyph | state: disabled (12 of 84) |
|  |  | leadingVisual | state: disabled (12 of 84) |
|  |  | placeholder | state: disabled (12 of 84) |
| slider | `disabled.indicator` | bar | state: disabled (24 of 120) |
| switch-control | `disabled.indicator.on-fill` | thumb | state: disabled (8 of 40) |
| text-field | `disabled.icon.on-fill`, `disabled.label.on-fill` | leadingVisual | state: disabled (12 of 84) |
|  |  | placeholder | state: disabled (12 of 84) |
|  |  | trailingVisual | state: disabled (12 of 84) |
| textarea | `disabled.icon.on-fill`, `disabled.label.on-fill` | gripGlyph | state: disabled (48 of 336) |
|  |  | placeholder | state: disabled (48 of 336) |

### `color.disabled.text`

Type: color. Bound by 17 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `disabled.label` | label | appearance: outline, text · state: disabled · surface: default (36 of 576) |
| button-destructive | `disabled.label` | label | appearance: outline, text · state: disabled · surface: default (36 of 576) |
| button-neutral | `disabled.label` | label | appearance: outline, text · state: disabled · surface: default (36 of 576) |
| checkbox-row | `disabled.indicator`, `disabled.label` | (not drawn) | — |
| choice-tile | `disabled.indicator`, `disabled.label` | description | state: disabled (24 of 120) |
|  |  | label | state: disabled (24 of 120) |
| counter | `disabled.label` | value | appearance: ghost · state: disabled · surface: default (3 of 36) |
| field-label | `disabled.indicator`, `disabled.label` | indicator | state: disabled (12 of 24) |
|  |  | label | state: disabled (12 of 24) |
| menu-item | `disabled.indicator`, `disabled.label` | description | state: disabled (3 of 15) |
|  |  | label | state: disabled (3 of 15) |
|  |  | shortcut | state: disabled (3 of 15) |
| pagination-item | `disabled.label` | nextText | labeled: true · selection: unselected · state: disabled · style: border · type: next (3 of 87) |
|  |  | previousText | labeled: true · selection: unselected · state: disabled · style: border · type: previous (3 of 87) |
| radio-row | `disabled.indicator`, `disabled.label` | (not drawn) | — |
| segmented-control-segment | `disabled.label` | label | selection: unselected · state: disabled (3 of 30) |
|  |  | labelReserve | selection: unselected · state: disabled (3 of 30) |
| slider | `disabled.body`, `disabled.label` | maxLabel | state: disabled (24 of 120) |
|  |  | milestone | state: disabled (24 of 120) |
|  |  | minLabel | state: disabled (24 of 120) |
|  |  | valueRange | header: both, value · state: disabled · type: range (6 of 120) |
|  |  | valueSingle | header: both, value · state: disabled · type: single (6 of 120) |
| switch-row | `disabled.indicator`, `disabled.label` | (not drawn) | — |
| tab-item | `disabled.label` | label | state: disabled (6 of 30) |
|  |  | labelReserve | state: disabled (6 of 30) |
| tag | `disabled.label` | label | state: disabled (9 of 45) |
| textarea | `disabled.indicator` | counter | footer: both, count · state: disabled (24 of 336) |
| toggle-button | `disabled.label` | label | state: disabled (24 of 120) |

### `color.field.border.hover`

Type: color. Bound by 11 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-number-field | `border.hover` | control | state: hover · status: default (3 of 84) |
| checkbox-control | `unchecked.border.hover` | control | selection: unchecked · state: hover · status: default (3 of 90) |
| code-input-cell | `border.hover` | container | state: hover · status: default (4 of 48) |
| number-input | `border.hover` | control | state: hover · status: default (3 of 84) |
| password-field | `border.hover` | control | state: hover · status: default (3 of 84) |
| radio-control | `unchecked.border.hover` | control | selection: unchecked · state: hover · status: default (3 of 60) |
| search-field | `border.hover` | control | state: hover · status: default (3 of 84) |
| select | `border.hover` | control | state: hover · status: default (3 of 84) |
| switch-control | `off.border.hover`, `off.border.pressed` | track | selection: off · state: hover, pressed · status: default (4 of 40) |
| text-field | `border.hover` | control | state: hover · status: default (3 of 84) |
| textarea | `border.hover` | control | state: hover · status: default (12 of 336) |

### `color.field.border.rest`

Type: color. Bound by 12 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-number-field | `border`, `border.read-only` | control | state: filled, read-only, rest · status: default (9 of 84) |
| checkbox-control | `unchecked.border` | control | selection: unchecked · state: focus-visible, pressed, rest · status: default (9 of 90) |
| code-input-cell | `border` | container | state: filled, rest · status: default (8 of 48) |
| counter | `outline.border` | control | appearance: outline · state: rest · surface: default (3 of 36) |
| number-input | `border`, `border.read-only` | control | state: filled, read-only, rest · status: default (9 of 84) |
| password-field | `border`, `border.read-only` | control | state: filled, read-only, rest · status: default (9 of 84) |
| radio-control | `unchecked.border` | control | selection: unchecked · state: focus-visible, pressed, rest · status: default (9 of 60) |
| search-field | `border`, `border.read-only` | control | state: filled, read-only, rest · status: default (9 of 84) |
| select | `border`, `border.read-only` | control | state: filled, read-only, rest · status: default (9 of 84) |
| switch-control | `off.border` | track | selection: off · state: focus-visible, rest · status: default (4 of 40) |
| text-field | `border`, `border.read-only` | control | state: filled, read-only, rest · status: default (9 of 84) |
| textarea | `border`, `border.read-only` | control | state: filled, read-only, rest · status: default (36 of 336) |

### `color.field.caret`

Type: color. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-number-field | `caret`, `caret-end` | caret | state: focus-visible (12 of 84) |
|  |  | caretEnd | state: focus-visible-filled (12 of 84) |
| code-input-cell | `caret` | caret | state: focus-visible (8 of 48) |
| number-input | `caret`, `caret-end` | caret | state: focus-visible (12 of 84) |
|  |  | caretEnd | state: focus-visible-filled (12 of 84) |
| password-field | `caret`, `caret-end` | caret | state: focus-visible (12 of 84) |
|  |  | caretEnd | state: focus-visible-filled (12 of 84) |
| search-field | `caret`, `caret-end` | caret | state: focus-visible (12 of 84) |
|  |  | caretEnd | state: focus-visible-filled (12 of 84) |
| text-field | `caret`, `caret-end` | caret | state: focus-visible (12 of 84) |
|  |  | caretEnd | state: focus-visible-filled (12 of 84) |
| textarea | `caret` | caret | state: focus-visible (48 of 336) |

### `color.field.fill`

Type: color. Bound by 9 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-number-field | `fill` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| code-input-cell | `fill` | container | state: filled, focus-visible, focus-visible-filled, hover, rest (40 of 48) |
| counter | `outline.fill` | control | appearance: outline · state: focus-visible, rest · surface: default (6 of 36) |
| number-input | `fill` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| password-field | `fill` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| search-field | `fill` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| select | `fill` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| text-field | `fill` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| textarea | `fill` | control | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (288 of 336) |

### `color.foreground.brand`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| step-item | `complete.fill`, `current.fill` | marker | status: complete, current (8 of 16) |

### `color.foreground.danger`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `danger.count.contained.bold.fill`, `danger.dot.contained.bold.fill`, `danger.status.contained.bold.fill`, `danger.status.inline.subtle.indicator` | statusDot | emphasis: subtle · style: inline · tone: danger · type: status (2 of 50) |
|  |  | surface | emphasis: bold · style: contained · tone: danger (4 of 50) |

### `color.foreground.danger-subtle`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `danger.status.contained.subtle.fill` | surface | emphasis: subtle · style: contained · tone: danger · type: status (2 of 50) |
| banner | `danger.fill` | container | tone: danger (2 of 10) |

### `color.foreground.info`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `info.count.contained.bold.fill`, `info.dot.contained.bold.fill`, `info.status.contained.bold.fill`, `info.status.inline.subtle.indicator` | statusDot | emphasis: subtle · style: inline · tone: info · type: status (2 of 50) |
|  |  | surface | emphasis: bold · style: contained · tone: info (4 of 50) |

### `color.foreground.info-subtle`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `info.status.contained.subtle.fill` | surface | emphasis: subtle · style: contained · tone: info · type: status (2 of 50) |
| banner | `info.fill` | container | tone: info (2 of 10) |

### `color.foreground.primary`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| banner | `neutral.fill` | container | tone: neutral (2 of 10) |

### `color.foreground.raised`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| dialog | `fill` | panel | every variant (64 of 64) |
| menu | `fill` | panel | every variant (1 of 1) |
| popover | `fill` | panel | every variant (1 of 1) |

### `color.foreground.secondary`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `neutral.status.contained.subtle.fill` | surface | emphasis: subtle · style: contained · tone: neutral · type: status (2 of 50) |
| progress | `fill` | ringGlyph | shape: circular (8 of 12) |
|  |  | track | shape: linear · size: medium (4 of 12) |
| segmented-control | `fill` | track | every variant (3 of 3) |
| switch-control | `off.fill` | track | selection: off · state: focus-visible, hover, pressed, rest (16 of 40) |

### `color.foreground.selected`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| segmented-control-segment | `disabled.fill`, `selected.fill` | indicator | selection: selected (15 of 30) |

### `color.foreground.success`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `success.count.contained.bold.fill`, `success.dot.contained.bold.fill`, `success.status.contained.bold.fill`, `success.status.inline.subtle.indicator` | statusDot | emphasis: subtle · style: inline · tone: success · type: status (2 of 50) |
|  |  | surface | emphasis: bold · style: contained · tone: success (4 of 50) |

### `color.foreground.success-subtle`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `success.status.contained.subtle.fill` | surface | emphasis: subtle · style: contained · tone: success · type: status (2 of 50) |
| banner | `success.fill` | container | tone: success (2 of 10) |

### `color.foreground.tertiary`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `fill` | mask | every variant (30 of 30) |
| image | `loading.fill` | frame | status: loading (7 of 28) |
| skeleton | `fill` | block | shape: circle, rect · size: medium (2 of 4) |
|  |  | firstBar | shape: text (2 of 4) |
|  |  | lastBar | shape: text (2 of 4) |
|  |  | middleBar | shape: text (2 of 4) |

### `color.foreground.warning`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `warning.count.contained.bold.fill`, `warning.dot.contained.bold.fill`, `warning.status.contained.bold.fill`, `warning.status.inline.subtle.indicator` | statusDot | emphasis: subtle · style: inline · tone: warning · type: status (2 of 50) |
|  |  | surface | emphasis: bold · style: contained · tone: warning (4 of 50) |

### `color.foreground.warning-subtle`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `warning.status.contained.subtle.fill` | surface | emphasis: subtle · style: contained · tone: warning · type: status (2 of 50) |
| banner | `warning.fill` | container | tone: warning (2 of 10) |

### `color.icon.brand`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| icon | `tone.brand` | (not drawn) | — |
| progress | `active.icon`, `active.indicator` | arcGlyph | shape: circular · status: active (4 of 12) |
|  |  | dotGlyph | shape: linear · size: medium · status: active · type: determinate (1 of 12) |
|  |  | fill | shape: linear · size: medium · status: active (2 of 12) |

### `color.icon.danger`

Type: color. Bound by 5 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| banner | `danger.icon` | toneGlyph | tone: danger (2 of 10) |
| field-message | `error.icon` | errorGlyph | status: error (1 of 4) |
| icon | `tone.danger` | (not drawn) | — |
| progress | `error.icon`, `error.indicator` | arcGlyph | shape: circular · status: error · type: determinate (2 of 12) |
|  |  | dotGlyph | shape: linear · size: medium · status: error · type: determinate (1 of 12) |
|  |  | fill | shape: linear · size: medium · status: error · type: determinate (1 of 12) |
| step-item | `error.icon` | errorGlyph | status: error (4 of 16) |

### `color.icon.info`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| banner | `info.icon` | toneGlyph | tone: info (2 of 10) |
| icon | `tone.info` | (not drawn) | — |

### `color.icon.link.focused`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `interactive.icon.focus-visible` | trailingVisual | state: focus-visible · style: standalone · surface: default · tone: interactive (8 of 256) |

### `color.icon.link.hover`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `interactive.icon.hover` | trailingVisual | state: hover · style: standalone · surface: default · tone: interactive (8 of 256) |

### `color.icon.link.pressed`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `interactive.icon.pressed` | trailingVisual | state: pressed · style: standalone · surface: default · tone: interactive (8 of 256) |

### `color.icon.link.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| breadcrumbs | `icon` | backGlyph | path: parent · separator: chevron (2 of 6) |
| link | `interactive.icon` | trailingVisual | state: rest · style: standalone · surface: default · tone: interactive (8 of 256) |

### `color.icon.on-brand`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| step-item | `complete.icon` | checkGlyph | status: complete (4 of 16) |

### `color.icon.primary`

Type: color. Bound by 12 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _breadcrumb-separator | `icon` | chevronGlyph | type: chevron (1 of 2) |
|  |  | slashGlyph | type: slash (1 of 2) |
| banner | `neutral.indicator` | neutralGlyph | tone: neutral (2 of 10) |
| card-number-field | `icon` | leadingVisual | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| icon | `icon`, `tone.primary` (not drawn) | glyph | every variant (63 of 63) |
| list-item | `icon`, `indicator` | bullet | type: unordered (4 of 12) |
|  |  | icon | type: icon (4 of 12) |
| number-input | `icon` | leadingVisual | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| pagination-item | `unselected.ellipsis.icon` | gapGlyph | labeled: false · selection: unselected · state: rest · style: border · type: ellipsis (3 of 87) |
| password-field | `icon` | leadingVisual | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| search-field | `icon` | leadingVisual | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
|  |  | trailingVisual | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| select | `icon` | chevronGlyph | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
|  |  | leadingVisual | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| spinner | `icon` | ringGlyph | every variant (5 of 5) |
| text-field | `icon` | leadingVisual | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
|  |  | trailingVisual | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |

### `color.icon.secondary`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `icon` | organizationGlyph | shape: square · type: icon (5 of 30) |
|  |  | personGlyph | shape: circular · type: icon (5 of 30) |
| field-message | `default.icon` | (not drawn) | — |
| icon | `tone.secondary` | (not drawn) | — |
| textarea | `icon` | gripGlyph | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (288 of 336) |

### `color.icon.success`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| banner | `success.icon` | toneGlyph | tone: success (2 of 10) |
| field-message | `success.icon` | successGlyph | status: success (1 of 4) |
| icon | `tone.success` | (not drawn) | — |
| progress | `complete.icon`, `complete.indicator` | dotGlyph | shape: linear · size: medium · status: complete · type: determinate (1 of 12) |
|  |  | fill | shape: linear · size: medium · status: complete · type: determinate (1 of 12) |
|  |  | fullRingGlyph | shape: circular · status: complete · type: determinate (2 of 12) |

### `color.icon.tertiary`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| icon | `tone.tertiary` | (not drawn) | — |
| image | `icon` | errorGlyph | status: error (7 of 28) |
|  |  | markerGlyph | status: empty (7 of 28) |

### `color.icon.warning`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| banner | `warning.icon` | toneGlyph | tone: warning (2 of 10) |
| field-message | `warning.icon` | warningGlyph | status: warning (1 of 4) |
| icon | `tone.warning` | (not drawn) | — |

### `color.interactive.destructive.border.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.border.hover` | container | appearance: outline · inset: default · state: hover · surface: default (12 of 576) |
| icon-button-destructive | `outline.border.hover` | container | appearance: outline · state: hover · surface: default (6 of 216) |

### `color.interactive.destructive.border.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.border.pressed` | container | appearance: outline · inset: default · state: pressed · surface: default (12 of 576) |
| icon-button-destructive | `outline.border.pressed` | container | appearance: outline · state: pressed · surface: default (6 of 216) |

### `color.interactive.destructive.border.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.border` | container | appearance: outline · inset: default · state: focus-visible, pending, rest · surface: default (36 of 576) |
| icon-button-destructive | `outline.border` | container | appearance: outline · state: focus-visible, pending, rest · surface: default (18 of 216) |

### `color.interactive.destructive.fill.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `filled.fill.hover` | container | appearance: filled · inset: default · state: hover · surface: default (12 of 576) |
| icon-button-destructive | `filled.fill.hover` | container | appearance: filled · state: hover · surface: default (6 of 216) |

### `color.interactive.destructive.fill.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `filled.fill.pressed` | container | appearance: filled · inset: default · state: pressed · surface: default (12 of 576) |
| icon-button-destructive | `filled.fill.pressed` | container | appearance: filled · state: pressed · surface: default (6 of 216) |

### `color.interactive.destructive.fill.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `filled.fill` | container | appearance: filled · inset: default · state: focus-visible, pending, rest · surface: default (36 of 576) |
| icon-button-destructive | `filled.fill` | container | appearance: filled · state: focus-visible, pending, rest · surface: default (18 of 216) |

### `color.interactive.destructive.icon.hover`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.icon.hover`, `text.icon.hover` | leadingVisual | appearance: outline, text · leading: true · state: hover · surface: default (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: hover · surface: default · trailing: true (18 of 576) |
| icon-button-destructive | `ghost.icon.hover`, `outline.icon.hover` | icon | appearance: ghost, outline · state: hover · surface: default (12 of 216) |
| menu-item | `destructive.icon.focus-visible`, `destructive.icon.hover` | checkGlyph | intent: destructive · state: focus-visible, hover · type: action (2 of 15) |
|  |  | leadingVisual | intent: destructive · state: focus-visible, hover · type: action (2 of 15) |

### `color.interactive.destructive.icon.pressed`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.icon.pressed`, `text.icon.pressed` | leadingVisual | appearance: outline, text · leading: true · state: pressed · surface: default (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: pressed · surface: default · trailing: true (18 of 576) |
| icon-button-destructive | `ghost.icon.pressed`, `outline.icon.pressed` | icon | appearance: ghost, outline · state: pressed · surface: default (12 of 216) |
| menu-item | `destructive.icon.pressed` | checkGlyph | intent: destructive · state: pressed · type: action (1 of 15) |
|  |  | leadingVisual | intent: destructive · state: pressed · type: action (1 of 15) |

### `color.interactive.destructive.icon.rest`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.icon`, `text.icon` | leadingVisual | appearance: outline, text · leading: true · state: focus-visible, rest · surface: default (36 of 576) |
|  |  | spinner | appearance: outline, text · state: pending · surface: default (36 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: focus-visible, pending, rest · surface: default · trailing: true (45 of 576) |
| icon-button-destructive | `ghost.icon`, `outline.icon` | icon | appearance: ghost, outline · state: focus-visible, rest · surface: default (24 of 216) |
|  |  | spinner | appearance: ghost, outline · state: pending · surface: default (12 of 216) |
| menu-item | `destructive.icon` | checkGlyph | intent: destructive · state: rest · type: action (1 of 15) |
|  |  | leadingVisual | intent: destructive · state: rest · type: action (1 of 15) |

### `color.interactive.destructive.on-fill`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `filled.icon`, `filled.label` | label | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: default (60 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: focus-visible, hover, pressed, rest · surface: default (24 of 576) |
|  |  | spinner | appearance: filled · inset: default · state: pending · surface: default (12 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: default · trailing: true (27 of 576) |
| icon-button-destructive | `filled.icon` | icon | appearance: filled · state: focus-visible, hover, pressed, rest · surface: default (24 of 216) |
|  |  | spinner | appearance: filled · state: pending · surface: default (6 of 216) |

### `color.interactive.destructive.subtle-fill.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.overlay.hover` | container | appearance: outline · inset: default · state: hover · surface: default (12 of 576) |
| icon-button-destructive | `ghost.overlay.hover`, `outline.overlay.hover` | container | appearance: ghost, outline · state: hover · surface: default (12 of 216) |

### `color.interactive.destructive.subtle-fill.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.overlay.pressed` | container | appearance: outline · inset: default · state: pressed · surface: default (12 of 576) |
| icon-button-destructive | `ghost.overlay.pressed`, `outline.overlay.pressed` | container | appearance: ghost, outline · state: pressed · surface: default (12 of 216) |

### `color.interactive.destructive.text.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.label.hover`, `text.label.hover` | label | appearance: outline, text · state: hover · surface: default (36 of 576) |
| menu-item | `destructive.indicator.focus-visible`, `destructive.indicator.hover`, `destructive.label.focus-visible`, `destructive.label.hover` | description | intent: destructive · state: focus-visible, hover · type: action (2 of 15) |
|  |  | label | intent: destructive · state: focus-visible, hover · type: action (2 of 15) |
|  |  | shortcut | intent: destructive · state: focus-visible, hover · type: action (2 of 15) |

### `color.interactive.destructive.text.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.label.pressed`, `text.label.pressed` | label | appearance: outline, text · state: pressed · surface: default (36 of 576) |
| menu-item | `destructive.indicator.pressed`, `destructive.label.pressed` | description | intent: destructive · state: pressed · type: action (1 of 15) |
|  |  | label | intent: destructive · state: pressed · type: action (1 of 15) |
|  |  | shortcut | intent: destructive · state: pressed · type: action (1 of 15) |

### `color.interactive.destructive.text.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | `outline.label`, `text.label` | label | appearance: outline, text · state: focus-visible, pending, rest · surface: default (108 of 576) |
| menu-item | `destructive.label` | label | intent: destructive · state: rest · type: action (1 of 15) |

### `color.interactive.neutral.border.hover`

Type: color. Bound by 6 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `outline.border.hover` | container | appearance: outline · inset: default · state: hover · surface: default (12 of 576) |
| choice-tile | `unchecked.border.hover` | container | selection: unchecked · state: hover · status: default (6 of 120) |
| icon-button-neutral | `outline.border.hover` | container | appearance: outline · state: hover · surface: default (6 of 216) |
| tag | `unselected.border.hover` | container | selection: unselected · state: hover (6 of 45) |
| toggle-button | `unselected.outline.border.hover` | container | appearance: outline · selection: unselected · state: hover (6 of 120) |
| toggle-icon-button | `unselected.outline.border.hover` | container | appearance: outline · selection: unselected · state: hover (3 of 60) |

### `color.interactive.neutral.border.pressed`

Type: color. Bound by 6 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `outline.border.pressed` | container | appearance: outline · inset: default · state: pressed · surface: default (12 of 576) |
| choice-tile | `unchecked.border.pressed` | container | selection: unchecked · state: pressed · status: default (6 of 120) |
| icon-button-neutral | `outline.border.pressed` | container | appearance: outline · state: pressed · surface: default (6 of 216) |
| tag | `unselected.border.pressed` | container | selection: unselected · state: pressed (6 of 45) |
| toggle-button | `unselected.outline.border.pressed` | container | appearance: outline · selection: unselected · state: pressed (6 of 120) |
| toggle-icon-button | `unselected.outline.border.pressed` | container | appearance: outline · selection: unselected · state: pressed (3 of 60) |

### `color.interactive.neutral.border.rest`

Type: color. Bound by 6 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `outline.border` | container | appearance: outline · inset: default · state: focus-visible, pending, rest · surface: default (36 of 576) |
| choice-tile | `unchecked.border` | container | selection: unchecked · state: focus-visible, rest · status: default (12 of 120) |
| icon-button-neutral | `outline.border` | container | appearance: outline · state: focus-visible, pending, rest · surface: default (18 of 216) |
| tag | `unselected.border` | container | selection: unselected · state: focus-visible, rest (12 of 45) |
| toggle-button | `unselected.outline.border` | container | appearance: outline · selection: unselected · state: focus-visible, rest (12 of 120) |
| toggle-icon-button | `unselected.outline.border` | container | appearance: outline · selection: unselected · state: focus-visible, rest (6 of 60) |

### `color.interactive.neutral.fill.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `filled.fill.hover` | container | appearance: filled · inset: default · state: hover · surface: default (12 of 576) |
| icon-button-neutral | `filled.fill.hover` | container | appearance: filled · state: hover · surface: default (6 of 216) |

### `color.interactive.neutral.fill.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `filled.fill.pressed` | container | appearance: filled · inset: default · state: pressed · surface: default (12 of 576) |
| icon-button-neutral | `filled.fill.pressed` | container | appearance: filled · state: pressed · surface: default (6 of 216) |

### `color.interactive.neutral.fill.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `filled.fill` | container | appearance: filled · inset: default · state: focus-visible, pending, rest · surface: default (36 of 576) |
| icon-button-neutral | `filled.fill` | container | appearance: filled · state: focus-visible, pending, rest · surface: default (18 of 216) |

### `color.interactive.neutral.icon.hover`

Type: color. Bound by 13 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `outline.icon.hover`, `text.icon.hover` | leadingVisual | appearance: outline, text · leading: true · state: hover · surface: default (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: hover · surface: default · trailing: true (18 of 576) |
| choice-tile | `checked.icon.hover`, `unchecked.icon.hover` | visual | state: hover (24 of 120) |
| flush-icon-button | `neutral.flush.icon.hover`, `neutral.round.icon.hover` | icon | state: hover · surface: default · tone: neutral (6 of 120) |
| icon-button-neutral | `ghost.icon.hover`, `outline.icon.hover` | icon | appearance: ghost, outline · state: hover · surface: default (12 of 216) |
| link | `neutral.icon.hover` | trailingVisual | state: hover · style: standalone · surface: default · tone: neutral (8 of 256) |
| menu-item | `default.icon.hover` | checkGlyph | intent: default · state: hover (2 of 15) |
|  |  | chevronGlyph | intent: default · state: hover · type: submenu (1 of 15) |
|  |  | leadingVisual | intent: default · state: hover (2 of 15) |
| nav-item | `icon.hover` | collapsedGlyph | expansion: collapsed · state: hover (4 of 48) |
|  |  | expandedGlyph | expansion: expanded · state: hover (4 of 48) |
|  |  | leadingVisual | state: hover (12 of 48) |
| pagination-item | `unselected.next.icon.hover`, `unselected.previous.icon.hover` | nextGlyph | selection: unselected · state: hover · style: border · type: next (6 of 87) |
|  |  | previousGlyph | selection: unselected · state: hover · style: border · type: previous (6 of 87) |
| segmented-control-segment | `unselected.icon.hover` | leadingVisual | selection: unselected · state: hover (3 of 30) |
| tab-item | `unselected.icon.hover` | leadingVisual | selection: unselected · state: hover (3 of 30) |
| tag | `selected.icon.hover`, `unselected.icon.hover` | checkGlyph | selection: selected · state: hover · type: select (3 of 45) |
|  |  | closeGlyph | selection: unselected · state: hover · type: dismissible (3 of 45) |
|  |  | leadingVisual | state: hover (9 of 45) |
| toggle-button | `selected.outline.icon.hover`, `selected.text.icon.hover`, `unselected.outline.icon.hover`, `unselected.text.icon.hover` | leadingVisual | leading: true · state: hover (12 of 120) |
| toggle-icon-button | `selected.ghost.icon.hover`, `selected.outline.icon.hover`, `unselected.ghost.icon.hover`, `unselected.outline.icon.hover` | icon | state: hover (12 of 60) |

### `color.interactive.neutral.icon.pressed`

Type: color. Bound by 13 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `outline.icon.pressed`, `text.icon.pressed` | leadingVisual | appearance: outline, text · leading: true · state: pressed · surface: default (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: pressed · surface: default · trailing: true (18 of 576) |
| choice-tile | `checked.icon.pressed`, `unchecked.icon.pressed` | visual | state: pressed (24 of 120) |
| flush-icon-button | `neutral.flush.icon.pressed`, `neutral.round.icon.pressed` | icon | state: pressed · surface: default · tone: neutral (6 of 120) |
| icon-button-neutral | `ghost.icon.pressed`, `outline.icon.pressed` | icon | appearance: ghost, outline · state: pressed · surface: default (12 of 216) |
| link | `neutral.icon.pressed` | trailingVisual | state: pressed · style: standalone · surface: default · tone: neutral (8 of 256) |
| menu-item | `default.icon.pressed` | checkGlyph | intent: default · state: pressed (2 of 15) |
|  |  | chevronGlyph | intent: default · state: pressed · type: submenu (1 of 15) |
|  |  | leadingVisual | intent: default · state: pressed (2 of 15) |
| nav-item | `icon.pressed` | collapsedGlyph | expansion: collapsed · state: pressed (4 of 48) |
|  |  | expandedGlyph | expansion: expanded · state: pressed (4 of 48) |
|  |  | leadingVisual | state: pressed (12 of 48) |
| pagination-item | `unselected.next.icon.pressed`, `unselected.previous.icon.pressed` | nextGlyph | selection: unselected · state: pressed · style: border · type: next (6 of 87) |
|  |  | previousGlyph | selection: unselected · state: pressed · style: border · type: previous (6 of 87) |
| segmented-control-segment | `unselected.icon.pressed` | leadingVisual | selection: unselected · state: pressed (3 of 30) |
| tab-item | `unselected.icon.pressed` | leadingVisual | selection: unselected · state: pressed (3 of 30) |
| tag | `selected.icon.pressed`, `unselected.icon.pressed` | checkGlyph | selection: selected · state: pressed · type: select (3 of 45) |
|  |  | closeGlyph | selection: unselected · state: pressed · type: dismissible (3 of 45) |
|  |  | leadingVisual | state: pressed (9 of 45) |
| toggle-button | `selected.outline.icon.pressed`, `selected.text.icon.pressed`, `unselected.outline.icon.pressed`, `unselected.text.icon.pressed` | leadingVisual | leading: true · state: pressed (12 of 120) |
| toggle-icon-button | `selected.ghost.icon.pressed`, `selected.outline.icon.pressed`, `unselected.ghost.icon.pressed`, `unselected.outline.icon.pressed` | icon | state: pressed (12 of 60) |

### `color.interactive.neutral.icon.rest`

Type: color. Bound by 14 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _accordion-indicator | `icon` | chevronDownGlyph | expansion: collapsed · indicator: chevron (3 of 12) |
|  |  | chevronUpGlyph | expansion: expanded · indicator: chevron (3 of 12) |
|  |  | minusGlyph | expansion: expanded · indicator: plus-minus (3 of 12) |
|  |  | plusGlyph | expansion: collapsed · indicator: plus-minus (3 of 12) |
| button-neutral | `outline.icon`, `text.icon` | leadingVisual | appearance: outline, text · leading: true · state: focus-visible, rest · surface: default (36 of 576) |
|  |  | spinner | appearance: outline, text · state: pending · surface: default (36 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: focus-visible, pending, rest · surface: default · trailing: true (45 of 576) |
| choice-tile | `checked.icon`, `unchecked.icon` | visual | state: focus-visible, rest (48 of 120) |
| flush-icon-button | `neutral.flush.icon`, `neutral.round.icon` | icon | state: focus-visible, rest · surface: default · tone: neutral (12 of 120) |
| icon-button-neutral | `ghost.icon`, `outline.icon` | icon | appearance: ghost, outline · state: focus-visible, rest · surface: default (24 of 216) |
|  |  | spinner | appearance: ghost, outline · state: pending · surface: default (12 of 216) |
| link | `neutral.icon` | trailingVisual | state: focus-visible, rest · style: standalone · surface: default · tone: neutral (16 of 256) |
| menu-item | `default.icon` | checkGlyph | intent: default · state: focus-visible, rest (4 of 15) |
|  |  | chevronGlyph | intent: default · state: focus-visible, rest · type: submenu (2 of 15) |
|  |  | leadingVisual | intent: default · state: focus-visible, rest (4 of 15) |
| nav-item | `icon.focus-visible`, `icon.rest` | collapsedGlyph | expansion: collapsed · state: focus-visible, rest (8 of 48) |
|  |  | expandedGlyph | expansion: expanded · state: focus-visible, rest (8 of 48) |
|  |  | leadingVisual | state: focus-visible, rest (24 of 48) |
| pagination-item | `unselected.next.icon`, `unselected.previous.icon` | nextGlyph | selection: unselected · state: focus-visible, rest · style: border · type: next (12 of 87) |
|  |  | previousGlyph | selection: unselected · state: focus-visible, rest · style: border · type: previous (12 of 87) |
| segmented-control-segment | `selected.icon`, `unselected.icon` | leadingVisual | state: focus-visible, hover, pressed, rest (18 of 30) |
| tab-item | `unselected.icon` | leadingVisual | selection: unselected · state: focus-visible, rest (6 of 30) |
| tag | `selected.icon`, `unselected.icon` | checkGlyph | selection: selected · state: focus-visible, rest · type: select (6 of 45) |
|  |  | closeGlyph | selection: unselected · state: focus-visible, rest · type: dismissible (6 of 45) |
|  |  | leadingVisual | state: focus-visible, rest (18 of 45) |
| toggle-button | `selected.outline.icon`, `selected.text.icon`, `unselected.outline.icon`, `unselected.text.icon` | leadingVisual | leading: true · state: focus-visible, rest (24 of 120) |
| toggle-icon-button | `selected.ghost.icon`, `selected.outline.icon`, `unselected.ghost.icon`, `unselected.outline.icon` | icon | state: focus-visible, rest (24 of 60) |

### `color.interactive.neutral.indicator.halo.hover`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `border.hover` | hoverHalo | state: hover (3 of 15) |

### `color.interactive.neutral.indicator.halo.pressed`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `fill.pressed` | pressHalo | state: pressed (3 of 15) |

### `color.interactive.neutral.indicator.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `indicator.hover` | disc | state: hover (3 of 15) |
| switch-control | `off.indicator.hover` | thumb | selection: off · state: hover (4 of 40) |

### `color.interactive.neutral.indicator.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `indicator.pressed` | disc | state: pressed (3 of 15) |
| switch-control | `off.indicator.pressed` | thumb | selection: off · state: pressed (4 of 40) |

### `color.interactive.neutral.indicator.rest`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `indicator` | disc | state: focus-visible, rest (6 of 15) |
| pagination-item | `selected.underline.page.fill.focus-visible`, `selected.underline.page.fill.rest` | underline | labeled: false · selection: selected · state: focus-visible, rest · style: underline · type: page (6 of 87) |
| slider | `indicator` | bar | state: focus-visible, hover, pressed, rest (96 of 120) |
| switch-control | `off.indicator` | thumb | selection: off · state: focus-visible, rest (8 of 40) |

### `color.interactive.neutral.on-fill`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `filled.icon`, `filled.label` | label | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: default (60 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: focus-visible, hover, pressed, rest · surface: default (24 of 576) |
|  |  | spinner | appearance: filled · inset: default · state: pending · surface: default (12 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: default · trailing: true (27 of 576) |
| icon-button-neutral | `filled.icon` | icon | appearance: filled · state: focus-visible, hover, pressed, rest · surface: default (24 of 216) |
|  |  | spinner | appearance: filled · state: pending · surface: default (6 of 216) |

### `color.interactive.neutral.overlay.hover`

Type: color. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `outline.overlay.hover` | container | appearance: outline · inset: default · state: hover · surface: default (12 of 576) |
| choice-tile | `unchecked.overlay.hover` | container | selection: unchecked · state: hover (12 of 120) |
| flush-icon-button | `neutral.round.overlay.hover` | container | shape: round · state: hover · surface: default · tone: neutral (3 of 120) |
| icon-button-neutral | `ghost.overlay.hover`, `outline.overlay.hover` | container | appearance: ghost, outline · state: hover · surface: default (12 of 216) |
| menu-item | `default.overlay.focus-visible`, `default.overlay.hover`, `destructive.overlay.focus-visible`, `destructive.overlay.hover` | row | state: focus-visible, hover (6 of 15) |
| pagination-item | `unselected.border.false.next.overlay.hover`, `unselected.border.false.previous.overlay.hover`, `unselected.page.overlay.hover` | container | labeled: false · selection: unselected · state: hover · style: border · type: next, page, previous (9 of 87) |
| segmented-control-segment | `unselected.overlay.hover` | indicator | selection: unselected · state: hover (3 of 30) |
| tag | `unselected.overlay.hover` | container | selection: unselected · state: hover (6 of 45) |
| toggle-button | `unselected.outline.overlay.hover` | container | appearance: outline · selection: unselected · state: hover (6 of 120) |
| toggle-icon-button | `unselected.ghost.overlay.hover`, `unselected.outline.overlay.hover` | container | selection: unselected · state: hover (6 of 60) |

### `color.interactive.neutral.overlay.pressed`

Type: color. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `outline.overlay.pressed` | container | appearance: outline · inset: default · state: pressed · surface: default (12 of 576) |
| choice-tile | `unchecked.overlay.pressed` | container | selection: unchecked · state: pressed (12 of 120) |
| flush-icon-button | `neutral.round.overlay.pressed` | container | shape: round · state: pressed · surface: default · tone: neutral (3 of 120) |
| icon-button-neutral | `ghost.overlay.pressed`, `outline.overlay.pressed` | container | appearance: ghost, outline · state: pressed · surface: default (12 of 216) |
| menu-item | `default.overlay.pressed`, `destructive.overlay.pressed` | row | state: pressed (3 of 15) |
| pagination-item | `unselected.border.false.next.overlay.pressed`, `unselected.border.false.previous.overlay.pressed`, `unselected.page.overlay.pressed` | container | labeled: false · selection: unselected · state: pressed · style: border · type: next, page, previous (9 of 87) |
| segmented-control-segment | `unselected.overlay.pressed` | indicator | selection: unselected · state: pressed (3 of 30) |
| tag | `unselected.overlay.pressed` | container | selection: unselected · state: pressed (6 of 45) |
| toggle-button | `unselected.outline.overlay.pressed` | container | appearance: outline · selection: unselected · state: pressed (6 of 120) |
| toggle-icon-button | `unselected.ghost.overlay.pressed`, `unselected.outline.overlay.pressed` | container | selection: unselected · state: pressed (6 of 60) |

### `color.interactive.neutral.text.hover`

Type: color. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `outline.label.hover`, `text.label.hover` | label | appearance: outline, text · state: hover · surface: default (36 of 576) |
| choice-tile | `checked.indicator.hover`, `checked.label.hover`, `unchecked.indicator.hover`, `unchecked.label.hover` | description | state: hover (24 of 120) |
|  |  | label | state: hover (24 of 120) |
| link | `neutral.label.hover` | label | state: hover · surface: default · tone: neutral (16 of 256) |
| menu-item | `default.indicator.hover`, `default.label.hover` | description | intent: default · state: hover (2 of 15) |
|  |  | label | intent: default · state: hover (2 of 15) |
|  |  | shortcut | intent: default · state: hover (2 of 15) |
| nav-item | `label.hover` | label | state: hover (12 of 48) |
|  |  | labelReserve | state: hover (12 of 48) |
| pagination-item | `unselected.next.label.hover`, `unselected.page.label.hover`, `unselected.previous.label.hover` | label | labeled: false · selection: unselected · state: hover · style: border · type: page (3 of 87) |
|  |  | labelReserve | labeled: false · selection: unselected · state: hover · style: border · type: page (3 of 87) |
|  |  | nextText | labeled: true · selection: unselected · state: hover · style: border · type: next (3 of 87) |
|  |  | previousText | labeled: true · selection: unselected · state: hover · style: border · type: previous (3 of 87) |
| segmented-control-segment | `unselected.label.hover` | label | selection: unselected · state: hover (3 of 30) |
|  |  | labelReserve | selection: unselected · state: hover (3 of 30) |
| tab-item | `unselected.label.hover` | label | selection: unselected · state: hover (3 of 30) |
|  |  | labelReserve | selection: unselected · state: hover (3 of 30) |
| tag | `selected.label.hover`, `unselected.label.hover` | label | state: hover (9 of 45) |
| toggle-button | `selected.outline.label.hover`, `selected.text.label.hover`, `unselected.outline.label.hover`, `unselected.text.label.hover` | label | state: hover (24 of 120) |

### `color.interactive.neutral.text.pressed`

Type: color. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | `outline.label.pressed`, `text.label.pressed` | label | appearance: outline, text · state: pressed · surface: default (36 of 576) |
| choice-tile | `checked.indicator.pressed`, `checked.label.pressed`, `unchecked.indicator.pressed`, `unchecked.label.pressed` | description | state: pressed (24 of 120) |
|  |  | label | state: pressed (24 of 120) |
| link | `neutral.label.pressed` | label | state: pressed · surface: default · tone: neutral (16 of 256) |
| menu-item | `default.indicator.pressed`, `default.label.pressed` | description | intent: default · state: pressed (2 of 15) |
|  |  | label | intent: default · state: pressed (2 of 15) |
|  |  | shortcut | intent: default · state: pressed (2 of 15) |
| nav-item | `label.pressed` | label | state: pressed (12 of 48) |
|  |  | labelReserve | state: pressed (12 of 48) |
| pagination-item | `unselected.next.label.pressed`, `unselected.page.label.pressed`, `unselected.previous.label.pressed` | label | labeled: false · selection: unselected · state: pressed · style: border · type: page (3 of 87) |
|  |  | labelReserve | labeled: false · selection: unselected · state: pressed · style: border · type: page (3 of 87) |
|  |  | nextText | labeled: true · selection: unselected · state: pressed · style: border · type: next (3 of 87) |
|  |  | previousText | labeled: true · selection: unselected · state: pressed · style: border · type: previous (3 of 87) |
| segmented-control-segment | `unselected.label.pressed` | label | selection: unselected · state: pressed (3 of 30) |
|  |  | labelReserve | selection: unselected · state: pressed (3 of 30) |
| tab-item | `unselected.label.pressed` | label | selection: unselected · state: pressed (3 of 30) |
|  |  | labelReserve | selection: unselected · state: pressed (3 of 30) |
| tag | `selected.label.pressed`, `unselected.label.pressed` | label | state: pressed (9 of 45) |
| toggle-button | `selected.outline.label.pressed`, `selected.text.label.pressed`, `unselected.outline.label.pressed`, `unselected.text.label.pressed` | label | state: pressed (24 of 120) |

### `color.interactive.neutral.text.rest`

Type: color. Bound by 11 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `label` | label | every variant (48 of 48) |
| button-neutral | `outline.label`, `text.label` | label | appearance: outline, text · state: focus-visible, pending, rest · surface: default (108 of 576) |
| choice-tile | `checked.indicator`, `checked.label`, `unchecked.label` | description | selection: checked · state: focus-visible, rest (24 of 120) |
|  |  | label | state: focus-visible, rest (48 of 120) |
| link | `neutral.label` | label | state: focus-visible, rest · surface: default · tone: neutral (32 of 256) |
| menu-item | `default.indicator.focus-visible`, `default.label` | description | intent: default · state: focus-visible (2 of 15) |
|  |  | label | intent: default · state: focus-visible, rest (4 of 15) |
|  |  | shortcut | intent: default · state: focus-visible (2 of 15) |
| nav-item | `label` | label | state: focus-visible, rest (24 of 48) |
|  |  | labelReserve | state: focus-visible, rest (24 of 48) |
| pagination-item | `selected.page.label`, `unselected.next.label`, `unselected.page.label`, `unselected.previous.label` | label | labeled: false · state: focus-visible, rest · type: page (18 of 87) |
|  |  | labelReserve | labeled: false · state: focus-visible, rest · type: page (18 of 87) |
|  |  | nextText | labeled: true · selection: unselected · state: focus-visible, rest · style: border · type: next (6 of 87) |
|  |  | previousText | labeled: true · selection: unselected · state: focus-visible, rest · style: border · type: previous (6 of 87) |
|  |  | underlineLabel | labeled: false · selection: selected · state: focus-visible, rest · style: underline · type: page (6 of 87) |
| segmented-control-segment | `selected.label`, `unselected.label` | label | state: focus-visible, hover, pressed, rest (18 of 30) |
|  |  | labelReserve | state: focus-visible, hover, pressed, rest (18 of 30) |
| tab-item | `unselected.label` | label | selection: unselected · state: focus-visible, rest (6 of 30) |
|  |  | labelReserve | selection: unselected · state: focus-visible, rest (6 of 30) |
| tag | `selected.label`, `unselected.label` | label | state: focus-visible, rest (18 of 45) |
| toggle-button | `selected.outline.label`, `selected.text.label`, `unselected.outline.label`, `unselected.text.label` | label | state: focus-visible, rest (48 of 120) |

### `color.interactive.primary.border.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.border.hover` | container | appearance: outline · inset: default · state: hover · surface: default (12 of 576) |
| icon-button | `outline.border.hover` | container | appearance: outline · state: hover · surface: default (6 of 216) |

### `color.interactive.primary.border.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.border.pressed` | container | appearance: outline · inset: default · state: pressed · surface: default (12 of 576) |
| icon-button | `outline.border.pressed` | container | appearance: outline · state: pressed · surface: default (6 of 216) |

### `color.interactive.primary.border.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.border` | container | appearance: outline · inset: default · state: focus-visible, pending, rest · surface: default (36 of 576) |
| icon-button | `outline.border` | container | appearance: outline · state: focus-visible, pending, rest · surface: default (18 of 216) |

### `color.interactive.primary.fill.hover`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `filled.fill.hover` | container | appearance: filled · inset: default · state: hover · surface: default (12 of 576) |
| checkbox-control | `checked.fill.hover`, `indeterminate.fill.hover` | control | selection: checked, indeterminate · state: hover (12 of 90) |
| icon-button | `filled.fill.hover` | container | appearance: filled · state: hover · surface: default (6 of 216) |
| switch-control | `on.fill.hover` | track | selection: on · state: hover (4 of 40) |

### `color.interactive.primary.fill.pressed`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `filled.fill.pressed` | container | appearance: filled · inset: default · state: pressed · surface: default (12 of 576) |
| checkbox-control | `checked.fill.pressed`, `indeterminate.fill.pressed` | control | selection: checked, indeterminate · state: pressed (12 of 90) |
| icon-button | `filled.fill.pressed` | container | appearance: filled · state: pressed · surface: default (6 of 216) |
| switch-control | `on.fill.pressed` | track | selection: on · state: pressed (4 of 40) |

### `color.interactive.primary.fill.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `filled.fill` | container | appearance: filled · inset: default · state: focus-visible, pending, rest · surface: default (36 of 576) |
| icon-button | `filled.fill` | container | appearance: filled · state: focus-visible, pending, rest · surface: default (18 of 216) |

### `color.interactive.primary.fill.selected`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-control | `checked.fill`, `indeterminate.fill` | control | selection: checked, indeterminate · state: focus-visible, rest (24 of 90) |
| radio-control | `checked.indicator` | dot | selection: checked · state: focus-visible, hover, pressed, rest (24 of 60) |
| switch-control | `on.fill` | track | selection: on · state: focus-visible, rest (8 of 40) |

### `color.interactive.primary.icon.hover`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.icon.hover`, `text.icon.hover` | leadingVisual | appearance: outline, text · leading: true · state: hover · surface: default (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: hover · surface: default · trailing: true (18 of 576) |
| flush-icon-button | `primary.flush.icon.hover`, `primary.round.icon.hover` | icon | state: hover · surface: default · tone: primary (6 of 120) |
| icon-button | `ghost.icon.hover`, `outline.icon.hover` | icon | appearance: ghost, outline · state: hover · surface: default (12 of 216) |
| tab-item | `selected.icon.hover` | leadingVisual | selection: selected · state: hover (3 of 30) |

### `color.interactive.primary.icon.pressed`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.icon.pressed`, `text.icon.pressed` | leadingVisual | appearance: outline, text · leading: true · state: pressed · surface: default (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: pressed · surface: default · trailing: true (18 of 576) |
| flush-icon-button | `primary.flush.icon.pressed`, `primary.round.icon.pressed` | icon | state: pressed · surface: default · tone: primary (6 of 120) |
| icon-button | `ghost.icon.pressed`, `outline.icon.pressed` | icon | appearance: ghost, outline · state: pressed · surface: default (12 of 216) |
| tab-item | `selected.icon.pressed` | leadingVisual | selection: selected · state: pressed (3 of 30) |

### `color.interactive.primary.icon.rest`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.icon`, `text.icon` | leadingVisual | appearance: outline, text · leading: true · state: focus-visible, rest · surface: default (36 of 576) |
|  |  | spinner | appearance: outline, text · state: pending · surface: default (36 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: focus-visible, pending, rest · surface: default · trailing: true (45 of 576) |
| flush-icon-button | `primary.flush.icon`, `primary.round.icon` | icon | state: focus-visible, rest · surface: default · tone: primary (12 of 120) |
| icon-button | `ghost.icon`, `outline.icon` | icon | appearance: ghost, outline · state: focus-visible, rest · surface: default (24 of 216) |
|  |  | spinner | appearance: ghost, outline · state: pending · surface: default (12 of 216) |
| tab-item | `selected.icon` | leadingVisual | selection: selected · state: focus-visible, rest (6 of 30) |

### `color.interactive.primary.indicator.hover`

Type: color. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| choice-tile | `checked.border.hover` | container | selection: checked · state: hover · status: default (6 of 120) |
| nav-item | `selected.fill.hover`, `vertical.selected.border.hover` | bar | orientation: horizontal · selection: selected · state: hover (3 of 48) |
|  |  | container | orientation: vertical · selection: selected · state: hover (3 of 48) |
| radio-control | `checked.border.hover` | control | selection: checked · state: hover · status: default (3 of 60) |
| tab-item | `selected.border.hover` | indicator | selection: selected · state: hover (3 of 30) |
| tag | `selected.border.hover` | container | selection: selected · state: hover · type: select (3 of 45) |
| toggle-button | `selected.outline.border.hover`, `selected.text.border.hover` | container | selection: selected · state: hover (12 of 120) |
| toggle-icon-button | `selected.ghost.border.hover`, `selected.outline.border.hover` | container | selection: selected · state: hover (6 of 60) |

### `color.interactive.primary.indicator.pressed`

Type: color. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| choice-tile | `checked.border.pressed` | container | selection: checked · state: pressed · status: default (6 of 120) |
| nav-item | `selected.fill.pressed`, `vertical.selected.border.pressed` | bar | orientation: horizontal · selection: selected · state: pressed (3 of 48) |
|  |  | container | orientation: vertical · selection: selected · state: pressed (3 of 48) |
| radio-control | `checked.border.pressed` | control | selection: checked · state: pressed · status: default (3 of 60) |
| tab-item | `selected.border.pressed` | indicator | selection: selected · state: pressed (3 of 30) |
| tag | `selected.border.pressed` | container | selection: selected · state: pressed · type: select (3 of 45) |
| toggle-button | `selected.outline.border.pressed`, `selected.text.border.pressed` | container | selection: selected · state: pressed (12 of 120) |
| toggle-icon-button | `selected.ghost.border.pressed`, `selected.outline.border.pressed` | container | selection: selected · state: pressed (6 of 60) |

### `color.interactive.primary.indicator.rest`

Type: color. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| choice-tile | `checked.border` | container | selection: checked · state: focus-visible, rest · status: default (12 of 120) |
| nav-item | `selected.fill.focus-visible`, `selected.fill.rest`, `vertical.selected.border.focus-visible`, `vertical.selected.border.rest` | bar | orientation: horizontal · selection: selected · state: focus-visible, rest (6 of 48) |
|  |  | container | orientation: vertical · selection: selected · state: focus-visible, rest (6 of 48) |
| radio-control | `checked.border` | control | selection: checked · state: focus-visible, rest · status: default (6 of 60) |
| tab-item | `selected.border` | indicator | selection: selected · state: focus-visible, rest (6 of 30) |
| tag | `selected.border` | container | selection: selected · state: focus-visible, rest · type: select (6 of 45) |
| toggle-button | `selected.outline.border`, `selected.text.border` | container | selection: selected · state: focus-visible, rest (24 of 120) |
| toggle-icon-button | `selected.ghost.border`, `selected.outline.border` | container | selection: selected · state: focus-visible, rest (12 of 60) |

### `color.interactive.primary.on-fill`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `filled.icon`, `filled.label` | label | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: default (60 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: focus-visible, hover, pressed, rest · surface: default (24 of 576) |
|  |  | spinner | appearance: filled · inset: default · state: pending · surface: default (12 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: default · trailing: true (27 of 576) |
| checkbox-control | `checked.icon`, `indeterminate.icon` | glyph | selection: checked, indeterminate · state: focus-visible, hover, pressed, rest (48 of 90) |
| icon-button | `filled.icon` | icon | appearance: filled · state: focus-visible, hover, pressed, rest · surface: default (24 of 216) |
|  |  | spinner | appearance: filled · state: pending · surface: default (6 of 216) |
| switch-control | `on.indicator` | thumb | selection: on · state: focus-visible, hover, pressed, rest (16 of 40) |

### `color.interactive.primary.subtle-fill.hover`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.overlay.hover` | container | appearance: outline · inset: default · state: hover · surface: default (12 of 576) |
| flush-icon-button | `primary.round.overlay.hover` | container | shape: round · state: hover · surface: default · tone: primary (3 of 120) |
| icon-button | `ghost.overlay.hover`, `outline.overlay.hover` | container | appearance: ghost, outline · state: hover · surface: default (12 of 216) |

### `color.interactive.primary.subtle-fill.pressed`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.overlay.pressed` | container | appearance: outline · inset: default · state: pressed · surface: default (12 of 576) |
| flush-icon-button | `primary.round.overlay.pressed` | container | shape: round · state: pressed · surface: default · tone: primary (3 of 120) |
| icon-button | `ghost.overlay.pressed`, `outline.overlay.pressed` | container | appearance: ghost, outline · state: pressed · surface: default (12 of 216) |

### `color.interactive.primary.subtle-fill.selected`

Type: color. Bound by 5 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| choice-tile | `checked.overlay` | container | selection: checked · state: focus-visible, hover, pressed, rest (48 of 120) |
| nav-item | `vertical.selected.overlay.focus-visible`, `vertical.selected.overlay.hover`, `vertical.selected.overlay.pressed`, `vertical.selected.overlay.rest` | container | orientation: vertical · selection: selected (12 of 48) |
| tag | `selected.overlay` | container | selection: selected · state: focus-visible, hover, pressed, rest · type: select (12 of 45) |
| toggle-button | `selected.outline.overlay`, `selected.text.overlay` | container | selection: selected · state: focus-visible, hover, pressed, rest (48 of 120) |
| toggle-icon-button | `selected.ghost.overlay`, `selected.outline.overlay` | container | selection: selected · state: focus-visible, hover, pressed, rest (24 of 60) |

### `color.interactive.primary.text.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.label.hover`, `text.label.hover` | label | appearance: outline, text · state: hover · surface: default (36 of 576) |
| tab-item | `selected.label.hover` | label | selection: selected · state: hover (3 of 30) |
|  |  | labelReserve | selection: selected · state: hover (3 of 30) |

### `color.interactive.primary.text.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.label.pressed`, `text.label.pressed` | label | appearance: outline, text · state: pressed · surface: default (36 of 576) |
| tab-item | `selected.label.pressed` | label | selection: selected · state: pressed (3 of 30) |
|  |  | labelReserve | selection: selected · state: pressed (3 of 30) |

### `color.interactive.primary.text.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `outline.label`, `text.label` | label | appearance: outline, text · state: focus-visible, pending, rest · surface: default (108 of 576) |
| tab-item | `selected.label` | label | selection: selected · state: focus-visible, rest (6 of 30) |
|  |  | labelReserve | selection: selected · state: focus-visible, rest (6 of 30) |

### `color.inverse.background.primary`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| toast | `fill` | container | every variant (2 of 2) |
| tooltip | `fill` | bottomGlyph | placement: bottom (1 of 4) |
|  |  | bubble | every variant (4 of 4) |
|  |  | endGlyph | placement: end (1 of 4) |
|  |  | startGlyph | placement: start (1 of 4) |
|  |  | topGlyph | placement: top (1 of 4) |

### `color.inverse.border.focus`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| counter | (projection only) | control | appearance: outline · state: focus-visible · surface: inverse (3 of 36) |
| focus-ring | (projection only) | ring | surface: inverse (1 of 2) |

### `color.inverse.border.secondary`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| flush-icon-button | (projection only) | container | shape: round · state: focus-visible, hover, pressed, rest · surface: inverse (24 of 120) |

### `color.inverse.disabled.border`

Type: color. Bound by 8 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | container | appearance: outline · inset: default · state: disabled · surface: inverse (12 of 576) |
| button-destructive | (projection only) | container | appearance: outline · inset: default · state: disabled · surface: inverse (12 of 576) |
| button-neutral | (projection only) | container | appearance: outline · inset: default · state: disabled · surface: inverse (12 of 576) |
| counter | (projection only) | control | appearance: outline · state: disabled · surface: inverse (3 of 36) |
| flush-icon-button | (projection only) | container | shape: round · state: disabled · surface: inverse (6 of 120) |
| icon-button | (projection only) | container | appearance: outline · state: disabled · surface: inverse (6 of 216) |
| icon-button-destructive | (projection only) | container | appearance: outline · state: disabled · surface: inverse (6 of 216) |
| icon-button-neutral | (projection only) | container | appearance: outline · state: disabled · surface: inverse (6 of 216) |

### `color.inverse.disabled.fill`

Type: color. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | container | appearance: filled · inset: default · state: disabled · surface: inverse (12 of 576) |
| button-destructive | (projection only) | container | appearance: filled · inset: default · state: disabled · surface: inverse (12 of 576) |
| button-neutral | (projection only) | container | appearance: filled · inset: default · state: disabled · surface: inverse (12 of 576) |
| counter | (projection only) | control | appearance: outline · state: disabled · surface: inverse (3 of 36) |
| icon-button | (projection only) | container | appearance: filled · state: disabled · surface: inverse (6 of 216) |
| icon-button-destructive | (projection only) | container | appearance: filled · state: disabled · surface: inverse (6 of 216) |
| icon-button-neutral | (projection only) | container | appearance: filled · state: disabled · surface: inverse (6 of 216) |

### `color.inverse.disabled.icon`

Type: color. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: disabled · surface: inverse (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: disabled · surface: inverse · trailing: true (18 of 576) |
| button-destructive | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: disabled · surface: inverse (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: disabled · surface: inverse · trailing: true (18 of 576) |
| button-neutral | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: disabled · surface: inverse (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: disabled · surface: inverse · trailing: true (18 of 576) |
| flush-icon-button | (projection only) | icon | state: disabled · surface: inverse (12 of 120) |
| icon-button | (projection only) | icon | appearance: ghost, outline · state: disabled · surface: inverse (12 of 216) |
| icon-button-destructive | (projection only) | icon | appearance: ghost, outline · state: disabled · surface: inverse (12 of 216) |
| icon-button-neutral | (projection only) | icon | appearance: ghost, outline · state: disabled · surface: inverse (12 of 216) |

### `color.inverse.disabled.on-fill`

Type: color. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | label | appearance: filled · inset: default · state: disabled · surface: inverse (12 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: disabled · surface: inverse (6 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: disabled · surface: inverse · trailing: true (6 of 576) |
| button-destructive | (projection only) | label | appearance: filled · inset: default · state: disabled · surface: inverse (12 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: disabled · surface: inverse (6 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: disabled · surface: inverse · trailing: true (6 of 576) |
| button-neutral | (projection only) | label | appearance: filled · inset: default · state: disabled · surface: inverse (12 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: disabled · surface: inverse (6 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: disabled · surface: inverse · trailing: true (6 of 576) |
| counter | (projection only) | decrement | appearance: outline · state: disabled · surface: inverse (3 of 36) |
|  |  | increment | appearance: outline · state: disabled · surface: inverse (3 of 36) |
|  |  | value | appearance: outline · state: disabled · surface: inverse (3 of 36) |
| icon-button | (projection only) | icon | appearance: filled · state: disabled · surface: inverse (6 of 216) |
| icon-button-destructive | (projection only) | icon | appearance: filled · state: disabled · surface: inverse (6 of 216) |
| icon-button-neutral | (projection only) | icon | appearance: filled · state: disabled · surface: inverse (6 of 216) |

### `color.inverse.disabled.text`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | label | appearance: outline, text · state: disabled · surface: inverse (36 of 576) |
| button-destructive | (projection only) | label | appearance: outline, text · state: disabled · surface: inverse (36 of 576) |
| button-neutral | (projection only) | label | appearance: outline, text · state: disabled · surface: inverse (36 of 576) |
| counter | (projection only) | value | appearance: ghost · state: disabled · surface: inverse (3 of 36) |

### `color.inverse.field.border.rest`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| counter | (projection only) | control | appearance: outline · state: rest · surface: inverse (3 of 36) |

### `color.inverse.field.fill`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| counter | (projection only) | control | appearance: outline · state: focus-visible, rest · surface: inverse (6 of 36) |

### `color.inverse.foreground.tertiary`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `neutral.count.contained.bold.fill`, `neutral.dot.contained.bold.fill`, `neutral.status.contained.bold.fill`, `neutral.status.inline.subtle.indicator` | statusDot | emphasis: subtle · style: inline · tone: neutral · type: status (2 of 50) |
|  |  | surface | emphasis: bold · style: contained · tone: neutral (4 of 50) |

### `color.inverse.icon.link.focused`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | (projection only) | trailingVisual | state: focus-visible · style: standalone · surface: inverse · tone: interactive (8 of 256) |

### `color.inverse.icon.link.hover`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | (projection only) | trailingVisual | state: hover · style: standalone · surface: inverse · tone: interactive (8 of 256) |

### `color.inverse.icon.link.pressed`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | (projection only) | trailingVisual | state: pressed · style: standalone · surface: inverse · tone: interactive (8 of 256) |

### `color.inverse.icon.link.rest`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | (projection only) | trailingVisual | state: rest · style: standalone · surface: inverse · tone: interactive (8 of 256) |

### `color.inverse.icon.success`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| toast | `success.icon` | successGlyph | intent: success (1 of 2) |

### `color.inverse.interactive.destructive.border.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | container | appearance: outline · inset: default · state: hover · surface: inverse (12 of 576) |
| icon-button-destructive | (projection only) | container | appearance: outline · state: hover · surface: inverse (6 of 216) |

### `color.inverse.interactive.destructive.border.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | container | appearance: outline · inset: default · state: pressed · surface: inverse (12 of 576) |
| icon-button-destructive | (projection only) | container | appearance: outline · state: pressed · surface: inverse (6 of 216) |

### `color.inverse.interactive.destructive.border.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | container | appearance: outline · inset: default · state: focus-visible, pending, rest · surface: inverse (36 of 576) |
| icon-button-destructive | (projection only) | container | appearance: outline · state: focus-visible, pending, rest · surface: inverse (18 of 216) |

### `color.inverse.interactive.destructive.fill.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | container | appearance: filled · inset: default · state: hover · surface: inverse (12 of 576) |
| icon-button-destructive | (projection only) | container | appearance: filled · state: hover · surface: inverse (6 of 216) |

### `color.inverse.interactive.destructive.fill.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | container | appearance: filled · inset: default · state: pressed · surface: inverse (12 of 576) |
| icon-button-destructive | (projection only) | container | appearance: filled · state: pressed · surface: inverse (6 of 216) |

### `color.inverse.interactive.destructive.fill.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | container | appearance: filled · inset: default · state: focus-visible, pending, rest · surface: inverse (36 of 576) |
| icon-button-destructive | (projection only) | container | appearance: filled · state: focus-visible, pending, rest · surface: inverse (18 of 216) |

### `color.inverse.interactive.destructive.icon.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: hover · surface: inverse (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: hover · surface: inverse · trailing: true (18 of 576) |
| icon-button-destructive | (projection only) | icon | appearance: ghost, outline · state: hover · surface: inverse (12 of 216) |

### `color.inverse.interactive.destructive.icon.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: pressed · surface: inverse (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: pressed · surface: inverse · trailing: true (18 of 576) |
| icon-button-destructive | (projection only) | icon | appearance: ghost, outline · state: pressed · surface: inverse (12 of 216) |

### `color.inverse.interactive.destructive.icon.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: focus-visible, rest · surface: inverse (36 of 576) |
|  |  | spinner | appearance: outline, text · state: pending · surface: inverse (36 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: focus-visible, pending, rest · surface: inverse · trailing: true (45 of 576) |
| icon-button-destructive | (projection only) | icon | appearance: ghost, outline · state: focus-visible, rest · surface: inverse (24 of 216) |
|  |  | spinner | appearance: ghost, outline · state: pending · surface: inverse (12 of 216) |

### `color.inverse.interactive.destructive.on-fill`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | label | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: inverse (60 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: focus-visible, hover, pressed, rest · surface: inverse (24 of 576) |
|  |  | spinner | appearance: filled · inset: default · state: pending · surface: inverse (12 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: inverse · trailing: true (27 of 576) |
| icon-button-destructive | (projection only) | icon | appearance: filled · state: focus-visible, hover, pressed, rest · surface: inverse (24 of 216) |
|  |  | spinner | appearance: filled · state: pending · surface: inverse (6 of 216) |

### `color.inverse.interactive.destructive.subtle-fill.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | container | appearance: outline · inset: default · state: hover · surface: inverse (12 of 576) |
| icon-button-destructive | (projection only) | container | appearance: ghost, outline · state: hover · surface: inverse (12 of 216) |

### `color.inverse.interactive.destructive.subtle-fill.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | container | appearance: outline · inset: default · state: pressed · surface: inverse (12 of 576) |
| icon-button-destructive | (projection only) | container | appearance: ghost, outline · state: pressed · surface: inverse (12 of 216) |

### `color.inverse.interactive.destructive.text.hover`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | label | appearance: outline, text · state: hover · surface: inverse (36 of 576) |

### `color.inverse.interactive.destructive.text.pressed`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | label | appearance: outline, text · state: pressed · surface: inverse (36 of 576) |

### `color.inverse.interactive.destructive.text.rest`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-destructive | (projection only) | label | appearance: outline, text · state: focus-visible, pending, rest · surface: inverse (108 of 576) |

### `color.inverse.interactive.neutral.border.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | container | appearance: outline · inset: default · state: hover · surface: inverse (12 of 576) |
| icon-button-neutral | (projection only) | container | appearance: outline · state: hover · surface: inverse (6 of 216) |

### `color.inverse.interactive.neutral.border.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | container | appearance: outline · inset: default · state: pressed · surface: inverse (12 of 576) |
| icon-button-neutral | (projection only) | container | appearance: outline · state: pressed · surface: inverse (6 of 216) |

### `color.inverse.interactive.neutral.border.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | container | appearance: outline · inset: default · state: focus-visible, pending, rest · surface: inverse (36 of 576) |
| icon-button-neutral | (projection only) | container | appearance: outline · state: focus-visible, pending, rest · surface: inverse (18 of 216) |

### `color.inverse.interactive.neutral.fill.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | container | appearance: filled · inset: default · state: hover · surface: inverse (12 of 576) |
| icon-button-neutral | (projection only) | container | appearance: filled · state: hover · surface: inverse (6 of 216) |

### `color.inverse.interactive.neutral.fill.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | container | appearance: filled · inset: default · state: pressed · surface: inverse (12 of 576) |
| icon-button-neutral | (projection only) | container | appearance: filled · state: pressed · surface: inverse (6 of 216) |

### `color.inverse.interactive.neutral.fill.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | container | appearance: filled · inset: default · state: focus-visible, pending, rest · surface: inverse (36 of 576) |
| icon-button-neutral | (projection only) | container | appearance: filled · state: focus-visible, pending, rest · surface: inverse (18 of 216) |

### `color.inverse.interactive.neutral.icon.hover`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: hover · surface: inverse (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: hover · surface: inverse · trailing: true (18 of 576) |
| flush-icon-button | (projection only) | icon | state: hover · surface: inverse · tone: neutral (6 of 120) |
| icon-button-neutral | (projection only) | icon | appearance: ghost, outline · state: hover · surface: inverse (12 of 216) |
| link | (projection only) | trailingVisual | state: hover · style: standalone · surface: inverse · tone: neutral (8 of 256) |

### `color.inverse.interactive.neutral.icon.pressed`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: pressed · surface: inverse (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: pressed · surface: inverse · trailing: true (18 of 576) |
| flush-icon-button | (projection only) | icon | state: pressed · surface: inverse · tone: neutral (6 of 120) |
| icon-button-neutral | (projection only) | icon | appearance: ghost, outline · state: pressed · surface: inverse (12 of 216) |
| link | (projection only) | trailingVisual | state: pressed · style: standalone · surface: inverse · tone: neutral (8 of 256) |

### `color.inverse.interactive.neutral.icon.rest`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: focus-visible, rest · surface: inverse (36 of 576) |
|  |  | spinner | appearance: outline, text · state: pending · surface: inverse (36 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: focus-visible, pending, rest · surface: inverse · trailing: true (45 of 576) |
| flush-icon-button | (projection only) | icon | state: focus-visible, rest · surface: inverse · tone: neutral (12 of 120) |
| icon-button-neutral | (projection only) | icon | appearance: ghost, outline · state: focus-visible, rest · surface: inverse (24 of 216) |
|  |  | spinner | appearance: ghost, outline · state: pending · surface: inverse (12 of 216) |
| link | (projection only) | trailingVisual | state: focus-visible, rest · style: standalone · surface: inverse · tone: neutral (16 of 256) |

### `color.inverse.interactive.neutral.on-fill`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | label | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: inverse (60 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: focus-visible, hover, pressed, rest · surface: inverse (24 of 576) |
|  |  | spinner | appearance: filled · inset: default · state: pending · surface: inverse (12 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: inverse · trailing: true (27 of 576) |
| icon-button-neutral | (projection only) | icon | appearance: filled · state: focus-visible, hover, pressed, rest · surface: inverse (24 of 216) |
|  |  | spinner | appearance: filled · state: pending · surface: inverse (6 of 216) |

### `color.inverse.interactive.neutral.overlay.hover`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | container | appearance: outline · inset: default · state: hover · surface: inverse (12 of 576) |
| flush-icon-button | (projection only) | container | shape: round · state: hover · surface: inverse · tone: neutral (3 of 120) |
| icon-button-neutral | (projection only) | container | appearance: ghost, outline · state: hover · surface: inverse (12 of 216) |

### `color.inverse.interactive.neutral.overlay.pressed`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | container | appearance: outline · inset: default · state: pressed · surface: inverse (12 of 576) |
| flush-icon-button | (projection only) | container | shape: round · state: pressed · surface: inverse · tone: neutral (3 of 120) |
| icon-button-neutral | (projection only) | container | appearance: ghost, outline · state: pressed · surface: inverse (12 of 216) |

### `color.inverse.interactive.neutral.text.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | label | appearance: outline, text · state: hover · surface: inverse (36 of 576) |
| link | (projection only) | label | state: hover · surface: inverse · tone: neutral (16 of 256) |

### `color.inverse.interactive.neutral.text.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | label | appearance: outline, text · state: pressed · surface: inverse (36 of 576) |
| link | (projection only) | label | state: pressed · surface: inverse · tone: neutral (16 of 256) |

### `color.inverse.interactive.neutral.text.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button-neutral | (projection only) | label | appearance: outline, text · state: focus-visible, pending, rest · surface: inverse (108 of 576) |
| link | (projection only) | label | state: focus-visible, rest · surface: inverse · tone: neutral (32 of 256) |

### `color.inverse.interactive.primary.border.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | container | appearance: outline · inset: default · state: hover · surface: inverse (12 of 576) |
| icon-button | (projection only) | container | appearance: outline · state: hover · surface: inverse (6 of 216) |

### `color.inverse.interactive.primary.border.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | container | appearance: outline · inset: default · state: pressed · surface: inverse (12 of 576) |
| icon-button | (projection only) | container | appearance: outline · state: pressed · surface: inverse (6 of 216) |

### `color.inverse.interactive.primary.border.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | container | appearance: outline · inset: default · state: focus-visible, pending, rest · surface: inverse (36 of 576) |
| icon-button | (projection only) | container | appearance: outline · state: focus-visible, pending, rest · surface: inverse (18 of 216) |

### `color.inverse.interactive.primary.fill.hover`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | container | appearance: filled · inset: default · state: hover · surface: inverse (12 of 576) |
| icon-button | (projection only) | container | appearance: filled · state: hover · surface: inverse (6 of 216) |

### `color.inverse.interactive.primary.fill.pressed`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | container | appearance: filled · inset: default · state: pressed · surface: inverse (12 of 576) |
| icon-button | (projection only) | container | appearance: filled · state: pressed · surface: inverse (6 of 216) |

### `color.inverse.interactive.primary.fill.rest`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | container | appearance: filled · inset: default · state: focus-visible, pending, rest · surface: inverse (36 of 576) |
| icon-button | (projection only) | container | appearance: filled · state: focus-visible, pending, rest · surface: inverse (18 of 216) |

### `color.inverse.interactive.primary.icon.hover`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: hover · surface: inverse (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: hover · surface: inverse · trailing: true (18 of 576) |
| flush-icon-button | (projection only) | icon | state: hover · surface: inverse · tone: primary (6 of 120) |
| icon-button | (projection only) | icon | appearance: ghost, outline · state: hover · surface: inverse (12 of 216) |

### `color.inverse.interactive.primary.icon.pressed`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: pressed · surface: inverse (18 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: pressed · surface: inverse · trailing: true (18 of 576) |
| flush-icon-button | (projection only) | icon | state: pressed · surface: inverse · tone: primary (6 of 120) |
| icon-button | (projection only) | icon | appearance: ghost, outline · state: pressed · surface: inverse (12 of 216) |

### `color.inverse.interactive.primary.icon.rest`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | leadingVisual | appearance: outline, text · leading: true · state: focus-visible, rest · surface: inverse (36 of 576) |
|  |  | spinner | appearance: outline, text · state: pending · surface: inverse (36 of 576) |
|  |  | trailingVisual | appearance: outline, text · state: focus-visible, pending, rest · surface: inverse · trailing: true (45 of 576) |
| flush-icon-button | (projection only) | icon | state: focus-visible, rest · surface: inverse · tone: primary (12 of 120) |
| icon-button | (projection only) | icon | appearance: ghost, outline · state: focus-visible, rest · surface: inverse (24 of 216) |
|  |  | spinner | appearance: ghost, outline · state: pending · surface: inverse (12 of 216) |

### `color.inverse.interactive.primary.on-fill`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | label | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: inverse (60 of 576) |
|  |  | leadingVisual | appearance: filled · inset: default · leading: true · state: focus-visible, hover, pressed, rest · surface: inverse (24 of 576) |
|  |  | spinner | appearance: filled · inset: default · state: pending · surface: inverse (12 of 576) |
|  |  | trailingVisual | appearance: filled · inset: default · state: focus-visible, hover, pending, pressed, rest · surface: inverse · trailing: true (27 of 576) |
| icon-button | (projection only) | icon | appearance: filled · state: focus-visible, hover, pressed, rest · surface: inverse (24 of 216) |
|  |  | spinner | appearance: filled · state: pending · surface: inverse (6 of 216) |

### `color.inverse.interactive.primary.subtle-fill.hover`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | container | appearance: outline · inset: default · state: hover · surface: inverse (12 of 576) |
| flush-icon-button | (projection only) | container | shape: round · state: hover · surface: inverse · tone: primary (3 of 120) |
| icon-button | (projection only) | container | appearance: ghost, outline · state: hover · surface: inverse (12 of 216) |

### `color.inverse.interactive.primary.subtle-fill.pressed`

Type: color. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | container | appearance: outline · inset: default · state: pressed · surface: inverse (12 of 576) |
| flush-icon-button | (projection only) | container | shape: round · state: pressed · surface: inverse · tone: primary (3 of 120) |
| icon-button | (projection only) | container | appearance: ghost, outline · state: pressed · surface: inverse (12 of 216) |

### `color.inverse.interactive.primary.text.hover`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | label | appearance: outline, text · state: hover · surface: inverse (36 of 576) |

### `color.inverse.interactive.primary.text.pressed`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | label | appearance: outline, text · state: pressed · surface: inverse (36 of 576) |

### `color.inverse.interactive.primary.text.rest`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | (projection only) | label | appearance: outline, text · state: focus-visible, pending, rest · surface: inverse (108 of 576) |

### `color.inverse.text.link.focused`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | (projection only) | label | state: focus-visible · surface: inverse · tone: interactive (16 of 256) |

### `color.inverse.text.link.hover`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | (projection only) | label | state: hover · surface: inverse · tone: interactive (16 of 256) |

### `color.inverse.text.link.pressed`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | (projection only) | label | state: pressed · surface: inverse · tone: interactive (16 of 256) |

### `color.inverse.text.link.rest`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | (projection only) | label | state: rest · surface: inverse · tone: interactive (16 of 256) |

### `color.inverse.text.primary`

Type: color. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `neutral.count.contained.bold.label`, `neutral.status.contained.bold.label` | count | emphasis: bold · size: medium · style: contained · tone: neutral · type: count (1 of 50) |
|  |  | label | emphasis: bold · style: contained · tone: neutral · type: status (2 of 50) |
| counter | (projection only) | value | state: focus-visible, rest · surface: inverse (12 of 36) |
| title | (projection only) | label | surface: inverse (14 of 28) |
| tooltip | `label` | label | every variant (4 of 4) |

### `color.scrim.default`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| scrim | `fill` | surface | every variant (1 of 1) |

### `color.text.danger`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `danger.status.contained.subtle.label`, `danger.status.contained.surface.label` | label | emphasis: subtle, surface · style: contained · tone: danger · type: status (4 of 50) |
| field-message | `error.label` | label | status: error (1 of 4) |

### `color.text.info`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `info.status.contained.subtle.label`, `info.status.contained.surface.label` | label | emphasis: subtle, surface · style: contained · tone: info · type: status (4 of 50) |

### `color.text.link.focused`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `interactive.label.focus-visible` | label | state: focus-visible · surface: default · tone: interactive (16 of 256) |

### `color.text.link.hover`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `interactive.label.hover` | label | state: hover · surface: default · tone: interactive (16 of 256) |

### `color.text.link.pressed`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `interactive.label.pressed` | label | state: pressed · surface: default · tone: interactive (16 of 256) |

### `color.text.link.rest`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `interactive.label` | label | state: rest · surface: default · tone: interactive (16 of 256) |

### `color.text.on-brand`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| step-item | `current.body` | number | status: current (4 of 16) |

### `color.text.on-danger`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `danger.count.contained.bold.label`, `danger.status.contained.bold.label` | count | emphasis: bold · size: medium · style: contained · tone: danger · type: count (1 of 50) |
|  |  | label | emphasis: bold · style: contained · tone: danger · type: status (2 of 50) |

### `color.text.on-info`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `info.count.contained.bold.label`, `info.status.contained.bold.label` | count | emphasis: bold · size: medium · style: contained · tone: info · type: count (1 of 50) |
|  |  | label | emphasis: bold · style: contained · tone: info · type: status (2 of 50) |

### `color.text.on-success`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `success.count.contained.bold.label`, `success.status.contained.bold.label` | count | emphasis: bold · size: medium · style: contained · tone: success · type: count (1 of 50) |
|  |  | label | emphasis: bold · style: contained · tone: success · type: status (2 of 50) |

### `color.text.on-warning`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `warning.count.contained.bold.label`, `warning.status.contained.bold.label` | count | emphasis: bold · size: medium · style: contained · tone: warning · type: count (1 of 50) |
|  |  | label | emphasis: bold · style: contained · tone: warning · type: status (2 of 50) |

### `color.text.primary`

Type: color. Bound by 27 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `body` | placeholder | every variant, hidden at expansion=collapsed (48 of 48) |
| avatar | `label` | initials | type: initials (10 of 30) |
| badge | `danger.status.inline.subtle.label`, `info.status.inline.subtle.label`, `neutral.status.contained.subtle.label`, `neutral.status.contained.surface.label`, `neutral.status.inline.subtle.label`, `success.status.inline.subtle.label`, `warning.status.inline.subtle.label` | label | emphasis: subtle, surface · type: status (14 of 50) |
| banner | `body`, `label` | action | every variant (10 of 10) |
|  |  | bodyText | every variant (10 of 10) |
|  |  | closeLine | every variant (10 of 10) |
|  |  | iconLine | tone: danger, info, success, warning (8 of 10) |
|  |  | neutralIconLine | tone: neutral (2 of 10) |
| breadcrumb-item | `label` | label | kind: current · separator: chevron (2 of 10) |
| card-number-field | `label` | value | state: filled, focus-visible-filled, read-only (36 of 84) |
| card-row | `label` | title | every variant (1 of 1) |
| checkbox-row | `label` | label | every variant (6 of 6) |
| code-input-cell | `label` | digit | state: filled, focus-visible-filled (16 of 48) |
| counter | `ghost.label`, `outline.label` | value | state: focus-visible, rest · surface: default (12 of 36) |
| dialog | `body`, `label` | placeholder | every variant (64 of 64) |
|  |  | title | title: both, title (32 of 64) |
| field-label | `primary.indicator`, `primary.label` | indicator | emphasis: primary · state: rest (6 of 24) |
|  |  | label | emphasis: primary · state: rest (6 of 24) |
| list-item | `label` | number | type: ordered (4 of 12) |
| number-input | `label` | value | state: filled, focus-visible-filled, read-only (36 of 84) |
| pagination | `label` | status | style: border · type: compact (3 of 12) |
| password-field | `label` | value | state: filled, focus-visible-filled, read-only (36 of 84) |
| popover | `body`, `label` | placeholder | every variant (1 of 1) |
|  |  | title | every variant (1 of 1) |
| progress | `label` | label | shape: linear · size: medium (4 of 12) |
| radio-row | `label` | label | every variant (6 of 6) |
| search-field | `label` | value | state: filled, focus-visible-filled, read-only (36 of 84) |
| select | `label` | value | state: filled, focus-visible-filled, read-only (36 of 84) |
| slider | `label` | valueRange | header: both, value · state: focus-visible, hover, pressed, rest · type: range (24 of 120) |
|  |  | valueSingle | header: both, value · state: focus-visible, hover, pressed, rest · type: single (24 of 120) |
| step-item | `current.label`, `error.label` | label | status: current, error (8 of 16) |
| switch-row | `label` | label | every variant (4 of 4) |
| text-field | `label` | value | state: filled, focus-visible-filled, read-only (36 of 84) |
| textarea | `label` | value | state: filled, focus-visible-filled, read-only (144 of 336) |
| title | `label` | label | surface: default (14 of 28) |

### `color.text.secondary`

Type: color. Bound by 23 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-number-field | `label.empty` (not drawn), `label.focus-visible`, `label.hover`, `label.rest` | placeholder | state: focus-visible, hover, rest (36 of 84) |
| checkbox-group | `indicator` | description | every variant (6 of 6) |
| checkbox-row | `indicator` | description | every variant (6 of 6) |
| choice-tile | `unchecked.indicator` | description | selection: unchecked · state: focus-visible, rest (24 of 120) |
| choice-tile-group | `indicator` | description | every variant (48 of 48) |
| dialog | `indicator` | description | title: both, description (32 of 64) |
| divider | `label` | label | inset: none · labeled: true (4 of 14) |
| field-label | `secondary.indicator`, `secondary.label` | indicator | emphasis: secondary · state: rest (6 of 24) |
|  |  | label | emphasis: secondary · state: rest (6 of 24) |
| field-message | `default.label` | label | status: default (1 of 4) |
| menu-group | `label` | heading | every variant (1 of 1) |
| menu-item | `indicator` | description | state: rest (3 of 15) |
|  |  | shortcut | state: rest (3 of 15) |
| number-input | `indicator`, `label.empty` (not drawn), `label.focus-visible`, `label.hover`, `label.rest` | placeholder | state: focus-visible, hover, rest (36 of 84) |
|  |  | prefix | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
|  |  | suffix | state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (72 of 84) |
| password-field | `label.empty` (not drawn), `label.focus-visible`, `label.hover`, `label.rest` | placeholder | state: focus-visible, hover, rest (36 of 84) |
| progress | `body` | ringValue | shape: circular · status: active, error · type: determinate (4 of 12) |
|  |  | ringValueComplete | shape: circular · status: complete · type: determinate (2 of 12) |
|  |  | value | shape: linear · size: medium · status: active, error · type: determinate (2 of 12) |
|  |  | valueComplete | shape: linear · size: medium · status: complete · type: determinate (1 of 12) |
| radio-group | `indicator` | description | every variant (6 of 6) |
| radio-row | `indicator` | description | every variant (6 of 6) |
| search-field | `label.empty` (not drawn), `label.focus-visible`, `label.hover`, `label.rest` | placeholder | state: focus-visible, hover, rest (36 of 84) |
| select | `label.empty` (not drawn), `label.focus-visible`, `label.hover`, `label.rest` | placeholder | state: focus-visible, hover, rest (36 of 84) |
| slider | `body` | maxLabel | state: focus-visible, hover, pressed, rest (96 of 120) |
|  |  | milestone | state: focus-visible, hover, pressed, rest (96 of 120) |
|  |  | minLabel | state: focus-visible, hover, pressed, rest (96 of 120) |
| step-item | `upcoming.body`, `upcoming.label` | label | status: upcoming (4 of 16) |
|  |  | number | status: upcoming (4 of 16) |
| switch-row | `indicator` | description | every variant (4 of 4) |
| text-field | `label.empty` (not drawn), `label.focus-visible`, `label.hover`, `label.rest` | placeholder | state: focus-visible, hover, rest (36 of 84) |
| textarea | `indicator`, `label.empty` (not drawn), `label.focus-visible`, `label.hover`, `label.rest` | counter | footer: both, count · state: filled, focus-visible, focus-visible-filled, hover, read-only, rest (144 of 336) |
|  |  | placeholder | state: focus-visible, hover, rest (144 of 336) |

### `color.text.success`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `success.status.contained.subtle.label`, `success.status.contained.surface.label` | label | emphasis: subtle, surface · style: contained · tone: success · type: status (4 of 50) |
| field-message | `success.label` | label | status: success (1 of 4) |

### `color.text.warning`

Type: color. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `warning.status.contained.subtle.label`, `warning.status.contained.surface.label` | label | emphasis: subtle, surface · style: contained · tone: warning · type: status (4 of 50) |
| field-message | `warning.label` | label | status: warning (1 of 4) |

### `color.track.fill`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| slider | `fill` | track | state: focus-visible, hover, pressed, rest (96 of 120) |

### `color.veil.dark.clear`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| veil | `dark.clear` | wash | direction: from-bottom, from-left, from-right, from-top · value: dark (12 of 30) |

### `color.veil.dark.medium`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| veil | `dark.medium` | wash | intensity: medium · value: dark (5 of 30) |

### `color.veil.dark.strong`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| veil | `dark.strong` | wash | intensity: strong · value: dark (5 of 30) |

### `color.veil.dark.subtle`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| veil | `dark.subtle` | wash | intensity: subtle · value: dark (5 of 30) |

### `color.veil.light.clear`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| veil | `light.clear` | wash | direction: from-bottom, from-left, from-right, from-top · value: light (12 of 30) |

### `color.veil.light.medium`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| veil | `light.medium` | wash | intensity: medium · value: light (5 of 30) |

### `color.veil.light.strong`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| veil | `light.strong` | wash | intensity: strong · value: light (5 of 30) |

### `color.veil.light.subtle`

Type: color. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| veil | `light.subtle` | wash | intensity: subtle · value: light (5 of 30) |

### `container.min`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| banner | `min-width` | container | every variant (10 of 10) |

### `container.narrow`

Type: dimension. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| divider | `horizontal.false.width`, `horizontal.true.width` | container | orientation: horizontal (8 of 14) |
| image | `nominal-side` | frame | every variant (28 of 28) |
| scrim | `nominal-side` | surface | every variant (1 of 1) |
| veil | `nominal-side` | wash | every variant (30 of 30) |

### `control.size.lg.dot`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| radio-control | `size.large.dot` | dot | selection: checked · size: large (10 of 60) |

### `control.size.lg.height`

Type: dimension. Bound by 5 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-control | `size.large.control` | checkGlyph | selection: checked · size: large (10 of 90) |
|  |  | control | size: large (30 of 90) |
|  |  | dashGlyph | selection: indeterminate · size: large (10 of 90) |
| checkbox-row | `size.large.control` | control | size: large (2 of 6) |
| choice-tile | `size.large.control` | checkboxControl | indicator: checkbox · size: large (20 of 120) |
|  |  | radioControl | indicator: radio · size: large (20 of 120) |
| radio-control | `size.large.control` | control | size: large (20 of 60) |
| radio-row | `size.large.control` | control | size: large (2 of 6) |

### `control.size.lg.label-inset`

Type: dimension. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-row | `size.large.label-inset` | textStack | size: large (2 of 6) |
| radio-row | `size.large.label-inset` | textStack | size: large (2 of 6) |

### `control.size.lg.line-box`

Type: dimension. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-number-field | `size.large.caret-height` | caret | size: large · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: large · state: focus-visible-filled (4 of 84) |
| list-item | `size.large.line-box` | markerBox | size: large · type: ordered, unordered (2 of 12) |
| number-input | `size.large.caret-height` | caret | size: large · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: large · state: focus-visible-filled (4 of 84) |
| password-field | `size.large.caret-height` | caret | size: large · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: large · state: focus-visible-filled (4 of 84) |
| search-field | `size.large.caret-height` | caret | size: large · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: large · state: focus-visible-filled (4 of 84) |
| text-field | `size.large.caret-height` | caret | size: large · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: large · state: focus-visible-filled (4 of 84) |
| textarea | `size.large.caret-height` | caret | size: large · state: focus-visible (16 of 336) |

### `control.size.lg.radius`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-control | `size.large.radius` | control | size: large (30 of 90) |

### `control.size.lg.thumb`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `size.large.thumb` | disc | size: large (5 of 15) |
|  |  | frame | size: large (5 of 15) |

### `control.size.md.dot`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| radio-control | `size.medium.dot` | dot | selection: checked · size: medium (10 of 60) |

### `control.size.md.height`

Type: dimension. Bound by 5 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-control | `size.medium.control` | checkGlyph | selection: checked · size: medium (10 of 90) |
|  |  | control | size: medium (30 of 90) |
|  |  | dashGlyph | selection: indeterminate · size: medium (10 of 90) |
| checkbox-row | `size.medium.control` | control | size: medium (2 of 6) |
| choice-tile | `size.medium.control` | checkboxControl | indicator: checkbox · size: medium (20 of 120) |
|  |  | radioControl | indicator: radio · size: medium (20 of 120) |
| radio-control | `size.medium.control` | control | size: medium (20 of 60) |
| radio-row | `size.medium.control` | control | size: medium (2 of 6) |

### `control.size.md.inset`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| switch-control | `size.medium.inset` | track | size: medium (20 of 40) |

### `control.size.md.label-inset`

Type: dimension. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-row | `size.medium.label-inset` | textStack | size: medium (2 of 6) |
| radio-row | `size.medium.label-inset` | textStack | size: medium (2 of 6) |

### `control.size.md.line-box`

Type: dimension. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-number-field | `size.medium.caret-height` | caret | size: medium · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: medium · state: focus-visible-filled (4 of 84) |
| list-item | `size.medium.line-box` | markerBox | size: medium · type: ordered, unordered (2 of 12) |
| number-input | `size.medium.caret-height` | caret | size: medium · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: medium · state: focus-visible-filled (4 of 84) |
| password-field | `size.medium.caret-height` | caret | size: medium · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: medium · state: focus-visible-filled (4 of 84) |
| search-field | `size.medium.caret-height` | caret | size: medium · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: medium · state: focus-visible-filled (4 of 84) |
| text-field | `size.medium.caret-height` | caret | size: medium · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: medium · state: focus-visible-filled (4 of 84) |
| textarea | `size.medium.caret-height` | caret | size: medium · state: focus-visible (16 of 336) |

### `control.size.md.radius`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-control | `size.medium.radius` | control | size: medium (30 of 90) |

### `control.size.md.thumb`

Type: dimension. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `size.medium.thumb` | disc | size: medium (5 of 15) |
|  |  | frame | size: medium (5 of 15) |
| switch-control | `size.medium.dot` | thumb | size: medium (20 of 40) |

### `control.size.md.track`

Type: dimension. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| switch-control | `size.medium.control` | track | size: medium (20 of 40) |
| switch-row | `size.medium.control` | control | size: medium (2 of 4) |

### `control.size.md.width`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| switch-control | `size.medium.track` | track | size: medium (20 of 40) |

### `control.size.sm.dot`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| radio-control | `size.small.dot` | dot | selection: checked · size: small (10 of 60) |

### `control.size.sm.height`

Type: dimension. Bound by 5 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-control | `size.small.control` | checkGlyph | selection: checked · size: small (10 of 90) |
|  |  | control | size: small (30 of 90) |
|  |  | dashGlyph | selection: indeterminate · size: small (10 of 90) |
| checkbox-row | `size.small.control` | control | size: small (2 of 6) |
| choice-tile | `size.small.control` | checkboxControl | indicator: checkbox · size: small (20 of 120) |
|  |  | radioControl | indicator: radio · size: small (20 of 120) |
| radio-control | `size.small.control` | control | size: small (20 of 60) |
| radio-row | `size.small.control` | control | size: small (2 of 6) |

### `control.size.sm.inset`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| switch-control | `size.small.inset` | track | size: small (20 of 40) |

### `control.size.sm.label-inset`

Type: dimension. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-row | `size.small.label-inset` | textStack | size: small (2 of 6) |
| radio-row | `size.small.label-inset` | textStack | size: small (2 of 6) |

### `control.size.sm.line-box`

Type: dimension. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-number-field | `size.small.caret-height` | caret | size: small · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: small · state: focus-visible-filled (4 of 84) |
| list-item | `size.small.line-box` | markerBox | size: small · type: ordered, unordered (2 of 12) |
| number-input | `size.small.caret-height` | caret | size: small · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: small · state: focus-visible-filled (4 of 84) |
| password-field | `size.small.caret-height` | caret | size: small · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: small · state: focus-visible-filled (4 of 84) |
| search-field | `size.small.caret-height` | caret | size: small · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: small · state: focus-visible-filled (4 of 84) |
| text-field | `size.small.caret-height` | caret | size: small · state: focus-visible (4 of 84) |
|  |  | caretEnd | size: small · state: focus-visible-filled (4 of 84) |
| textarea | `size.small.caret-height` | caret | size: small · state: focus-visible (16 of 336) |

### `control.size.sm.radius`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-control | `size.small.radius` | control | size: small (30 of 90) |

### `control.size.sm.thumb`

Type: dimension. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `size.small.thumb` | disc | size: small (5 of 15) |
|  |  | frame | size: small (5 of 15) |
| switch-control | `size.small.dot` | thumb | size: small (20 of 40) |

### `control.size.sm.track`

Type: dimension. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| switch-control | `size.small.control` | track | size: small (20 of 40) |
| switch-row | `size.small.control` | control | size: small (2 of 4) |

### `control.size.sm.width`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| switch-control | `size.small.track` | track | size: small (20 of 40) |

### `focus.ring.offset`

Type: dimension. Bound by 22 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `ring-offset` | focusRing | state: focus-visible (3 of 15) |
| button | `ring-offset` | focusRing | state: focus-visible (96 of 576) |
| button-destructive | `ring-offset` | focusRing | state: focus-visible (96 of 576) |
| button-neutral | `ring-offset` | focusRing | state: focus-visible (96 of 576) |
| checkbox-control | `ring-offset` | focusRing | state: focus-visible (18 of 90) |
| choice-tile | `ring-offset` | focusRing | state: focus-visible (24 of 120) |
| counter | `ring-offset` | focusRing | appearance: ghost · state: focus-visible (6 of 36) |
| flush-icon-button | `ring-offset` | focusRing | state: focus-visible (24 of 120) |
| focus-ring | `offset.control` | (not drawn) | — |
| icon-button | `ring-offset` | focusRing | state: focus-visible (36 of 216) |
| icon-button-destructive | `ring-offset` | focusRing | state: focus-visible (36 of 216) |
| icon-button-neutral | `ring-offset` | focusRing | state: focus-visible (36 of 216) |
| link | `ring-offset` | focusRing | state: focus-visible (64 of 256) |
| pagination-item | `ring-offset` | focusRing | state: focus-visible · type: next, page, previous (21 of 87) |
| radio-control | `ring-offset` | focusRing | state: focus-visible (12 of 60) |
| segmented-control-segment | `ring-offset` | focusRing | state: focus-visible (6 of 30) |
| sign-in-button | `ring-offset` | focusRing | state: focus-visible (24 of 96) |
| switch-control | `ring-offset` | focusRing | state: focus-visible (8 of 40) |
| tag | `ring-offset` | focusRing | state: focus-visible (9 of 45) |
| toggle-button | `ring-offset` | focusRing | state: focus-visible (24 of 120) |
| toggle-icon-button | `ring-offset` | focusRing | state: focus-visible (12 of 60) |
| wallet-button | `ring-offset` | focusRing | state: focus-visible (34 of 68) |

### `focus.ring.offset-field`

Type: dimension. Bound by 5 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `ring-offset` | focusRing | state: focus-visible (24 of 48) |
| focus-ring | `offset.field` | (not drawn) | — |
| menu-item | `ring-offset` | focusRing | state: focus-visible (3 of 15) |
| nav-item | `ring-offset` | focusRing | state: focus-visible (12 of 48) |
| tab-item | `ring-offset` | focusRing | state: focus-visible (6 of 30) |

### `focus.ring.style`

Type: strokeStyle. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| focus-ring | `style` | (not drawn) | — |

### `focus.ring.width`

Type: dimension. Bound by 30 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `ring-width` | focusRing | state: focus-visible (3 of 15) |
| button | `ring-width` | focusRing | state: focus-visible (96 of 576) |
| button-destructive | `ring-width` | focusRing | state: focus-visible (96 of 576) |
| button-neutral | `ring-width` | focusRing | state: focus-visible (96 of 576) |
| card-number-field | `border-width.focus-visible`, `border-width.focus-visible-filled` | control | state: focus-visible, focus-visible-filled (24 of 84) |
| checkbox-control | `ring-width` | focusRing | state: focus-visible (18 of 90) |
| choice-tile | `ring-width` | focusRing | state: focus-visible (24 of 120) |
| code-input-cell | `border-width.focus-visible`, `border-width.focus-visible-filled` | container | state: focus-visible, focus-visible-filled (16 of 48) |
| counter | `outline.block.border-width.focus-visible`, `outline.inline.border-width.focus-visible`, `ring-width` | control | appearance: outline · state: focus-visible (6 of 36) |
|  |  | focusRing | appearance: ghost · state: focus-visible (6 of 36) |
| flush-icon-button | `ring-width` | focusRing | state: focus-visible (24 of 120) |
| focus-ring | `width` | ring | every variant (2 of 2) |
| icon-button | `ring-width` | focusRing | state: focus-visible (36 of 216) |
| icon-button-destructive | `ring-width` | focusRing | state: focus-visible (36 of 216) |
| icon-button-neutral | `ring-width` | focusRing | state: focus-visible (36 of 216) |
| link | `ring-width` | focusRing | state: focus-visible (64 of 256) |
| number-input | `border-width.focus-visible`, `border-width.focus-visible-filled` | control | state: focus-visible, focus-visible-filled (24 of 84) |
| pagination-item | `ring-width` | focusRing | state: focus-visible · type: next, page, previous (21 of 87) |
| password-field | `border-width.focus-visible`, `border-width.focus-visible-filled` | control | state: focus-visible, focus-visible-filled (24 of 84) |
| radio-control | `ring-width` | focusRing | state: focus-visible (12 of 60) |
| search-field | `border-width.focus-visible`, `border-width.focus-visible-filled` | control | state: focus-visible, focus-visible-filled (24 of 84) |
| segmented-control-segment | `ring-width` | focusRing | state: focus-visible (6 of 30) |
| select | `border-width.focus-visible`, `border-width.focus-visible-filled` | control | state: focus-visible, focus-visible-filled (24 of 84) |
| sign-in-button | `ring-width` | focusRing | state: focus-visible (24 of 96) |
| switch-control | `ring-width` | focusRing | state: focus-visible (8 of 40) |
| tag | `ring-width` | focusRing | state: focus-visible (9 of 45) |
| text-field | `border-width.focus-visible`, `border-width.focus-visible-filled` | control | state: focus-visible, focus-visible-filled (24 of 84) |
| textarea | `border-width.focus-visible`, `border-width.focus-visible-filled` | control | state: focus-visible, focus-visible-filled (96 of 336) |
| toggle-button | `ring-width` | focusRing | state: focus-visible (24 of 120) |
| toggle-icon-button | `ring-width` | focusRing | state: focus-visible (12 of 60) |
| wallet-button | `ring-width` | focusRing | state: focus-visible (34 of 68) |

### `grid.md.card-gap`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-row | `card-gap` | Card grid: set Columns here | every variant (1 of 1) |

### `icon.size.2xl`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `size.x-large.box` | container | size: x-large (6 of 30) |
|  |  | mask | size: x-large (6 of 30) |

### `icon.size.2xs`

Type: dimension. Bound by 28 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _accordion-indicator | `size.small.icon` | chevronDownGlyph | expansion: collapsed · indicator: chevron · size: small (1 of 12) |
|  |  | chevronUpGlyph | expansion: expanded · indicator: chevron · size: small (1 of 12) |
|  |  | frame | size: small (4 of 12) |
|  |  | minusGlyph | expansion: expanded · indicator: plus-minus · size: small (1 of 12) |
|  |  | plusGlyph | expansion: collapsed · indicator: plus-minus · size: small (1 of 12) |
| _breadcrumb-separator | `glyph-size` | chevronGlyph | type: chevron (1 of 2) |
|  |  | frame | every variant (2 of 2) |
|  |  | slashGlyph | type: slash (1 of 2) |
| avatar | `glyph.small`, `glyph.x-small` | organizationGlyph | shape: square · size: small, x-small · type: icon (2 of 30) |
|  |  | personGlyph | shape: circular · size: small, x-small · type: icon (2 of 30) |
| breadcrumbs | `back-icon` | backGlyph | path: parent · separator: chevron (2 of 6) |
| button | `size.small.icon` | leadingVisual | leading: true · size: small · state: disabled, focus-visible, hover, pressed, rest (80 of 576) |
|  |  | spinner | size: small · state: pending (32 of 576) |
|  |  | trailingVisual | size: small · trailing: true (88 of 576) |
| button-destructive | `size.small.icon` | leadingVisual | leading: true · size: small · state: disabled, focus-visible, hover, pressed, rest (80 of 576) |
|  |  | spinner | size: small · state: pending (32 of 576) |
|  |  | trailingVisual | size: small · trailing: true (88 of 576) |
| button-neutral | `size.small.icon` | leadingVisual | leading: true · size: small · state: disabled, focus-visible, hover, pressed, rest (80 of 576) |
|  |  | spinner | size: small · state: pending (32 of 576) |
|  |  | trailingVisual | size: small · trailing: true (88 of 576) |
| card-number-field | `size.small.icon` | leadingVisual | size: small (28 of 84) |
| code-input-cell | `size.small.caret-height` | caret | size: small · state: focus-visible (2 of 48) |
| field-message | `glyph-size` | errorGlyph | status: error (1 of 4) |
|  |  | message | every variant (4 of 4) |
|  |  | successGlyph | status: success (1 of 4) |
|  |  | warningGlyph | status: warning (1 of 4) |
| icon | `size.2x-small` | (not drawn) | — |
| link | `size.medium.icon`, `size.small.icon`, `size.x-small.icon` | trailingVisual | size: medium, small, x-small · style: standalone (96 of 256) |
| list-item | `size.x-small.icon` | icon | size: x-small · type: icon (1 of 12) |
| nav-item | `orientation.horizontal.arrow-size`, `orientation.horizontal.icon-size` | collapsedGlyph | expansion: collapsed · orientation: horizontal (8 of 48) |
|  |  | expandedGlyph | expansion: expanded · orientation: horizontal (8 of 48) |
|  |  | leadingVisual | orientation: horizontal (24 of 48) |
| number-input | `size.small.icon` | decrementCell | size: small · state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (24 of 84) |
|  |  | decrementSpan | size: small · state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (24 of 84) |
|  |  | incrementCell | size: small · state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (24 of 84) |
|  |  | leadingVisual | size: small (28 of 84) |
| pagination-item | `size.small.icon` | gapGlyph | labeled: false · selection: unselected · size: small · state: rest · style: border · type: ellipsis (1 of 87) |
|  |  | nextGlyph | selection: unselected · size: small · style: border · type: next (10 of 87) |
|  |  | previousGlyph | selection: unselected · size: small · style: border · type: previous (10 of 87) |
| password-field | `size.small.icon` | leadingVisual | size: small (28 of 84) |
| search-field | `size.small.icon` | leadingVisual | size: small (28 of 84) |
|  |  | trailingVisual | size: small (28 of 84) |
| segmented-control-segment | `size.small.icon` | leadingVisual | size: small (10 of 30) |
| select | `size.small.icon` | chevronCell | size: small (28 of 84) |
|  |  | leadingVisual | size: small (28 of 84) |
| sign-in-button | `size.small.mark` | mark | size: small (32 of 96) |
| spinner | `size.2x-small` | frame | size: 2x-small (1 of 5) |
|  |  | ringGlyph | size: 2x-small (1 of 5) |
| step-item | `check-size` | checkGlyph | status: complete (4 of 16) |
| tab-item | `size.small.icon` | leadingVisual | size: small (10 of 30) |
| tag | `size.small.icon` | checkGlyph | selection: selected · size: small · type: select (5 of 45) |
|  |  | closeGlyph | selection: unselected · size: small · type: dismissible (5 of 45) |
|  |  | leadingVisual | size: small (15 of 45) |
| text-field | `size.small.icon` | leadingVisual | size: small (28 of 84) |
|  |  | trailingVisual | size: small (28 of 84) |
| textarea | `grip-size` | gripGlyph | every variant (336 of 336) |
| toggle-button | `size.small.icon` | leadingVisual | leading: true · size: small (20 of 120) |

### `icon.size.lg`

Type: dimension. Bound by 11 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `size.medium.box` | container | size: medium (6 of 30) |
|  |  | mask | size: medium (6 of 30) |
| choice-tile | `size.large.icon` | visual | size: large (40 of 120) |
| icon | `size.large` | (not drawn) | — |
| icon-button | `size.large.icon` | icon | size: large · state: disabled, focus-visible, hover, pressed, rest (60 of 216) |
|  |  | spinner | size: large · state: pending (12 of 216) |
| icon-button-destructive | `size.large.icon` | icon | size: large · state: disabled, focus-visible, hover, pressed, rest (60 of 216) |
|  |  | spinner | size: large · state: pending (12 of 216) |
| icon-button-neutral | `size.large.icon` | icon | size: large · state: disabled, focus-visible, hover, pressed, rest (60 of 216) |
|  |  | spinner | size: large · state: pending (12 of 216) |
| list-item | `size.large.icon` | icon | size: large · type: icon (1 of 12) |
| provider-logo | `size.large` | (not drawn) | — |
| spinner | `size.large` | frame | size: large (1 of 5) |
|  |  | ringGlyph | size: large (1 of 5) |
| toggle-icon-button | `size.large.icon` | icon | size: large (20 of 60) |
| wallet-button | `size.large.any.mark` | mark | provider: apple-pay, google-pay, shop-pay · size: large · style: any (6 of 68) |

### `icon.size.md`

Type: dimension. Bound by 18 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `glyph.large`, `size.small.box` | container | size: small (6 of 30) |
|  |  | mask | size: small (6 of 30) |
|  |  | organizationGlyph | shape: square · size: large · type: icon (1 of 30) |
|  |  | personGlyph | shape: circular · size: large · type: icon (1 of 30) |
| banner | `glyph-size` | iconCell | tone: danger, info, success, warning (8 of 10) |
|  |  | neutralGlyph | tone: neutral (2 of 10) |
|  |  | neutralIconCell | tone: neutral (2 of 10) |
|  |  | toneGlyph | tone: danger, info, success, warning (8 of 10) |
| card-number-field | `size.large.mark-height` | cardMark | size: large (28 of 84) |
| choice-tile | `size.medium.icon` | visual | size: medium (40 of 120) |
| code-input-cell | `size.large.caret-height` | caret | size: large · state: focus-visible (2 of 48) |
| flush-icon-button | `size.large.flush`, `size.large.icon` | container | shape: flush · size: large (20 of 120) |
|  |  | icon | size: large (40 of 120) |
| icon | `size.medium` | (not drawn) | — |
| icon-button | `size.medium.icon` | icon | size: medium · state: disabled, focus-visible, hover, pressed, rest (60 of 216) |
|  |  | spinner | size: medium · state: pending (12 of 216) |
| icon-button-destructive | `size.medium.icon` | icon | size: medium · state: disabled, focus-visible, hover, pressed, rest (60 of 216) |
|  |  | spinner | size: medium · state: pending (12 of 216) |
| icon-button-neutral | `size.medium.icon` | icon | size: medium · state: disabled, focus-visible, hover, pressed, rest (60 of 216) |
|  |  | spinner | size: medium · state: pending (12 of 216) |
| list-item | `size.medium.icon` | icon | size: medium · type: icon (1 of 12) |
| progress | `header-min`, `size.small` | arcGlyph | shape: circular · size: small · status: active, error (3 of 12) |
|  |  | fullRingGlyph | shape: circular · size: small · status: complete · type: determinate (1 of 12) |
|  |  | header | shape: linear · size: medium (4 of 12) |
|  |  | ring | shape: circular · size: small (4 of 12) |
|  |  | ringGlyph | shape: circular · size: small (4 of 12) |
| provider-logo | `size.medium` | (not drawn) | — |
| select | `size.large.chevron` | chevronGlyph | size: large (28 of 84) |
| spinner | `size.medium` | frame | size: medium (1 of 5) |
|  |  | ringGlyph | size: medium (1 of 5) |
| step-item | `size.medium.marker` | connectorCell | orientation: horizontal · size: medium (4 of 16) |
|  |  | errorGlyph | size: medium · status: error (2 of 16) |
|  |  | marker | size: medium (8 of 16) |
| toggle-icon-button | `size.medium.icon` | icon | size: medium (20 of 60) |
| wallet-button | `size.medium.any.mark` | mark | size: medium · style: any (8 of 68) |

### `icon.size.sm`

Type: dimension. Bound by 35 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _accordion-indicator | `size.large.icon` | chevronDownGlyph | expansion: collapsed · indicator: chevron · size: large (1 of 12) |
|  |  | chevronUpGlyph | expansion: expanded · indicator: chevron · size: large (1 of 12) |
|  |  | frame | size: large (4 of 12) |
|  |  | minusGlyph | expansion: expanded · indicator: plus-minus · size: large (1 of 12) |
|  |  | plusGlyph | expansion: collapsed · indicator: plus-minus · size: large (1 of 12) |
| avatar | `glyph.medium`, `size.x-small.box` | container | size: x-small (6 of 30) |
|  |  | mask | size: x-small (6 of 30) |
|  |  | organizationGlyph | shape: square · size: medium · type: icon (1 of 30) |
|  |  | personGlyph | shape: circular · size: medium · type: icon (1 of 30) |
| banner | `close-size` | closeCell | every variant (10 of 10) |
| button | `size.large.icon` | leadingVisual | leading: true · size: large · state: disabled, focus-visible, hover, pressed, rest (80 of 576) |
|  |  | spinner | size: large · state: pending (32 of 576) |
|  |  | trailingVisual | size: large · trailing: true (88 of 576) |
| button-destructive | `size.large.icon` | leadingVisual | leading: true · size: large · state: disabled, focus-visible, hover, pressed, rest (80 of 576) |
|  |  | spinner | size: large · state: pending (32 of 576) |
|  |  | trailingVisual | size: large · trailing: true (88 of 576) |
| button-neutral | `size.large.icon` | leadingVisual | leading: true · size: large · state: disabled, focus-visible, hover, pressed, rest (80 of 576) |
|  |  | spinner | size: large · state: pending (32 of 576) |
|  |  | trailingVisual | size: large · trailing: true (88 of 576) |
| card-number-field | `size.large.icon`, `size.medium.mark-height`, `size.small.mark-height` | cardMark | size: medium, small (56 of 84) |
|  |  | leadingVisual | size: large (28 of 84) |
| choice-tile | `size.small.icon` | visual | size: small (40 of 120) |
| code-input-cell | `size.medium.caret-height` | caret | size: medium · state: focus-visible (2 of 48) |
| flush-icon-button | `size.medium.flush`, `size.medium.icon`, `size.small.flush`, `size.small.icon` | container | shape: flush · size: medium, small (40 of 120) |
|  |  | icon | size: medium, small (80 of 120) |
| icon | `size.small` | (not drawn) | — |
| icon-button | `size.small.icon` | icon | size: small · state: disabled, focus-visible, hover, pressed, rest (60 of 216) |
|  |  | spinner | size: small · state: pending (12 of 216) |
| icon-button-destructive | `size.small.icon` | icon | size: small · state: disabled, focus-visible, hover, pressed, rest (60 of 216) |
|  |  | spinner | size: small · state: pending (12 of 216) |
| icon-button-neutral | `size.small.icon` | icon | size: small · state: disabled, focus-visible, hover, pressed, rest (60 of 216) |
|  |  | spinner | size: small · state: pending (12 of 216) |
| link | `size.large.icon` | trailingVisual | size: large · style: standalone (32 of 256) |
| list-item | `size.small.icon` | icon | size: small · type: icon (1 of 12) |
| menu-item | `line` | chevronCell | intent: default · type: submenu (5 of 15) |
|  |  | leadCell | every variant (15 of 15) |
|  |  | trailCell | every variant (15 of 15) |
| nav-item | `orientation.vertical.arrow-size`, `orientation.vertical.icon-size` | collapsedGlyph | expansion: collapsed · orientation: vertical (8 of 48) |
|  |  | expandedGlyph | expansion: expanded · orientation: vertical (8 of 48) |
|  |  | leadingVisual | orientation: vertical (24 of 48) |
| number-input | `size.large.icon` | decrementCell | size: large · state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (24 of 84) |
|  |  | decrementSpan | size: large · state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (24 of 84) |
|  |  | incrementCell | size: large · state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (24 of 84) |
|  |  | leadingVisual | size: large (28 of 84) |
| pagination-item | `size.large.icon` | gapGlyph | labeled: false · selection: unselected · size: large · state: rest · style: border · type: ellipsis (1 of 87) |
|  |  | nextGlyph | selection: unselected · size: large · style: border · type: next (10 of 87) |
|  |  | previousGlyph | selection: unselected · size: large · style: border · type: previous (10 of 87) |
| password-field | `size.large.icon` | leadingVisual | size: large (28 of 84) |
| provider-logo | `size.small` | (not drawn) | — |
| search-field | `size.large.icon` | leadingVisual | size: large (28 of 84) |
|  |  | trailingVisual | size: large (28 of 84) |
| segmented-control-segment | `size.large.icon` | leadingVisual | size: large (10 of 30) |
| select | `size.large.icon`, `size.medium.chevron` | chevronCell | size: large (28 of 84) |
|  |  | chevronGlyph | size: medium (28 of 84) |
|  |  | leadingVisual | size: large (28 of 84) |
| sign-in-button | `size.large.mark` | mark | size: large (32 of 96) |
| spinner | `size.small` | frame | size: small (1 of 5) |
|  |  | ringGlyph | size: small (1 of 5) |
| step-item | `size.small.marker` | connectorCell | orientation: horizontal · size: small (4 of 16) |
|  |  | errorGlyph | size: small · status: error (2 of 16) |
|  |  | marker | size: small (8 of 16) |
| tab-item | `size.large.icon` | leadingVisual | size: large (10 of 30) |
| tag | `size.large.icon` | checkGlyph | selection: selected · size: large · type: select (5 of 45) |
|  |  | closeGlyph | selection: unselected · size: large · type: dismissible (5 of 45) |
|  |  | leadingVisual | size: large (15 of 45) |
| text-field | `size.large.icon` | leadingVisual | size: large (28 of 84) |
|  |  | trailingVisual | size: large (28 of 84) |
| toast | `glyph-size` | successGlyph | intent: success (1 of 2) |
| toggle-button | `size.large.icon` | leadingVisual | leading: true · size: large (20 of 120) |
| toggle-icon-button | `size.small.icon` | icon | size: small (20 of 60) |
| wallet-button | `size.small.any.mark` | mark | provider: apple-pay, paypal · size: small · style: any (4 of 68) |

### `icon.size.xl`

Type: dimension. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `glyph.x-large`, `size.large.box` | container | size: large (6 of 30) |
|  |  | mask | size: large (6 of 30) |
|  |  | organizationGlyph | shape: square · size: x-large · type: icon (1 of 30) |
|  |  | personGlyph | shape: circular · size: x-large · type: icon (1 of 30) |
| code-input-cell | `size.x-large.caret-height` | caret | size: x-large · state: focus-visible (2 of 48) |
| progress | `size.medium` | arcGlyph | shape: circular · size: medium · status: active, error (3 of 12) |
|  |  | fullRingGlyph | shape: circular · size: medium · status: complete · type: determinate (1 of 12) |
|  |  | ring | shape: circular · size: medium (4 of 12) |
|  |  | ringGlyph | shape: circular · size: medium (4 of 12) |

### `icon.size.xs`

Type: dimension. Bound by 19 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _accordion-indicator | `size.medium.icon` | chevronDownGlyph | expansion: collapsed · indicator: chevron · size: medium (1 of 12) |
|  |  | chevronUpGlyph | expansion: expanded · indicator: chevron · size: medium (1 of 12) |
|  |  | frame | size: medium (4 of 12) |
|  |  | minusGlyph | expansion: expanded · indicator: plus-minus · size: medium (1 of 12) |
|  |  | plusGlyph | expansion: collapsed · indicator: plus-minus · size: medium (1 of 12) |
| button | `size.medium.icon` | leadingVisual | leading: true · size: medium · state: disabled, focus-visible, hover, pressed, rest (80 of 576) |
|  |  | spinner | size: medium · state: pending (32 of 576) |
|  |  | trailingVisual | size: medium · trailing: true (88 of 576) |
| button-destructive | `size.medium.icon` | leadingVisual | leading: true · size: medium · state: disabled, focus-visible, hover, pressed, rest (80 of 576) |
|  |  | spinner | size: medium · state: pending (32 of 576) |
|  |  | trailingVisual | size: medium · trailing: true (88 of 576) |
| button-neutral | `size.medium.icon` | leadingVisual | leading: true · size: medium · state: disabled, focus-visible, hover, pressed, rest (80 of 576) |
|  |  | spinner | size: medium · state: pending (32 of 576) |
|  |  | trailingVisual | size: medium · trailing: true (88 of 576) |
| card-number-field | `size.medium.icon` | leadingVisual | size: medium (28 of 84) |
| icon | `size.x-small` | (not drawn) | — |
| menu-item | `icon` | checkGlyph | every variant (15 of 15) |
|  |  | chevronGlyph | intent: default · type: submenu (5 of 15) |
|  |  | indicatorCell | every variant (15 of 15) |
|  |  | leadingVisual | every variant (15 of 15) |
| number-input | `size.medium.icon` | decrementCell | size: medium · state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (24 of 84) |
|  |  | decrementSpan | size: medium · state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (24 of 84) |
|  |  | incrementCell | size: medium · state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (24 of 84) |
|  |  | leadingVisual | size: medium (28 of 84) |
| pagination-item | `size.medium.icon` | gapGlyph | labeled: false · selection: unselected · size: medium · state: rest · style: border · type: ellipsis (1 of 87) |
|  |  | nextGlyph | selection: unselected · size: medium · style: border · type: next (10 of 87) |
|  |  | previousGlyph | selection: unselected · size: medium · style: border · type: previous (10 of 87) |
| password-field | `size.medium.icon` | leadingVisual | size: medium (28 of 84) |
| search-field | `size.medium.icon` | leadingVisual | size: medium (28 of 84) |
|  |  | trailingVisual | size: medium (28 of 84) |
| segmented-control-segment | `size.medium.icon` | leadingVisual | size: medium (10 of 30) |
| select | `size.medium.icon`, `size.small.chevron` | chevronCell | size: medium (28 of 84) |
|  |  | chevronGlyph | size: small (28 of 84) |
|  |  | leadingVisual | size: medium (28 of 84) |
| sign-in-button | `size.medium.mark` | mark | size: medium (32 of 96) |
| spinner | `size.x-small` | frame | size: x-small (1 of 5) |
|  |  | ringGlyph | size: x-small (1 of 5) |
| tab-item | `size.medium.icon` | leadingVisual | size: medium (10 of 30) |
| tag | `size.medium.icon` | checkGlyph | selection: selected · size: medium · type: select (5 of 45) |
|  |  | closeGlyph | selection: unselected · size: medium · type: dismissible (5 of 45) |
|  |  | leadingVisual | size: medium (15 of 45) |
| text-field | `size.medium.icon` | leadingVisual | size: medium (28 of 84) |
|  |  | trailingVisual | size: medium (28 of 84) |
| toggle-button | `size.medium.icon` | leadingVisual | leading: true · size: medium (20 of 120) |

### `motion.duration-reduced.fast`

Type: duration. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| image | `motion.reveal-reduced` | (not drawn) | — |
| skeleton | `motion.swap-reduced` | (not drawn) | — |

### `motion.duration-reduced.spin`

Type: duration. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| spinner | `motion.turn-reduced` | (not drawn) | — |

### `motion.duration.fast`

Type: duration. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| image | `motion.reveal` | (not drawn) | — |
| skeleton | `motion.swap` | (not drawn) | — |

### `motion.duration.spin`

Type: duration. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| spinner | `motion.turn` | (not drawn) | — |

### `motion.duration.sweep`

Type: duration. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| skeleton | `motion.pulse` | (not drawn) | — |

### `motion.easing-role.default`

Type: cubicBezier. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| skeleton | `motion.pulse-easing` | (not drawn) | — |

### `motion.easing-role.enter`

Type: cubicBezier. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| image | `motion.reveal-easing` | (not drawn) | — |
| skeleton | `motion.swap-easing` | (not drawn) | — |

### `motion.preset.pop.duration`

Type: duration. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| spinner | `motion.enter` | (not drawn) | — |

### `motion.preset.pop.duration-reduced`

Type: duration. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| spinner | `motion.enter-reduced` | (not drawn) | — |

### `motion.preset.pop.easing`

Type: cubicBezier. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| spinner | `motion.enter-easing` | (not drawn) | — |

### `motion.preset.press.duration`

Type: duration. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `motion.press` | (not drawn) | — |
| button-destructive | `motion.press` | (not drawn) | — |
| button-neutral | `motion.press` | (not drawn) | — |
| flush-icon-button | `motion.press` | (not drawn) | — |
| icon-button | `motion.press` | (not drawn) | — |
| icon-button-destructive | `motion.press` | (not drawn) | — |
| icon-button-neutral | `motion.press` | (not drawn) | — |
| sign-in-button | `motion.press` | (not drawn) | — |
| toggle-button | `motion.press` | (not drawn) | — |
| toggle-icon-button | `motion.press` | (not drawn) | — |

### `motion.preset.press.duration-reduced`

Type: duration. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `motion.press-reduced` | (not drawn) | — |
| button-destructive | `motion.press-reduced` | (not drawn) | — |
| button-neutral | `motion.press-reduced` | (not drawn) | — |
| flush-icon-button | `motion.press-reduced` | (not drawn) | — |
| icon-button | `motion.press-reduced` | (not drawn) | — |
| icon-button-destructive | `motion.press-reduced` | (not drawn) | — |
| icon-button-neutral | `motion.press-reduced` | (not drawn) | — |
| sign-in-button | `motion.press-reduced` | (not drawn) | — |
| toggle-button | `motion.press-reduced` | (not drawn) | — |
| toggle-icon-button | `motion.press-reduced` | (not drawn) | — |

### `motion.preset.press.easing`

Type: cubicBezier. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `motion.press-easing` | (not drawn) | — |
| button-destructive | `motion.press-easing` | (not drawn) | — |
| button-neutral | `motion.press-easing` | (not drawn) | — |
| flush-icon-button | `motion.press-easing` | (not drawn) | — |
| icon-button | `motion.press-easing` | (not drawn) | — |
| icon-button-destructive | `motion.press-easing` | (not drawn) | — |
| icon-button-neutral | `motion.press-easing` | (not drawn) | — |
| sign-in-button | `motion.press-easing` | (not drawn) | — |
| toggle-button | `motion.press-easing` | (not drawn) | — |
| toggle-icon-button | `motion.press-easing` | (not drawn) | — |

### `motion.preset.state.duration`

Type: duration. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `motion.state` | (not drawn) | — |
| button-destructive | `motion.state` | (not drawn) | — |
| button-neutral | `motion.state` | (not drawn) | — |
| flush-icon-button | `motion.state` | (not drawn) | — |
| icon-button | `motion.state` | (not drawn) | — |
| icon-button-destructive | `motion.state` | (not drawn) | — |
| icon-button-neutral | `motion.state` | (not drawn) | — |
| sign-in-button | `motion.state` | (not drawn) | — |
| toggle-button | `motion.state` | (not drawn) | — |
| toggle-icon-button | `motion.state` | (not drawn) | — |

### `motion.preset.state.duration-reduced`

Type: duration. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `motion.state-reduced` | (not drawn) | — |
| button-destructive | `motion.state-reduced` | (not drawn) | — |
| button-neutral | `motion.state-reduced` | (not drawn) | — |
| flush-icon-button | `motion.state-reduced` | (not drawn) | — |
| icon-button | `motion.state-reduced` | (not drawn) | — |
| icon-button-destructive | `motion.state-reduced` | (not drawn) | — |
| icon-button-neutral | `motion.state-reduced` | (not drawn) | — |
| sign-in-button | `motion.state-reduced` | (not drawn) | — |
| toggle-button | `motion.state-reduced` | (not drawn) | — |
| toggle-icon-button | `motion.state-reduced` | (not drawn) | — |

### `motion.preset.state.easing`

Type: cubicBezier. Bound by 10 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `motion.state-easing` | (not drawn) | — |
| button-destructive | `motion.state-easing` | (not drawn) | — |
| button-neutral | `motion.state-easing` | (not drawn) | — |
| flush-icon-button | `motion.state-easing` | (not drawn) | — |
| icon-button | `motion.state-easing` | (not drawn) | — |
| icon-button-destructive | `motion.state-easing` | (not drawn) | — |
| icon-button-neutral | `motion.state-easing` | (not drawn) | — |
| sign-in-button | `motion.state-easing` | (not drawn) | — |
| toggle-button | `motion.state-easing` | (not drawn) | — |
| toggle-icon-button | `motion.state-easing` | (not drawn) | — |

### `radius.2xl`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| dialog | `placement.bottom.radius-top`, `placement.center.radius-bottom`, `placement.center.radius-top` | panel | placement: bottom, center (32 of 64) |

### `radius.capsule`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| progress | `radius` | fill | shape: linear · size: medium (4 of 12) |
|  |  | track | shape: linear · size: medium (4 of 12) |

### `radius.lg`

Type: dimension. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| code-input-cell | `size.x-large.radius` | container | size: x-large (12 of 48) |
| menu | `radius` | panel | every variant (1 of 1) |
| popover | `radius` | panel | every variant (1 of 1) |

### `radius.md`

Type: dimension. Bound by 27 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `square.large.radius`, `square.medium.radius`, `square.x-large.radius` | mask | shape: square · size: large, medium, x-large (9 of 30) |
| banner | `edge.contained.radius` | container | edge: contained (5 of 10) |
| button | `radius` | container | every variant (576 of 576) |
| button-destructive | `radius` | container | every variant (576 of 576) |
| button-neutral | `radius` | container | every variant (576 of 576) |
| card-number-field | `radius` | control | every variant (84 of 84) |
| choice-tile | `radius` | container | every variant (120 of 120) |
| code-input-cell | `size.large.radius`, `size.medium.radius`, `size.small.radius` | container | size: large, medium, small (36 of 48) |
| counter | `radius` | control | every variant (36 of 36) |
| icon-button | `radius.square` | container | shape: square (108 of 216) |
| icon-button-destructive | `radius.square` | container | shape: square (108 of 216) |
| icon-button-neutral | `radius.square` | container | shape: square (108 of 216) |
| menu-item | `radius` | row | every variant (15 of 15) |
| number-input | `radius` | control | every variant (84 of 84) |
| pagination-item | `radius` | container | every variant (87 of 87) |
| password-field | `radius` | control | every variant (84 of 84) |
| search-field | `radius` | control | every variant (84 of 84) |
| segmented-control | `radius` | track | every variant (3 of 3) |
| select | `radius` | control | every variant (84 of 84) |
| sign-in-button | `radius` | container | every variant (96 of 96) |
| skeleton | `rect.radius` | block | shape: rect · size: medium (1 of 4) |
| text-field | `radius` | control | every variant (84 of 84) |
| textarea | `radius` | control | every variant (336 of 336) |
| toggle-button | `radius` | container | every variant (120 of 120) |
| toggle-icon-button | `radius` | container | every variant (60 of 60) |
| tooltip | `radius` | bubble | every variant (4 of 4) |
| wallet-button | `radius` | container | every variant (68 of 68) |

### `radius.none`

Type: dimension. Bound by 6 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `inline.count.radius` (not drawn), `inline.dot.radius` (not drawn), `inline.status.radius` | surface | emphasis: subtle · style: inline · type: status (10 of 50) |
| banner | `edge.full-bleed.radius` | container | edge: full-bleed (5 of 10) |
| dialog | `placement.bottom.radius-bottom`, `placement.end.radius-bottom`, `placement.end.radius-top`, `placement.full.radius-bottom`, `placement.full.radius-top` | panel | placement: bottom, end, full (48 of 64) |
| flush-icon-button | `radius.flush` | container | shape: flush (60 of 120) |
| image | `frame-radius` | frame | every variant (28 of 28) |
| slider | `bar-end`, `range.bar-start` | bar | every variant (120 of 120) |

### `radius.round`

Type: dimension. Bound by 14 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `radius` | disc | every variant (15 of 15) |
|  |  | frame | every variant (15 of 15) |
|  |  | hoverHalo | every variant (15 of 15) |
|  |  | pressHalo | every variant (15 of 15) |
| avatar | `circular.large.radius`, `circular.medium.radius`, `circular.small.radius`, `circular.x-large.radius`, `circular.x-small.radius`, `presence-ring.radius` | mask | shape: circular (15 of 30) |
|  |  | presenceRing | every variant (30 of 30) |
| badge | `contained.count.radius`, `contained.dot.radius`, `status-dot.radius` | statusDot | emphasis: subtle · style: inline · type: status (10 of 50) |
|  |  | surface | emphasis: bold · size: medium · style: contained · type: count, dot (10 of 50) |
| flush-icon-button | `radius.round` | container | shape: round (60 of 120) |
| icon-button | `radius.circular` | container | shape: circular (108 of 216) |
| icon-button-destructive | `radius.circular` | container | shape: circular (108 of 216) |
| icon-button-neutral | `radius.circular` | container | shape: circular (108 of 216) |
| list-item | `radius` | bullet | type: unordered (4 of 12) |
| radio-control | `radius` | control | every variant (60 of 60) |
|  |  | dot | selection: checked (30 of 60) |
| skeleton | `circle.radius` | block | shape: circle · size: medium (1 of 4) |
| slider | `radius`, `single.bar-start` | bar | type: single (60 of 120) |
|  |  | track | every variant (120 of 120) |
| step-item | `radius` | marker | every variant (16 of 16) |
| switch-control | `radius` | thumb | every variant (40 of 40) |
|  |  | track | every variant (40 of 40) |
| tag | `radius` | container | every variant (45 of 45) |

### `radius.sm`

Type: dimension. Bound by 5 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `square.small.radius`, `square.x-small.radius` | mask | shape: square · size: small, x-small (6 of 30) |
| badge | `contained.status.radius` | surface | style: contained · type: status (30 of 50) |
| provider-logo | `tile.radius` | glyph | name: payment/affirm, payment/amazon-pay, payment/amex, payment/apple-pay, payment/diners-club, payment/discover, payment/generic, payment/google-pay, payment/klarna, payment/maestro, payment/mastercard, payment/paypal, payment/shop-pay, payment/venmo, payment/visa (15 of 90) |
| segmented-control-segment | `indicator-radius` | indicator | every variant (30 of 30) |
| skeleton | `text.radius` | firstBar | shape: text (2 of 4) |
|  |  | lastBar | shape: text (2 of 4) |
|  |  | middleBar | shape: text (2 of 4) |

### `radius.xl`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| toast | `radius` | container | every variant (2 of 2) |

### `shadow.lg`

Type: shadow. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| menu | `shadow` | panel | every variant (1 of 1) |
| popover | `shadow` | panel | every variant (1 of 1) |
| toast | `shadow` | container | every variant (2 of 2) |

### `shadow.xl`

Type: shadow. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| dialog | `shadow` | panel | every variant (64 of 64) |

### `size.lg.height`

Type: dimension. Bound by 26 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.large.min-height` | header | size: large (16 of 48) |
| button | `size.large.height` | container | size: large (192 of 576) |
| button-destructive | `size.large.height` | container | size: large (192 of 576) |
| button-neutral | `size.large.height` | container | size: large (192 of 576) |
| card-number-field | `size.large.height` | control | size: large (28 of 84) |
| checkbox-row | `size.large.min-height` | row | size: large (2 of 6) |
| choice-tile | `size.large.min-height` | container | size: large (40 of 120) |
| counter | `size.large.height` | control | size: large (12 of 36) |
| flush-icon-button | `size.large.round` | container | shape: round · size: large (20 of 120) |
| icon-button | `size.large.side` | container | size: large (72 of 216) |
| icon-button-destructive | `size.large.side` | container | size: large (72 of 216) |
| icon-button-neutral | `size.large.side` | container | size: large (72 of 216) |
| number-input | `size.large.height` | control | size: large (28 of 84) |
| pagination-item | `size.large.height` | container | size: large (29 of 87) |
| password-field | `size.large.height` | control | size: large (28 of 84) |
| radio-row | `size.large.min-height` | row | size: large (2 of 6) |
| search-field | `size.large.height` | control | size: large (28 of 84) |
| segmented-control-segment | `size.large.height` | container | size: large (10 of 30) |
| select | `size.large.min-height` | control | size: large (28 of 84) |
| sign-in-button | `size.large.height` | container | size: large (32 of 96) |
| tab-item | `size.large.height` | container | size: large (10 of 30) |
| tag | `size.large.height` | container | size: large (15 of 45) |
|  |  | dismiss | selection: unselected · size: large · type: dismissible (5 of 45) |
| text-field | `size.large.height` | control | size: large (28 of 84) |
| toggle-button | `size.large.height` | container | size: large (40 of 120) |
| toggle-icon-button | `size.large.side` | container | size: large (20 of 60) |
| wallet-button | `size.large.black.mark`, `size.large.blue.mark` (not drawn), `size.large.gold.mark` (not drawn), `size.large.height`, `size.large.purple.mark`, `size.large.silver.mark` (not drawn), `size.large.white-outline.mark`, `size.large.white.mark` | container | provider: apple-pay, google-pay, shop-pay · size: large · style: any, black, purple, white, white-outline (18 of 68) |
|  |  | mark | provider: apple-pay, google-pay, shop-pay · size: large · style: black, purple, white, white-outline (12 of 68) |

### `size.md.height`

Type: dimension. Bound by 28 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `size.medium.height` | container | size: medium (192 of 576) |
| button-destructive | `size.medium.height` | container | size: medium (192 of 576) |
| button-neutral | `size.medium.height` | container | size: medium (192 of 576) |
| card-number-field | `size.medium.height` | control | size: medium (28 of 84) |
| checkbox-row | `size.medium.min-height` | row | size: medium (2 of 6) |
| counter | `size.medium.height` | control | size: medium (12 of 36) |
| divider | `vertical.false.height` | container | inset: middle-inset, none · labeled: false · orientation: vertical (4 of 14) |
| flush-icon-button | `size.medium.round` | container | shape: round · size: medium (20 of 120) |
| focus-ring | `nominal-side` | ring | every variant (2 of 2) |
| icon-button | `size.medium.side` | container | size: medium (72 of 216) |
| icon-button-destructive | `size.medium.side` | container | size: medium (72 of 216) |
| icon-button-neutral | `size.medium.side` | container | size: medium (72 of 216) |
| number-input | `size.medium.height` | control | size: medium (28 of 84) |
| pagination-item | `size.medium.height` | container | size: medium (29 of 87) |
| password-field | `size.medium.height` | control | size: medium (28 of 84) |
| radio-row | `size.medium.min-height` | row | size: medium (2 of 6) |
| search-field | `size.medium.height` | control | size: medium (28 of 84) |
| segmented-control-segment | `size.medium.height` | container | size: medium (10 of 30) |
| select | `size.medium.min-height` | control | size: medium (28 of 84) |
| sign-in-button | `size.medium.height` | container | size: medium (32 of 96) |
| switch-row | `size.medium.min-height` | row | size: medium (2 of 4) |
| tab-item | `size.medium.height` | container | size: medium (10 of 30) |
| tag | `size.medium.height` | container | size: medium (15 of 45) |
|  |  | dismiss | selection: unselected · size: medium · type: dismissible (5 of 45) |
| text-field | `size.medium.height` | control | size: medium (28 of 84) |
| toast | `min-height` | container | every variant (2 of 2) |
| toggle-button | `size.medium.height` | container | size: medium (40 of 120) |
| toggle-icon-button | `size.medium.side` | container | size: medium (20 of 60) |
| wallet-button | `size.medium.black.mark`, `size.medium.blue.mark`, `size.medium.gold.mark`, `size.medium.height`, `size.medium.purple.mark`, `size.medium.silver.mark`, `size.medium.white-outline.mark`, `size.medium.white.mark` | container | size: medium (30 of 68) |
|  |  | mark | size: medium · style: black, blue, gold, purple, silver, white, white-outline (22 of 68) |

### `size.md.min-height`

Type: dimension. Bound by 5 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.medium.min-height`, `size.small.min-height` | header | size: medium, small (32 of 48) |
| choice-tile | `size.medium.min-height` | container | size: medium (40 of 120) |
| menu-item | `min-height` | row | every variant (15 of 15) |
| nav-item | `min-height` | container | every variant (48 of 48) |
| slider | `control-height` | control | every variant (120 of 120) |

### `size.sm.height`

Type: dimension. Bound by 26 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `size.small.height` | container | size: small (192 of 576) |
| button-destructive | `size.small.height` | container | size: small (192 of 576) |
| button-neutral | `size.small.height` | container | size: small (192 of 576) |
| card-number-field | `size.small.height` | control | size: small (28 of 84) |
| checkbox-row | `size.small.min-height` | row | size: small (2 of 6) |
| choice-tile | `size.small.min-height` | container | size: small (40 of 120) |
| counter | `size.small.height` | control | size: small (12 of 36) |
| flush-icon-button | `size.small.round` | container | shape: round · size: small (20 of 120) |
| icon-button | `size.small.side` | container | size: small (72 of 216) |
| icon-button-destructive | `size.small.side` | container | size: small (72 of 216) |
| icon-button-neutral | `size.small.side` | container | size: small (72 of 216) |
| number-input | `size.small.height` | control | size: small (28 of 84) |
| pagination-item | `size.small.height` | container | size: small (29 of 87) |
| password-field | `size.small.height` | control | size: small (28 of 84) |
| radio-row | `size.small.min-height` | row | size: small (2 of 6) |
| search-field | `size.small.height` | control | size: small (28 of 84) |
| segmented-control-segment | `size.small.height` | container | size: small (10 of 30) |
| select | `size.small.min-height` | control | size: small (28 of 84) |
| sign-in-button | `size.small.height` | container | size: small (32 of 96) |
| switch-row | `size.small.min-height` | row | size: small (2 of 4) |
| tab-item | `size.small.height` | container | size: small (10 of 30) |
| tag | `size.small.height` | container | size: small (15 of 45) |
|  |  | dismiss | selection: unselected · size: small · type: dismissible (5 of 45) |
| text-field | `size.small.height` | control | size: small (28 of 84) |
| toggle-button | `size.small.height` | container | size: small (40 of 120) |
| toggle-icon-button | `size.small.side` | container | size: small (20 of 60) |
| wallet-button | `size.small.black.mark`, `size.small.blue.mark`, `size.small.gold.mark`, `size.small.height`, `size.small.purple.mark` (not drawn), `size.small.silver.mark`, `size.small.white-outline.mark`, `size.small.white.mark` | container | provider: apple-pay, paypal · size: small · style: any, black, blue, gold, silver, white, white-outline (20 of 68) |
|  |  | mark | provider: apple-pay, paypal · size: small · style: black, blue, gold, silver, white, white-outline (16 of 68) |

### `size.xl.height`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| divider | `vertical.true.height` | container | inset: none · labeled: true · orientation: vertical (2 of 14) |

### `space.0`

Type: dimension. Bound by 32 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.large.panel-pad-top`, `size.large.title-offset`, `size.medium.panel-pad-top`, `size.medium.title-offset`, `size.small.panel-pad-top` | content | every variant, hidden at expansion=collapsed (48 of 48) |
|  |  | titleBox | size: large, medium (32 of 48) |
| avatar | `presence-inset` | presenceRing | every variant (30 of 30) |
| badge | `size.medium.contained.dot.pad-x`, `size.medium.contained.dot.pad-y`, `size.medium.contained.gap`, `size.medium.inline.count.pad-x` (not drawn), `size.medium.inline.count.pad-y` (not drawn), `size.medium.inline.dot.pad-x` (not drawn), `size.medium.inline.dot.pad-y` (not drawn), `size.medium.inline.status.pad-x`, `size.medium.inline.status.pad-y`, `size.small.contained.dot.pad-x` (not drawn), `size.small.contained.dot.pad-y` (not drawn), `size.small.contained.gap`, `size.small.inline.count.pad-x` (not drawn), `size.small.inline.count.pad-y` (not drawn), `size.small.inline.dot.pad-x` (not drawn), `size.small.inline.dot.pad-y` (not drawn), `size.small.inline.status.pad-x`, `size.small.inline.status.pad-y` | surface | every variant (50 of 50) |
| banner | `title-offset` | titleBox | every variant (10 of 10) |
| button | `inset.flush` | container | appearance: text · inset: flush (144 of 576) |
| button-destructive | `inset.flush` | container | appearance: text · inset: flush (144 of 576) |
| button-neutral | `inset.flush` | container | appearance: text · inset: flush (144 of 576) |
| checkbox-group | `gap`, `pad-x`, `pad-y` | container | every variant (6 of 6) |
|  |  | descriptionCell | every variant (6 of 6) |
|  |  | items | every variant (6 of 6) |
| checkbox-row | `pad-x` | row | every variant (6 of 6) |
| choice-tile-group | `pad-x`, `pad-y` | container | every variant (48 of 48) |
|  |  | descriptionCell | every variant (48 of 48) |
| code-input-cell | `pad` | content | every variant (48 of 48) |
| counter | `ghost.size.large.pad-x`, `ghost.size.medium.pad-x`, `ghost.size.small.pad-x`, `pad-y` | control | every variant (30 of 36) |
|  |  | entry | every variant (36 of 36) |
| dialog | `pad-none` | body | every variant (64 of 64) |
|  |  | footer | footer: fill, inline, stacked (48 of 64) |
|  |  | header | every variant (64 of 64) |
|  |  | panel | every variant (64 of 64) |
| divider | `horizontal.inset.pad-block`, `horizontal.inset.pad-end`, `horizontal.middle-inset.pad-block`, `horizontal.none.pad-block`, `horizontal.none.pad-end`, `horizontal.none.pad-start`, `vertical.inset.pad-block` (not drawn), `vertical.inset.pad-end` (not drawn), `vertical.inset.pad-start` (not drawn), `vertical.middle-inset.pad-end`, `vertical.middle-inset.pad-start`, `vertical.none.pad-block`, `vertical.none.pad-end`, `vertical.none.pad-start` | container | every variant (14 of 14) |
| list-item | `gap` | row | every variant (12 of 12) |
| menu-group | `zero` | (not drawn) | — |
| menu-item | `zero` | (not drawn) | — |
| nav-item | `reserve-height` | reserve | every variant (48 of 48) |
| number-input | `stepper-pad-none` | steppers | state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (72 of 84) |
| page-nav | `gap` | items | every variant (1 of 1) |
| pagination-item | `balance-width`, `pad-y`, `reserve-height` | balance | labeled: false · selection: selected · state: focus-visible, rest · style: underline · type: page (6 of 87) |
|  |  | container | every variant (87 of 87) |
|  |  | reserve | labeled: false · state: focus-visible, hover, pressed, rest · type: page (24 of 87) |
|  |  | underlineReserve | labeled: false · selection: selected · state: focus-visible, rest · style: underline · type: page (6 of 87) |
| password-field | `toggle.pad-block` | toggle | every variant (84 of 84) |
| radio-group | `gap`, `pad-x`, `pad-y` | container | every variant (6 of 6) |
|  |  | descriptionCell | every variant (6 of 6) |
|  |  | items | every variant (6 of 6) |
| radio-row | `pad-x` | row | every variant (6 of 6) |
| segmented-control | `track-gap`, `track-pad` | items | every variant (3 of 3) |
|  |  | track | every variant (3 of 3) |
| segmented-control-segment | `pad-y`, `reserve-height` | content | every variant (30 of 30) |
|  |  | reserve | every variant (30 of 30) |
| skeleton | `bar-inline` | firstLine | shape: text (2 of 4) |
|  |  | lastLine | shape: text (2 of 4) |
|  |  | middleLine | shape: text (2 of 4) |
| slider | `header-gap` | field | every variant (120 of 120) |
| switch-row | `pad-x` | row | every variant (4 of 4) |
|  |  | textStack | every variant (4 of 4) |
| tab-item | `pad-y`, `reserve-height` | container | every variant (30 of 30) |
|  |  | content | every variant (30 of 30) |
|  |  | reserve | every variant (30 of 30) |
| tabs | `gap` | container | every variant (6 of 6) |
|  |  | items | every variant (6 of 6) |
| tag | `label-row.padding-end`, `pad-y`, `size.large.dismissible.padding-end`, `size.large.select.label-inset`, `size.medium.dismissible.padding-end`, `size.medium.select.label-inset`, `size.small.dismissible.padding-end`, `size.small.select.label-inset` | content | every variant (45 of 45) |
|  |  | labelCheck | every variant (45 of 45) |

### `space.025`

Type: dimension. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.small.title-offset` | titleBox | size: small (16 of 48) |
| avatar | `presence-ring` | presenceRing | every variant (30 of 30) |
| badge | `size.medium.contained.count.pad-y`, `size.small.contained.count.pad-y` (not drawn), `size.small.contained.status.pad-y` | surface | style: contained · type: count, status (20 of 50) |
| tag | `size.small.dismissible.gap` | content | selection: unselected · size: small · type: dismissible (5 of 45) |

### `space.050`

Type: dimension. Bound by 33 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| _slider-thumb | `halo-step` | hoverHalo | every variant (15 of 15) |
|  |  | pressHalo | every variant (15 of 15) |
| badge | `size.medium.contained.status.pad-y` | surface | size: medium · style: contained · type: status (15 of 50) |
| banner | `content-gap`, `link-gap` | bodyRow | every variant (10 of 10) |
|  |  | textColumn | every variant (10 of 10) |
| breadcrumb-item | `size.small.gap` | container | size: small (5 of 10) |
| breadcrumbs | `back-gap`, `size.small.gap` | container | every variant (6 of 6) |
|  |  | items | path: full · size: small (2 of 6) |
| card-number-field | `size.small.pad-y` | control | size: small · state: disabled, filled, hover, read-only, rest (20 of 84) |
| checkbox-group | `help-text-gap` | descriptionCell | every variant (6 of 6) |
| checkbox-row | `help-text-gap` | textStack | every variant (6 of 6) |
| choice-tile | `help-text-gap` | texts | every variant (120 of 120) |
| choice-tile-group | `help-text-lift` | descriptionLift | every variant (48 of 48) |
| counter | `size.medium.value-pad`, `size.small.value-pad` | entry | size: medium, small (24 of 36) |
| field-label | `gap` | container | every variant (24 of 24) |
| link | `size.medium.gap`, `size.small.gap`, `size.x-small.gap` | container | size: medium, small, x-small (192 of 256) |
| list | `size.x-small.gap` | container | size: x-small (3 of 12) |
|  |  | items | size: x-small (3 of 12) |
| menu | `pad` | panel | every variant (1 of 1) |
| menu-group | `heading-bottom` | headingCell | every variant (1 of 1) |
| number-input | `size.small.pad-y` | control | size: small · state: disabled, filled, hover, read-only, rest (20 of 84) |
| pagination | `gap` | items | type: numbered (6 of 12) |
|  |  | row | type: compact, numbered (9 of 12) |
|  |  | simpleRow | style: border · type: simple (3 of 12) |
| pagination-item | `gap` | container | every variant (87 of 87) |
| password-field | `size.small.pad-y` | control | size: small · state: disabled, filled, hover, read-only, rest (20 of 84) |
| radio-group | `help-text-gap` | descriptionCell | every variant (6 of 6) |
| radio-row | `help-text-gap` | textStack | every variant (6 of 6) |
| search-field | `size.small.pad-y` | control | size: small · state: disabled, filled, hover, read-only, rest (20 of 84) |
| segmented-control-segment | `inset` | container | every variant (30 of 30) |
| select | `size.small.pad-y` | control | size: small · state: disabled, filled, hover, read-only, rest (20 of 84) |
| sign-in-button | `size.small.apple.padding-y`, `size.small.facebook.padding-y`, `size.small.google.padding-y` | container | size: small (32 of 96) |
| skeleton | `bar-inset` | firstLine | shape: text (2 of 4) |
|  |  | lastLine | shape: text (2 of 4) |
|  |  | middleLine | shape: text (2 of 4) |
| step-item | `rail-gap` | rail | every variant (16 of 16) |
| switch-row | `help-text-gap` | textStack | every variant (4 of 4) |
| tag | `size.large.dismissible.gap`, `size.large.dismissible.label-inset`, `size.medium.dismissible.gap`, `size.medium.dismissible.label-inset`, `size.small.check-gap`, `size.small.dismissible.label-inset`, `size.small.underline.inset` (not drawn) | content | selection: unselected · size: large, medium · type: dismissible (10 of 45) |
|  |  | labelCheck | every variant (25 of 45) |
| text-field | `size.small.pad-y` | control | size: small · state: disabled, filled, hover, read-only, rest (20 of 84) |
| toast | `controls-gap` | controls | every variant (2 of 2) |
| tooltip | `pad-y` | bubble | every variant (4 of 4) |

### `space.075`

Type: dimension. Bound by 24 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `size.medium.contained.count.pad-x`, `size.small.contained.count.pad-x` (not drawn), `size.small.inline.gap` | surface | emphasis: bold, subtle · type: count, status (10 of 50) |
| button | `size.small.padding-y` | container | size: small (192 of 576) |
| button-destructive | `size.small.padding-y` | container | size: small (192 of 576) |
| button-neutral | `size.small.padding-y` | container | size: small (192 of 576) |
| card-number-field | `size.medium.pad-y` | control | size: medium · state: disabled, filled, hover, read-only, rest (20 of 84) |
| checkbox-row | `size.small.pad-y` | row | size: small (2 of 6) |
| choice-tile | `icon-gap` | textStack | every variant (120 of 120) |
| field-message | `gap` | message | every variant (4 of 4) |
| list-item | `size.small.bullet`, `size.x-small.bullet` | bullet | size: small, x-small · type: unordered (2 of 12) |
| number-input | `size.medium.pad-y`, `stepper-pad` | control | size: medium · state: disabled, filled, hover, read-only, rest (20 of 84) |
|  |  | steppers | state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (72 of 84) |
| password-field | `size.medium.pad-y` | control | size: medium · state: disabled, filled, hover, read-only, rest (20 of 84) |
| progress | `gap` | container | every variant (12 of 12) |
| radio-row | `size.small.pad-y` | row | size: small (2 of 6) |
| search-field | `size.medium.pad-y` | control | size: medium · state: disabled, filled, hover, read-only, rest (20 of 84) |
| segmented-control-segment | `size.small.gap` | content | size: small (10 of 30) |
| select | `size.medium.pad-y` | control | size: medium · state: disabled, filled, hover, read-only, rest (20 of 84) |
| step-item | `size.small.gap` | container | size: small (8 of 16) |
| steps | `size.small.gap` | items | size: small (2 of 4) |
| switch-row | `size.small.pad-y` | row | size: small (2 of 4) |
| tab-item | `size.small.gap` | content | size: small (10 of 30) |
| tag | `size.medium.check-gap`, `size.medium.underline.inset` (not drawn), `size.small.dismissible.visible-gap` (not drawn), `size.small.select.gap` | content | size: small · type: select (10 of 45) |
|  |  | labelCheck | size: medium (15 of 45) |
| text-field | `size.medium.pad-y` | control | size: medium · state: disabled, filled, hover, read-only, rest (20 of 84) |
| textarea | `size.small.pad-y` | control | size: small · state: disabled, filled, hover, read-only, rest (80 of 336) |
| toggle-button | `size.small.padding-y` | container | selection: unselected · size: small (20 of 120) |

### `space.100`

Type: dimension. Bound by 45 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.small.gap`, `size.small.pad-y` | header | size: small (16 of 48) |
|  |  | titleRow | size: small (16 of 48) |
| badge | `dot-size`, `size.medium.inline.gap`, `size.small.contained.status.pad-x`, `status-dot-size` | dot | emphasis: bold · size: medium · style: contained · type: dot (5 of 50) |
|  |  | statusDot | emphasis: subtle · style: inline · type: status (10 of 50) |
|  |  | surface | type: status (20 of 50) |
| breadcrumb-item | `size.medium.gap` | container | size: medium (5 of 10) |
| breadcrumbs | `size.medium.gap` | items | path: full · size: medium (2 of 6) |
| button | `size.large.padding-y`, `size.medium.gap`, `size.medium.padding-y`, `size.small.gap` | container | every variant (576 of 576) |
| button-destructive | `size.large.padding-y`, `size.medium.gap`, `size.medium.padding-y`, `size.small.gap` | container | every variant (576 of 576) |
| button-group | `layout.stacked.gap` | items | layout: stacked (1 of 3) |
| button-neutral | `size.large.padding-y`, `size.medium.gap`, `size.medium.padding-y`, `size.small.gap` | container | every variant (576 of 576) |
| card-number-field | `root-gap`, `size.large.gap`, `size.large.pad-y`, `size.medium.gap`, `size.small.gap` | container | every variant (84 of 84) |
|  |  | content | every variant (84 of 84) |
|  |  | control | every variant (84 of 84) |
| checkbox-group | `help-text-end` | descriptionCell | every variant (6 of 6) |
| checkbox-row | `size.medium.pad-y`, `size.small.gap` | content | size: small (2 of 6) |
|  |  | row | size: medium (2 of 6) |
| choice-tile | `size.small.gap`, `size.small.pad-y` | container | selection: unchecked · size: small (20 of 120) |
|  |  | content | size: small (40 of 120) |
| choice-tile-group | `gap`, `help-text-end`, `help-text-overlap` | container | every variant (48 of 48) |
|  |  | descriptionCell | every variant (48 of 48) |
| code-input | `cell-gap`, `root-gap` | container | every variant (48 of 48) |
|  |  | items | every variant (48 of 48) |
| counter | `root-gap`, `size.large.value-pad` | container | every variant (36 of 36) |
|  |  | entry | size: large (12 of 36) |
| dialog | `title-gap` | titleBox | title: both, description, title (48 of 64) |
| divider | `vertical.middle-inset.pad-block` | container | inset: middle-inset · labeled: false · orientation: vertical (2 of 14) |
| link | `size.large.gap` | container | size: large (64 of 256) |
| list-item | `size.large.bullet`, `size.medium.bullet` | bullet | size: large, medium · type: unordered (2 of 12) |
| menu-group | `heading-top` | headingCell | every variant (1 of 1) |
| menu-item | `gap` | leadCell | every variant (15 of 15) |
|  |  | row | every variant (15 of 15) |
| nav-item | `gap` | container | every variant (48 of 48) |
|  |  | content | every variant (48 of 48) |
| number-input | `root-gap`, `size.large.gap`, `size.large.pad-y`, `size.medium.gap`, `size.small.gap` | container | every variant (84 of 84) |
|  |  | content | every variant (84 of 84) |
|  |  | control | every variant (84 of 84) |
| pagination-item | `padding-x` | container | every variant (87 of 87) |
| password-field | `root-gap`, `size.large.gap`, `size.large.pad-y`, `size.medium.gap`, `size.small.gap` | container | every variant (84 of 84) |
|  |  | content | every variant (84 of 84) |
|  |  | control | every variant (84 of 84) |
|  |  | labelRow | every variant (84 of 84) |
| progress | `header-gap`, `ring-gap` | header | shape: linear · size: medium (4 of 12) |
|  |  | ringRow | shape: circular (8 of 12) |
| radio-group | `help-text-end` | descriptionCell | every variant (6 of 6) |
| radio-row | `size.medium.pad-y`, `size.small.gap` | content | size: small (2 of 6) |
|  |  | row | size: medium (2 of 6) |
| search-field | `root-gap`, `size.large.gap`, `size.large.pad-y`, `size.medium.gap`, `size.small.gap` | container | every variant (84 of 84) |
|  |  | content | every variant (84 of 84) |
|  |  | control | every variant (84 of 84) |
| segmented-control | `gap` | container | every variant (3 of 3) |
| segmented-control-segment | `size.large.gap`, `size.medium.gap` | content | size: large, medium (20 of 30) |
| select | `root-gap`, `size.large.gap`, `size.large.pad-y`, `size.medium.gap`, `size.small.gap` | container | every variant (84 of 84) |
|  |  | content | every variant (84 of 84) |
|  |  | control | every variant (84 of 84) |
| sign-in-button | `size.large.apple.padding-y`, `size.large.facebook.padding-y`, `size.large.google.gap`, `size.large.google.padding-y`, `size.medium.apple.gap`, `size.medium.apple.padding-y`, `size.medium.facebook.gap`, `size.medium.facebook.padding-y`, `size.medium.google.gap`, `size.medium.google.padding-y`, `size.small.apple.gap`, `size.small.facebook.gap`, `size.small.google.gap` | container | every variant (96 of 96) |
| slider | `gap` | container | every variant (120 of 120) |
| step-item | `size.medium.gap` | container | size: medium (8 of 16) |
| steps | `size.medium.gap` | items | size: medium (2 of 4) |
| switch-row | `size.medium.pad-y`, `size.small.gap` | row | size: medium (2 of 4) |
|  |  | textStack | size: small (2 of 4) |
| tab-item | `size.large.gap`, `size.medium.gap` | content | size: large, medium (20 of 30) |
| tag | `group-gap` (not drawn), `size.large.check-gap`, `size.large.dismissible.visible-gap` (not drawn), `size.large.underline.inset` (not drawn), `size.medium.dismissible.visible-gap` (not drawn), `size.medium.select.gap`, `size.small.padding-x`, `size.small.select.padding-end` | content | size: medium, small (25 of 45) |
|  |  | labelCheck | size: large (15 of 45) |
| tag-group | `group-gap` | items | every variant (3 of 3) |
| text-field | `root-gap`, `size.large.gap`, `size.large.pad-y`, `size.medium.gap`, `size.small.gap` | container | every variant (84 of 84) |
|  |  | content | every variant (84 of 84) |
|  |  | control | every variant (84 of 84) |
| textarea | `root-gap`, `size.medium.pad-y` | container | every variant (336 of 336) |
|  |  | control | size: medium · state: disabled, filled, hover, read-only, rest (80 of 336) |
|  |  | footer | footer: both, count, message (252 of 336) |
| toast | `gap`, `pad-end`, `pad-y` | container | every variant (2 of 2) |
| toggle-button | `size.large.padding-y`, `size.medium.gap`, `size.medium.padding-y`, `size.small.gap` | container | every variant (100 of 120) |
| tooltip | `pad-x` | bubble | every variant (4 of 4) |

### `space.150`

Type: dimension. Bound by 27 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.medium.gap`, `size.medium.pad-y`, `size.small.pad-x`, `size.small.panel-pad-end` | content | size: small, hidden at expansion=collapsed (16 of 48) |
|  |  | header | size: medium, small (32 of 48) |
|  |  | titleRow | size: medium (16 of 48) |
| badge | `size.medium.contained.status.pad-x` | surface | size: medium · style: contained · type: status (15 of 50) |
| banner | `actions-gap`, `gap` | container | every variant (10 of 10) |
|  |  | content | every variant (10 of 10) |
| button | `size.large.gap`, `size.medium.padding-x-visual`, `size.small.padding-x-visual` | container | every variant (408 of 576) |
| button-destructive | `size.large.gap`, `size.medium.padding-x-visual`, `size.small.padding-x-visual` | container | every variant (408 of 576) |
| button-group | `layout.fill.gap`, `layout.inline.gap` | items | layout: fill, inline (2 of 3) |
| button-neutral | `size.large.gap`, `size.medium.padding-x-visual`, `size.small.padding-x-visual` | container | every variant (408 of 576) |
| checkbox-row | `size.large.gap`, `size.large.pad-y`, `size.medium.gap` | content | size: large, medium (4 of 6) |
|  |  | row | size: large (2 of 6) |
| choice-tile | `size.large.gap`, `size.medium.gap`, `size.medium.pad-y`, `size.small.pad-x` | container | selection: unchecked · size: medium, small (40 of 120) |
|  |  | content | size: large, medium (80 of 120) |
| choice-tile-group | `tile-gap` | items | every variant (48 of 48) |
|  |  | line | columns: 2, 3, 4 (36 of 48) |
| counter | `outline.size.medium.pad-x`, `outline.size.small.pad-x` | control | appearance: outline · size: medium, small · state: disabled, rest (8 of 36) |
| divider | `vertical.gap` | container | inset: middle-inset, none · orientation: vertical (6 of 14) |
| list | `size.small.gap` | container | size: small (3 of 12) |
|  |  | items | size: small (3 of 12) |
| menu-group | `padding-x` | headingCell | every variant (1 of 1) |
| menu-item | `padding-x`, `padding-y` | row | every variant (15 of 15) |
| nav-item | `orientation.vertical.padding-y` | container | orientation: vertical (24 of 48) |
| popover | `gap` | header | every variant (1 of 1) |
|  |  | panel | every variant (1 of 1) |
| radio-row | `size.large.gap`, `size.large.pad-y`, `size.medium.gap` | content | size: large, medium (4 of 6) |
|  |  | row | size: large (2 of 6) |
| segmented-control-segment | `size.small.padding-x` | content | size: small (10 of 30) |
| sign-in-button | `size.large.apple.gap`, `size.large.facebook.gap`, `size.large.google.padding-x`, `size.large.google.padding-x-visual`, `size.medium.apple.padding-x-visual`, `size.medium.facebook.padding-x-visual`, `size.medium.google.padding-x`, `size.medium.google.padding-x-visual`, `size.small.apple.padding-x-visual`, `size.small.facebook.padding-x-visual`, `size.small.google.padding-x`, `size.small.google.padding-x-visual` | container | every variant (96 of 96) |
| slider | `inputs-gap` | inputs | every variant (120 of 120) |
| switch-row | `size.medium.gap` | textStack | size: medium (2 of 4) |
| tab-item | `size.small.padding-x` | content | size: small (10 of 30) |
| tag | `size.large.select.gap`, `size.medium.padding-x`, `size.medium.select.padding-end` | content | size: large, medium (25 of 45) |
| textarea | `size.large.pad-y` | control | size: large · state: disabled, filled, hover, read-only, rest (80 of 336) |
| toast | `glyph-gap` | content | every variant (2 of 2) |
| toggle-button | `size.large.gap`, `size.medium.padding-x-visual`, `size.small.padding-x-visual` | container | every variant (60 of 120) |

### `space.200`

Type: dimension. Bound by 27 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.large.gap`, `size.large.pad-y`, `size.medium.pad-x`, `size.medium.panel-pad-end` | content | size: medium, hidden at expansion=collapsed (16 of 48) |
|  |  | header | size: large, medium (32 of 48) |
|  |  | titleRow | size: large (16 of 48) |
| banner | `pad` | container | every variant (10 of 10) |
| button | `size.large.padding-x-visual`, `size.medium.padding-x`, `size.small.padding-x` | container | inset: default (324 of 576) |
| button-destructive | `size.large.padding-x-visual`, `size.medium.padding-x`, `size.small.padding-x` | container | inset: default (324 of 576) |
| button-neutral | `size.large.padding-x-visual`, `size.medium.padding-x`, `size.small.padding-x` | container | inset: default (324 of 576) |
| card-number-field | `size.large.pad-x`, `size.medium.pad-x`, `size.small.pad-x` | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| card-row | `gap` | container | every variant (1 of 1) |
| choice-tile | `size.large.pad-y`, `size.medium.pad-x` | container | selection: unchecked · size: large, medium (40 of 120) |
| counter | `outline.size.large.pad-x` | control | appearance: outline · size: large · state: disabled, rest (4 of 36) |
| dialog | `gap`, `header-gap`, `placement.bottom.pad`, `placement.full.pad` | body | placement: bottom, full (32 of 64) |
|  |  | footer | footer: fill, inline, stacked · placement: bottom, full (24 of 64) |
|  |  | header | every variant (64 of 64) |
|  |  | panel | every variant (64 of 64) |
| divider | `horizontal.inset.pad-start`, `horizontal.middle-inset.pad-end`, `horizontal.middle-inset.pad-start` | container | inset: inset, middle-inset · labeled: false · orientation: horizontal (4 of 14) |
| list | `size.medium.gap` | container | size: medium (3 of 12) |
|  |  | items | size: medium (3 of 12) |
| list-item | `size.x-small.ordered.marker-column`, `size.x-small.unordered.marker-column` | markerBox | size: x-small · type: ordered, unordered (2 of 12) |
| nav-item | `orientation.horizontal.padding-y`, `padding-x` | container | every variant (48 of 48) |
| number-input | `size.large.pad-x`, `size.medium.pad-x`, `size.small.pad-x` | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| password-field | `size.large.pad-x`, `size.medium.pad-x`, `size.small.pad-x` | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| popover | `pad` | panel | every variant (1 of 1) |
| search-field | `size.large.pad-x`, `size.medium.pad-x`, `size.small.pad-x` | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| segmented-control-segment | `size.medium.padding-x` | content | size: medium (10 of 30) |
| select | `size.large.pad-x`, `size.medium.pad-x`, `size.small.pad-x` | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| sign-in-button | `size.large.apple.padding-x-visual`, `size.large.facebook.padding-x-visual`, `size.medium.apple.padding-x`, `size.medium.facebook.padding-x`, `size.small.apple.padding-x`, `size.small.facebook.padding-x` | container | provider: apple, facebook · style: black, blue, outline, white (60 of 96) |
| tab-item | `size.medium.padding-x` | content | size: medium (10 of 30) |
| tag | `size.large.padding-x`, `size.large.select.padding-end` | content | size: large (15 of 45) |
| text-field | `size.large.pad-x`, `size.medium.pad-x`, `size.small.pad-x` | control | state: disabled, filled, hover, read-only, rest (60 of 84) |
| textarea | `size.large.pad-x`, `size.medium.pad-x`, `size.small.pad-x` | control | state: disabled, filled, hover, read-only, rest (240 of 336) |
| toast | `pad-x` | container | every variant (2 of 2) |
| toggle-button | `size.large.padding-x-visual`, `size.medium.padding-x`, `size.small.padding-x` | container | selection: unselected (50 of 120) |

### `space.250`

Type: dimension. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.large.pad-x` | content | size: large, hidden at expansion=collapsed (16 of 48) |
|  |  | header | size: large (16 of 48) |
| card-row | `title-gap` | end | every variant (1 of 1) |
|  |  | titleRow | every variant (1 of 1) |
| choice-tile | `size.large.pad-x` | container | selection: unchecked · size: large (20 of 120) |
| list | `size.large.gap` | container | size: large (3 of 12) |
|  |  | items | size: large (3 of 12) |
| list-item | `size.small.ordered.marker-column`, `size.small.unordered.marker-column` | markerBox | size: small · type: ordered, unordered (2 of 12) |
| segmented-control-segment | `size.large.padding-x` | content | size: large (10 of 30) |
| tab-item | `size.large.padding-x` | content | size: large (10 of 30) |

### `space.300`

Type: dimension. Bound by 9 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.large.panel-pad-end` | content | size: large, hidden at expansion=collapsed (16 of 48) |
| button | `size.large.padding-x`, `size.small.hit-target` (not drawn) | container | inset: default · size: large (108 of 576) |
| button-destructive | `size.large.padding-x`, `size.small.hit-target` (not drawn) | container | inset: default · size: large (108 of 576) |
| button-neutral | `size.large.padding-x`, `size.small.hit-target` (not drawn) | container | inset: default · size: large (108 of 576) |
| dialog | `placement.center.pad`, `placement.end.pad` | body | placement: center, end (32 of 64) |
|  |  | footer | footer: fill, inline, stacked · placement: center, end (24 of 64) |
|  |  | header | placement: center, end (32 of 64) |
|  |  | panel | placement: center, end (32 of 64) |
| divider | `horizontal.gap` | container | orientation: horizontal (8 of 14) |
| list-item | `size.medium.ordered.marker-column`, `size.medium.unordered.marker-column`, `size.x-small.icon.marker-column` | markerBox | size: medium, x-small (3 of 12) |
| sign-in-button | `size.large.apple.padding-x`, `size.large.facebook.padding-x` | container | provider: apple, facebook · size: large · style: black, blue, outline, white (20 of 96) |
| toggle-button | `size.large.padding-x`, `size.small.hit-target` (not drawn) | container | selection: unselected · size: large (20 of 120) |

### `space.400`

Type: dimension. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| list-item | `size.large.ordered.marker-column`, `size.large.unordered.marker-column`, `size.small.icon.marker-column` | markerBox | size: large, small (3 of 12) |
| step-item | `size.small.connector` | connectorH | orientation: horizontal · size: small (4 of 16) |
|  |  | connectorV | orientation: vertical · size: small (4 of 16) |

### `space.500`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| list-item | `size.medium.icon.marker-column` | markerBox | size: medium · type: icon (1 of 12) |

### `space.550`

Type: dimension. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| banner | `action-hit-target` | (not drawn) | — |
| button | `size.large.hit-target`, `size.medium.hit-target` | (not drawn) | — |
| button-destructive | `size.large.hit-target`, `size.medium.hit-target` | (not drawn) | — |
| button-neutral | `size.large.hit-target`, `size.medium.hit-target` | (not drawn) | — |
| number-input | `stepper-pitch` | decrementSpan | state: disabled, filled, focus-visible, focus-visible-filled, hover, rest (72 of 84) |
| toast | `action-hit-target` | (not drawn) | — |
| toggle-button | `size.large.hit-target`, `size.medium.hit-target` | (not drawn) | — |

### `space.600`

Type: dimension. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| list-item | `size.large.icon.marker-column` | markerBox | size: large · type: icon (1 of 12) |
| step-item | `size.medium.connector` | connectorH | orientation: horizontal · size: medium (4 of 16) |
|  |  | connectorV | orientation: vertical · size: medium (4 of 16) |

### `type.body.lg.default`

Type: typography. Bound by 12 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.large.panel-type` | placeholder | size: large, hidden at expansion=collapsed (16 of 48) |
| card-number-field | `size.large.type` | placeholder | size: large · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: large · state: filled, focus-visible-filled, read-only (12 of 84) |
| counter | `size.large.type` | value | size: large (12 of 36) |
| link | `size.large.type.default.standalone.rest` | label | size: large · state: rest · style: standalone · weight: default (4 of 256) |
| list-item | `size.large.text` | number | size: large · type: ordered (1 of 12) |
| number-input | `size.large.type` | placeholder | size: large · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | prefix | size: large (28 of 84) |
|  |  | suffix | size: large (28 of 84) |
|  |  | value | size: large · state: filled, focus-visible-filled, read-only (12 of 84) |
| password-field | `size.large.type` | placeholder | size: large · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: large · state: filled, focus-visible-filled, read-only (12 of 84) |
| search-field | `size.large.type` | placeholder | size: large · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: large · state: filled, focus-visible-filled, read-only (12 of 84) |
| select | `size.large.type` | placeholder | size: large · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: large · state: filled, focus-visible-filled, read-only (12 of 84) |
| text-field | `size.large.type` | placeholder | size: large · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: large · state: filled, focus-visible-filled, read-only (12 of 84) |
| textarea | `size.large.type` | placeholder | size: large · state: disabled, focus-visible, hover, rest (64 of 336) |
|  |  | value | size: large · state: filled, focus-visible-filled, read-only (48 of 336) |
| title | `size.large.body.regular.text` | label | ramp: body · size: large · weight: regular (2 of 28) |

### `type.body.lg.default-link`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `size.large.type.default.inline.focus-visible`, `size.large.type.default.inline.hover`, `size.large.type.default.inline.pressed`, `size.large.type.default.inline.rest`, `size.large.type.default.standalone.focus-visible`, `size.large.type.default.standalone.hover`, `size.large.type.default.standalone.pressed` | label | size: large · weight: default (28 of 256) |

### `type.body.lg.strong`

Type: typography. Bound by 2 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `size.large.type.emphasis.standalone.rest` | label | size: large · state: rest · style: standalone · weight: emphasis (4 of 256) |
| title | `size.large.body.bold.text` | label | ramp: body · size: large · weight: bold (2 of 28) |

### `type.body.lg.strong-link`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `size.large.type.emphasis.inline.focus-visible`, `size.large.type.emphasis.inline.hover`, `size.large.type.emphasis.inline.pressed`, `size.large.type.emphasis.inline.rest`, `size.large.type.emphasis.standalone.focus-visible`, `size.large.type.emphasis.standalone.hover`, `size.large.type.emphasis.standalone.pressed` | label | size: large · weight: emphasis (28 of 256) |

### `type.body.md.default`

Type: typography. Bound by 22 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.medium.panel-type` | placeholder | size: medium, hidden at expansion=collapsed (16 of 48) |
| banner | `body-type` | bodyText | every variant (10 of 10) |
|  |  | closeLine | every variant (10 of 10) |
|  |  | iconLine | tone: danger, info, success, warning (8 of 10) |
|  |  | neutralIconLine | tone: neutral (2 of 10) |
| breadcrumb-item | `size.medium.type` | label | kind: current · separator: chevron · size: medium (1 of 10) |
| card-number-field | `size.medium.type` | placeholder | size: medium · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: medium · state: filled, focus-visible-filled, read-only (12 of 84) |
| checkbox-row | `size.large.text` | label | size: large (2 of 6) |
| choice-tile | `size.large.text` | label | size: large (40 of 120) |
| code-input-cell | `size.small.type` | digit | size: small · state: filled, focus-visible-filled (4 of 48) |
| counter | `size.medium.type` | value | size: medium (12 of 36) |
| dialog | `body-type`, `description-type` | description | title: both, description (32 of 64) |
|  |  | placeholder | every variant (64 of 64) |
| field-label | `size.large.regular.text` | indicator | size: large · weight: regular (4 of 24) |
|  |  | label | size: large · weight: regular (4 of 24) |
| link | `size.medium.type.default.standalone.rest` | label | size: medium · state: rest · style: standalone · weight: default (4 of 256) |
| list-item | `size.medium.text` | number | size: medium · type: ordered (1 of 12) |
| number-input | `size.medium.type` | placeholder | size: medium · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | prefix | size: medium (28 of 84) |
|  |  | suffix | size: medium (28 of 84) |
|  |  | value | size: medium · state: filled, focus-visible-filled, read-only (12 of 84) |
| password-field | `size.medium.type` | placeholder | size: medium · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: medium · state: filled, focus-visible-filled, read-only (12 of 84) |
| radio-row | `size.large.text` | label | size: large (2 of 6) |
| search-field | `size.medium.type` | placeholder | size: medium · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: medium · state: filled, focus-visible-filled, read-only (12 of 84) |
| select | `size.medium.type` | placeholder | size: medium · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: medium · state: filled, focus-visible-filled, read-only (12 of 84) |
| slider | `size.large.value-type` | valueRange | header: both, value · size: large · type: range (10 of 120) |
|  |  | valueSingle | header: both, value · size: large · type: single (10 of 120) |
| step-item | `size.medium.type` | label | size: medium · status: current, error, upcoming (6 of 16) |
| text-field | `size.medium.type` | placeholder | size: medium · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: medium · state: filled, focus-visible-filled, read-only (12 of 84) |
| textarea | `size.medium.type` | placeholder | size: medium · state: disabled, focus-visible, hover, rest (64 of 336) |
|  |  | value | size: medium · state: filled, focus-visible-filled, read-only (48 of 336) |
| title | `size.medium.body.regular.text` | label | ramp: body · size: medium · weight: regular (2 of 28) |

### `type.body.md.default-link`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `size.medium.type.default.inline.focus-visible`, `size.medium.type.default.inline.hover`, `size.medium.type.default.inline.pressed`, `size.medium.type.default.inline.rest`, `size.medium.type.default.standalone.focus-visible`, `size.medium.type.default.standalone.hover`, `size.medium.type.default.standalone.pressed` | label | size: medium · weight: default (28 of 256) |

### `type.body.md.line-box`

Type: dimension. Bound by 4 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-row | `size.large.control-box` | controlCell | size: large (2 of 6) |
| choice-tile | `size.large.control-box` | controlCell | size: large (40 of 120) |
| radio-row | `size.large.control-box` | controlCell | size: large (2 of 6) |
| skeleton | `size.medium.line-box` | firstLine | shape: text · size: medium (1 of 4) |
|  |  | lastLine | shape: text · size: medium (1 of 4) |
|  |  | middleLine | shape: text · size: medium (1 of 4) |

### `type.body.md.strong`

Type: typography. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| field-label | `size.large.bold.text` | indicator | size: large · weight: bold (4 of 24) |
|  |  | label | size: large · weight: bold (4 of 24) |
| link | `size.medium.type.emphasis.standalone.rest` | label | size: medium · state: rest · style: standalone · weight: emphasis (4 of 256) |
| title | `size.medium.body.bold.text` | label | ramp: body · size: medium · weight: bold (2 of 28) |

### `type.body.md.strong-link`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `size.medium.type.emphasis.inline.focus-visible`, `size.medium.type.emphasis.inline.hover`, `size.medium.type.emphasis.inline.pressed`, `size.medium.type.emphasis.inline.rest`, `size.medium.type.emphasis.standalone.focus-visible`, `size.medium.type.emphasis.standalone.hover`, `size.medium.type.emphasis.standalone.pressed` | label | size: medium · weight: emphasis (28 of 256) |

### `type.body.sm.default`

Type: typography. Bound by 27 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.small.panel-type` | placeholder | size: small, hidden at expansion=collapsed (16 of 48) |
| breadcrumb-item | `size.small.type` | label | kind: current · separator: chevron · size: small (1 of 10) |
| card-number-field | `size.small.type` | placeholder | size: small · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: small · state: filled, focus-visible-filled, read-only (12 of 84) |
| checkbox-group | `help-text.large.text` | description | size: large (2 of 6) |
| checkbox-row | `help-text.large.text`, `size.medium.text` | description | size: large (2 of 6) |
|  |  | label | size: medium (2 of 6) |
| choice-tile | `help-text.large.text`, `size.medium.text` | description | size: large (40 of 120) |
|  |  | label | size: medium (40 of 120) |
| choice-tile-group | `help-text.large.text` | description | size: large (16 of 48) |
| counter | `size.small.type` | value | size: small (12 of 36) |
| field-label | `size.medium.regular.text` | indicator | size: medium · weight: regular (4 of 24) |
|  |  | label | size: medium · weight: regular (4 of 24) |
| link | `size.small.type.default.standalone.rest` | label | size: small · state: rest · style: standalone · weight: default (4 of 256) |
| list-item | `size.small.text` | number | size: small · type: ordered (1 of 12) |
| menu-item | `secondary-type` | description | every variant (15 of 15) |
|  |  | shortcut | every variant (15 of 15) |
| number-input | `size.small.type` | placeholder | size: small · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | prefix | size: small (28 of 84) |
|  |  | suffix | size: small (28 of 84) |
|  |  | value | size: small · state: filled, focus-visible-filled, read-only (12 of 84) |
| password-field | `size.small.type` | placeholder | size: small · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: small · state: filled, focus-visible-filled, read-only (12 of 84) |
| popover | `body-type` | placeholder | every variant (1 of 1) |
| progress | `value-type` | ringValue | shape: circular · status: active, error · type: determinate (4 of 12) |
|  |  | ringValueComplete | shape: circular · status: complete · type: determinate (2 of 12) |
|  |  | value | shape: linear · size: medium · status: active, error · type: determinate (2 of 12) |
|  |  | valueComplete | shape: linear · size: medium · status: complete · type: determinate (1 of 12) |
| radio-group | `help-text.large.text` | description | size: large (2 of 6) |
| radio-row | `help-text.large.text`, `size.medium.text` | description | size: large (2 of 6) |
|  |  | label | size: medium (2 of 6) |
| search-field | `size.small.type` | placeholder | size: small · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: small · state: filled, focus-visible-filled, read-only (12 of 84) |
| select | `size.small.type` | placeholder | size: small · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: small · state: filled, focus-visible-filled, read-only (12 of 84) |
| slider | `size.medium.value-type` | valueRange | header: both, value · size: medium · type: range (10 of 120) |
|  |  | valueSingle | header: both, value · size: medium · type: single (10 of 120) |
| step-item | `size.small.type` | label | size: small · status: current, error, upcoming (6 of 16) |
| switch-row | `size.medium.text` | label | size: medium (2 of 4) |
| text-field | `size.small.type` | placeholder | size: small · state: disabled, focus-visible, hover, rest (16 of 84) |
|  |  | value | size: small · state: filled, focus-visible-filled, read-only (12 of 84) |
| textarea | `size.small.type` | placeholder | size: small · state: disabled, focus-visible, hover, rest (64 of 336) |
|  |  | value | size: small · state: filled, focus-visible-filled, read-only (48 of 336) |
| title | `size.small.body.regular.text` | label | ramp: body · size: small · weight: regular (2 of 28) |
| tooltip | `type` | label | every variant (4 of 4) |

### `type.body.sm.default-link`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `size.small.type.default.inline.focus-visible`, `size.small.type.default.inline.hover`, `size.small.type.default.inline.pressed`, `size.small.type.default.inline.rest`, `size.small.type.default.standalone.focus-visible`, `size.small.type.default.standalone.hover`, `size.small.type.default.standalone.pressed` | label | size: small · weight: default (28 of 256) |

### `type.body.sm.line-box`

Type: dimension. Bound by 5 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-row | `size.medium.control-box` | controlCell | size: medium (2 of 6) |
| choice-tile | `size.medium.control-box` | controlCell | size: medium (40 of 120) |
| radio-row | `size.medium.control-box` | controlCell | size: medium (2 of 6) |
| skeleton | `size.small.line-box` | firstLine | shape: text · size: small (1 of 4) |
|  |  | lastLine | shape: text · size: small (1 of 4) |
|  |  | middleLine | shape: text · size: small (1 of 4) |
| switch-row | `size.medium.control-box` | controlCell | size: medium (2 of 4) |

### `type.body.sm.strong`

Type: typography. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| field-label | `size.medium.bold.text` | indicator | size: medium · weight: bold (4 of 24) |
|  |  | label | size: medium · weight: bold (4 of 24) |
| link | `size.small.type.emphasis.standalone.rest` | label | size: small · state: rest · style: standalone · weight: emphasis (4 of 256) |
| title | `size.small.body.bold.text` | label | ramp: body · size: small · weight: bold (2 of 28) |

### `type.body.sm.strong-link`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `size.small.type.emphasis.inline.focus-visible`, `size.small.type.emphasis.inline.hover`, `size.small.type.emphasis.inline.pressed`, `size.small.type.emphasis.inline.rest`, `size.small.type.emphasis.standalone.focus-visible`, `size.small.type.emphasis.standalone.hover`, `size.small.type.emphasis.standalone.pressed` | label | size: small · weight: emphasis (28 of 256) |

### `type.body.xs.default`

Type: typography. Bound by 12 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-group | `help-text.medium.text`, `help-text.small.text` | description | size: medium, small (4 of 6) |
| checkbox-row | `help-text.medium.text`, `help-text.small.text`, `size.small.text` | description | size: medium, small (4 of 6) |
|  |  | label | size: small (2 of 6) |
| choice-tile | `help-text.medium.text`, `help-text.small.text`, `size.small.text` | description | size: medium, small (80 of 120) |
|  |  | label | size: small (40 of 120) |
| choice-tile-group | `help-text.medium.text`, `help-text.small.text` | description | size: medium, small (32 of 48) |
| field-label | `size.small.regular.text` | indicator | size: small · weight: regular (4 of 24) |
|  |  | label | size: small · weight: regular (4 of 24) |
| link | `size.x-small.type.default.standalone.rest` | label | size: x-small · state: rest · style: standalone · weight: default (4 of 256) |
| list-item | `size.x-small.text` | number | size: x-small · type: ordered (1 of 12) |
| radio-group | `help-text.medium.text`, `help-text.small.text` | description | size: medium, small (4 of 6) |
| radio-row | `help-text.medium.text`, `help-text.small.text`, `size.small.text` | description | size: medium, small (4 of 6) |
|  |  | label | size: small (2 of 6) |
| slider | `milestone-type`, `size.small.value-type` | maxLabel | every variant (120 of 120) |
|  |  | milestone | every variant (120 of 120) |
|  |  | minLabel | every variant (120 of 120) |
|  |  | valueRange | header: both, value · size: small · type: range (10 of 120) |
|  |  | valueSingle | header: both, value · size: small · type: single (10 of 120) |
| switch-row | `help-text.medium.text`, `help-text.small.text`, `size.small.text` | description | every variant (4 of 4) |
|  |  | label | size: small (2 of 4) |
| title | `size.x-small.body.regular.text` | label | ramp: body · size: x-small · weight: regular (2 of 28) |

### `type.body.xs.default-link`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `size.x-small.type.default.inline.focus-visible`, `size.x-small.type.default.inline.hover`, `size.x-small.type.default.inline.pressed`, `size.x-small.type.default.inline.rest`, `size.x-small.type.default.standalone.focus-visible`, `size.x-small.type.default.standalone.hover`, `size.x-small.type.default.standalone.pressed` | label | size: x-small · weight: default (28 of 256) |

### `type.body.xs.line-box`

Type: dimension. Bound by 5 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| checkbox-row | `size.small.control-box` | controlCell | size: small (2 of 6) |
| choice-tile | `size.small.control-box` | controlCell | size: small (40 of 120) |
| list-item | `size.x-small.line-box` | markerBox | size: x-small · type: ordered, unordered (2 of 12) |
| radio-row | `size.small.control-box` | controlCell | size: small (2 of 6) |
| switch-row | `size.small.control-box` | controlCell | size: small (2 of 4) |

### `type.body.xs.strong`

Type: typography. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| field-label | `size.small.bold.text` | indicator | size: small · weight: bold (4 of 24) |
|  |  | label | size: small · weight: bold (4 of 24) |
| link | `size.x-small.type.emphasis.standalone.rest` | label | size: x-small · state: rest · style: standalone · weight: emphasis (4 of 256) |
| title | `size.x-small.body.bold.text` | label | ramp: body · size: x-small · weight: bold (2 of 28) |

### `type.body.xs.strong-link`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| link | `size.x-small.type.emphasis.inline.focus-visible`, `size.x-small.type.emphasis.inline.hover`, `size.x-small.type.emphasis.inline.pressed`, `size.x-small.type.emphasis.inline.rest`, `size.x-small.type.emphasis.standalone.focus-visible`, `size.x-small.type.emphasis.standalone.hover`, `size.x-small.type.emphasis.standalone.pressed` | label | size: x-small · weight: emphasis (28 of 256) |

### `type.caption.md.default`

Type: typography. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `size.small.inline.type` | label | emphasis: subtle · size: small · style: inline · type: status (5 of 50) |
| field-message | `type` | label | every variant (4 of 4) |
| textarea | `counter-type` | counter | footer: both, count (168 of 336) |

### `type.caption.md.line-box`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `size.small.dot-cell` | dotCell | emphasis: subtle · size: small · style: inline · type: status (5 of 50) |

### `type.caption.md.strong`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `size.small.contained.type` | label | size: small · style: contained · type: status (15 of 50) |

### `type.label.lg.default`

Type: typography. Bound by 6 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.large.type` | label | size: large (16 of 48) |
| pagination | `size.large.type` | status | size: large · style: border · type: compact (1 of 12) |
| pagination-item | `size.large.type.unselected` | label | labeled: false · selection: unselected · size: large · state: focus-visible, hover, pressed, rest · style: border · type: page (4 of 87) |
|  |  | nextText | labeled: true · selection: unselected · size: large · style: border · type: next (5 of 87) |
|  |  | previousText | labeled: true · selection: unselected · size: large · style: border · type: previous (5 of 87) |
| segmented-control-segment | `size.large.type.unselected` | label | selection: unselected · size: large (5 of 30) |
| tab-item | `size.large.type.unselected` | label | selection: unselected · size: large (5 of 30) |
| title | `size.large.label.regular.text` | label | ramp: label · size: large · weight: regular (2 of 28) |

### `type.label.lg.emphasis`

Type: typography. Bound by 12 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `size.x-large.initials-type` | initials | size: x-large · type: initials (2 of 30) |
| button | `size.large.filled.type`, `size.large.outline.type` | label | appearance: filled, outline · inset: default · size: large (96 of 576) |
| button-destructive | `size.large.filled.type`, `size.large.outline.type` | label | appearance: filled, outline · inset: default · size: large (96 of 576) |
| button-neutral | `size.large.filled.type`, `size.large.outline.type` | label | appearance: filled, outline · inset: default · size: large (96 of 576) |
| dialog | `title-type` | title | title: both, title (32 of 64) |
| pagination-item | `size.large.type.selected` | label | labeled: false · selection: selected · size: large · state: focus-visible, rest · type: page (4 of 87) |
|  |  | labelReserve | labeled: false · size: large · state: focus-visible, hover, pressed, rest · type: page (8 of 87) |
|  |  | underlineLabel | labeled: false · selection: selected · size: large · state: focus-visible, rest · style: underline · type: page (2 of 87) |
| segmented-control-segment | `size.large.type.selected` | label | selection: selected · size: large (5 of 30) |
|  |  | labelReserve | size: large (10 of 30) |
| sign-in-button | `size.large.type` | label | provider: apple, facebook · size: large · style: black, blue, outline, white (20 of 96) |
| tab-item | `size.large.type.selected` | label | selection: selected · size: large (5 of 30) |
|  |  | labelReserve | size: large (10 of 30) |
| tag | `size.large.type` | label | size: large (15 of 45) |
| title | `size.large.label.bold.text` | label | ramp: label · size: large · weight: bold (2 of 28) |
| toggle-button | `size.large.outline.type`, `size.large.text.type` | label | size: large (40 of 120) |

### `type.label.lg.emphasis-link`

Type: typography. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `size.large.text.type` | label | appearance: text · size: large (96 of 576) |
| button-destructive | `size.large.text.type` | label | appearance: text · size: large (96 of 576) |
| button-neutral | `size.large.text.type` | label | appearance: text · size: large (96 of 576) |

### `type.label.md.default`

Type: typography. Bound by 9 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.medium.type` | label | size: medium (16 of 48) |
| divider | `label.type` | label | inset: none · labeled: true (4 of 14) |
| menu-item | `label-type` | label | every variant (15 of 15) |
| nav-item | `type.unselected` | label | selection: unselected (24 of 48) |
| pagination | `size.medium.type` | status | size: medium · style: border · type: compact (1 of 12) |
| pagination-item | `size.medium.type.unselected` | label | labeled: false · selection: unselected · size: medium · state: focus-visible, hover, pressed, rest · style: border · type: page (4 of 87) |
|  |  | nextText | labeled: true · selection: unselected · size: medium · style: border · type: next (5 of 87) |
|  |  | previousText | labeled: true · selection: unselected · size: medium · style: border · type: previous (5 of 87) |
| segmented-control-segment | `size.medium.type.unselected` | label | selection: unselected · size: medium (5 of 30) |
| tab-item | `size.medium.type.unselected` | label | selection: unselected · size: medium (5 of 30) |
| title | `size.medium.label.regular.text` | label | ramp: label · size: medium · weight: regular (2 of 28) |

### `type.label.md.emphasis`

Type: typography. Bound by 14 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `size.large.initials-type` | initials | size: large · type: initials (2 of 30) |
| button | `size.medium.filled.type`, `size.medium.outline.type` | label | appearance: filled, outline · inset: default · size: medium (96 of 576) |
| button-destructive | `size.medium.filled.type`, `size.medium.outline.type` | label | appearance: filled, outline · inset: default · size: medium (96 of 576) |
| button-neutral | `size.medium.filled.type`, `size.medium.outline.type` | label | appearance: filled, outline · inset: default · size: medium (96 of 576) |
| nav-item | `type.selected` | label | selection: selected (24 of 48) |
|  |  | labelReserve | every variant (48 of 48) |
| pagination-item | `size.medium.type.selected` | label | labeled: false · selection: selected · size: medium · state: focus-visible, rest · type: page (4 of 87) |
|  |  | labelReserve | labeled: false · size: medium · state: focus-visible, hover, pressed, rest · type: page (8 of 87) |
|  |  | underlineLabel | labeled: false · selection: selected · size: medium · state: focus-visible, rest · style: underline · type: page (2 of 87) |
| popover | `title-type` | title | every variant (1 of 1) |
| progress | `label-type` | label | shape: linear · size: medium (4 of 12) |
| segmented-control-segment | `size.medium.type.selected` | label | selection: selected · size: medium (5 of 30) |
|  |  | labelReserve | size: medium (10 of 30) |
| sign-in-button | `size.medium.type`, `size.small.type` | label | provider: apple, facebook · size: medium, small · style: black, blue, outline, white (40 of 96) |
| tab-item | `size.medium.type.selected` | label | selection: selected · size: medium (5 of 30) |
|  |  | labelReserve | size: medium (10 of 30) |
| tag | `size.medium.type` | label | size: medium (15 of 45) |
| title | `size.medium.label.bold.text` | label | ramp: label · size: medium · weight: bold (2 of 28) |
| toggle-button | `size.medium.outline.type`, `size.medium.text.type` | label | size: medium (40 of 120) |

### `type.label.md.emphasis-link`

Type: typography. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `size.medium.text.type` | label | appearance: text · size: medium (96 of 576) |
| button-destructive | `size.medium.text.type` | label | appearance: text · size: medium (96 of 576) |
| button-neutral | `size.medium.text.type` | label | appearance: text · size: medium (96 of 576) |

### `type.label.md.line-box`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| divider | `horizontal.true.height`, `vertical.true.width` (not drawn) | container | inset: none · labeled: true · orientation: horizontal (2 of 14) |

### `type.label.sm.default`

Type: typography. Bound by 7 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| accordion | `size.small.type` | label | size: small (16 of 48) |
| badge | `size.medium.inline.type` | label | emphasis: subtle · size: medium · style: inline · type: status (5 of 50) |
| pagination | `size.small.type` | status | size: small · style: border · type: compact (1 of 12) |
| pagination-item | `size.small.type.unselected` | label | labeled: false · selection: unselected · size: small · state: focus-visible, hover, pressed, rest · style: border · type: page (4 of 87) |
|  |  | nextText | labeled: true · selection: unselected · size: small · style: border · type: next (5 of 87) |
|  |  | previousText | labeled: true · selection: unselected · size: small · style: border · type: previous (5 of 87) |
| segmented-control-segment | `size.small.type.unselected` | label | selection: unselected · size: small (5 of 30) |
| tab-item | `size.small.type.unselected` | label | selection: unselected · size: small (5 of 30) |
| title | `size.small.label.regular.text` | label | ramp: label · size: small · weight: regular (2 of 28) |

### `type.label.sm.emphasis`

Type: typography. Bound by 13 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| avatar | `size.medium.initials-type`, `size.small.initials-type`, `size.x-small.initials-type` | initials | size: medium, small, x-small · type: initials (6 of 30) |
| badge | `size.medium.contained.type` | count | emphasis: bold · size: medium · style: contained · type: count (5 of 50) |
|  |  | label | size: medium · style: contained · type: status (15 of 50) |
| button | `size.small.filled.type`, `size.small.outline.type` | label | appearance: filled, outline · inset: default · size: small (96 of 576) |
| button-destructive | `size.small.filled.type`, `size.small.outline.type` | label | appearance: filled, outline · inset: default · size: small (96 of 576) |
| button-neutral | `size.small.filled.type`, `size.small.outline.type` | label | appearance: filled, outline · inset: default · size: small (96 of 576) |
| menu-group | `heading-type` | heading | every variant (1 of 1) |
| pagination-item | `size.small.type.selected` | label | labeled: false · selection: selected · size: small · state: focus-visible, rest · type: page (4 of 87) |
|  |  | labelReserve | labeled: false · size: small · state: focus-visible, hover, pressed, rest · type: page (8 of 87) |
|  |  | underlineLabel | labeled: false · selection: selected · size: small · state: focus-visible, rest · style: underline · type: page (2 of 87) |
| segmented-control-segment | `size.small.type.selected` | label | selection: selected · size: small (5 of 30) |
|  |  | labelReserve | size: small (10 of 30) |
| step-item | `number-type` | number | status: current, upcoming (8 of 16) |
| tab-item | `size.small.type.selected` | label | selection: selected · size: small (5 of 30) |
|  |  | labelReserve | size: small (10 of 30) |
| tag | `size.small.type` | label | size: small (15 of 45) |
| title | `size.small.label.bold.text` | label | ramp: label · size: small · weight: bold (2 of 28) |
| toggle-button | `size.small.outline.type`, `size.small.text.type` | label | size: small (40 of 120) |

### `type.label.sm.emphasis-link`

Type: typography. Bound by 3 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| button | `size.small.text.type` | label | appearance: text · size: small (96 of 576) |
| button-destructive | `size.small.text.type` | label | appearance: text · size: small (96 of 576) |
| button-neutral | `size.small.text.type` | label | appearance: text · size: small (96 of 576) |

### `type.label.sm.line-box`

Type: dimension. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| badge | `size.medium.dot-cell` | dotCell | emphasis: subtle · size: medium · style: inline · type: status (5 of 50) |

### `type.title.2xl.max`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| code-input-cell | `size.x-large.type` | digit | size: x-large · state: filled, focus-visible-filled (4 of 48) |

### `type.title.lg.max`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| card-row | `title-type` | title | every variant (1 of 1) |

### `type.title.md.max`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| code-input-cell | `size.large.type` | digit | size: large · state: filled, focus-visible-filled (4 of 48) |

### `type.title.sm.max`

Type: typography. Bound by 1 component(s).

| Component | Keys | Part | Where |
|---|---|---|---|
| code-input-cell | `size.medium.type` | digit | size: medium · state: filled, focus-visible-filled (4 of 48) |

## By component

Every token each component uses. "Declared, not drawn" names tokens the definition binds that no design-file part draws; "drawn, not declared" names tokens the projection binds that the definition does not list (a value the projection derives, such as an inverse-surface twin or a corner rung).

### _accordion-indicator

4 token(s); 12 design-file variant(s).

`color.interactive.neutral.icon.rest`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`

### _breadcrumb-separator

2 token(s); 2 design-file variant(s).

`color.icon.primary`, `icon.size.2xs`

### _slider-thumb

15 token(s); 15 design-file variant(s).

`border-width.heavy`, `color.border.transparent`, `color.disabled.on-fill`, `color.interactive.neutral.indicator.halo.hover`, `color.interactive.neutral.indicator.halo.pressed`, `color.interactive.neutral.indicator.hover`, `color.interactive.neutral.indicator.pressed`, `color.interactive.neutral.indicator.rest`, `control.size.lg.thumb`, `control.size.md.thumb`, `control.size.sm.thumb`, `focus.ring.offset`, `focus.ring.width`, `radius.round`, `space.050`

Drawn, not declared: `color.border.transparent`

### accordion

18 token(s); 48 design-file variant(s).

`color.interactive.neutral.text.rest`, `color.text.primary`, `focus.ring.offset-field`, `size.lg.height`, `size.md.min-height`, `space.0`, `space.025`, `space.100`, `space.150`, `space.200`, `space.250`, `space.300`, `type.body.lg.default`, `type.body.md.default`, `type.body.sm.default`, `type.label.lg.default`, `type.label.md.default`, `type.label.sm.default`

### avatar

18 token(s); 30 design-file variant(s).

`color.background.primary`, `color.foreground.tertiary`, `color.icon.secondary`, `color.text.primary`, `icon.size.2xl`, `icon.size.2xs`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `icon.size.xl`, `radius.md`, `radius.round`, `radius.sm`, `space.0`, `space.025`, `type.label.lg.emphasis`, `type.label.md.emphasis`, `type.label.sm.emphasis`

### badge

42 token(s); 50 design-file variant(s).

`border-width.hairline`, `color.background.primary`, `color.border.danger`, `color.border.info`, `color.border.success`, `color.border.tertiary`, `color.border.warning`, `color.foreground.danger`, `color.foreground.danger-subtle`, `color.foreground.info`, `color.foreground.info-subtle`, `color.foreground.secondary`, `color.foreground.success`, `color.foreground.success-subtle`, `color.foreground.warning`, `color.foreground.warning-subtle`, `color.inverse.foreground.tertiary`, `color.inverse.text.primary`, `color.text.danger`, `color.text.info`, `color.text.on-danger`, `color.text.on-info`, `color.text.on-success`, `color.text.on-warning`, `color.text.primary`, `color.text.success`, `color.text.warning`, `radius.none`, `radius.round`, `radius.sm`, `space.0`, `space.025`, `space.050`, `space.075`, `space.100`, `space.150`, `type.caption.md.default`, `type.caption.md.line-box`, `type.caption.md.strong`, `type.label.sm.default`, `type.label.sm.emphasis`, `type.label.sm.line-box`

### banner

29 token(s); 10 design-file variant(s).

`border-width.hairline`, `border-width.none`, `color.border.danger`, `color.border.info`, `color.border.success`, `color.border.tertiary`, `color.border.warning`, `color.foreground.danger-subtle`, `color.foreground.info-subtle`, `color.foreground.primary`, `color.foreground.success-subtle`, `color.foreground.warning-subtle`, `color.icon.danger`, `color.icon.info`, `color.icon.primary`, `color.icon.success`, `color.icon.warning`, `color.text.primary`, `container.min`, `icon.size.md`, `icon.size.sm`, `radius.md`, `radius.none`, `space.0`, `space.050`, `space.150`, `space.200`, `space.550`, `type.body.md.default`

Declared, not drawn: `space.550`

### breadcrumb-item

5 token(s); 10 design-file variant(s).

`color.text.primary`, `space.050`, `space.100`, `type.body.md.default`, `type.body.sm.default`

### breadcrumbs

4 token(s); 6 design-file variant(s).

`color.icon.link.rest`, `icon.size.2xs`, `space.050`, `space.100`

### button

70 token(s); 576 design-file variant(s).

`border-width.hairline`, `color.border.transparent`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.icon`, `color.disabled.on-fill`, `color.disabled.text`, `color.interactive.primary.border.hover`, `color.interactive.primary.border.pressed`, `color.interactive.primary.border.rest`, `color.interactive.primary.fill.hover`, `color.interactive.primary.fill.pressed`, `color.interactive.primary.fill.rest`, `color.interactive.primary.icon.hover`, `color.interactive.primary.icon.pressed`, `color.interactive.primary.icon.rest`, `color.interactive.primary.on-fill`, `color.interactive.primary.subtle-fill.hover`, `color.interactive.primary.subtle-fill.pressed`, `color.interactive.primary.text.hover`, `color.interactive.primary.text.pressed`, `color.interactive.primary.text.rest`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.disabled.text`, `color.inverse.interactive.primary.border.hover`, `color.inverse.interactive.primary.border.pressed`, `color.inverse.interactive.primary.border.rest`, `color.inverse.interactive.primary.fill.hover`, `color.inverse.interactive.primary.fill.pressed`, `color.inverse.interactive.primary.fill.rest`, `color.inverse.interactive.primary.icon.hover`, `color.inverse.interactive.primary.icon.pressed`, `color.inverse.interactive.primary.icon.rest`, `color.inverse.interactive.primary.on-fill`, `color.inverse.interactive.primary.subtle-fill.hover`, `color.inverse.interactive.primary.subtle-fill.pressed`, `color.inverse.interactive.primary.text.hover`, `color.inverse.interactive.primary.text.pressed`, `color.inverse.interactive.primary.text.rest`, `focus.ring.offset`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.075`, `space.100`, `space.150`, `space.200`, `space.300`, `space.550`, `type.label.lg.emphasis`, `type.label.lg.emphasis-link`, `type.label.md.emphasis`, `type.label.md.emphasis-link`, `type.label.sm.emphasis`, `type.label.sm.emphasis-link`

Declared, not drawn: `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `space.550`

Drawn, not declared: `color.border.transparent`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.disabled.text`, `color.inverse.interactive.primary.border.hover`, `color.inverse.interactive.primary.border.pressed`, `color.inverse.interactive.primary.border.rest`, `color.inverse.interactive.primary.fill.hover`, `color.inverse.interactive.primary.fill.pressed`, `color.inverse.interactive.primary.fill.rest`, `color.inverse.interactive.primary.icon.hover`, `color.inverse.interactive.primary.icon.pressed`, `color.inverse.interactive.primary.icon.rest`, `color.inverse.interactive.primary.on-fill`, `color.inverse.interactive.primary.subtle-fill.hover`, `color.inverse.interactive.primary.subtle-fill.pressed`, `color.inverse.interactive.primary.text.hover`, `color.inverse.interactive.primary.text.pressed`, `color.inverse.interactive.primary.text.rest`

### button-destructive

70 token(s); 576 design-file variant(s).

`border-width.hairline`, `color.border.transparent`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.icon`, `color.disabled.on-fill`, `color.disabled.text`, `color.interactive.destructive.border.hover`, `color.interactive.destructive.border.pressed`, `color.interactive.destructive.border.rest`, `color.interactive.destructive.fill.hover`, `color.interactive.destructive.fill.pressed`, `color.interactive.destructive.fill.rest`, `color.interactive.destructive.icon.hover`, `color.interactive.destructive.icon.pressed`, `color.interactive.destructive.icon.rest`, `color.interactive.destructive.on-fill`, `color.interactive.destructive.subtle-fill.hover`, `color.interactive.destructive.subtle-fill.pressed`, `color.interactive.destructive.text.hover`, `color.interactive.destructive.text.pressed`, `color.interactive.destructive.text.rest`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.disabled.text`, `color.inverse.interactive.destructive.border.hover`, `color.inverse.interactive.destructive.border.pressed`, `color.inverse.interactive.destructive.border.rest`, `color.inverse.interactive.destructive.fill.hover`, `color.inverse.interactive.destructive.fill.pressed`, `color.inverse.interactive.destructive.fill.rest`, `color.inverse.interactive.destructive.icon.hover`, `color.inverse.interactive.destructive.icon.pressed`, `color.inverse.interactive.destructive.icon.rest`, `color.inverse.interactive.destructive.on-fill`, `color.inverse.interactive.destructive.subtle-fill.hover`, `color.inverse.interactive.destructive.subtle-fill.pressed`, `color.inverse.interactive.destructive.text.hover`, `color.inverse.interactive.destructive.text.pressed`, `color.inverse.interactive.destructive.text.rest`, `focus.ring.offset`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.075`, `space.100`, `space.150`, `space.200`, `space.300`, `space.550`, `type.label.lg.emphasis`, `type.label.lg.emphasis-link`, `type.label.md.emphasis`, `type.label.md.emphasis-link`, `type.label.sm.emphasis`, `type.label.sm.emphasis-link`

Declared, not drawn: `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `space.550`

Drawn, not declared: `color.border.transparent`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.disabled.text`, `color.inverse.interactive.destructive.border.hover`, `color.inverse.interactive.destructive.border.pressed`, `color.inverse.interactive.destructive.border.rest`, `color.inverse.interactive.destructive.fill.hover`, `color.inverse.interactive.destructive.fill.pressed`, `color.inverse.interactive.destructive.fill.rest`, `color.inverse.interactive.destructive.icon.hover`, `color.inverse.interactive.destructive.icon.pressed`, `color.inverse.interactive.destructive.icon.rest`, `color.inverse.interactive.destructive.on-fill`, `color.inverse.interactive.destructive.subtle-fill.hover`, `color.inverse.interactive.destructive.subtle-fill.pressed`, `color.inverse.interactive.destructive.text.hover`, `color.inverse.interactive.destructive.text.pressed`, `color.inverse.interactive.destructive.text.rest`

### button-group

2 token(s); 3 design-file variant(s).

`space.100`, `space.150`

### button-neutral

70 token(s); 576 design-file variant(s).

`border-width.hairline`, `color.border.transparent`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.icon`, `color.disabled.on-fill`, `color.disabled.text`, `color.interactive.neutral.border.hover`, `color.interactive.neutral.border.pressed`, `color.interactive.neutral.border.rest`, `color.interactive.neutral.fill.hover`, `color.interactive.neutral.fill.pressed`, `color.interactive.neutral.fill.rest`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.on-fill`, `color.interactive.neutral.overlay.hover`, `color.interactive.neutral.overlay.pressed`, `color.interactive.neutral.text.hover`, `color.interactive.neutral.text.pressed`, `color.interactive.neutral.text.rest`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.disabled.text`, `color.inverse.interactive.neutral.border.hover`, `color.inverse.interactive.neutral.border.pressed`, `color.inverse.interactive.neutral.border.rest`, `color.inverse.interactive.neutral.fill.hover`, `color.inverse.interactive.neutral.fill.pressed`, `color.inverse.interactive.neutral.fill.rest`, `color.inverse.interactive.neutral.icon.hover`, `color.inverse.interactive.neutral.icon.pressed`, `color.inverse.interactive.neutral.icon.rest`, `color.inverse.interactive.neutral.on-fill`, `color.inverse.interactive.neutral.overlay.hover`, `color.inverse.interactive.neutral.overlay.pressed`, `color.inverse.interactive.neutral.text.hover`, `color.inverse.interactive.neutral.text.pressed`, `color.inverse.interactive.neutral.text.rest`, `focus.ring.offset`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.075`, `space.100`, `space.150`, `space.200`, `space.300`, `space.550`, `type.label.lg.emphasis`, `type.label.lg.emphasis-link`, `type.label.md.emphasis`, `type.label.md.emphasis-link`, `type.label.sm.emphasis`, `type.label.sm.emphasis-link`

Declared, not drawn: `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `space.550`

Drawn, not declared: `color.border.transparent`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.disabled.text`, `color.inverse.interactive.neutral.border.hover`, `color.inverse.interactive.neutral.border.pressed`, `color.inverse.interactive.neutral.border.rest`, `color.inverse.interactive.neutral.fill.hover`, `color.inverse.interactive.neutral.fill.pressed`, `color.inverse.interactive.neutral.fill.rest`, `color.inverse.interactive.neutral.icon.hover`, `color.inverse.interactive.neutral.icon.pressed`, `color.inverse.interactive.neutral.icon.rest`, `color.inverse.interactive.neutral.on-fill`, `color.inverse.interactive.neutral.overlay.hover`, `color.inverse.interactive.neutral.overlay.pressed`, `color.inverse.interactive.neutral.text.hover`, `color.inverse.interactive.neutral.text.pressed`, `color.inverse.interactive.neutral.text.rest`

### card-number-field

34 token(s); 84 design-file variant(s).

`border-width.hairline`, `color.border.danger`, `color.border.focus`, `color.border.success`, `color.border.warning`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.field.border.hover`, `color.field.border.rest`, `color.field.caret`, `color.field.fill`, `color.icon.primary`, `color.text.primary`, `color.text.secondary`, `control.size.lg.line-box`, `control.size.md.line-box`, `control.size.sm.line-box`, `focus.ring.width`, `icon.size.2xs`, `icon.size.md`, `icon.size.sm`, `icon.size.xs`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.050`, `space.075`, `space.100`, `space.200`, `type.body.lg.default`, `type.body.md.default`, `type.body.sm.default`

### card-row

5 token(s); 1 design-file variant(s).

`color.text.primary`, `grid.md.card-gap`, `space.200`, `space.250`, `type.title.lg.max`

### checkbox-control

20 token(s); 90 design-file variant(s).

`border-width.thick`, `color.border.danger`, `color.border.transparent`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.field.border.hover`, `color.field.border.rest`, `color.interactive.primary.fill.hover`, `color.interactive.primary.fill.pressed`, `color.interactive.primary.fill.selected`, `color.interactive.primary.on-fill`, `control.size.lg.height`, `control.size.lg.radius`, `control.size.md.height`, `control.size.md.radius`, `control.size.sm.height`, `control.size.sm.radius`, `focus.ring.offset`, `focus.ring.width`

Drawn, not declared: `color.border.transparent`

### checkbox-group

6 token(s); 6 design-file variant(s).

`color.text.secondary`, `space.0`, `space.050`, `space.100`, `type.body.sm.default`, `type.body.xs.default`

### checkbox-row

23 token(s); 6 design-file variant(s).

`color.disabled.text`, `color.text.primary`, `color.text.secondary`, `control.size.lg.height`, `control.size.lg.label-inset`, `control.size.md.height`, `control.size.md.label-inset`, `control.size.sm.height`, `control.size.sm.label-inset`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.050`, `space.075`, `space.100`, `space.150`, `type.body.md.default`, `type.body.md.line-box`, `type.body.sm.default`, `type.body.sm.line-box`, `type.body.xs.default`, `type.body.xs.line-box`

Declared, not drawn: `color.disabled.text`

### choice-tile

46 token(s); 120 design-file variant(s).

`border-width.hairline`, `border-width.thick`, `color.border.danger`, `color.disabled.border`, `color.disabled.icon`, `color.disabled.text`, `color.interactive.neutral.border.hover`, `color.interactive.neutral.border.pressed`, `color.interactive.neutral.border.rest`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.overlay.hover`, `color.interactive.neutral.overlay.pressed`, `color.interactive.neutral.text.hover`, `color.interactive.neutral.text.pressed`, `color.interactive.neutral.text.rest`, `color.interactive.primary.indicator.hover`, `color.interactive.primary.indicator.pressed`, `color.interactive.primary.indicator.rest`, `color.interactive.primary.subtle-fill.selected`, `color.text.secondary`, `control.size.lg.height`, `control.size.md.height`, `control.size.sm.height`, `focus.ring.offset`, `focus.ring.width`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `radius.md`, `size.lg.height`, `size.md.min-height`, `size.sm.height`, `space.050`, `space.075`, `space.100`, `space.150`, `space.200`, `space.250`, `type.body.md.default`, `type.body.md.line-box`, `type.body.sm.default`, `type.body.sm.line-box`, `type.body.xs.default`, `type.body.xs.line-box`

### choice-tile-group

7 token(s); 48 design-file variant(s).

`color.text.secondary`, `space.0`, `space.050`, `space.100`, `space.150`, `type.body.sm.default`, `type.body.xs.default`

### code-input

1 token(s); 48 design-file variant(s).

`space.100`

### code-input-cell

22 token(s); 48 design-file variant(s).

`border-width.hairline`, `color.border.danger`, `color.border.focus`, `color.disabled.border`, `color.disabled.fill`, `color.field.border.hover`, `color.field.border.rest`, `color.field.caret`, `color.field.fill`, `color.text.primary`, `focus.ring.width`, `icon.size.2xs`, `icon.size.md`, `icon.size.sm`, `icon.size.xl`, `radius.lg`, `radius.md`, `space.0`, `type.body.md.default`, `type.title.2xl.max`, `type.title.md.max`, `type.title.sm.max`

### counter

33 token(s); 36 design-file variant(s).

`border-width.hairline`, `border-width.none`, `color.border.focus`, `color.border.transparent`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.disabled.text`, `color.field.border.rest`, `color.field.fill`, `color.inverse.border.focus`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.on-fill`, `color.inverse.disabled.text`, `color.inverse.field.border.rest`, `color.inverse.field.fill`, `color.inverse.text.primary`, `color.text.primary`, `focus.ring.offset`, `focus.ring.width`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.050`, `space.100`, `space.150`, `space.200`, `type.body.lg.default`, `type.body.md.default`, `type.body.sm.default`

Drawn, not declared: `color.border.transparent`, `color.inverse.border.focus`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.on-fill`, `color.inverse.disabled.text`, `color.inverse.field.border.rest`, `color.inverse.field.fill`, `color.inverse.text.primary`

### dialog

12 token(s); 64 design-file variant(s).

`color.foreground.raised`, `color.text.primary`, `color.text.secondary`, `radius.2xl`, `radius.none`, `shadow.xl`, `space.0`, `space.100`, `space.200`, `space.300`, `type.body.md.default`, `type.label.lg.emphasis`

### divider

15 token(s); 14 design-file variant(s).

`border-width.hairline`, `color.border.primary`, `color.border.secondary`, `color.border.tertiary`, `color.text.secondary`, `container.narrow`, `size.md.height`, `size.xl.height`, `space.0`, `space.100`, `space.150`, `space.200`, `space.300`, `type.label.md.default`, `type.label.md.line-box`

Declared, not drawn: `color.border.tertiary`

### field-label

10 token(s); 24 design-file variant(s).

`color.disabled.text`, `color.text.primary`, `color.text.secondary`, `space.050`, `type.body.md.default`, `type.body.md.strong`, `type.body.sm.default`, `type.body.sm.strong`, `type.body.xs.default`, `type.body.xs.strong`

### field-message

11 token(s); 4 design-file variant(s).

`color.icon.danger`, `color.icon.secondary`, `color.icon.success`, `color.icon.warning`, `color.text.danger`, `color.text.secondary`, `color.text.success`, `color.text.warning`, `icon.size.2xs`, `space.075`, `type.caption.md.default`

Declared, not drawn: `color.icon.secondary`

### flush-icon-button

43 token(s); 120 design-file variant(s).

`border-width.hairline`, `color.border.secondary`, `color.border.transparent`, `color.disabled.border`, `color.disabled.icon`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.overlay.hover`, `color.interactive.neutral.overlay.pressed`, `color.interactive.primary.icon.hover`, `color.interactive.primary.icon.pressed`, `color.interactive.primary.icon.rest`, `color.interactive.primary.subtle-fill.hover`, `color.interactive.primary.subtle-fill.pressed`, `color.inverse.border.secondary`, `color.inverse.disabled.border`, `color.inverse.disabled.icon`, `color.inverse.interactive.neutral.icon.hover`, `color.inverse.interactive.neutral.icon.pressed`, `color.inverse.interactive.neutral.icon.rest`, `color.inverse.interactive.neutral.overlay.hover`, `color.inverse.interactive.neutral.overlay.pressed`, `color.inverse.interactive.primary.icon.hover`, `color.inverse.interactive.primary.icon.pressed`, `color.inverse.interactive.primary.icon.rest`, `color.inverse.interactive.primary.subtle-fill.hover`, `color.inverse.interactive.primary.subtle-fill.pressed`, `focus.ring.offset`, `focus.ring.width`, `icon.size.md`, `icon.size.sm`, `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `radius.none`, `radius.round`, `size.lg.height`, `size.md.height`, `size.sm.height`

Declared, not drawn: `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`

Drawn, not declared: `color.border.transparent`, `color.inverse.border.secondary`, `color.inverse.disabled.border`, `color.inverse.disabled.icon`, `color.inverse.interactive.neutral.icon.hover`, `color.inverse.interactive.neutral.icon.pressed`, `color.inverse.interactive.neutral.icon.rest`, `color.inverse.interactive.neutral.overlay.hover`, `color.inverse.interactive.neutral.overlay.pressed`, `color.inverse.interactive.primary.icon.hover`, `color.inverse.interactive.primary.icon.pressed`, `color.inverse.interactive.primary.icon.rest`, `color.inverse.interactive.primary.subtle-fill.hover`, `color.inverse.interactive.primary.subtle-fill.pressed`

### focus-ring

7 token(s); 2 design-file variant(s).

`color.border.focus`, `color.inverse.border.focus`, `focus.ring.offset`, `focus.ring.offset-field`, `focus.ring.style`, `focus.ring.width`, `size.md.height`

Declared, not drawn: `focus.ring.offset`, `focus.ring.offset-field`, `focus.ring.style`

Drawn, not declared: `color.inverse.border.focus`

### icon

13 token(s); 63 design-file variant(s).

`color.icon.brand`, `color.icon.danger`, `color.icon.info`, `color.icon.primary`, `color.icon.secondary`, `color.icon.success`, `color.icon.tertiary`, `color.icon.warning`, `icon.size.2xs`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `icon.size.xs`

Declared, not drawn: `color.icon.brand`, `color.icon.danger`, `color.icon.info`, `color.icon.secondary`, `color.icon.success`, `color.icon.tertiary`, `color.icon.warning`, `icon.size.2xs`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `icon.size.xs`

### icon-button

50 token(s); 216 design-file variant(s).

`border-width.hairline`, `color.border.transparent`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.icon`, `color.disabled.on-fill`, `color.interactive.primary.border.hover`, `color.interactive.primary.border.pressed`, `color.interactive.primary.border.rest`, `color.interactive.primary.fill.hover`, `color.interactive.primary.fill.pressed`, `color.interactive.primary.fill.rest`, `color.interactive.primary.icon.hover`, `color.interactive.primary.icon.pressed`, `color.interactive.primary.icon.rest`, `color.interactive.primary.on-fill`, `color.interactive.primary.subtle-fill.hover`, `color.interactive.primary.subtle-fill.pressed`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.interactive.primary.border.hover`, `color.inverse.interactive.primary.border.pressed`, `color.inverse.interactive.primary.border.rest`, `color.inverse.interactive.primary.fill.hover`, `color.inverse.interactive.primary.fill.pressed`, `color.inverse.interactive.primary.fill.rest`, `color.inverse.interactive.primary.icon.hover`, `color.inverse.interactive.primary.icon.pressed`, `color.inverse.interactive.primary.icon.rest`, `color.inverse.interactive.primary.on-fill`, `color.inverse.interactive.primary.subtle-fill.hover`, `color.inverse.interactive.primary.subtle-fill.pressed`, `focus.ring.offset`, `focus.ring.width`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `radius.md`, `radius.round`, `size.lg.height`, `size.md.height`, `size.sm.height`

Declared, not drawn: `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`

Drawn, not declared: `color.border.transparent`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.interactive.primary.border.hover`, `color.inverse.interactive.primary.border.pressed`, `color.inverse.interactive.primary.border.rest`, `color.inverse.interactive.primary.fill.hover`, `color.inverse.interactive.primary.fill.pressed`, `color.inverse.interactive.primary.fill.rest`, `color.inverse.interactive.primary.icon.hover`, `color.inverse.interactive.primary.icon.pressed`, `color.inverse.interactive.primary.icon.rest`, `color.inverse.interactive.primary.on-fill`, `color.inverse.interactive.primary.subtle-fill.hover`, `color.inverse.interactive.primary.subtle-fill.pressed`

### icon-button-destructive

50 token(s); 216 design-file variant(s).

`border-width.hairline`, `color.border.transparent`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.icon`, `color.disabled.on-fill`, `color.interactive.destructive.border.hover`, `color.interactive.destructive.border.pressed`, `color.interactive.destructive.border.rest`, `color.interactive.destructive.fill.hover`, `color.interactive.destructive.fill.pressed`, `color.interactive.destructive.fill.rest`, `color.interactive.destructive.icon.hover`, `color.interactive.destructive.icon.pressed`, `color.interactive.destructive.icon.rest`, `color.interactive.destructive.on-fill`, `color.interactive.destructive.subtle-fill.hover`, `color.interactive.destructive.subtle-fill.pressed`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.interactive.destructive.border.hover`, `color.inverse.interactive.destructive.border.pressed`, `color.inverse.interactive.destructive.border.rest`, `color.inverse.interactive.destructive.fill.hover`, `color.inverse.interactive.destructive.fill.pressed`, `color.inverse.interactive.destructive.fill.rest`, `color.inverse.interactive.destructive.icon.hover`, `color.inverse.interactive.destructive.icon.pressed`, `color.inverse.interactive.destructive.icon.rest`, `color.inverse.interactive.destructive.on-fill`, `color.inverse.interactive.destructive.subtle-fill.hover`, `color.inverse.interactive.destructive.subtle-fill.pressed`, `focus.ring.offset`, `focus.ring.width`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `radius.md`, `radius.round`, `size.lg.height`, `size.md.height`, `size.sm.height`

Declared, not drawn: `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`

Drawn, not declared: `color.border.transparent`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.interactive.destructive.border.hover`, `color.inverse.interactive.destructive.border.pressed`, `color.inverse.interactive.destructive.border.rest`, `color.inverse.interactive.destructive.fill.hover`, `color.inverse.interactive.destructive.fill.pressed`, `color.inverse.interactive.destructive.fill.rest`, `color.inverse.interactive.destructive.icon.hover`, `color.inverse.interactive.destructive.icon.pressed`, `color.inverse.interactive.destructive.icon.rest`, `color.inverse.interactive.destructive.on-fill`, `color.inverse.interactive.destructive.subtle-fill.hover`, `color.inverse.interactive.destructive.subtle-fill.pressed`

### icon-button-neutral

50 token(s); 216 design-file variant(s).

`border-width.hairline`, `color.border.transparent`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.icon`, `color.disabled.on-fill`, `color.interactive.neutral.border.hover`, `color.interactive.neutral.border.pressed`, `color.interactive.neutral.border.rest`, `color.interactive.neutral.fill.hover`, `color.interactive.neutral.fill.pressed`, `color.interactive.neutral.fill.rest`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.on-fill`, `color.interactive.neutral.overlay.hover`, `color.interactive.neutral.overlay.pressed`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.interactive.neutral.border.hover`, `color.inverse.interactive.neutral.border.pressed`, `color.inverse.interactive.neutral.border.rest`, `color.inverse.interactive.neutral.fill.hover`, `color.inverse.interactive.neutral.fill.pressed`, `color.inverse.interactive.neutral.fill.rest`, `color.inverse.interactive.neutral.icon.hover`, `color.inverse.interactive.neutral.icon.pressed`, `color.inverse.interactive.neutral.icon.rest`, `color.inverse.interactive.neutral.on-fill`, `color.inverse.interactive.neutral.overlay.hover`, `color.inverse.interactive.neutral.overlay.pressed`, `focus.ring.offset`, `focus.ring.width`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `radius.md`, `radius.round`, `size.lg.height`, `size.md.height`, `size.sm.height`

Declared, not drawn: `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`

Drawn, not declared: `color.border.transparent`, `color.inverse.disabled.border`, `color.inverse.disabled.fill`, `color.inverse.disabled.icon`, `color.inverse.disabled.on-fill`, `color.inverse.interactive.neutral.border.hover`, `color.inverse.interactive.neutral.border.pressed`, `color.inverse.interactive.neutral.border.rest`, `color.inverse.interactive.neutral.fill.hover`, `color.inverse.interactive.neutral.fill.pressed`, `color.inverse.interactive.neutral.fill.rest`, `color.inverse.interactive.neutral.icon.hover`, `color.inverse.interactive.neutral.icon.pressed`, `color.inverse.interactive.neutral.icon.rest`, `color.inverse.interactive.neutral.on-fill`, `color.inverse.interactive.neutral.overlay.hover`, `color.inverse.interactive.neutral.overlay.pressed`

### image

8 token(s); 28 design-file variant(s).

`color.background.secondary`, `color.foreground.tertiary`, `color.icon.tertiary`, `container.narrow`, `motion.duration-reduced.fast`, `motion.duration.fast`, `motion.easing-role.enter`, `radius.none`

Declared, not drawn: `motion.duration-reduced.fast`, `motion.duration.fast`, `motion.easing-role.enter`

### link

50 token(s); 256 design-file variant(s).

`color.icon.link.focused`, `color.icon.link.hover`, `color.icon.link.pressed`, `color.icon.link.rest`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.text.hover`, `color.interactive.neutral.text.pressed`, `color.interactive.neutral.text.rest`, `color.inverse.icon.link.focused`, `color.inverse.icon.link.hover`, `color.inverse.icon.link.pressed`, `color.inverse.icon.link.rest`, `color.inverse.interactive.neutral.icon.hover`, `color.inverse.interactive.neutral.icon.pressed`, `color.inverse.interactive.neutral.icon.rest`, `color.inverse.interactive.neutral.text.hover`, `color.inverse.interactive.neutral.text.pressed`, `color.inverse.interactive.neutral.text.rest`, `color.inverse.text.link.focused`, `color.inverse.text.link.hover`, `color.inverse.text.link.pressed`, `color.inverse.text.link.rest`, `color.text.link.focused`, `color.text.link.hover`, `color.text.link.pressed`, `color.text.link.rest`, `focus.ring.offset`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `space.050`, `space.100`, `type.body.lg.default`, `type.body.lg.default-link`, `type.body.lg.strong`, `type.body.lg.strong-link`, `type.body.md.default`, `type.body.md.default-link`, `type.body.md.strong`, `type.body.md.strong-link`, `type.body.sm.default`, `type.body.sm.default-link`, `type.body.sm.strong`, `type.body.sm.strong-link`, `type.body.xs.default`, `type.body.xs.default-link`, `type.body.xs.strong`, `type.body.xs.strong-link`

Drawn, not declared: `color.inverse.icon.link.focused`, `color.inverse.icon.link.hover`, `color.inverse.icon.link.pressed`, `color.inverse.icon.link.rest`, `color.inverse.interactive.neutral.icon.hover`, `color.inverse.interactive.neutral.icon.pressed`, `color.inverse.interactive.neutral.icon.rest`, `color.inverse.interactive.neutral.text.hover`, `color.inverse.interactive.neutral.text.pressed`, `color.inverse.interactive.neutral.text.rest`, `color.inverse.text.link.focused`, `color.inverse.text.link.hover`, `color.inverse.text.link.pressed`, `color.inverse.text.link.rest`

### list

4 token(s); 12 design-file variant(s).

`space.050`, `space.150`, `space.200`, `space.250`

### list-item

24 token(s); 12 design-file variant(s).

`color.icon.primary`, `color.text.primary`, `control.size.lg.line-box`, `control.size.md.line-box`, `control.size.sm.line-box`, `icon.size.2xs`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `radius.round`, `space.0`, `space.075`, `space.100`, `space.200`, `space.250`, `space.300`, `space.400`, `space.500`, `space.600`, `type.body.lg.default`, `type.body.md.default`, `type.body.sm.default`, `type.body.xs.default`, `type.body.xs.line-box`

### menu

6 token(s); 1 design-file variant(s).

`border-width.hairline`, `color.border.secondary`, `color.foreground.raised`, `radius.lg`, `shadow.lg`, `space.050`

### menu-group

6 token(s); 1 design-file variant(s).

`color.text.secondary`, `space.0`, `space.050`, `space.100`, `space.150`, `type.label.sm.emphasis`

Declared, not drawn: `space.0`

### menu-item

27 token(s); 15 design-file variant(s).

`color.disabled.icon`, `color.disabled.text`, `color.interactive.destructive.icon.hover`, `color.interactive.destructive.icon.pressed`, `color.interactive.destructive.icon.rest`, `color.interactive.destructive.text.hover`, `color.interactive.destructive.text.pressed`, `color.interactive.destructive.text.rest`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.overlay.hover`, `color.interactive.neutral.overlay.pressed`, `color.interactive.neutral.text.hover`, `color.interactive.neutral.text.pressed`, `color.interactive.neutral.text.rest`, `color.text.secondary`, `focus.ring.offset-field`, `icon.size.sm`, `icon.size.xs`, `radius.md`, `size.md.min-height`, `space.0`, `space.100`, `space.150`, `type.body.sm.default`, `type.label.md.default`

Declared, not drawn: `space.0`

### nav-item

23 token(s); 48 design-file variant(s).

`border-width.none`, `border-width.thick`, `color.border.transparent`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.text.hover`, `color.interactive.neutral.text.pressed`, `color.interactive.neutral.text.rest`, `color.interactive.primary.indicator.hover`, `color.interactive.primary.indicator.pressed`, `color.interactive.primary.indicator.rest`, `color.interactive.primary.subtle-fill.selected`, `focus.ring.offset-field`, `icon.size.2xs`, `icon.size.sm`, `size.md.min-height`, `space.0`, `space.100`, `space.150`, `space.200`, `type.label.md.default`, `type.label.md.emphasis`

Drawn, not declared: `color.border.transparent`

### number-input

35 token(s); 84 design-file variant(s).

`border-width.hairline`, `color.border.danger`, `color.border.focus`, `color.border.success`, `color.border.warning`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.field.border.hover`, `color.field.border.rest`, `color.field.caret`, `color.field.fill`, `color.icon.primary`, `color.text.primary`, `color.text.secondary`, `control.size.lg.line-box`, `control.size.md.line-box`, `control.size.sm.line-box`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.050`, `space.075`, `space.100`, `space.200`, `space.550`, `type.body.lg.default`, `type.body.md.default`, `type.body.sm.default`

### page-nav

1 token(s); 1 design-file variant(s).

`space.0`

### pagination

5 token(s); 12 design-file variant(s).

`color.text.primary`, `space.050`, `type.label.lg.default`, `type.label.md.default`, `type.label.sm.default`

### pagination-item

34 token(s); 87 design-file variant(s).

`border-width.hairline`, `border-width.thick`, `color.border.secondary`, `color.border.transparent`, `color.disabled.icon`, `color.disabled.text`, `color.icon.primary`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.indicator.rest`, `color.interactive.neutral.overlay.hover`, `color.interactive.neutral.overlay.pressed`, `color.interactive.neutral.text.hover`, `color.interactive.neutral.text.pressed`, `color.interactive.neutral.text.rest`, `focus.ring.offset`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.050`, `space.100`, `type.label.lg.default`, `type.label.lg.emphasis`, `type.label.md.default`, `type.label.md.emphasis`, `type.label.sm.default`, `type.label.sm.emphasis`

Drawn, not declared: `color.border.transparent`

### password-field

34 token(s); 84 design-file variant(s).

`border-width.hairline`, `color.border.danger`, `color.border.focus`, `color.border.success`, `color.border.warning`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.field.border.hover`, `color.field.border.rest`, `color.field.caret`, `color.field.fill`, `color.icon.primary`, `color.text.primary`, `color.text.secondary`, `control.size.lg.line-box`, `control.size.md.line-box`, `control.size.sm.line-box`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.050`, `space.075`, `space.100`, `space.200`, `type.body.lg.default`, `type.body.md.default`, `type.body.sm.default`

### popover

10 token(s); 1 design-file variant(s).

`border-width.hairline`, `color.border.secondary`, `color.foreground.raised`, `color.text.primary`, `radius.lg`, `shadow.lg`, `space.150`, `space.200`, `type.body.sm.default`, `type.label.md.emphasis`

### progress

14 token(s); 12 design-file variant(s).

`border-width.heavy`, `color.foreground.secondary`, `color.icon.brand`, `color.icon.danger`, `color.icon.success`, `color.text.primary`, `color.text.secondary`, `icon.size.md`, `icon.size.xl`, `radius.capsule`, `space.075`, `space.100`, `type.body.sm.default`, `type.label.md.emphasis`

### provider-logo

6 token(s); 90 design-file variant(s).

`border-width.hairline`, `color.border.primary`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `radius.sm`

Declared, not drawn: `icon.size.lg`, `icon.size.md`, `icon.size.sm`

### radio-control

20 token(s); 60 design-file variant(s).

`border-width.thick`, `color.border.danger`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.field.border.hover`, `color.field.border.rest`, `color.interactive.primary.fill.selected`, `color.interactive.primary.indicator.hover`, `color.interactive.primary.indicator.pressed`, `color.interactive.primary.indicator.rest`, `control.size.lg.dot`, `control.size.lg.height`, `control.size.md.dot`, `control.size.md.height`, `control.size.sm.dot`, `control.size.sm.height`, `focus.ring.offset`, `focus.ring.width`, `radius.round`

### radio-group

6 token(s); 6 design-file variant(s).

`color.text.secondary`, `space.0`, `space.050`, `space.100`, `type.body.sm.default`, `type.body.xs.default`

### radio-row

23 token(s); 6 design-file variant(s).

`color.disabled.text`, `color.text.primary`, `color.text.secondary`, `control.size.lg.height`, `control.size.lg.label-inset`, `control.size.md.height`, `control.size.md.label-inset`, `control.size.sm.height`, `control.size.sm.label-inset`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.050`, `space.075`, `space.100`, `space.150`, `type.body.md.default`, `type.body.md.line-box`, `type.body.sm.default`, `type.body.sm.line-box`, `type.body.xs.default`, `type.body.xs.line-box`

Declared, not drawn: `color.disabled.text`

### scrim

2 token(s); 1 design-file variant(s).

`color.scrim.default`, `container.narrow`

### search-field

33 token(s); 84 design-file variant(s).

`border-width.hairline`, `color.border.danger`, `color.border.focus`, `color.border.success`, `color.border.warning`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.field.border.hover`, `color.field.border.rest`, `color.field.caret`, `color.field.fill`, `color.icon.primary`, `color.text.primary`, `color.text.secondary`, `control.size.lg.line-box`, `control.size.md.line-box`, `control.size.sm.line-box`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.050`, `space.075`, `space.100`, `space.200`, `type.body.lg.default`, `type.body.md.default`, `type.body.sm.default`

### segmented-control

4 token(s); 3 design-file variant(s).

`color.foreground.secondary`, `radius.md`, `space.0`, `space.100`

### segmented-control-segment

34 token(s); 30 design-file variant(s).

`color.disabled.icon`, `color.disabled.on-fill`, `color.disabled.text`, `color.foreground.selected`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.overlay.hover`, `color.interactive.neutral.overlay.pressed`, `color.interactive.neutral.text.hover`, `color.interactive.neutral.text.pressed`, `color.interactive.neutral.text.rest`, `focus.ring.offset`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `radius.sm`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.050`, `space.075`, `space.100`, `space.150`, `space.200`, `space.250`, `type.label.lg.default`, `type.label.lg.emphasis`, `type.label.md.default`, `type.label.md.emphasis`, `type.label.sm.default`, `type.label.sm.emphasis`

### select

30 token(s); 84 design-file variant(s).

`border-width.hairline`, `color.border.danger`, `color.border.focus`, `color.border.success`, `color.border.warning`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.field.border.hover`, `color.field.border.rest`, `color.field.fill`, `color.icon.primary`, `color.text.primary`, `color.text.secondary`, `focus.ring.width`, `icon.size.2xs`, `icon.size.md`, `icon.size.sm`, `icon.size.xs`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.050`, `space.075`, `space.100`, `space.200`, `type.body.lg.default`, `type.body.md.default`, `type.body.sm.default`

### sign-in-button

24 token(s); 96 design-file variant(s).

`border-width.hairline`, `color.border.transparent`, `focus.ring.offset`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.050`, `space.100`, `space.150`, `space.200`, `space.300`, `type.label.lg.emphasis`, `type.label.md.emphasis`

Declared, not drawn: `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`

Drawn, not declared: `color.border.transparent`

### skeleton

13 token(s); 4 design-file variant(s).

`color.foreground.tertiary`, `motion.duration-reduced.fast`, `motion.duration.fast`, `motion.duration.sweep`, `motion.easing-role.default`, `motion.easing-role.enter`, `radius.md`, `radius.round`, `radius.sm`, `space.0`, `space.050`, `type.body.md.line-box`, `type.body.sm.line-box`

Declared, not drawn: `motion.duration-reduced.fast`, `motion.duration.fast`, `motion.duration.sweep`, `motion.easing-role.default`, `motion.easing-role.enter`

### slider

19 token(s); 120 design-file variant(s).

`border-width.heavy`, `border-width.thick`, `border-width.x-heavy`, `color.disabled.fill`, `color.disabled.on-fill`, `color.disabled.text`, `color.interactive.neutral.indicator.rest`, `color.text.primary`, `color.text.secondary`, `color.track.fill`, `radius.none`, `radius.round`, `size.md.min-height`, `space.0`, `space.100`, `space.150`, `type.body.md.default`, `type.body.sm.default`, `type.body.xs.default`

### spinner

11 token(s); 5 design-file variant(s).

`color.icon.primary`, `icon.size.2xs`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `icon.size.xs`, `motion.duration-reduced.spin`, `motion.duration.spin`, `motion.preset.pop.duration`, `motion.preset.pop.duration-reduced`, `motion.preset.pop.easing`

Declared, not drawn: `motion.duration-reduced.spin`, `motion.duration.spin`, `motion.preset.pop.duration`, `motion.preset.pop.duration-reduced`, `motion.preset.pop.easing`

### step-item

22 token(s); 16 design-file variant(s).

`border-width.hairline`, `border-width.none`, `color.border.tertiary`, `color.border.transparent`, `color.foreground.brand`, `color.icon.danger`, `color.icon.on-brand`, `color.text.on-brand`, `color.text.primary`, `color.text.secondary`, `icon.size.2xs`, `icon.size.md`, `icon.size.sm`, `radius.round`, `space.050`, `space.075`, `space.100`, `space.400`, `space.600`, `type.body.md.default`, `type.body.sm.default`, `type.label.sm.emphasis`

Drawn, not declared: `color.border.transparent`

### steps

2 token(s); 4 design-file variant(s).

`space.075`, `space.100`

### switch-control

27 token(s); 40 design-file variant(s).

`border-width.hairline`, `color.border.danger`, `color.border.transparent`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.field.border.hover`, `color.field.border.rest`, `color.foreground.secondary`, `color.interactive.neutral.indicator.hover`, `color.interactive.neutral.indicator.pressed`, `color.interactive.neutral.indicator.rest`, `color.interactive.primary.fill.hover`, `color.interactive.primary.fill.pressed`, `color.interactive.primary.fill.selected`, `color.interactive.primary.on-fill`, `control.size.md.inset`, `control.size.md.thumb`, `control.size.md.track`, `control.size.md.width`, `control.size.sm.inset`, `control.size.sm.thumb`, `control.size.sm.track`, `control.size.sm.width`, `focus.ring.offset`, `focus.ring.width`, `radius.round`

Drawn, not declared: `color.border.transparent`

### switch-row

16 token(s); 4 design-file variant(s).

`color.disabled.text`, `color.text.primary`, `color.text.secondary`, `control.size.md.track`, `control.size.sm.track`, `size.md.height`, `size.sm.height`, `space.0`, `space.050`, `space.075`, `space.100`, `space.150`, `type.body.sm.default`, `type.body.sm.line-box`, `type.body.xs.default`, `type.body.xs.line-box`

Declared, not drawn: `color.disabled.text`

### tab-item

40 token(s); 30 design-file variant(s).

`border-width.none`, `border-width.thick`, `color.border.secondary`, `color.disabled.border`, `color.disabled.icon`, `color.disabled.text`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.text.hover`, `color.interactive.neutral.text.pressed`, `color.interactive.neutral.text.rest`, `color.interactive.primary.icon.hover`, `color.interactive.primary.icon.pressed`, `color.interactive.primary.icon.rest`, `color.interactive.primary.indicator.hover`, `color.interactive.primary.indicator.pressed`, `color.interactive.primary.indicator.rest`, `color.interactive.primary.text.hover`, `color.interactive.primary.text.pressed`, `color.interactive.primary.text.rest`, `focus.ring.offset-field`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.075`, `space.100`, `space.150`, `space.200`, `space.250`, `type.label.lg.default`, `type.label.lg.emphasis`, `type.label.md.default`, `type.label.md.emphasis`, `type.label.sm.default`, `type.label.sm.emphasis`

### tabs

4 token(s); 6 design-file variant(s).

`border-width.hairline`, `border-width.none`, `color.border.primary`, `space.0`

### tag

39 token(s); 45 design-file variant(s).

`border-width.hairline`, `border-width.thick`, `color.disabled.border`, `color.disabled.icon`, `color.disabled.text`, `color.interactive.neutral.border.hover`, `color.interactive.neutral.border.pressed`, `color.interactive.neutral.border.rest`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.overlay.hover`, `color.interactive.neutral.overlay.pressed`, `color.interactive.neutral.text.hover`, `color.interactive.neutral.text.pressed`, `color.interactive.neutral.text.rest`, `color.interactive.primary.indicator.hover`, `color.interactive.primary.indicator.pressed`, `color.interactive.primary.indicator.rest`, `color.interactive.primary.subtle-fill.selected`, `focus.ring.offset`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `radius.round`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.0`, `space.025`, `space.050`, `space.075`, `space.100`, `space.150`, `space.200`, `type.label.lg.emphasis`, `type.label.md.emphasis`, `type.label.sm.emphasis`

### tag-group

1 token(s); 3 design-file variant(s).

`space.100`

### text-field

33 token(s); 84 design-file variant(s).

`border-width.hairline`, `color.border.danger`, `color.border.focus`, `color.border.success`, `color.border.warning`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.field.border.hover`, `color.field.border.rest`, `color.field.caret`, `color.field.fill`, `color.icon.primary`, `color.text.primary`, `color.text.secondary`, `control.size.lg.line-box`, `control.size.md.line-box`, `control.size.sm.line-box`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.050`, `space.075`, `space.100`, `space.200`, `type.body.lg.default`, `type.body.md.default`, `type.body.sm.default`

### textarea

30 token(s); 336 design-file variant(s).

`border-width.hairline`, `color.border.danger`, `color.border.focus`, `color.border.success`, `color.border.warning`, `color.disabled.border`, `color.disabled.fill`, `color.disabled.on-fill`, `color.disabled.text`, `color.field.border.hover`, `color.field.border.rest`, `color.field.caret`, `color.field.fill`, `color.icon.secondary`, `color.text.primary`, `color.text.secondary`, `control.size.lg.line-box`, `control.size.md.line-box`, `control.size.sm.line-box`, `focus.ring.width`, `icon.size.2xs`, `radius.md`, `space.075`, `space.100`, `space.150`, `space.200`, `type.body.lg.default`, `type.body.md.default`, `type.body.sm.default`, `type.caption.md.default`

### title

16 token(s); 28 design-file variant(s).

`color.inverse.text.primary`, `color.text.primary`, `type.body.lg.default`, `type.body.lg.strong`, `type.body.md.default`, `type.body.md.strong`, `type.body.sm.default`, `type.body.sm.strong`, `type.body.xs.default`, `type.body.xs.strong`, `type.label.lg.default`, `type.label.lg.emphasis`, `type.label.md.default`, `type.label.md.emphasis`, `type.label.sm.default`, `type.label.sm.emphasis`

Drawn, not declared: `color.inverse.text.primary`

### toast

11 token(s); 2 design-file variant(s).

`color.inverse.background.primary`, `color.inverse.icon.success`, `icon.size.sm`, `radius.xl`, `shadow.lg`, `size.md.height`, `space.050`, `space.100`, `space.150`, `space.200`, `space.550`

Declared, not drawn: `space.550`

### toggle-button

45 token(s); 120 design-file variant(s).

`border-width.hairline`, `border-width.thick`, `color.border.transparent`, `color.disabled.border`, `color.disabled.icon`, `color.disabled.text`, `color.interactive.neutral.border.hover`, `color.interactive.neutral.border.pressed`, `color.interactive.neutral.border.rest`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.overlay.hover`, `color.interactive.neutral.overlay.pressed`, `color.interactive.neutral.text.hover`, `color.interactive.neutral.text.pressed`, `color.interactive.neutral.text.rest`, `color.interactive.primary.indicator.hover`, `color.interactive.primary.indicator.pressed`, `color.interactive.primary.indicator.rest`, `color.interactive.primary.subtle-fill.selected`, `focus.ring.offset`, `focus.ring.width`, `icon.size.2xs`, `icon.size.sm`, `icon.size.xs`, `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`, `space.075`, `space.100`, `space.150`, `space.200`, `space.300`, `space.550`, `type.label.lg.emphasis`, `type.label.md.emphasis`, `type.label.sm.emphasis`

Declared, not drawn: `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `space.550`

Drawn, not declared: `color.border.transparent`

### toggle-icon-button

32 token(s); 60 design-file variant(s).

`border-width.hairline`, `border-width.thick`, `color.border.transparent`, `color.disabled.border`, `color.disabled.icon`, `color.interactive.neutral.border.hover`, `color.interactive.neutral.border.pressed`, `color.interactive.neutral.border.rest`, `color.interactive.neutral.icon.hover`, `color.interactive.neutral.icon.pressed`, `color.interactive.neutral.icon.rest`, `color.interactive.neutral.overlay.hover`, `color.interactive.neutral.overlay.pressed`, `color.interactive.primary.indicator.hover`, `color.interactive.primary.indicator.pressed`, `color.interactive.primary.indicator.rest`, `color.interactive.primary.subtle-fill.selected`, `focus.ring.offset`, `focus.ring.width`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`

Declared, not drawn: `motion.preset.press.duration`, `motion.preset.press.duration-reduced`, `motion.preset.press.easing`, `motion.preset.state.duration`, `motion.preset.state.duration-reduced`, `motion.preset.state.easing`

Drawn, not declared: `color.border.transparent`

### tooltip

6 token(s); 4 design-file variant(s).

`color.inverse.background.primary`, `color.inverse.text.primary`, `radius.md`, `space.050`, `space.100`, `type.body.sm.default`

### veil

9 token(s); 30 design-file variant(s).

`color.veil.dark.clear`, `color.veil.dark.medium`, `color.veil.dark.strong`, `color.veil.dark.subtle`, `color.veil.light.clear`, `color.veil.light.medium`, `color.veil.light.strong`, `color.veil.light.subtle`, `container.narrow`

### wallet-button

11 token(s); 68 design-file variant(s).

`border-width.hairline`, `color.border.transparent`, `focus.ring.offset`, `focus.ring.width`, `icon.size.lg`, `icon.size.md`, `icon.size.sm`, `radius.md`, `size.lg.height`, `size.md.height`, `size.sm.height`

Drawn, not declared: `color.border.transparent`

## Tokens no component binds

333 semantic token(s) and 322 primitive(s). Primitives (`core.*`) are listed apart — components bind semantic roles, which alias the primitives, so an unbound primitive is expected.

### Semantic

- **blur** — `blur.glass`
- **breakpoint** — `breakpoint.2xl`, `breakpoint.lg`, `breakpoint.md`, `breakpoint.sm`, `breakpoint.xl`
- **color.background** — `color.background.tertiary`
- **color.border** — `color.border.brand`
- **color.field** — `color.field.placeholder`
- **color.foreground** — `color.foreground.brand-subtle`
- **color.glass** — `color.glass.surface`
- **color.icon** — `color.icon.link.visited`, `color.icon.on-danger`, `color.icon.on-info`, `color.icon.on-success`, `color.icon.on-warning`
- **color.interactive** — `color.interactive.destructive.fill.focused`, `color.interactive.destructive.fill.selected`, `color.interactive.destructive.indicator.hover`, `color.interactive.destructive.indicator.pressed`, `color.interactive.destructive.indicator.rest`, `color.interactive.destructive.subtle-fill.selected`, `color.interactive.neutral.fill.focused`, `color.interactive.neutral.fill.selected`, `color.interactive.neutral.overlay.selected`, `color.interactive.neutral.subtle-fill.hover`, `color.interactive.neutral.subtle-fill.pressed`, `color.interactive.neutral.subtle-fill.selected`, `color.interactive.primary.fill.focused`
- **color.inverse** — `color.inverse.background.secondary`, `color.inverse.background.tertiary`, `color.inverse.border.brand`, `color.inverse.border.danger`, `color.inverse.border.info`, `color.inverse.border.primary`, `color.inverse.border.success`, `color.inverse.border.tertiary`, `color.inverse.border.warning`, `color.inverse.field.border.hover`, `color.inverse.field.caret`, `color.inverse.field.placeholder`, `color.inverse.foreground.brand`, `color.inverse.foreground.brand-subtle`, `color.inverse.foreground.danger`, `color.inverse.foreground.danger-subtle`, `color.inverse.foreground.info`, `color.inverse.foreground.info-subtle`, `color.inverse.foreground.primary`, `color.inverse.foreground.secondary`, `color.inverse.foreground.success`, `color.inverse.foreground.success-subtle`, `color.inverse.foreground.warning`, `color.inverse.foreground.warning-subtle`, `color.inverse.icon.brand`, `color.inverse.icon.danger`, `color.inverse.icon.info`, `color.inverse.icon.link.visited`, `color.inverse.icon.primary`, `color.inverse.icon.secondary`, `color.inverse.icon.tertiary`, `color.inverse.icon.warning`, `color.inverse.interactive.destructive.fill.focused`, `color.inverse.interactive.destructive.fill.selected`, `color.inverse.interactive.destructive.indicator.hover`, `color.inverse.interactive.destructive.indicator.pressed`, `color.inverse.interactive.destructive.indicator.rest`, `color.inverse.interactive.destructive.subtle-fill.selected`, `color.inverse.interactive.neutral.fill.focused`, `color.inverse.interactive.neutral.fill.selected`, `color.inverse.interactive.neutral.indicator.hover`, `color.inverse.interactive.neutral.indicator.pressed`, `color.inverse.interactive.neutral.indicator.rest`, `color.inverse.interactive.neutral.overlay.selected`, `color.inverse.interactive.neutral.subtle-fill.hover`, `color.inverse.interactive.neutral.subtle-fill.pressed`, `color.inverse.interactive.neutral.subtle-fill.selected`, `color.inverse.interactive.primary.fill.focused`, `color.inverse.interactive.primary.fill.selected`, `color.inverse.interactive.primary.indicator.hover`, `color.inverse.interactive.primary.indicator.pressed`, `color.inverse.interactive.primary.indicator.rest`, `color.inverse.interactive.primary.subtle-fill.selected`, `color.inverse.text.brand`, `color.inverse.text.danger`, `color.inverse.text.info`, `color.inverse.text.link.visited`, `color.inverse.text.secondary`, `color.inverse.text.success`, `color.inverse.text.warning`
- **color.text** — `color.text.brand`, `color.text.link.visited`
- **container** — `container.max`
- **control** — `control.size.lg.inset`, `control.size.lg.track`, `control.size.lg.width`
- **gradient** — `gradient.brand`, `gradient.glow`
- **grid** — `grid.2xl.card-gap`, `grid.2xl.columns`, `grid.2xl.gutter`, `grid.2xl.margin`, `grid.lg.card-gap`, `grid.lg.columns`, `grid.lg.gutter`, `grid.lg.margin`, `grid.md.columns`, `grid.md.gutter`, `grid.md.margin`, `grid.sm.card-gap`, `grid.sm.columns`, `grid.sm.gutter`, `grid.sm.margin`, `grid.xl.card-gap`, `grid.xl.columns`, `grid.xl.gutter`, `grid.xl.margin`
- **motion** — `motion.delay.hide`, `motion.delay.hold`, `motion.delay.min-show`, `motion.delay.show`, `motion.delay.skip`, `motion.distance.nudge`, `motion.duration-ms.0`, `motion.duration-ms.100`, `motion.duration-ms.1100`, `motion.duration-ms.1300`, `motion.duration-ms.1500`, `motion.duration-ms.1600`, `motion.duration-ms.200`, `motion.duration-ms.2000`, `motion.duration-ms.2600`, `motion.duration-ms.300`, `motion.duration-ms.40`, `motion.duration-ms.400`, `motion.duration-ms.50`, `motion.duration-ms.500`, `motion.duration-ms.800`, `motion.duration-ms.900`, `motion.duration-reduced.instant`, `motion.duration-reduced.long`, `motion.duration-reduced.longer`, `motion.duration-reduced.longest`, `motion.duration-reduced.moderate`, `motion.duration-reduced.normal`, `motion.duration-reduced.slow`, `motion.duration-reduced.slower`, `motion.duration-reduced.slowest`, `motion.duration-reduced.sweep`, `motion.duration.instant`, `motion.duration.long`, `motion.duration.longer`, `motion.duration.longest`, `motion.duration.moderate`, `motion.duration.normal`, `motion.duration.slow`, `motion.duration.slower`, `motion.duration.slowest`, `motion.easing-role.emphasized`, `motion.easing-role.exit`, `motion.easing.accelerate`, `motion.easing.calm`, `motion.easing.decelerate`, `motion.easing.expressive`, `motion.easing.linear`, `motion.easing.standard`, `motion.preset.crossfade.delay`, `motion.preset.crossfade.duration`, `motion.preset.crossfade.duration-reduced`, `motion.preset.crossfade.easing`, `motion.preset.crossfade.transition`, `motion.preset.draw.delay`, `motion.preset.draw.duration`, `motion.preset.draw.duration-reduced`, `motion.preset.draw.easing`, `motion.preset.draw.exit.delay`, `motion.preset.draw.exit.duration`, `motion.preset.draw.exit.duration-reduced`, `motion.preset.draw.exit.easing`, `motion.preset.draw.exit.transition`, `motion.preset.draw.transition`, `motion.preset.expand.delay`, `motion.preset.expand.duration`, `motion.preset.expand.duration-reduced`, `motion.preset.expand.easing`, `motion.preset.expand.exit.delay`, `motion.preset.expand.exit.duration`, `motion.preset.expand.exit.duration-reduced`, `motion.preset.expand.exit.easing`, `motion.preset.expand.exit.transition`, `motion.preset.expand.transition`, `motion.preset.fade.delay`, `motion.preset.fade.duration`, `motion.preset.fade.duration-reduced`, `motion.preset.fade.easing`, `motion.preset.fade.exit.delay`, `motion.preset.fade.exit.duration`, `motion.preset.fade.exit.duration-reduced`, `motion.preset.fade.exit.easing`, `motion.preset.fade.exit.transition`, `motion.preset.fade.transition`, `motion.preset.move.delay`, `motion.preset.move.duration`, `motion.preset.move.duration-reduced`, `motion.preset.move.easing`, `motion.preset.move.transition`, `motion.preset.pop.delay`, `motion.preset.pop.exit.delay`, `motion.preset.pop.exit.duration`, `motion.preset.pop.exit.duration-reduced`, `motion.preset.pop.exit.easing`, `motion.preset.pop.exit.transition`, `motion.preset.pop.transition`, `motion.preset.press.delay`, `motion.preset.press.transition`, `motion.preset.reveal.delay`, `motion.preset.reveal.duration`, `motion.preset.reveal.duration-reduced`, `motion.preset.reveal.easing`, `motion.preset.reveal.exit.delay`, `motion.preset.reveal.exit.duration`, `motion.preset.reveal.exit.duration-reduced`, `motion.preset.reveal.exit.easing`, `motion.preset.reveal.exit.transition`, `motion.preset.reveal.transition`, `motion.preset.settle.delay`, `motion.preset.settle.duration`, `motion.preset.settle.duration-reduced`, `motion.preset.settle.easing`, `motion.preset.settle.exit.delay`, `motion.preset.settle.exit.duration`, `motion.preset.settle.exit.duration-reduced`, `motion.preset.settle.exit.easing`, `motion.preset.settle.exit.transition`, `motion.preset.settle.transition`, `motion.preset.state.delay`, `motion.preset.state.transition`, `motion.preset.step.delay`, `motion.preset.step.duration`, `motion.preset.step.duration-reduced`, `motion.preset.step.easing`, `motion.preset.step.transition`, `motion.preset.surface.delay`, `motion.preset.surface.duration`, `motion.preset.surface.duration-reduced`, `motion.preset.surface.easing`, `motion.preset.surface.exit.delay`, `motion.preset.surface.exit.duration`, `motion.preset.surface.exit.duration-reduced`, `motion.preset.surface.exit.easing`, `motion.preset.surface.exit.transition`, `motion.preset.surface.transition`, `motion.spring-duration.bouncy`, `motion.spring-duration.effects`, `motion.spring-duration.gentle`, `motion.spring-duration.snappy`, `motion.spring-duration.soft`, `motion.spring-easing.bouncy`, `motion.spring-easing.effects`, `motion.spring-easing.gentle`, `motion.spring-easing.snappy`, `motion.spring-easing.soft`, `motion.spring.bouncy`, `motion.spring.effects`, `motion.spring.gentle`, `motion.spring.snappy`, `motion.spring.soft`, `motion.stagger`
- **opacity** — `opacity.0`, `opacity.10`, `opacity.100`, `opacity.20`, `opacity.30`, `opacity.40`, `opacity.5`, `opacity.50`, `opacity.60`, `opacity.70`, `opacity.80`, `opacity.90`
- **radius** — `radius.3xl`, `radius.hairline`
- **shadow** — `shadow.2xl`, `shadow.inset`, `shadow.md`, `shadow.sm`, `shadow.xs`
- **size** — `size.xs.height`
- **space** — `space.1000`, `space.1100`, `space.1200`, `space.700`, `space.800`, `space.900`
- **type** — `type.body.lg.default-italic`, `type.body.lg.default-italic-link`, `type.body.lg.line-box`, `type.body.lg.strong-italic`, `type.body.lg.strong-italic-link`, `type.body.md.default-italic`, `type.body.md.default-italic-link`, `type.body.md.strong-italic`, `type.body.md.strong-italic-link`, `type.body.sm.default-italic`, `type.body.sm.default-italic-link`, `type.body.sm.strong-italic`, `type.body.sm.strong-italic-link`, `type.body.xs.default-italic`, `type.body.xs.default-italic-link`, `type.body.xs.strong-italic`, `type.body.xs.strong-italic-link`, `type.caption.lg.default`, `type.caption.lg.default-link`, `type.caption.lg.line-box`, `type.caption.lg.strong`, `type.caption.lg.strong-link`, `type.caption.md.default-link`, `type.caption.md.strong-link`, `type.code.inline.default`, `type.display.2xl.max`, `type.display.3xl.max`, `type.display.lg.max`, `type.display.md.max`, `type.display.sm.max`, `type.display.xl.max`, `type.eyebrow.lg.emphasis`, `type.eyebrow.md.emphasis`, `type.eyebrow.sm.emphasis`, `type.label.lg.default-link`, `type.label.lg.line-box`, `type.label.md.default-link`, `type.label.sm.default-link`, `type.title.xl.max`, `type.title.xs.max`

### Primitive

- **core.dimension.0** — 1 token(s)
- **core.dimension.1** — 1 token(s)
- **core.dimension.10** — 1 token(s)
- **core.dimension.100** — 1 token(s)
- **core.dimension.104** — 1 token(s)
- **core.dimension.108** — 1 token(s)
- **core.dimension.112** — 1 token(s)
- **core.dimension.116** — 1 token(s)
- **core.dimension.12** — 1 token(s)
- **core.dimension.120** — 1 token(s)
- **core.dimension.124** — 1 token(s)
- **core.dimension.128** — 1 token(s)
- **core.dimension.16** — 1 token(s)
- **core.dimension.18** — 1 token(s)
- **core.dimension.2** — 1 token(s)
- **core.dimension.20** — 1 token(s)
- **core.dimension.22** — 1 token(s)
- **core.dimension.24** — 1 token(s)
- **core.dimension.28** — 1 token(s)
- **core.dimension.3** — 1 token(s)
- **core.dimension.30** — 1 token(s)
- **core.dimension.32** — 1 token(s)
- **core.dimension.36** — 1 token(s)
- **core.dimension.4** — 1 token(s)
- **core.dimension.40** — 1 token(s)
- **core.dimension.44** — 1 token(s)
- **core.dimension.48** — 1 token(s)
- **core.dimension.5** — 1 token(s)
- **core.dimension.52** — 1 token(s)
- **core.dimension.56** — 1 token(s)
- **core.dimension.6** — 1 token(s)
- **core.dimension.60** — 1 token(s)
- **core.dimension.64** — 1 token(s)
- **core.dimension.68** — 1 token(s)
- **core.dimension.72** — 1 token(s)
- **core.dimension.76** — 1 token(s)
- **core.dimension.8** — 1 token(s)
- **core.dimension.80** — 1 token(s)
- **core.dimension.84** — 1 token(s)
- **core.dimension.88** — 1 token(s)
- **core.dimension.92** — 1 token(s)
- **core.dimension.96** — 1 token(s)
- **core.font.family** — 7 token(s)
- **core.font.letter-spacing** — 9 token(s)
- **core.font.letter-spacing-role** — 9 token(s)
- **core.font.line-height** — 7 token(s)
- **core.font.line-height-role** — 7 token(s)
- **core.font.size** — 22 token(s)
- **core.font.typeface** — 4 token(s)
- **core.font.weight** — 6 token(s)
- **core.font.weight-role** — 5 token(s)
- **core.palette.accent** — 20 token(s)
- **core.palette.black** — 1 token(s)
- **core.palette.black-alpha** — 10 token(s)
- **core.palette.brand-b-accent** — 20 token(s)
- **core.palette.brand-b-primary** — 20 token(s)
- **core.palette.danger** — 20 token(s)
- **core.palette.info** — 20 token(s)
- **core.palette.neutral** — 20 token(s)
- **core.palette.primary** — 20 token(s)
- **core.palette.success** — 20 token(s)
- **core.palette.transparent** — 1 token(s)
- **core.palette.warning** — 20 token(s)
- **core.palette.white** — 1 token(s)
- **core.palette.white-alpha** — 11 token(s)
