# Props vocabulary

Every prop name the components declare, with the components that declare it, its types and its value sets. Read it before a definition names a prop, so a new prop reuses a name and a value list that already exist.

The findings list where one name takes several value sets, and where two names read as the same concept. A difference can be deliberate; this page reports it and leaves the call to the owner. The synonym pairs are a short authored list in `emit-analysis-reports.ts`, not derived.

Generated from the component definitions and the emission by `packages/engine/emit-analysis-reports.ts`; `regen.ts --check` fails when this page is stale. The same data for agents: [props-vocabulary.json](props-vocabulary.json). All reports: [index](index.md).

## Findings (31)

### synonyms

- **title and heading** — title is declared by accordion, banner, card-row, dialog, popover, title; heading by menu-group
- **description and helpText** — description is declared by dialog, menu-item; helpText by card-number-field, checkbox-group, checkbox-row, choice-tile, choice-tile-group, code-input, counter, number-input, password-field, radio-group, radio-row, search-field, select, slider, switch-row, text-field, textarea
- **intent and tone** — intent is declared by menu-item, toast; tone by badge, banner, flush-icon-button, icon, link
- **intent and kind** — intent is declared by menu-item, toast; kind by breadcrumb-item, tooltip
- **kind and tone** — kind is declared by breadcrumb-item, tooltip; tone by badge, banner, flush-icon-button, icon, link
- **open and expanded** — open is declared by dialog, menu, popover, tooltip; expanded by nav-item
- **defaultOpen and defaultExpanded** — defaultOpen is declared by menu, popover, tooltip; defaultExpanded by accordion, nav-item
- **onOpenChange and onExpandedChange** — onOpenChange is declared by dialog, menu, popover, tooltip; onExpandedChange by nav-item
- **loading and isPending** — loading is declared by image; isPending by button, button-destructive, button-neutral, card-number-field, code-input, icon-button, icon-button-destructive, icon-button-neutral, number-input, password-field, search-field, select, sign-in-button, switch-row, text-field, textarea
- **disabled and isInactive** — disabled is declared by _slider-thumb, button, button-destructive, button-neutral, card-number-field, checkbox-control, checkbox-group, checkbox-row, choice-tile, choice-tile-group, code-input, code-input-cell, counter, flush-icon-button, icon-button, icon-button-destructive, icon-button-neutral, menu-item, number-input, password-field, radio-control, radio-group, radio-row, search-field, segmented-control, segmented-control-segment, select, sign-in-button, slider, switch-control, switch-row, tab-item, tag, text-field, textarea, toggle-button, toggle-icon-button, tooltip; isInactive by button, button-destructive, button-neutral, flush-icon-button, icon-button, icon-button-destructive, icon-button-neutral, pagination-item, toggle-button, toggle-icon-button
- **icon and leadingIcon** — icon is declared by banner, choice-tile, field-message, flush-icon-button, icon-button, icon-button-destructive, icon-button-neutral, list-item, toggle-icon-button; leadingIcon by card-number-field, menu-item, nav-item, number-input, password-field, search-field, segmented-control-segment, select, tab-item, tag, text-field
- **hideLabel and labeled** — hideLabel is declared by code-input, counter, search-field, select, slider; labeled by pagination-item

### value sets

