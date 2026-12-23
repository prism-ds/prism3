# Icon usage

Which glyphs each component draws. The icon set holds 63 glyphs; a component draws a glyph from it at a fixed part, starts an icon slot at one, sets one on a component it nests, or draws a glyph it owns (the spinner ring), which is kept out of the icon set.

Generated from the component definitions and the emission by `packages/engine/emit-analysis-reports.ts`; `regen.ts --check` fails when this page is stale. The same data for agents: [icon-usage.json](icon-usage.json). All reports: [index](index.md).

## By component

| Component | Part | Glyph | Source | How | Shown when |
|---|---|---|---|---|---|
| _accordion-indicator | chevronDownGlyph | `chevron-down` | icon set | drawn | indicator: chevron; expansion: collapsed |
|  | chevronUpGlyph | `chevron-up` | icon set | drawn | indicator: chevron; expansion: expanded |
|  | minusGlyph | `minus` | icon set | drawn | indicator: plus-minus; expansion: expanded |
|  | plusGlyph | `plus` | icon set | drawn | indicator: plus-minus; expansion: collapsed |
| _breadcrumb-separator | chevronGlyph | `chevron-right` | icon set | drawn | type: chevron |
|  | slashGlyph | `slash` | icon set | drawn | type: slash |
| avatar | organizationGlyph | `organization` | icon set | drawn | type: icon; shape: square |
|  | personGlyph | `person` | icon set | drawn | type: icon; shape: circular |
| banner | close | `close` | icon set | nested | always |
|  | toneGlyph | `status-{tone}-solid` | icon set | drawn | tone: info, success, warning, danger |
| breadcrumb-item | overflow | `more-horizontal` | icon set | nested | kind: overflow |
| breadcrumbs | backGlyph | `chevron-left` | icon set | drawn | path: parent |
| checkbox-control | checkGlyph | `check` | icon set | drawn | selection: checked |
|  | dashGlyph | `minus` | icon set | drawn | selection: indeterminate |
| counter | decrement | `minus` | icon set | nested | always |
|  | increment | `plus` | icon set | nested | always |
| dialog | close | `close` | icon set | nested | always |
| field-message | errorGlyph | `status-danger` | icon set | drawn | status: error |
|  | successGlyph | `status-success` | icon set | drawn | status: success |
|  | warningGlyph | `status-warning` | icon set | drawn | status: warning |
| icon | glyph | `{name}` | any (prop) | drawn | always |
| image | errorGlyph | `image-unavailable` | component-owned | drawn | status: error |
|  | markerGlyph | `image-empty` | component-owned | drawn | status: empty |
| list-item | icon | `check` | icon set | swap default | type: icon |
| menu-item | checkGlyph | `check` | icon set | drawn | always |
|  | chevronGlyph | `chevron-right` | icon set | drawn | type: submenu |
| nav-item | collapsedGlyph | `chevron-down` | icon set | drawn | expansion: collapsed |
|  | expandedGlyph | `chevron-up` | icon set | drawn | expansion: expanded |
| number-input | decrement | `minus` | icon set | nested | always |
|  | increment | `plus` | icon set | nested | always |
| pagination-item | gapGlyph | `more-horizontal` | icon set | drawn | type: ellipsis |
|  | nextGlyph | `chevron-right` | icon set | drawn | type: next |
|  | previousGlyph | `chevron-left` | icon set | drawn | type: previous |
| popover | close | `close` | icon set | nested | always |
| progress | arcGlyph | `progress-arc-{type}-{size}` | component-owned | drawn | shape: circular; status: active, error |
|  | dotGlyph | `progress-stop` | component-owned | drawn | shape: linear; type: determinate |
|  | fullRingGlyph | `progress-ring-{size}` | component-owned | drawn | shape: circular; status: complete |
|  | ringGlyph | `progress-ring-{size}` | component-owned | drawn | shape: circular |
| provider-logo | glyph | `{name}` | any (prop) | drawn | always |
| search-field | leadingVisual | `search` | icon set | swap default | always |
|  | trailingVisual | `clear` | icon set | swap default | always |
| select | chevronGlyph | `chevron-down` | icon set | drawn | always |
| spinner | ringGlyph | `spinner` | component-owned | drawn | always |
| step-item | checkGlyph | `check` | icon set | drawn | status: complete |
|  | errorGlyph | `status-danger` | icon set | drawn | status: error |
| tag | checkGlyph | `check` | icon set | drawn | selection: selected |
|  | closeGlyph | `close` | icon set | drawn | type: dismissible |
| textarea | gripGlyph | `resize-grip` | icon set | drawn | always |
| toast | close | `close` | icon set | nested | always |
|  | successGlyph | `status-success` | icon set | drawn | intent: success |
| tooltip | bottomGlyph | `tooltip-arrow-up` | component-owned | drawn | placement: bottom |
|  | endGlyph | `tooltip-arrow-start` | component-owned | drawn | placement: end |
|  | startGlyph | `tooltip-arrow-end` | component-owned | drawn | placement: start |
|  | topGlyph | `tooltip-arrow-down` | component-owned | drawn | placement: top |

