# Component dependencies

What nests what, and which components a change reaches. An edge is a part in one component that places an instance of another: a nested part in the layout, an out-of-flow part such as the focus ring, or an overlay such as the spinner.

`inherits` is listed apart. It tells a reader which definition to read for the rest; the engine copies nothing across it, so it is not part of what a change reaches.

Generated from the component definitions and the emission by `packages/engine/emit-analysis-reports.ts`; `regen.ts --check` fails when this page is stale. The same data for agents: [component-dependencies.json](component-dependencies.json). All reports: [index](index.md).

## If a component changes

| Component | Nested by (direct) | Affected by a change (direct and transitive) |
|---|---|---|
| _accordion-indicator | accordion | accordion |
| _breadcrumb-separator | breadcrumb-item | breadcrumb-item, breadcrumbs |
| _slider-thumb | slider | slider |
| badge | avatar, nav-item, tab-item | avatar, nav-item, page-nav, tab-item, tabs |
| breadcrumb-item | breadcrumbs | breadcrumbs |
| button | banner, button-group, password-field, toast | banner, button-group, dialog, password-field, popover, toast |
| button-group | dialog, popover | dialog, popover |
| checkbox-control | checkbox-row, choice-tile | checkbox-group, checkbox-row, choice-tile, choice-tile-group |
| checkbox-row | checkbox-group | checkbox-group |
| choice-tile | choice-tile-group | choice-tile-group |
| code-input-cell | code-input | code-input |
| divider | accordion, dialog | accordion, dialog |
| field-label | card-number-field, checkbox-group, choice-tile-group, code-input, counter, number-input, password-field, radio-group, search-field, segmented-control, select, slider, text-field, textarea | card-number-field, checkbox-group, choice-tile-group, code-input, counter, number-input, password-field, radio-group, search-field, segmented-control, select, slider, text-field, textarea |
| field-message | card-number-field, checkbox-group, choice-tile-group, code-input, counter, number-input, password-field, progress, radio-group, search-field, select, slider, text-field, textarea | card-number-field, checkbox-group, choice-tile-group, code-input, counter, number-input, password-field, progress, radio-group, search-field, select, slider, text-field, textarea |
| flush-icon-button | banner, breadcrumb-item, counter, dialog, number-input, popover, toast | banner, breadcrumb-item, breadcrumbs, counter, dialog, number-input, popover, toast |
| focus-ring | _slider-thumb, accordion, button, button-destructive, button-neutral, checkbox-control, choice-tile, counter, flush-icon-button, icon-button, icon-button-destructive, icon-button-neutral, link, menu-item, nav-item, pagination-item, radio-control, segmented-control-segment, sign-in-button, switch-control, tab-item, tag, toggle-button, toggle-icon-button, wallet-button | _slider-thumb, accordion, banner, breadcrumb-item, breadcrumbs, button, button-destructive, button-group, button-neutral, card-row, checkbox-control, checkbox-group, checkbox-row, choice-tile, choice-tile-group, counter, dialog, flush-icon-button, icon-button, icon-button-destructive, icon-button-neutral, link, menu, menu-group, menu-item, nav-item, number-input, page-nav, pagination, pagination-item, password-field, popover, radio-control, radio-group, radio-row, segmented-control, segmented-control-segment, sign-in-button, slider, step-item, steps, switch-control, switch-row, tab-item, tabs, tag, tag-group, toast, toggle-button, toggle-icon-button, wallet-button |
| image | card-row | card-row |
| link | banner, breadcrumb-item, breadcrumbs, card-row, step-item | banner, breadcrumb-item, breadcrumbs, card-row, step-item, steps |
| list-item | list | list |
| menu-item | menu, menu-group | menu, menu-group |
| nav-item | page-nav | page-nav |
| pagination-item | pagination | pagination |
| provider-logo | sign-in-button, wallet-button | sign-in-button, wallet-button |
| radio-control | choice-tile, radio-row | choice-tile, choice-tile-group, radio-group, radio-row |
| radio-row | radio-group | radio-group |
| segmented-control-segment | segmented-control | segmented-control |
| skeleton | image | card-row, image |
| spinner | button, button-destructive, button-neutral, icon-button, icon-button-destructive, icon-button-neutral | banner, button, button-destructive, button-group, button-neutral, dialog, icon-button, icon-button-destructive, icon-button-neutral, password-field, popover, toast |
| step-item | steps | steps |
| switch-control | switch-row | switch-row |
| tab-item | tabs | tabs |
| tag | tag-group | tag-group |
| text-field | slider | slider |
| title | banner, list-item, toast | banner, list, list-item, toast |