- **prop announce** — announce takes 2 value sets — [auto, none] in banner; [end, milestones, none] in progress
- **prop appearance** — appearance takes 4 value sets — [filled, ghost, outline] in icon-button, icon-button-destructive, icon-button-neutral; [filled, outline, text] in button, button-destructive, button-neutral; [ghost, outline] in counter, toggle-icon-button; [outline, text] in toggle-button
- **prop columns** — columns takes 2 value sets — [1, 2, 3, 4] in choice-tile-group; [2, 3, 4] in card-row
- **prop emphasis** — emphasis takes 3 value sets — [bold, subtle] in divider; [bold, subtle, surface] in badge; [primary, secondary] in field-label
- **prop inputMode** — inputMode takes 2 value sets — [decimal, email, numeric, search, tel, text, url] in text-field; [numeric, text] in code-input
- **prop inset** — inset takes 2 value sets — [default, flush] in button, button-destructive, button-neutral; [inset, middle-inset, none] in divider
- **prop intent** — intent takes 2 value sets — [default, destructive] in menu-item; [neutral, success] in toast
- **prop kind** — kind takes 2 value sets — [ancestor, current, overflow] in breadcrumb-item; [description, label] in tooltip
- **prop name** — name takes 2 value sets — [arrow-down, arrow-down-left, arrow-down-right, arrow-left, arrow-right, arrow-up, arrow-up-left, arrow-up-right, bag, calendar, cart, check, chevron-double-left, chevron-double-right, chevron-down, chevron-left, chevron-right, chevron-up, clear, close, copy, delete, download, drag-handle, edit, external-link, favorite, filter, help, hide, home, image, link, location, mail, menu, minus, more-horizontal, more-vertical, notification, organization, pause, person, placeholder, play, plus, rating, resize-grip, search, settings, share, show, slash, sort, status-danger, status-danger-solid, status-info, status-info-solid, status-success, status-success-solid, status-warning, status-warning-solid, upload] in icon; [button/apple-pay-black, button/apple-pay-white, button/apple-pay-white-outline, button/google-pay-black, button/google-pay-white, button/paypal-black, button/paypal-blue, button/paypal-gold, button/paypal-silver, button/paypal-white, button/shop-pay-purple, logo/affirm, logo/amazon-pay, logo/amex, logo/apple-pay, logo/diners-club, logo/discover, logo/google-pay, logo/klarna, logo/mastercard, logo/paypal, logo/paypal-wordmark, logo/shop-pay, logo/venmo, logo/visa, payment/affirm, payment/amazon-pay, payment/amex, payment/apple-pay, payment/diners-club, payment/discover, payment/generic, payment/google-pay, payment/klarna, payment/maestro, payment/mastercard, payment/paypal, payment/shop-pay, payment/venmo, payment/visa, provider/apple, provider/facebook, provider/facebook-blue, provider/google, social/apple, social/apple-mono, social/discord, social/discord-mono, social/discord-white, social/dribbble, social/dribbble-mono, social/facebook, social/facebook-mono, social/figma, social/figma-mono, social/github, social/github-mono, social/github-white, social/google, social/google-mono, social/instagram, social/instagram-mono, social/linkedin, social/linkedin-mono, social/medium, social/medium-mono, social/messenger, social/messenger-mono, social/pinterest, social/pinterest-mono, social/pinterest-white, social/reddit, social/reddit-mono, social/snapchat, social/snapchat-mono, social/spotify, social/spotify-mono, social/tiktok, social/tiktok-mono, social/tumblr, social/tumblr-mono, social/twitch, social/twitch-mono, social/twitch-white, social/whatsapp, social/whatsapp-mono, social/x, social/x-mono, social/youtube, social/youtube-mono] in provider-logo
- **prop placement** — placement takes 2 value sets — [bottom, end, start, top] in menu, popover, tooltip; [bottom, center, end, full] in dialog
- **prop provider** — provider takes 2 value sets — [apple, facebook, google] in sign-in-button; [apple-pay, google-pay, paypal, shop-pay] in wallet-button
- **prop shape** — shape takes 4 value sets — [circular, square] in avatar, icon-button, icon-button-destructive, icon-button-neutral; [circle, rect, text] in skeleton; [circular, linear] in progress; [flush, round] in flush-icon-button
- **prop size** — size takes 6 value sets — [large, medium, small] in _accordion-indicator, _slider-thumb, accordion, button, button-destructive, button-neutral, card-number-field, checkbox-control, checkbox-group, checkbox-row, choice-tile, choice-tile-group, counter, dialog, field-label, flush-icon-button, icon-button, icon-button-destructive, icon-button-neutral, number-input, pagination, pagination-item, password-field, provider-logo, radio-control, radio-group, radio-row, search-field, segmented-control, segmented-control-segment, select, sign-in-button, slider, tab-item, tabs, tag, tag-group, text-field, textarea, toggle-button, toggle-icon-button, wallet-button; [medium, small] in badge, breadcrumb-item, breadcrumbs, progress, skeleton, step-item, steps, switch-control, switch-row; [large, medium, small, x-small] in link, list, list-item, title; [2x-small, large, medium, small, x-small] in icon, spinner; [large, medium, small, x-large] in code-input, code-input-cell; [large, medium, small, x-large, x-small] in avatar
- **prop status** — status takes 3 value sets — [active, complete, error] in progress; [complete, current, error, upcoming] in step-item; [default, error, success, warning] in field-message
- **prop style** — style takes 5 value sets — [border, underline] in pagination, pagination-item; [any, black, blue, gold, purple, silver, white, white-outline] in wallet-button; [black, blue, dark, light, neutral, outline, white] in sign-in-button; [contained, inline] in badge; [inline, standalone] in link
- **prop tone** — tone takes 4 value sets — [danger, info, neutral, success, warning] in badge, banner; [brand, danger, info, inherit, primary, secondary, success, tertiary, warning] in icon; [interactive, neutral] in link; [neutral, primary] in flush-icon-button
- **prop type** — type takes 11 value sets — [button, reset, submit] in button, button-destructive, button-neutral, flush-icon-button, icon-button, icon-button-destructive, icon-button-neutral; [icon, ordered, unordered] in list, list-item; [action, checkbox, radio, submenu] in menu-item; [chevron, slash] in _breadcrumb-separator; [compact, numbered, simple] in pagination; [count, dot, status] in badge; [determinate, indeterminate] in progress; [dismissible, select] in tag; [ellipsis, next, page, previous] in pagination-item; [email, password, search, tel, text, url] in text-field; [range, single] in slider
- **prop validation** — validation takes 2 value sets — [default, error] in checkbox-control, checkbox-group, checkbox-row, choice-tile, choice-tile-group, code-input, code-input-cell, radio-control, radio-group, radio-row, slider, switch-control, switch-row; [default, error, success, warning] in card-number-field, number-input, password-field, search-field, select, text-field, textarea
- **prop weight** — weight takes 2 value sets — [bold, regular] in field-label, title; [default, emphasis] in link

