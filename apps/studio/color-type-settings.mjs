/**
 * EVERY COLOR AND TYPE SETTING, typed by hand (#5484). The owner's rule for the redesign of these pages: no setting or
 * lever is lost. Section `5484-settings` of `test-chrome.mjs` presses its way to each one on both hosts and fails by the
 * name typed here when one can't be reached. It also fails on a control these pages draw that no row here names, so a new
 * setting is added here in the PR that adds it.
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). Counted from the pages as they stood on 2026-12-24 (`8a83c785`), before the
 * redesign, and never read from `shell/pages.ts`, the lever manifest or the state modules. A PR that moves a control
 * changes how it is reached (`press`, `sel`), and keeps its row. Taking a row out is the owner's call.
 *
 * A STAGE is a page, what is pressed to draw its conditional settings, and the settings then on screen. The stages of a
 * page run in order in one brand (Prism3), so a later one has what an earlier one turned on.
 *   press   [selector]  a click, unless it is already on · [selector, value]  a select's choice or a field's text
 *   settings [name, selector]   reached: on screen, not disabled (or it says why), and it takes focus
 *   shades  [name, selector]    reached, and pressing it offers values to choose
 */
const at = (hook, more = '') => `[data-p3="${hook}"]${more}`;
/** Rows that set one color each: the button in the row for `role`. */
const color = (page, hook) => (roles) => roles.trim().split(/\s+/).map((role) => [`${page} › ${role}`, `${at(hook)}[data-role="${role}"]`]);
const under = (prefix, names) => names.split(' ').map((n) => prefix + n).join(' ');
const both = (roles) => `${roles} ${under('inverse.', roles)}`;
const each = (names, f) => names.split(' ').flatMap(f);

const fill = color('Surfaces & fills', 'fill-pick');
const button = color('Interactive', 'int-pick');
const STATUS = 'success warning danger info';
const INKS = `primary secondary tertiary brand ${STATUS}`;
/** Text has no third tier: the owner's Q-VB4 C removed the color, so its two rows went too (#6693). */
const TEXT_INKS = `primary secondary brand ${STATUS}`;
const SUBTLE = 'brand-subtle success-subtle warning-subtle danger-subtle info-subtle';
const ON = 'on-brand on-success on-warning on-danger on-info';
/** The 20 colors of one button set: fill, text and border in three states, and the label, on the page and inverse. */
const buttonSet = (set) => button(both(`${each('fill text border', (p) => each('rest hover pressed', (s) => `interactive.${set}.${p}.${s}`)).join(' ')} interactive.${set}.on-fill`));

const P = 'Palettes', S = 'Surfaces & fills', I = 'Interactive', C = 'Contrast', T = 'Type';
const TYPES = 'display title body label caption eyebrow code';
const HEADINGS = { display: '3xl 2xl xl lg md sm', title: '2xl xl lg md sm xs', eyebrow: 'lg md sm' };
const sizes = (hook, word, groups = HEADINGS) => Object.entries(groups).flatMap(([g, vs]) =>
  each(vs, (v) => [[`${T} › ${g} ${v}, ${word}`, `${at(hook)}[data-group="${g}"][data-variant="${v}"]`]]));
const extra = (g, v) => [[`${T} › Add ${g} ${v}`, `${at('type-extra-switch')}[data-group="${g}"][data-variant="${v}"]`]];
const WEIGHTS = 'subtle default emphasis strong max';
const LINE_HEIGHTS = 'tight snug compact cozy normal relaxed loose';
const LETTER_SPACINGS = 'tightest tighter tight snugger snug normal open wide wider';