A component not in this table is nested by nothing; a change to it reaches only itself.

## What each component nests

| Component | Depth | Nests (direct) | Nests (transitive) |
|---|---|---|---|
| _accordion-indicator | 0 | — | — |
| _breadcrumb-separator | 0 | — | — |
| _slider-thumb | 1 | focus-ring | focus-ring |
| accordion | 1 | _accordion-indicator, divider, focus-ring | _accordion-indicator, divider, focus-ring |
| avatar | 1 | badge | badge |
| badge | 0 | — | — |
| banner | 2 | button, flush-icon-button, link, title | button, flush-icon-button, focus-ring, link, spinner, title |
| breadcrumb-item | 2 | _breadcrumb-separator, flush-icon-button, link | _breadcrumb-separator, flush-icon-button, focus-ring, link |
| breadcrumbs | 3 | breadcrumb-item, link | _breadcrumb-separator, breadcrumb-item, flush-icon-button, focus-ring, link |
| button | 1 | focus-ring, spinner | focus-ring, spinner |
| button-destructive | 1 | focus-ring, spinner | focus-ring, spinner |
| button-group | 2 | button | button, focus-ring, spinner |
| button-neutral | 1 | focus-ring, spinner | focus-ring, spinner |
| card-number-field | 1 | field-label, field-message | field-label, field-message |
| card-row | 2 | image, link | focus-ring, image, link, skeleton |
| checkbox-control | 1 | focus-ring | focus-ring |
| checkbox-group | 3 | checkbox-row, field-label, field-message | checkbox-control, checkbox-row, field-label, field-message, focus-ring |
| checkbox-row | 2 | checkbox-control | checkbox-control, focus-ring |
| choice-tile | 2 | checkbox-control, focus-ring, radio-control | checkbox-control, focus-ring, radio-control |
| choice-tile-group | 3 | choice-tile, field-label, field-message | checkbox-control, choice-tile, field-label, field-message, focus-ring, radio-control |
| code-input | 1 | code-input-cell, field-label, field-message | code-input-cell, field-label, field-message |
| code-input-cell | 0 | — | — |
| counter | 2 | field-label, field-message, flush-icon-button, focus-ring | field-label, field-message, flush-icon-button, focus-ring |
| dialog | 3 | button-group, divider, flush-icon-button | button, button-group, divider, flush-icon-button, focus-ring, spinner |
| divider | 0 | — | — |
| field-label | 0 | — | — |
| field-message | 0 | — | — |
| flush-icon-button | 1 | focus-ring | focus-ring |
| focus-ring | 0 | — | — |
| icon | 0 | — | — |
| icon-button | 1 | focus-ring, spinner | focus-ring, spinner |
| icon-button-destructive | 1 | focus-ring, spinner | focus-ring, spinner |
| icon-button-neutral | 1 | focus-ring, spinner | focus-ring, spinner |
| image | 1 | skeleton | skeleton |
| link | 1 | focus-ring | focus-ring |
| list | 2 | list-item | list-item, title |
| list-item | 1 | title | title |
| menu | 2 | menu-item | focus-ring, menu-item |
| menu-group | 2 | menu-item | focus-ring, menu-item |
| menu-item | 1 | focus-ring | focus-ring |
| nav-item | 1 | badge, focus-ring | badge, focus-ring |
| number-input | 2 | field-label, field-message, flush-icon-button | field-label, field-message, flush-icon-button, focus-ring |
| page-nav | 2 | nav-item | badge, focus-ring, nav-item |
| pagination | 2 | pagination-item | focus-ring, pagination-item |
| pagination-item | 1 | focus-ring | focus-ring |
| password-field | 2 | button, field-label, field-message | button, field-label, field-message, focus-ring, spinner |
| popover | 3 | button-group, flush-icon-button | button, button-group, flush-icon-button, focus-ring, spinner |
| progress | 1 | field-message | field-message |
| provider-logo | 0 | — | — |
| radio-control | 1 | focus-ring | focus-ring |
| radio-group | 3 | field-label, field-message, radio-row | field-label, field-message, focus-ring, radio-control, radio-row |
| radio-row | 2 | radio-control | focus-ring, radio-control |
| scrim | 0 | — | — |
| search-field | 1 | field-label, field-message | field-label, field-message |
| segmented-control | 2 | field-label, segmented-control-segment | field-label, focus-ring, segmented-control-segment |
| segmented-control-segment | 1 | focus-ring | focus-ring |
| select | 1 | field-label, field-message | field-label, field-message |
| sign-in-button | 1 | focus-ring, provider-logo | focus-ring, provider-logo |
| skeleton | 0 | — | — |
| slider | 2 | _slider-thumb, field-label, field-message, text-field | _slider-thumb, field-label, field-message, focus-ring, text-field |
| spinner | 0 | — | — |
| step-item | 2 | link | focus-ring, link |
| steps | 3 | step-item | focus-ring, link, step-item |
| switch-control | 1 | focus-ring | focus-ring |
| switch-row | 2 | switch-control | focus-ring, switch-control |
| tab-item | 1 | badge, focus-ring | badge, focus-ring |
| tabs | 2 | tab-item | badge, focus-ring, tab-item |
| tag | 1 | focus-ring | focus-ring |
| tag-group | 2 | tag | focus-ring, tag |
| text-field | 1 | field-label, field-message | field-label, field-message |
| textarea | 1 | field-label, field-message | field-label, field-message |
| title | 0 | — | — |
| toast | 2 | button, flush-icon-button, title | button, flush-icon-button, focus-ring, spinner, title |
| toggle-button | 1 | focus-ring | focus-ring |
| toggle-icon-button | 1 | focus-ring | focus-ring |
| tooltip | 0 | — | — |
| veil | 0 | — | — |
| wallet-button | 1 | focus-ring, provider-logo | focus-ring, provider-logo |