## Props by name

| Prop | Components | Types | Value sets |
|---|---|---|---|
| `action` | toast | { label: string; onAction: function } | — |
| `actions` | banner, dialog | node, never with link; slot | — |
| `activation` | tabs | enum: 'automatic' \| 'manual' | [automatic, manual] in tabs |
| `align` | menu, popover, tooltip | enum: 'start' \| 'center' \| 'end' | [center, end, start] in menu, popover, tooltip |
| `alignment` | tabs | enum: 'start' \| 'center' | [center, start] in tabs |
| `alt` | image | string | — |
| `animation` | skeleton | enum: 'pulse' \| 'shimmer' \| 'none' | [none, pulse, shimmer] in skeleton |
| `announce` | banner, progress | enum: 'auto' \| 'none'; enum: 'milestones' \| 'end' \| 'none' | [auto, none] in banner; [end, milestones, none] in progress |
| `appearance` | 9 components | enum: 'filled' \| 'outline' \| 'ghost'; enum: 'filled' \| 'outline' \| 'text'; enum: 'outline' \| 'ghost'; enum: 'outline' \| 'text' | [filled, ghost, outline] in icon-button, icon-button-destructive, icon-button-neutral; [filled, outline, text] in button, button-destructive, button-neutral; [ghost, outline] in counter, toggle-icon-button; [outline, text] in toggle-button |
| `aria-label` | 14 components | string | — |
| `aria-labelledby` | flush-icon-button, icon-button, icon-button-destructive, icon-button-neutral, toggle-icon-button | string | — |
| `arrow` | popover, tooltip | boolean | — |
| `asChild` | link, nav-item | boolean | — |
| `autoComplete` | code-input, password-field, search-field, select, text-field | enum: 'current-password' \| 'new-password'; string; string (WHATWG token) | [current-password, new-password] in password-field |
| `behavior` | segmented-control | enum: 'view' \| 'form' | [form, view] in segmented-control |
| `boundaryCount` | pagination | number | — |
| `brand` | card-number-field | enum: 'generic' \| 'amex' \| 'diners-club' \| 'discover' \| 'maestro' \| 'mastercard' \| 'visa' | [amex, diners-club, discover, generic, maestro, mastercard, visa] in card-number-field |
| `brandName` | card-number-field | string | — |
| `checked` | checkbox-control, checkbox-row, menu-item, radio-control, switch-control, switch-row | boolean | — |
| `children` | accordion, banner, dialog, list-item, nav-item, popover, tooltip | node; slot | — |
| `clearable` | text-field | boolean | — |
| `closeDelay` | tooltip | number | — |
| `closeOnSelect` | menu-item | boolean | — |
| `collapse` | breadcrumbs | enum: 'expand' | [expand] in breadcrumbs |
| `columns` | card-row, choice-tile-group | enum: '1' \| '2' \| '3' \| '4'; enum: '2' \| '3' \| '4' | [1, 2, 3, 4] in choice-tile-group; [2, 3, 4] in card-row |
| `connector` | step-item | boolean | — |
| `count` | nav-item, pagination, tab-item | number | — |
| `current` | nav-item, pagination-item | boolean | — |
| `decorative` | avatar, divider | boolean | — |
| `decrementLabel` | counter, number-input | string | — |
| `defaultChecked` | checkbox-row | boolean | — |
| `defaultExpanded` | accordion, nav-item | boolean | — |
| `defaultOpen` | menu, popover, tooltip | boolean | — |
| `defaultPage` | pagination | number | — |
| `defaultSelected` | toggle-button, toggle-icon-button | boolean | — |
| `defaultValue` | 15 components | number; number \| [number, number]; string; string \| string[]; string[] | — |
| `delay` | progress, tooltip | number | — |
| `description` | dialog, menu-item | node; string | — |
| `digit` | code-input-cell | string | — |
| `direction` | veil | enum: 'full' \| 'from-top' \| 'from-bottom' \| 'from-left' \| 'from-right' | [from-bottom, from-left, from-right, from-top, full] in veil |
| `disabled` | 38 components | boolean | — |
| `dismissible` | banner, toast | boolean | — |
| `divider` | accordion | boolean | — |
| `duration` | toast | number | — |
| `edge` | banner | enum: 'contained' \| 'full-bleed' | [contained, full-bleed] in banner |
| `emphasis` | badge, divider, field-label | enum: 'bold' \| 'subtle'; enum: 'primary' \| 'secondary'; enum: 'subtle' \| 'bold' \| 'surface' | [bold, subtle] in divider; [bold, subtle, surface] in badge; [primary, secondary] in field-label |
| `errorPrefix` | field-message | string | — |
| `expanded` | nav-item | boolean | — |
| `expansion` | _accordion-indicator | enum: 'collapsed' \| 'expanded' | [collapsed, expanded] in _accordion-indicator |
| `fallbackDelay` | avatar | number | — |
| `fetchPriority` | image | enum: 'high' \| 'low' \| 'auto' | [auto, high, low] in image |
| `fit` | image | enum: 'cover' \| 'contain' | [contain, cover] in image |
| `footer` | dialog, popover | enum: 'inline' \| 'stacked' \| 'fill' \| 'none'; slot | [fill, inline, none, stacked] in dialog |
| `formatOptions` | number-input, slider | Intl.NumberFormatOptions | — |
| `fullWidth` | button, button-destructive, button-neutral, sign-in-button, wallet-button | boolean | — |
| `getHref` | pagination | function | — |
| `getInitials` | avatar | function | — |
| `getStatusText` | pagination | function | — |
| `heading` | menu-group | string | — |
| `headingLevel` | accordion, banner, card-row | enum: 2 \| 3 \| 4 \| 5 \| 6 | [2, 3, 4, 5, 6] in accordion, banner, card-row |
| `height` | image, skeleton | number; string | — |
| `helpText` | 17 components | node; string \| node | — |
| `hideLabel` | code-input, counter, search-field, select, slider | boolean | — |
| `hideTitle` | dialog | boolean | — |
| `href` | 9 components | string | — |
| `htmlFor` | field-label | string | — |
| `icon` | 9 components | node \| boolean; slot | — |
| `iconPosition` | accordion | enum: 'leading' \| 'trailing' | [leading, trailing] in accordion |
| `id` | 10 components | string | — |
| `incrementLabel` | counter, number-input | string | — |
| `indeterminate` | checkbox-control, checkbox-row | boolean | — |
| `indicator` | _accordion-indicator, accordion | enum: 'chevron' \| 'plus-minus' | [chevron, plus-minus] in _accordion-indicator, accordion |
| `initialFocus` | popover | node | — |
| `inputMode` | code-input, text-field | enum: 'numeric' \| 'text'; enum: 'text' \| 'numeric' \| 'decimal' \| 'tel' \| 'email' \| 'url' \| 'search' | [decimal, email, numeric, search, tel, text, url] in text-field; [numeric, text] in code-input |
| `inset` | button, button-destructive, button-neutral, divider | enum: 'default' \| 'flush'; enum: 'none' \| 'inset' \| 'middle-inset' | [default, flush] in button, button-destructive, button-neutral; [inset, middle-inset, none] in divider |
| `intensity` | veil | enum: 'subtle' \| 'medium' \| 'strong' | [medium, strong, subtle] in veil |
| `intent` | menu-item, toast | enum: 'default' \| 'destructive'; enum: 'neutral' \| 'success' | [default, destructive] in menu-item; [neutral, success] in toast |
| `isActive` | code-input-cell | boolean | — |
| `isExternal` | link | boolean | — |
| `isInactive` | 10 components | boolean | — |
| `isPending` | 16 components | boolean | — |
| `items` | 14 components | node; slot | — |
| `itemsAfterCollapse` | breadcrumbs | number | — |
| `itemsBeforeCollapse` | breadcrumbs | number | — |
| `kind` | breadcrumb-item, tooltip | enum: 'ancestor' \| 'current' \| 'overflow'; enum: 'description' \| 'label' | [ancestor, current, overflow] in breadcrumb-item; [description, label] in tooltip |
| `label` | 45 components | node; node (label); string; string \| node | — |
| `labelPosition` | switch-row | enum: 'leading' \| 'trailing' | [leading, trailing] in switch-row |
| `labeled` | pagination-item | boolean | — |
| `largeStep` | number-input, slider | number | — |
| `layout` | button-group | enum: 'inline' \| 'stacked' \| 'fill' | [fill, inline, stacked] in button-group |
| `leadingIcon` | 11 components | slot | — |
| `leadingVisual` | button, button-destructive, button-neutral, toggle-button | slot | — |
| `length` | code-input | number | — |
| `lines` | skeleton | number | — |
| `link` | banner | { label: string; href: string }, never with actions | — |
| `loading` | image | enum: 'eager' \| 'lazy' | [eager, lazy] in image |
| `locale` | number-input | string | — |
| `loop` | menu | boolean | — |
| `max` | badge, counter, number-input, progress, slider | number | — |
| `maxItems` | breadcrumbs | number | — |
| `maxLength` | textarea | number | — |
| `maxRows` | textarea | number | — |
| `message` | field-message, progress, toast | string; string \| node | — |
| `milestones` | slider | Array<number \| { value: number; label: string }> | — |
| `min` | counter, number-input, progress, slider | number | — |
| `minDisplay` | progress | number | — |
| `minRows` | textarea | number | — |
| `minStepsBetweenThumbs` | slider | number | — |
| `name` | 18 components | enum: IconName; enum: ProviderLogoName; string | [63 values] in icon; [90 values] in provider-logo |
| `nextLabel` | pagination-item | string | — |
| `offset` | focus-ring | enum: 'control' \| 'field' | [control, field] in focus-ring |
| `onChange` | 17 components | (checked: boolean, event) => void; (value: string \| string[], event) => void; (value: string, event) => void; (value: string[], event) => void; function | — |
| `onChangeEnd` | slider | function | — |
| `onClear` | search-field | function | — |
| `onClick` | 9 components | (event: MouseEvent) => void; function | — |
| `onComplete` | code-input | function | — |
| `onDismiss` | banner, toast | function | — |
| `onError` | image | function | — |
| `onExpandedChange` | nav-item | function | — |
| `onLoad` | image | function | — |
| `onOpenChange` | dialog, menu, popover, tooltip | function | — |
| `onPageChange` | pagination | function | — |
| `onRemove` | tag, tag-group | (value: string, event) => void; function | — |
| `onSelect` | menu-item | function | — |
| `onSelectedChange` | toggle-button, toggle-icon-button | function | — |
| `onValueChange` | menu-group | function | — |
| `open` | dialog, menu, popover, tooltip | boolean | — |
| `options` | select | array | — |
| `orientation` | divider, nav-item, step-item, steps | enum: 'horizontal' \| 'vertical' | [horizontal, vertical] in divider, nav-item, step-item, steps |
| `overlap` | badge | enum: 'rectangular' \| 'circular' | [circular, rectangular] in badge |
| `page` | pagination, pagination-item | number | — |
| `placeholder` | card-number-field, number-input, password-field, search-field, select, text-field, textarea | string | — |
| `placement` | dialog, menu, popover, tooltip | enum: 'center' \| 'bottom' \| 'full' \| 'end'; enum: 'top' \| 'bottom' \| 'start' \| 'end' | [bottom, end, start, top] in menu, popover, tooltip; [bottom, center, end, full] in dialog |
| `position` | image | string | — |
| `prefix` | number-input, text-field | string | — |
| `presence` | avatar | enum: 'online' \| 'away' \| 'busy' \| 'offline' | [away, busy, offline, online] in avatar |
| `previousLabel` | pagination-item | string | — |
| `provider` | sign-in-button, wallet-button | enum: 'apple' \| 'google' \| 'facebook'; enum: 'apple-pay' \| 'google-pay' \| 'paypal' \| 'shop-pay' | [apple, facebook, google] in sign-in-button; [apple-pay, google-pay, paypal, shop-pay] in wallet-button |
| `ramp` | title | enum: 'body' \| 'label' | [body, label] in title |
| `ratio` | image | enum: '2:3' \| '3:4' \| '4:5' \| '1:1' \| '4:3' \| '3:2' \| '16:9' | [16:9, 1:1, 2:3, 3:2, 3:4, 4:3, 4:5] in image |
| `readOnly` | 13 components | boolean | — |
| `renderInput` | card-number-field | function | — |
| `renderItem` | pagination | slot | — |
| `renderLink` | breadcrumbs, page-nav | function | — |
| `required` | 14 components | boolean | — |
| `resize` | textarea | enum: 'none' \| 'vertical' \| 'auto' | [auto, none, vertical] in textarea |
| `responsive` | breadcrumbs, steps | boolean | — |
| `reversed` | list | boolean | — |
| `role` | dialog | enum: 'dialog' \| 'alertdialog' | [alertdialog, dialog] in dialog |
| `rows` | textarea | number | — |
| `selected` | segmented-control-segment, tab-item, tag, toggle-button, toggle-icon-button | boolean | — |
| `selectionMode` | choice-tile-group | enum: 'single' \| 'multiple' | [multiple, single] in choice-tile-group |
| `separator` | breadcrumb-item, breadcrumbs | enum: 'chevron' \| 'slash' | [chevron, slash] in breadcrumb-item, breadcrumbs |
| `shape` | avatar, flush-icon-button, icon-button, icon-button-destructive, icon-button-neutral, progress, skeleton | enum: 'circular' \| 'square'; enum: 'flush' \| 'round'; enum: 'linear' \| 'circular'; enum: 'square' \| 'circular'; enum: 'text' \| 'circle' \| 'rect' | [circular, square] in avatar, icon-button, icon-button-destructive, icon-button-neutral; [circle, rect, text] in skeleton; [circular, linear] in progress; [flush, round] in flush-icon-button |
| `shortcut` | menu-item | string | — |
| `showCardMark` | card-number-field | boolean | — |
| `showCheck` | tag | boolean | — |
| `showClose` | popover | boolean | — |
| `showCount` | textarea | boolean | — |
| `showInputs` | slider | boolean | — |
| `showMessage` | 10 components | boolean | — |
| `showMilestones` | slider | boolean | — |
| `showSteppers` | number-input | boolean | — |
| `showValue` | progress, slider | boolean | — |
| `showZero` | badge | boolean | — |
| `siblingCount` | pagination | number | — |
| `size` | 60 components | enum: '2x-small' \| 'x-small' \| 'small' \| 'medium' \| 'large'; enum: 'small' \| 'medium'; enum: 'small' \| 'medium' \| 'large'; enum: 'small' \| 'medium' \| 'large' \| 'x-large'; enum: 'x-small' \| 'small' \| 'medium' \| 'large'; enum: 'x-small' \| 'small' \| 'medium' \| 'large' \| 'x-large' | [large, medium, small] in 42 components; [medium, small] in 9 components; [large, medium, small, x-small] in link, list, list-item, title; [2x-small, large, medium, small, x-small] in icon, spinner; [large, medium, small, x-large] in code-input, code-input-cell; [large, medium, small, x-large, x-small] in avatar |
| `sizes` | image | string | — |
| `smallColumns` | card-row | enum: '1' \| '2' | [1, 2] in card-row |
| `spellCheck` | textarea | boolean | — |
| `src` | avatar, image | string | — |
| `srcSet` | avatar, image | string | — |
| `start` | list | number | — |
| `status` | field-message, progress, step-item | enum: 'active' \| 'complete' \| 'error'; enum: 'default' \| 'error' \| 'warning' \| 'success'; enum: 'upcoming' \| 'current' \| 'complete' \| 'error' | [active, complete, error] in progress; [complete, current, error, upcoming] in step-item; [default, error, success, warning] in field-message |
| `step` | counter, number-input, slider | number | — |
| `style` | badge, link, pagination, pagination-item, sign-in-button, wallet-button | enum: 'any' \| 'black' \| 'white' \| 'white-outline' \| 'gold' \| 'blue' \| 'silver' \| 'purple'; enum: 'black' \| 'white' \| 'outline' \| 'light' \| 'dark' \| 'neutral' \| 'blue'; enum: 'border' \| 'underline'; enum: 'contained' \| 'inline'; enum: 'standalone' \| 'inline' | [border, underline] in pagination, pagination-item; [any, black, blue, gold, purple, silver, white, white-outline] in wallet-button; [black, blue, dark, light, neutral, outline, white] in sign-in-button; [contained, inline] in badge; [inline, standalone] in link |
| `submitOnEnter` | textarea | boolean | — |
| `successPrefix` | field-message | string | — |
| `suffix` | number-input, text-field | string | — |
| `surface` | 11 components | enum: 'default' \| 'inverse' | [default, inverse] in 11 components |
| `textValue` | menu-item | string | — |
| `thumbLabels` | slider | [string, string] | — |
| `title` | accordion, banner, card-row, dialog, popover, title | node; string; string \| node | — |
| `tone` | badge, banner, flush-icon-button, icon, link | enum: 'info' \| 'success' \| 'warning' \| 'danger' \| 'neutral'; enum: 'inherit' \| a semantic ink token; enum: 'interactive' \| 'neutral'; enum: 'neutral' \| 'info' \| 'success' \| 'warning' \| 'danger'; enum: 'neutral' \| 'primary' | [danger, info, neutral, success, warning] in badge, banner; [9 values] in icon; [interactive, neutral] in link; [neutral, primary] in flush-icon-button |
| `trailingIcon` | link, search-field, text-field | slot | — |
| `trailingVisual` | button, button-destructive, button-neutral | slot | — |
| `type` | 18 components | enum: 'action' \| 'checkbox' \| 'radio' \| 'submenu'; enum: 'button' \| 'submit' \| 'reset'; enum: 'chevron' \| 'slash'; enum: 'determinate' \| 'indeterminate'; enum: 'numbered' \| 'compact' \| 'simple'; enum: 'page' \| 'ellipsis' \| 'previous' \| 'next'; enum: 'select' \| 'dismissible'; enum: 'single' \| 'range'; enum: 'status' \| 'count' \| 'dot'; enum: 'text' \| 'email' \| 'url' \| 'tel' \| 'search' \| 'password'; enum: 'unordered' \| 'ordered' \| 'icon' | [button, reset, submit] in button, button-destructive, button-neutral, flush-icon-button, icon-button, icon-button-destructive, icon-button-neutral; [icon, ordered, unordered] in list, list-item; [action, checkbox, radio, submenu] in menu-item; [chevron, slash] in _breadcrumb-separator; [compact, numbered, simple] in pagination; [count, dot, status] in badge; [determinate, indeterminate] in progress; [dismissible, select] in tag; [ellipsis, next, page, previous] in pagination-item; [email, password, search, tel, text, url] in text-field; [range, single] in slider |
| `validation` | 20 components | enum: 'default' \| 'error'; enum: 'default' \| 'error' \| 'warning' \| 'success' | [default, error] in 13 components; [default, error, success, warning] in card-number-field, number-input, password-field, search-field, select, text-field, textarea |
| `validationMessage` | 12 components | string; string \| node | — |
| `value` | 27 components | enum: 'dark' \| 'light'; number; number \| [number, number]; number \| null; string; string \| string[]; string[] | [dark, light] in veil |
| `valueText` | progress | string \| (value: number) => string | — |
| `viewAll` | card-row | { href: string; label?: string } | — |
| `warningPrefix` | field-message | string | — |
| `weight` | field-label, link, title | enum: 'emphasis' \| 'default'; enum: 'regular' \| 'bold' | [bold, regular] in field-label, title; [default, emphasis] in link |
| `width` | code-input, image, segmented-control, skeleton | enum: 'auto' \| 'full'; number; string | [auto, full] in code-input, segmented-control |
| `wording` | sign-in-button, wallet-button | string | — |

The full list per component, with each default and value list, is in the JSON twin.