export const STAGES = [
  { place: 'color-palettes', state: 'as it opens', settings: [
    [`${P} › Primary brand color`, at('primary-color')], [`${P} › Primary brand color, hex`, at('primary-hex')],
    [`${P} › Add a color to primary`, `${at('lever-primary-pins')} ${at('pin-add')}`],
    [`${P} › Add a color to a brand color`, `${at('lever-brand-colors')} ${at('pin-add')}`],
    [`${P} › Add a color to the neutrals`, `${at('lever-neutral-pins')} ${at('pin-add')}`],
    [`${P} › Brand color`, at('brand-color-color')], [`${P} › Brand color, hex`, at('brand-color-hex')], [`${P} › Brand color, name`, at('brand-color-name')], [`${P} › Brand color, remove`, at('brand-color-remove')],
    [`${P} › Add brand color`, at('brand-color-add')],
    [`${P} › Neutral source, Follow primary`, at('neutral-source-follow')], [`${P} › Neutral source, Custom tint`, at('neutral-source-custom')], [`${P} › Neutral source, Pinned`, at('neutral-source-pinned')],
  ] },
  { place: 'color-palettes', state: 'Custom tint, and a second exact color in each palette', press: [[at('neutral-source-custom')], [`${at('lever-primary-pins')} ${at('pin-add')}`], [`${at('lever-brand-colors')} ${at('pin-add')}`], [`${at('lever-neutral-pins')} ${at('pin-add')}`]], settings: [
    [`${P} › Neutral hue`, at('neutral-hue-slider')], [`${P} › Neutral tint strength`, at('neutral-chroma-slider')],
    ...[['primary', 'lever-primary-pins'], ['a brand color', 'lever-brand-colors'], ['the neutrals', 'lever-neutral-pins']].flatMap(([n, l]) => [
      [`${P} › Added color in ${n}`, `${at(l)} ${at('pin-color')}`], [`${P} › Added color in ${n}, hex`, `${at(l)} ${at('pin-hex')}`], [`${P} › Added color in ${n}, remove`, `${at(l)} ${at('pin-remove')}`]]),
  ] },
  { place: 'color-palettes', state: 'Pinned', press: [[at('neutral-source-pinned')]], settings: [
    [`${P} › Pinned neutral`, at('neutral-anchor-color')], [`${P} › Pinned neutral, hex`, at('neutral-anchor-hex')] ] },
  // #5484: a status color's choices open under its tile, one color at a time.
  ...STATUS.split(' ').flatMap((r) => [
    { place: 'color-palettes', state: `the ${r} color`, press: [[at(`status-tile-${r}`)]], settings: ['auto', 'custom', 'use:primary', 'use:accent'].map((v) =>
      [`${P} › ${r} color, ${v}`, `${at(`status-${r}-source`)} option[value="${v}"]`]) },
    { place: 'color-palettes', state: `a custom ${r} color`, press: [[at(`status-${r}-source`), 'custom']], settings: [
      [`${P} › ${r}, custom color`, at(`status-${r}-color`)], [`${P} › ${r}, custom color, hex`, at(`status-${r}-hex`)]] },
  ]),

  { place: 'color-fills', state: 'as it opens', settings: [
    [`${S} › Inverse fill palette`, '[data-p3^="surface-band-palette-"]'],
    [`${S} › Controls sit on, Every surface`, at('interactive-ground-choice-floor')], [`${S} › Controls sit on, The page only`, at('interactive-ground-choice-page')],
    [`${S} › Scrim strength, Standard`, at('scrim-strength-choice-standard')], [`${S} › Scrim strength, Strong`, at('scrim-strength-choice-strong')],
    [`${S} › Dialog panel, the way to its setting`, at('raised-surface-link')],
    [`${S} › Add glass fill`, at('glass-role-add')], [`${S} › Unpair icons from text`, at('icons-unpair')], [`${S} › Gradients`, at('gradients-switch')],
  ], shades: [
    [`${S} › Primary background`, at('surface-base-pick')], [`${S} › Secondary background`, at('surface-secondary-pick')], [`${S} › Tertiary background`, at('surface-tertiary-pick')],
    [`${S} › Inverse primary`, at('surface-band-step-pick')], [`${S} › Inverse secondary`, at('surface-inverse-secondary-pick')], [`${S} › Inverse tertiary`, at('surface-inverse-tertiary-pick')],
    ...fill(both('foreground.primary foreground.secondary foreground.tertiary')),
    ...fill(`${both(under('foreground.', `brand ${STATUS} ${SUBTLE}`))} ${under('text.', ON)}`),
    ...fill(both(under('text.', TEXT_INKS))),
    ...fill(both(under('border.', `${INKS} focus`))),
    ...fill(both('field.fill field.border.rest field.border.hover field.placeholder')),
  ] },
  { place: 'color-fills', state: 'icons unpaired', press: [[at('icons-unpair')]], settings: [[`${S} › Pair icons with text`, at('icons-pair')]],
    shades: fill(`${both(under('icon.', INKS))} ${under('icon.', ON)}`) },
  { place: 'color-fills', state: 'naming a glass fill', press: [[at('glass-role-add')]], settings: [
    [`${S} › Glass fill, name`, at('glass-name-input')], [`${S} › Glass fill, Add`, at('glass-name-add')], [`${S} › Glass fill, Cancel`, at('glass-name-cancel')]] },
  { place: 'color-fills', state: 'a glass fill added', press: [[at('glass-name-input'), 'header'], [at('glass-name-add')]], settings: [
    [`${S} › Glass fill, color`, at('glass-role-source')], [`${S} › Glass fill, opacity`, at('glass-role-alpha')], [`${S} › Glass fill, remove`, at('glass-role-remove')]] },
  { place: 'color-fills', state: 'gradients on, one more stop', press: [[at('gradients-switch')], [at('gradient-stop-add')]], settings: [
    [`${S} › Gradient, name`, at('gradient-name')], [`${S} › Gradient, remove`, at('gradient-remove')], [`${S} › Gradient, kind`, at('gradient-kind')], [`${S} › Gradient, angle`, at('gradient-angle')],
    [`${S} › Gradient, blend`, at('gradient-interpolation')], [`${S} › Gradient stop, palette`, at('gradient-stop-palette')], [`${S} › Gradient stop, step`, at('gradient-stop-step')],
    [`${S} › Gradient stop, position`, at('gradient-stop-position')], [`${S} › Gradient stop, remove`, at('gradient-stop-remove')], [`${S} › Add stop`, at('gradient-stop-add')], [`${S} › Add gradient`, at('gradient-add')]] },
  { place: 'color-fills', state: 'a radial gradient', press: [[at('gradient-kind'), 'radial']], settings: [
    [`${S} › Gradient, shape`, at('gradient-shape')], [`${S} › Gradient, center X`, at('gradient-center-x')], [`${S} › Gradient, center Y`, at('gradient-center-y')]] },

  { place: 'color-interactive', state: 'as it opens', settings: [
    [`${I} › Hover fill, Wash`, at('outline-method-chips-wash')], [`${I} › Hover fill, Solid`, at('outline-method-chips-solid')], [`${I} › Hover fill, None`, at('outline-method-chips-none')],
    [`${I} › Wash color, Neutral`, at('outline-wash-color-chips-neutral')], [`${I} › Wash color, Tinted`, at('outline-wash-color-chips-tinted')],
    [`${I} › Wash opacity, hover`, at('outline-wash-hover-select')], [`${I} › Wash opacity, pressed`, at('outline-wash-pressed-select')],
    [`${I} › Text button hover, Text & icon only`, at('button-text-hover-chips-text')], [`${I} › Text button hover, Fill`, at('button-text-hover-chips-fill')],
    [`${I} › Outline edge, Bold`, at('interactive-border-chips-bold')], [`${I} › Outline edge, Subtle`, at('interactive-border-chips-subtle')],
    [`${I} › Primary action palette`, '[data-p3^="action-palette-choice-"]'],
    [`${I} › Neutral emphasis, Subtle`, at('neutral-emphasis-chips-subtle')], [`${I} › Neutral emphasis, Strong`, at('neutral-emphasis-chips-strong')],
    [`${I} › Add button set`, at('column-add-open')], [`${I} › Link palette`, at('link-palette-select')],
    ...each('hover pressed visited', (s) => [[`${I} › Link state, ${s}`, at(`link-rung-${s}`)]]),
  ], shades: [
    ...buttonSet('primary'), ...buttonSet('neutral'), ...buttonSet('destructive'),
    ...button(both('text.link.rest icon.link.rest')),
    ...button('disabled.fill disabled.on-fill disabled.text disabled.icon disabled.border'),
  ] },
  { place: 'color-interactive', state: 'adding a button set', press: [[at('column-add-open')]], settings: [
    [`${I} › Button set, its color`, at('column-promote-select')], [`${I} › Button set, Add`, at('column-promote')], [`${I} › Button set, Cancel`, at('column-promote-cancel')]] },
  { place: 'color-interactive', state: 'a button set added', press: [[at('column-promote-select'), 'accent'], [at('column-promote')]], settings: [[`${I} › Remove button set`, at('column-remove')]], shades: buttonSet('accent') },
  // Pressed waits for Hover, so each set's Hover is picked first.
  { place: 'color-interactive', state: 'solid hover', press: [[at('outline-method-chips-solid')]], shades: button(each('primary neutral destructive accent', (s) => `interactive.${s}.hover-fill.hover`).join(' ')) },
  { place: 'color-interactive', state: 'solid hover, Hover picked', press: each('primary neutral destructive accent', (s) => [[`${at('int-pick')}[data-role="interactive.${s}.hover-fill.hover"]`], [`${at('step-picker-step')}[data-step="200"]`]]),
    shades: button(each('primary neutral destructive accent', (s) => `interactive.${s}.hover-fill.pressed`).join(' ')) },

  // #5484: the settings that measure contrast sit in a closed group, "How contrast is checked".
  { place: 'color-contrast', state: 'as it opens', press: [[at('contrast-how-toggle')]], settings: [
    [`${C} › Strict interactive contrast`, at('strict-contrast-switch')], [`${C} › Subtle text and icons`, at('subtle-inks-switch')], [`${C} › Full contrast`, at('disabled-full-switch')],
    ...each('3 3.5 4 4.5', (v) => [[`${C} › Reduced contrast, ${v}:1`, at(`disabled-min-chips-${v}`)]]),
    [`${C} › Disabled colors, the way to them`, at('disabled-colors-link')]], shades: [[`${C} › Measured on`, at('surface-floor-pick')]] },
  { place: 'color-contrast', state: 'subtle text and icons on', press: [[at('subtle-inks-switch')]] },
  { place: 'color-fills', state: 'subtle text and icons on', shades: fill(both(`${under('text.', SUBTLE)} ${under('icon.', SUBTLE)}`)) },

  { place: 'type', state: 'as it opens', settings: [
    [`${T} › Headings font`, '[data-p3="font-pair"][data-pair="headings"] [data-p3="font-pair-input"]'], [`${T} › Body font`, '[data-p3="font-pair"][data-pair="body"] [data-p3="font-pair-input"]'],
    [`${T} › Add font family, its name`, at('face-add-input')], [`${T} › Add font family`, at('face-add')],
    ...each(TYPES, (g) => [[`${T} › ${g} family`, `${at('family-select')}[data-group="${g}"]`]]),
    [`${T} › Arabic, the way to its font`, at('type-arabic-link')], [`${T} › Set every text type to`, at('family-all-select')], [`${T} › Set every text type to, Apply to all`, at('family-all-apply')],
    ...each('compact default expressive', (v) => [[`${T} › Type scale, ${v}`, at(`type-scale-${v}`)]]),
  ], shades: [
    ...each(TYPES, (g) => [[`${T} › ${g} line height`, `${at('type-lh')}[data-group="${g}"]`], [`${T} › ${g} letter spacing`, `${at('type-ls')}[data-group="${g}"]`]]),
    ...sizes('type-size-desktop', 'desktop'), ...sizes('type-size-mobile', 'mobile'),
    ...each('lg md', (v) => [[`${T} › caption ${v} size`, `${at('caption-size')}[data-variant="${v}"]`]]),
  ] },
  { place: 'type', state: 'an unused font family added', press: [[at('face-add-input'), 'Georgia'], [at('face-add')]], settings: [[`${T} › Font family, remove`, at('face-remove')]] },
  { place: 'type', state: 'the settings inside each group', settings: [
    [`${T} › Headings scale between mobile and desktop`, at('type-fluid')], [`${T} › Min viewport`, at('type-min-viewport')], [`${T} › Max viewport`, at('type-max-viewport')], [`${T} › Breakpoints, the way to them`, at('type-fluid-layout')],
    [`${T} › Largest display size`, at('type-ceiling')], ...extra('title', '2xs'), ...extra('caption', 'sm'), ...extra('caption', 'xs'),
    ...each(TYPES, (g) => each(WEIGHTS, (w) => [[`${T} › ${g} ships ${w}`, `${at('lever-type-' + g)} ${at('weight-cell')}[data-role="${w}"]`]])),
    ...each(TYPES, (g) => each('upright both only', (v) => [[`${T} › ${g} italic styles, ${v}`, `${at('lever-type-' + g)} ${at('italic-choice-' + v)}`]])),
    ...[['body', 'default'], ['body', 'strong'], ['label', 'default'], ['label', 'emphasis'], ['caption', 'default'], ['caption', 'strong'], ['eyebrow', 'emphasis'], ['code', 'default']]
      .map(([g, w]) => [`${T} › ${g} font style for ${w}`, `${at('pin-cut-input')}#p3-pin-${g}-${w}`]),
    ...each(TYPES, (g) => [[`${T} › Underlined link styles, ${g}`, `${at('link-cell')}[data-group="${g}"]`]]),
    [`${T} › Custom underline`, at('type-underline-switch')],
  ], shades: [
    ...each(WEIGHTS, (w) => [[`${T} › Weight ${w}`, `${at('weight-pick')}[data-role="${w}"]`]]),
    ...each(LINE_HEIGHTS, (k) => [[`${T} › Line height ${k}`, `${at('lh-pick')}[data-name="${k}"]`]]),
    ...each(LETTER_SPACINGS, (k) => [[`${T} › Letter spacing ${k}`, `${at('ls-pick')}[data-name="${k}"]`]]),
  ] },
  { place: 'type', state: 'custom underline, and links in some sizes', press: [[at('type-underline-switch')], [`${at('link-cell')}[data-group="title"]`], [`${at('link-size-choice-some')}`]], settings: [
    [`${T} › Underline thickness`, at('type-underline-thickness')], [`${T} › Underline offset`, at('type-underline-offset')],
    [`${T} › Link styles, all sizes`, at('link-size-choice-all')], [`${T} › Link styles, some sizes`, at('link-size-choice-some')], [`${T} › Link styles, one size`, at('link-size-cell')]] },
  { place: 'type', state: 'a size set by hand that a scale can’t hold', press: [[`${at('type-size-desktop')}[data-group="title"][data-variant="2xl"]`], [`${at('value-picker-value')}[data-value="36"]`]], settings: [[`${T} › Reset sizes to the scale`, at('type-scale-release')]] },

  // Dark: the settings a mode adds, and every color again, since each mode keeps its own.
  { place: 'type', mode: 'dark', state: 'a family set for Dark', press: [[`${at('family-select')}[data-group="display"]`, 'Georgia']], settings: [
    [`${T} › Font family in Dark, Return to Auto`, at('family-reset')],
    ...each(LINE_HEIGHTS, (k) => [[`${T} › Line height ${k} in Dark`, `${at('lh-swap')}[data-name="${k}"]`]]),
    ...each(LETTER_SPACINGS, (k) => [[`${T} › Letter spacing ${k} in Dark`, `${at('ls-swap')}[data-name="${k}"]`]])] },
];
for (const place of ['color-fills', 'color-interactive', 'color-contrast']) {
  STAGES.push({ place, mode: 'dark', state: 'Dark', settings: [...new Map(STAGES.filter((s) => s.place === place).flatMap((s) => s.shades ?? []).map((x) => [x[0], x])).values()]
    .filter(([, sel]) => !sel.includes('hover-fill')) });
}