### Icon slots

Parts that take any icon from the set. The file nominates the default unless the definition names one (a swap default above).

| Component | Slots |
|---|---|
| button | leadingVisual, trailingVisual |
| button-destructive | leadingVisual, trailingVisual |
| button-neutral | leadingVisual, trailingVisual |
| card-number-field | leadingVisual |
| flush-icon-button | icon |
| flush-icon-button-destructive | icon |
| flush-icon-button-neutral | icon |
| icon-button | icon |
| icon-button-destructive | icon |
| icon-button-neutral | icon |
| link | trailingVisual |
| list-item | icon |
| menu-item | leadingVisual |
| nav-item | leadingVisual |
| number-input | leadingVisual |
| password-field | leadingVisual |
| search-field | leadingVisual, trailingVisual |
| segmented-control-segment | leadingVisual |
| select | leadingVisual |
| tab-item | leadingVisual |
| tag | leadingVisual |
| text-field | leadingVisual, trailingVisual |
| toggle-button | leadingVisual |
| toggle-icon-button | icon |

## By glyph

`placeholder` lists each component with an icon slot that names no default.

| Glyph | Drawn by |
|---|---|
| `check` | checkbox-control, list-item, menu-item, step-item, tag |
| `chevron-down` | _accordion-indicator, nav-item, select |
| `chevron-left` | breadcrumbs, pagination-item |
| `chevron-right` | _breadcrumb-separator, menu-item, pagination-item |
| `chevron-up` | _accordion-indicator, nav-item |
| `clear` | search-field |
| `close` | banner, dialog, popover, tag, toast |
| `image-empty` | image |
| `image-unavailable` | image |
| `minus` | _accordion-indicator, checkbox-control, counter, number-input |
| `more-horizontal` | breadcrumb-item, pagination-item |
| `organization` | avatar |
| `person` | avatar |
| `placeholder` | button, button-destructive, button-neutral, card-number-field, flush-icon-button, flush-icon-button-destructive, flush-icon-button-neutral, icon-button, icon-button-destructive, icon-button-neutral, link, menu-item, nav-item, number-input, password-field, segmented-control-segment, select, tab-item, tag, text-field, toggle-button, toggle-icon-button |
| `plus` | _accordion-indicator, counter, number-input |
| `progress-arc-determinate-medium` | progress |
| `progress-arc-determinate-small` | progress |
| `progress-arc-indeterminate-medium` | progress |
| `progress-arc-indeterminate-small` | progress |
| `progress-ring-medium` | progress |
| `progress-ring-small` | progress |
| `progress-stop` | progress |
| `resize-grip` | textarea |
| `search` | search-field |
| `slash` | _breadcrumb-separator |
| `spinner` | spinner |
| `status-danger` | field-message, step-item |
| `status-danger-solid` | banner |
| `status-info-solid` | banner |
| `status-success` | field-message, toast |
| `status-success-solid` | banner |
| `status-warning` | field-message |
| `status-warning-solid` | banner |
| `tooltip-arrow-down` | tooltip |
| `tooltip-arrow-end` | tooltip |
| `tooltip-arrow-start` | tooltip |
| `tooltip-arrow-up` | tooltip |

## Glyphs no component names (40)

Each is still reachable through Icon and through every icon slot.

`arrow-down`, `arrow-down-left`, `arrow-down-right`, `arrow-left`, `arrow-right`, `arrow-up`, `arrow-up-left`, `arrow-up-right`, `bag`, `calendar`, `cart`, `chevron-double-left`, `chevron-double-right`, `copy`, `delete`, `download`, `drag-handle`, `edit`, `external-link`, `favorite`, `filter`, `help`, `hide`, `home`, `image`, `link`, `location`, `mail`, `menu`, `more-vertical`, `notification`, `pause`, `play`, `rating`, `settings`, `share`, `show`, `sort`, `status-info`, `upload`