Depth is 0 for a component that nests nothing, and one more than its deepest child otherwise.

## Edges

| From | Part | Kind | To | Relation | Fixed variant | Follows | Exposes |
|---|---|---|---|---|---|---|---|
| _slider-thumb | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| accordion | divider | nest | divider | nest-fixed | orientation=horizontal, inset=none, labeled=false, emphasis=subtle | — | — |
| accordion | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| accordion | leadingGlyph | nest | _accordion-indicator | nest-fixed | indicator=chevron, expansion=collapsed, size=medium | indicator, expansion, size | — |
| accordion | trailingGlyph | nest | _accordion-indicator | nest-fixed | indicator=chevron, expansion=collapsed, size=medium | indicator, expansion, size | — |
| avatar | presenceDot | nest | badge | nest-exposed | type=dot, style=contained, size=medium, emphasis=bold, tone=success | — | tone |
| banner | action | nest | button | nest-fixed | appearance=text, size=small, surface=default, inset=flush, state=rest, leading icon=false, trailing icon=false | — | — |
| banner | close | nest | flush-icon-button | nest-fixed | shape=flush, size=small, surface=default, tone=neutral, state=rest | — | — |
| banner | link | nest | link | nest-fixed | style=inline, weight=default, size=medium, surface=default, tone=interactive, state=rest | — | — |
| banner | title | nest | title | nest-fixed | ramp=body, size=medium, weight=bold, surface=default | — | — |
| breadcrumb-item | crumb | nest | link | nest-exposed | style=inline, weight=default, size=medium, surface=default, tone=interactive, state=rest | size | state |
| breadcrumb-item | overflow | nest | flush-icon-button | nest-exposed | shape=flush, size=small, surface=default, tone=neutral, state=rest | — | state |
| breadcrumb-item | separator | nest | _breadcrumb-separator | nest-fixed | type=chevron | — | — |
| breadcrumb-item | separatorSlash | nest | _breadcrumb-separator | nest-fixed | type=slash | — | — |
| breadcrumbs | item1 | nest | breadcrumb-item | nest-fixed | kind=ancestor, separator=chevron, size=medium | separator, size | — |
| breadcrumbs | item2 | nest | breadcrumb-item | nest-fixed | kind=ancestor, separator=chevron, size=medium | separator, size | — |
| breadcrumbs | item3 | nest | breadcrumb-item | nest-fixed | kind=current, separator=chevron, size=medium | size | — |
| breadcrumbs | parentLink | nest | link | nest-exposed | style=inline, weight=default, size=medium, surface=default, tone=interactive, state=rest | size | state |
| button | focusRing | absolute | focus-ring | nest-fixed | surface=default | surface | — |
| button | spinner | overlay | spinner | swap | — | — | — |
| button-destructive | focusRing | absolute | focus-ring | nest-fixed | surface=default | surface | — |
| button-destructive | spinner | overlay | spinner | swap | — | — | — |
| button-group | cancel | nest | button | nest-fixed | appearance=outline, size=medium, surface=default, inset=default, state=rest, leading icon=false, trailing icon=false | — | — |
| button-group | cancelFill | nest | button | nest-fixed | appearance=outline, size=medium, surface=default, inset=default, state=rest, leading icon=false, trailing icon=false | — | — |
| button-group | cancelStacked | nest | button | nest-fixed | appearance=outline, size=medium, surface=default, inset=default, state=rest, leading icon=false, trailing icon=false | — | — |
| button-group | save | nest | button | nest-fixed | appearance=filled, size=medium, surface=default, inset=default, state=rest, leading icon=false, trailing icon=false | — | — |
| button-group | saveFill | nest | button | nest-fixed | appearance=filled, size=medium, surface=default, inset=default, state=rest, leading icon=false, trailing icon=false | — | — |
| button-group | saveStacked | nest | button | nest-fixed | appearance=filled, size=medium, surface=default, inset=default, state=rest, leading icon=false, trailing icon=false | — | — |
| button-neutral | focusRing | absolute | focus-ring | nest-fixed | surface=default | surface | — |
| button-neutral | spinner | overlay | spinner | swap | — | — | — |
| card-number-field | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=regular, state=rest | size | emphasis, weight |
| card-number-field | message | nest | field-message | nest-fixed | status=default | status | — |
| card-row | firstCard | nest | image | nest-fixed | ratio=4:3, status=empty | — | — |
| card-row | secondCard | nest | image | nest-fixed | ratio=4:3, status=empty | — | — |
| card-row | thirdCard | nest | image | nest-fixed | ratio=4:3, status=empty | — | — |
| card-row | viewAll | nest | link | nest-fixed | style=inline, weight=default, size=medium, surface=default, tone=interactive, state=rest | — | — |
| checkbox-control | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| checkbox-group | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=bold, state=rest | size | emphasis, weight |
| checkbox-group | message | nest | field-message | nest-fixed | status=error | status | — |
| checkbox-group | row1 | nest | checkbox-row | nest-fixed | size=medium, status=default | size, status | — |
| checkbox-group | row2 | nest | checkbox-row | nest-fixed | size=medium, status=default | size, status | — |
| checkbox-group | row3 | nest | checkbox-row | nest-fixed | size=medium, status=default | size, status | — |
| checkbox-row | control | nest | checkbox-control | nest-exposed | selection=unchecked, state=rest, status=default | size, status | selection, state |
| choice-tile | checkboxControl | nest | checkbox-control | nest-fixed | selection=unchecked, size=medium, status=default, state=rest | selection, size, status | — |
| choice-tile | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| choice-tile | radioControl | nest | radio-control | nest-fixed | selection=unchecked, size=medium, status=default, state=rest | selection, size, status | — |
| choice-tile-group | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=bold, state=rest | size | emphasis, weight |
| choice-tile-group | message | nest | field-message | nest-fixed | status=error | status | — |
| choice-tile-group | stackedTile1 | nest | choice-tile | nest-fixed | selection=unchecked, indicator=radio, size=medium, status=default, state=rest | size, status | — |
| choice-tile-group | stackedTile2 | nest | choice-tile | nest-fixed | selection=unchecked, indicator=radio, size=medium, status=default, state=rest | size, status | — |
| choice-tile-group | stackedTile3 | nest | choice-tile | nest-fixed | selection=unchecked, indicator=radio, size=medium, status=default, state=rest | size, status | — |
| choice-tile-group | tile1 | nest | choice-tile | nest-fixed | selection=unchecked, indicator=radio, size=medium, status=default, state=rest | size, status | — |
| choice-tile-group | tile2 | nest | choice-tile | nest-fixed | selection=unchecked, indicator=radio, size=medium, status=default, state=rest | size, status | — |
| choice-tile-group | tile3 | nest | choice-tile | nest-fixed | selection=unchecked, indicator=radio, size=medium, status=default, state=rest | size, status | — |
| choice-tile-group | tile4 | nest | choice-tile | nest-fixed | selection=unchecked, indicator=radio, size=medium, status=default, state=rest | size, status | — |
| code-input | cell1 | nest | code-input-cell | nest-fixed | size=medium, status=default, state=rest | size, status | — |
| code-input | cell2 | nest | code-input-cell | nest-fixed | size=medium, status=default, state=rest | size, status | — |
| code-input | cell3 | nest | code-input-cell | nest-fixed | size=medium, status=default, state=rest | size, status | — |
| code-input | cell4 | nest | code-input-cell | nest-fixed | size=medium, status=default, state=rest | size, status | — |
| code-input | cell5 | nest | code-input-cell | nest-fixed | size=medium, status=default, state=rest | size, status | — |
| code-input | cell6 | nest | code-input-cell | nest-fixed | size=medium, status=default, state=rest | size, status | — |
| code-input | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=regular, state=rest | — | emphasis, weight |
| code-input | message | nest | field-message | nest-fixed | status=default | status | — |
| counter | decrement | nest | flush-icon-button | nest-exposed | shape=flush, size=medium, surface=default, tone=neutral, state=rest | size, surface | state |
| counter | focusRing | absolute | focus-ring | nest-fixed | surface=default | surface | — |
| counter | increment | nest | flush-icon-button | nest-exposed | shape=flush, size=medium, surface=default, tone=neutral, state=rest | size, surface | state |
| counter | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=regular, state=rest | size | emphasis, weight |
| counter | message | nest | field-message | nest-fixed | status=default | — | — |
| dialog | actionsFill | nest | button-group | nest-fixed | layout=fill | — | — |
| dialog | actionsInline | nest | button-group | nest-fixed | layout=inline | — | — |
| dialog | actionsStacked | nest | button-group | nest-fixed | layout=stacked | — | — |
| dialog | close | nest | flush-icon-button | nest-fixed | shape=flush, size=medium, surface=default, tone=neutral, state=rest | — | — |
| dialog | footerDivider | nest | divider | nest-fixed | orientation=horizontal, inset=none, labeled=false, emphasis=subtle | — | — |
| dialog | headerDivider | nest | divider | nest-fixed | orientation=horizontal, inset=none, labeled=false, emphasis=subtle | — | — |
| flush-icon-button | focusRing | absolute | focus-ring | nest-fixed | surface=default | surface | — |
| icon-button | focusRing | absolute | focus-ring | nest-fixed | surface=default | surface | — |
| icon-button | spinner | overlay | spinner | swap | — | — | — |
| icon-button-destructive | focusRing | absolute | focus-ring | nest-fixed | surface=default | surface | — |
| icon-button-destructive | spinner | overlay | spinner | swap | — | — | — |
| icon-button-neutral | focusRing | absolute | focus-ring | nest-fixed | surface=default | surface | — |
| icon-button-neutral | spinner | overlay | spinner | swap | — | — | — |
| image | loadingLayer | nest | skeleton | nest-fixed | shape=rect, size=medium | — | — |
| link | focusRing | absolute | focus-ring | nest-fixed | surface=default | surface | — |
| list | item1 | nest | list-item | nest-fixed | type=unordered, size=medium | type, size | — |
| list | item2 | nest | list-item | nest-fixed | type=unordered, size=medium | type, size | — |
| list | item3 | nest | list-item | nest-fixed | type=unordered, size=medium | type, size | — |
| list-item | title | nest | title | nest-exposed | ramp=body, size=medium, weight=regular, surface=default | size | weight |
| menu | item1 | nest | menu-item | nest-fixed | type=action, intent=default, state=rest | — | — |
| menu | item2 | nest | menu-item | nest-fixed | type=action, intent=default, state=rest | — | — |
| menu | item3 | nest | menu-item | nest-fixed | type=action, intent=default, state=rest | — | — |
| menu-group | item1 | nest | menu-item | nest-fixed | type=action, intent=default, state=rest | — | — |
| menu-group | item2 | nest | menu-item | nest-fixed | type=action, intent=default, state=rest | — | — |
| menu-group | item3 | nest | menu-item | nest-fixed | type=action, intent=default, state=rest | — | — |
| menu-item | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| nav-item | count | nest | badge | nest-fixed | type=count, style=contained, size=medium, emphasis=bold, tone=neutral | — | — |
| nav-item | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| number-input | decrement | nest | flush-icon-button | nest-exposed | shape=flush, size=medium, surface=default, tone=neutral, state=rest | size | state |
| number-input | increment | nest | flush-icon-button | nest-exposed | shape=flush, size=medium, surface=default, tone=neutral, state=rest | size | state |
| number-input | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=regular, state=rest | size | emphasis, weight |
| number-input | message | nest | field-message | nest-fixed | status=default | status | — |
| page-nav | item1 | nest | nav-item | nest-fixed | orientation=horizontal, selection=selected, expansion=none, state=rest | — | — |
| page-nav | item2 | nest | nav-item | nest-fixed | orientation=horizontal, selection=unselected, expansion=none, state=rest | — | — |
| page-nav | item3 | nest | nav-item | nest-fixed | orientation=horizontal, selection=unselected, expansion=none, state=rest | — | — |
| pagination | item1 | nest | pagination-item | nest-fixed | type=page, selection=unselected, style=border, labeled=false, size=medium, state=rest | size | — |
| pagination | item2 | nest | pagination-item | nest-fixed | type=ellipsis, selection=unselected, style=border, labeled=false, size=medium, state=rest | size | — |
| pagination | item3 | nest | pagination-item | nest-fixed | type=page, selection=unselected, style=border, labeled=false, size=medium, state=rest | size | — |
| pagination | item4 | nest | pagination-item | nest-fixed | type=page, selection=selected, style=border, labeled=false, size=medium, state=rest | style, size | — |
| pagination | item5 | nest | pagination-item | nest-fixed | type=page, selection=unselected, style=border, labeled=false, size=medium, state=rest | size | — |
| pagination | item6 | nest | pagination-item | nest-fixed | type=ellipsis, selection=unselected, style=border, labeled=false, size=medium, state=rest | size | — |
| pagination | item7 | nest | pagination-item | nest-fixed | type=page, selection=unselected, style=border, labeled=false, size=medium, state=rest | size | — |
| pagination | next | nest | pagination-item | nest-exposed | type=next, selection=unselected, style=border, labeled=false, size=medium, state=rest | size | state |
| pagination | nextButton | nest | pagination-item | nest-exposed | type=next, selection=unselected, style=border, labeled=true, size=medium, state=rest | size | state |
| pagination | previous | nest | pagination-item | nest-exposed | type=previous, selection=unselected, style=border, labeled=false, size=medium, state=rest | size | state |
| pagination | previousButton | nest | pagination-item | nest-exposed | type=previous, selection=unselected, style=border, labeled=true, size=medium, state=rest | size | state |
| pagination-item | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| password-field | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=regular, state=rest | size | emphasis, weight |
| password-field | message | nest | field-message | nest-fixed | status=default | status | — |
| password-field | toggle | nest | button | nest-exposed | appearance=text, size=small, surface=default, inset=flush, state=rest, leading icon=false, trailing icon=false | — | label |
| popover | close | nest | flush-icon-button | nest-fixed | shape=flush, size=small, surface=default, tone=neutral, state=rest | — | — |
| popover | footer | nest | button-group | nest-fixed | layout=inline | — | — |
| progress | messageComplete | nest | field-message | nest-fixed | status=success | — | — |
| progress | messageError | nest | field-message | nest-fixed | status=error | — | — |
| radio-control | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| radio-group | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=bold, state=rest | size | emphasis, weight |
| radio-group | message | nest | field-message | nest-fixed | status=error | status | — |
| radio-group | row1 | nest | radio-row | nest-fixed | size=medium, status=default | size, status | — |
| radio-group | row2 | nest | radio-row | nest-fixed | size=medium, status=default | size, status | — |
| radio-group | row3 | nest | radio-row | nest-fixed | size=medium, status=default | size, status | — |
| radio-row | control | nest | radio-control | nest-exposed | selection=unchecked, state=rest, status=default | size, status | selection, state |
| search-field | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=regular, state=rest | size | emphasis, weight |
| search-field | message | nest | field-message | nest-fixed | status=default | status | — |
| segmented-control | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=bold, state=rest | size | emphasis, weight |
| segmented-control | segment1 | nest | segmented-control-segment | nest-fixed | selection=selected, size=medium, state=rest | size | — |
| segmented-control | segment2 | nest | segmented-control-segment | nest-fixed | selection=unselected, size=medium, state=rest | size | — |
| segmented-control | segment3 | nest | segmented-control-segment | nest-fixed | selection=unselected, size=medium, state=rest | size | — |
| segmented-control-segment | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| select | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=regular, state=rest | size | emphasis, weight |
| select | message | nest | field-message | nest-fixed | status=default | status | — |
| sign-in-button | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| sign-in-button | mark | nest | provider-logo | nest-fixed | name=provider/apple | — | — |
| slider | inputMax | nest | text-field | nest-fixed | size=medium, status=default, state=filled | size | — |
| slider | inputMin | nest | text-field | nest-fixed | size=medium, status=default, state=filled | size | — |
| slider | inputSingle | nest | text-field | nest-fixed | size=medium, status=default, state=filled | size | — |
| slider | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=regular, state=rest | size | emphasis, weight |
| slider | message | nest | field-message | nest-fixed | status=default | — | — |
| slider | thumb | nest | _slider-thumb | nest-fixed | size=medium, state=rest | size | — |
| slider | thumbMin | nest | _slider-thumb | nest-fixed | size=medium, state=rest | size | — |
| step-item | link | nest | link | nest-exposed | style=inline, weight=default, size=medium, surface=default, tone=interactive, state=rest | size | state |
| steps | step1 | nest | step-item | nest-fixed | status=complete, orientation=horizontal, size=medium | orientation, size | — |
| steps | step2 | nest | step-item | nest-fixed | status=current, orientation=horizontal, size=medium | orientation, size | — |
| steps | step3 | nest | step-item | nest-fixed | status=upcoming, orientation=horizontal, size=medium | orientation, size | — |
| switch-control | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| switch-row | control | nest | switch-control | nest-exposed | selection=off, state=rest, status=default | size, status | selection, state |
| tab-item | count | nest | badge | nest-fixed | type=count, style=contained, size=medium, emphasis=bold, tone=neutral | — | — |
| tab-item | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| tabs | tab1 | nest | tab-item | nest-fixed | selection=selected, size=medium, state=rest | size | — |
| tabs | tab2 | nest | tab-item | nest-fixed | selection=unselected, size=medium, state=rest | size | — |
| tabs | tab3 | nest | tab-item | nest-fixed | selection=unselected, size=medium, state=rest | size | — |
| tag | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| tag-group | tag1 | nest | tag | nest-fixed | type=select, selection=unselected, size=medium, state=rest | size | — |
| tag-group | tag2 | nest | tag | nest-fixed | type=select, selection=unselected, size=medium, state=rest | size | — |
| tag-group | tag3 | nest | tag | nest-fixed | type=select, selection=unselected, size=medium, state=rest | size | — |
| text-field | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=regular, state=rest | size | emphasis, weight |
| text-field | message | nest | field-message | nest-fixed | status=default | status | — |
| textarea | label | nest | field-label | nest-exposed | size=medium, emphasis=primary, weight=regular, state=rest | size | emphasis, weight |
| textarea | message | nest | field-message | nest-fixed | status=default | status | — |
| toast | action | nest | button | nest-fixed | appearance=text, size=small, surface=inverse, inset=default, state=rest, leading icon=false, trailing icon=false | — | — |
| toast | close | nest | flush-icon-button | nest-fixed | shape=flush, size=small, surface=inverse, tone=neutral, state=rest | — | — |
| toast | title | nest | title | nest-fixed | ramp=body, size=small, weight=regular, surface=inverse | — | — |
| toggle-button | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| toggle-icon-button | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| wallet-button | focusRing | absolute | focus-ring | nest-fixed | surface=default | — | — |
| wallet-button | mark | nest | provider-logo | nest-fixed | name=logo/apple-pay | — | — |

## Inherits

| Component | Inherits from |
|---|---|
| checkbox-row | text-field |
| flush-icon-button | icon-button-neutral |
| icon-button | button |
| icon-button-destructive | button-destructive |
| icon-button-neutral | button-neutral |
| radio-row | checkbox-row |
| switch-row | checkbox-row |
| textarea | text-field |
| toggle-button | button-neutral |
| toggle-icon-button | icon-button-neutral |