/** The section each page's stages run in: three a host, so they run side by side. */
export const PARTS = { color: ['color-palettes', 'color-fills', 'color-contrast'], interactive: ['color-interactive'], type: ['type'] };

/** Controls that set nothing: help, the ways around the page, and a picker's own parts. */
const NOT_SETTINGS = [at('lever-info'), at('local-fonts-ask'),   // #5484: lists this computer's fonts, sets nothing
   '[data-p3^="status-tile-"]', at('box-fold'), '.p3-jump-link', '.p3-next', at('step-picker') + ' *', at('value-picker') + ' *',
  at('changed-filters') + ' *', at('italic-reset'), at('lever-reset'), at('section-fold'), at('neutral-ramp-step'),
  at('mode-line-back'),   // #5484: the filters only hide rows; Reset only takes a choice back; the mode line's button only changes the mode in view
  // #5484: Contrast's group opens and closes, two lines lead to another view or mode, and a fix sets a color its own row sets.
  at('contrast-how-toggle'), at('contrast-near-link'), at('contrast-other-mode'), at('contrast-fix') + ' *'];
const selectorsOf = (s) => [...(s.settings ?? []), ...(s.shades ?? [])].map(([, sel]) => sel.replace(/ option\[.*$/, ''));
export const LISTED = [...new Set(STAGES.flatMap(selectorsOf)), ...NOT_SETTINGS];

/** Run in the page, for one stage: the settings that can't be reached, each with why, and the controls on screen that no
 *  row names. A control the page refuses and says why (its `title` or description) counts as reached. */
export const readStage = ({ settings = [], shades = [], listed }) => {
  const root = document.querySelector('[data-p3="levers-pane"]');
  const why = (sel, open) => {
    const all = [...root.querySelectorAll(sel)];
    if (!all.length) return 'not on the page';
    const seen = all.map((n) => (n.matches('option') ? n.closest('select') : n)).find((n) => n.checkVisibility());
    if (!seen) return 'on the page and hidden';
    if (all.every((n) => n.disabled) || seen.disabled) return !open && (seen.title || seen.getAttribute('aria-describedby') || seen.closest('[aria-describedby]')) ? null : 'turned off, with no reason';
    seen.focus({ preventScroll: true });
    if (document.activeElement !== seen) return 'takes no focus';
    if (!open) return null;
    // Opening one closes the last, so each is pressed once.
    seen.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const n = root.querySelectorAll('[data-p3="step-picker-step"], [data-p3="value-picker-value"]').length;
    return n > 1 ? null : `offers ${n} values`;
  };
  const lost = [...settings.map((x) => [x, false]), ...shades.map((x) => [x, true])].map(([[name, sel], open]) => [name, why(sel, open)]).filter(([, w]) => w).map(([name, w]) => `${name} (${w})`);
  const unlisted = [...root.querySelectorAll('button, input, select, textarea, a[href]')]
    .filter((n) => n.checkVisibility() && !listed.some((sel) => n.matches(sel))).map((n) => `${n.dataset.p3 ?? n.tagName.toLowerCase()}${n.dataset.role ? ` ${n.dataset.role}` : ''} "${(n.getAttribute('aria-label') ?? n.textContent ?? '').trim().slice(0, 60)}"`);
  return { lost, unlisted: [...new Set(unlisted)] };
};
