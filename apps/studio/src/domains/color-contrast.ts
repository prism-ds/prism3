/**
 * Color › Contrast, the levers panel (#4804, the owner's decision of 2026-12-02 on the issue).
 *
 * WHAT IT DRAWS, from the page's sections in `shell/pages.ts`, in the owner's order: the intro, then
 * what is below contrast in the mode in view, each with its fix (#5484, Q-CT5 A), the pairs close to the limit, then "How
 * contrast is checked", closed until it is opened or a search looks in it, which holds
 * **Contrast floor** (the step every checked color is measured on, for the mode the preview shows, with the line,
 * the groups and the not-checked line under it), **Strict interactive contrast** (the switch and its caption) and
 * **Disabled** (the "Full contrast" switch, and the floor chips only while it is off, QA-I8). Last, the way on to Type.
 *
 * MOVED, NOT REDRAWN. Each block came here whole, with its hooks, ids, names and copy unchanged: the floor out of
 * Surfaces & fills' Background fills (`domains/color-fills.ts`, where #3366 Q3366.1 A sat it between Default and
 * Inverse; this reverses that on purpose), Strict interactive contrast out of Interactive settings and Disabled out
 * of Interactive (`domains/color-interactive.ts`). The floor's #3366 sub-heading is now its section's title, so it is
 * not drawn twice. Each write is the one it was: the floor `setSurfaceFloor` for the previewed mode, the strict switch
 * `setStrictInteractiveContrast`, Disabled `setLever`.
 *
 * WHICH MODE THE FLOOR EDITS (owner decision Q22): the mode the preview shows, as on Surfaces & fills. A custom mode
 * shows the floor it was given, disabled, with its own line; a derived mode holds the whole panel read-only under the
 * frame's one line (N-3 A, #1984), as it did on both pages these blocks came from.
 *
 * HOW IT REPAINTS: by store subscription only (plan §5). A control writes and calls `rebuild()` (`pageEdit`); the
 * panel is redrawn whole, keeping focus on the element that had it. It never imports `main.ts`
 * (`test-shell-imports.ts`).
 */
import { contrastChecks, normalizeDisabledStrategy } from '@prism3/engine';
import { brandState, currentMode, getPath, inMode, lastError, rp, searchQuery, setCurrentMode, setPage, setSearchHits, subscribe, theme } from '../state/store';
import {
  SURFACE_TOKENS, clearFloorReset, hasSubtleInks, floorAutoFollows, floorAutoLabel, floorAutoShortLabel, floorGroundSteps, floorGroups, floorResetNotice, rolesIn,
  setSurfaceFloor, stepHex, stepOfPath, stepsOf, surfaceSourceOf, floorModeOf,
} from '../state/fills-input';
import { DISABLED_ROWS, setLandOnDisabledColors, setLever, setStrictInteractiveContrast, setStatusSubtleInks } from '../state/interactive-input';
import { homeLine } from '../ui/home-line';
import { floorNoneText } from '../state/floor-refusal';
import { DISABLED_COLORS_COPY, DOMAINS, FLOOR_HEADING, pageOf, placeOfPage, type PageData, type Section } from '../shell/pages';
import { modeLabel } from '../shell/preview';
import { glyph, h, hook } from '../shell/dom';
import { choice, keepFocus, leverBlock, leverOf, markRefused, pageEdit, promoteLever, stateLine, subLine, switchButton, type LeverBlock } from '../ui/lever-kit';
import { fmtRatio, stepPicker } from '../ui/step-picker';
import { resolvedShade, shadeName } from '../ui/changed';
import { FIX_COPY, autoRatio, fixesIn, groundName, type Fix } from '../state/contrast-fixes';
import { NEAR_FLOOR_MARGIN } from '../state/contrast-pairs';
import { isDerived, resolvedModes, verdictOf } from '../state/verdict';
import type { PageLends } from '../preview/brand';

const PAGE = (DOMAINS.find((d) => d.id === 'color') as { subpages: readonly PageData[] }).subpages.find((p) => p.id === 'contrast')!;
/** The page the Continue button opens: the next tab, Type, by the store's page key. */
const NEXT = { label: 'Type', page: 'type' } as const;

/** The contrast floor's copy (#3366, owner decisions Q3366.1 A and Q3366.6 A: the DRAFT copy as rendered), moved
 *  unchanged from Surfaces & fills (#4804). The heading is the section's title now. */
export const FLOOR_COPY = {
  heading: FLOOR_HEADING,
  label: 'Measured on',
  sub: 'A setting, not a token',
  // #5185 (approved by the owner, 2026-12-09): the line counted the colors as if they were every text and icon color, and
  // the next line named too few of the rest (field borders, button borders, the focus ring), when every border but the
  // disabled one (in the Disabled group above) is measured on a page background.
  line: (n: number): string => `The background the ${n} colors below are checked against. A step further from the page moves them too. Auto is the second page background.`,
  group: (label: string, n: number): string => `${label} (${n})`,
  /** What the floor does not check, by the grounds the engine measures it on (`test-fills-input.ts` §12 holds it to
   *  every brand mode). `subtle`: the mode has subtle inks (`text|icon.<status>-subtle`), which are opt-in. Approved by the
   *  owner, 2026-12-09 (#5185). */
  notChecked: (subtle: boolean): string =>
    `Primary ${subtle ? 'and subtle ' : ''}text and icons, button text and every other border are measured on a page background instead. Text and icons on a fill are measured on that fill.`,
} as const;
/** The contrast floor row's `data-role`: it sets a setting, not a token, so it names the setting. */
const FLOOR_ROW = 'surfaces.floorStep';
/** Owner decision Q38, verbatim (APPROVED). Moved from Interactive (#4804). */
export const STRICT_CAPTION = 'Off: inverse button labels meet 4.5:1 at rest only. On: in hover and pressed too.';
/** The Disabled switch (the owner's QA-I8 answer, APPROVED verbatim, 2026-10-02): its label and its caption
 *  in each state. Moved from Interactive (#4804). */
export const DISABLED_SWITCH = {
  label: 'Full contrast',
  on: 'Disabled controls keep full contrast.',
  off: 'Disabled controls dim to the contrast you pick.',
  /** #4855: the ⓘ speaks to this switch, on the web host only. The plugin draws the manifest's tip ("Full … Reduced …"). */
  tip: 'Full contrast keeps disabled text at 4.5:1. Off, it dims to the contrast you set, at least 3:1.',
} as const;

/** Something drawn that search can hide and a refusal can mark. */
type Item = { el: HTMLElement; said: string; key: string; block?: LeverBlock };

/** Mount the Contrast levers into `host`. Subscriptions are released through `cleanups`. */
/** "How contrast is checked", open or closed, kept while the session lasts. */
let howOpen = false;
export const mountContrastLevers = (host: HTMLElement, cleanups: (() => void)[], lend?: PageLends): void => {
  const root = hook(h('div', 'p3-levers-body'), 'contrast-levers');
  host.replaceChildren(root);
  /** Whether the floor's step picker is open, under its row. */
  let pickerOpen = false;
  /** The fix whose shades are open: it stays while they are, fixed or not. */
  let fixing: { fix: Fix; focus: () => void } | null = null;
  let focusPicker: (() => void) | null = null;
  let lastEdited: string | null = null;
  let items: Item[] = [];
  // A floor reset's notice lasts until the next edit (Q69 A), on any lever.
  const edit = pageEdit((k) => { lastEdited = k; clearFloorReset(); });

  // ── Contrast floor (#3366, Q3366.1–6 A; its own section since #4804) ────────────────────────────────
  // The row is "Measured on", and "A setting, not a token" sits where a tier's token does. Under it, always shown: the
  // line naming how many colors it checks, the groups those colors fall in with a sample of each, and what it does not
  // check (Q3366.5 A). The count and the groups are read now, from the engine's resolved roles in the previewed mode
  // (Q3366.4 A, `floorGroups`). The step button keeps the name the owner chose for it (option 1 on #2193: "Contrast
  // floor, Light: Auto · …"), so it says what it sets out of context too. Auto names the floor the engine derives, and
  // the tier when it is that tier's step (`floorAutoLabel`, S4e). A step writes what the floor select wrote for it
  // (`setSurfaceFloor`, the step's number), and Return to Auto what its Auto option wrote (`''`, which unsets `floorStep`).
  const floor = (): Item[] => {
    const { source: m, editable } = surfaceSourceOf(currentMode);
    const fm = floorModeOf(currentMode);
    const roles = rolesIn(fm);
    const cur = brandState.surfaces?.[m];
    const nPal = inMode('neutral', m);
    const flr = hook(h('div', 'p3-fillrows'), 'surface-floor-rows');
    flr.dataset.mode = m;
    const floorSteps = stepsOf(nPal);
    const floorGround = floorGroundSteps(m);
    const floorKey = cur?.floorStep == null ? null : floorSteps.find((s) => Number(s) === Number(cur.floorStep)) ?? String(cur.floorStep);
    const autoFloor = stepOfPath(`palette.${roles['foreground.brand']?.against ?? ''}`);
    const floorAt = floorKey != null ? { palette: nPal, step: floorKey } : autoFloor && autoFloor.palette === nPal ? autoFloor : null;
    const now = floorKey != null ? `${nPal} ${floorKey}` : floorAutoShortLabel(fm);
    const follows = floorKey != null ? null : floorAutoFollows(fm);

    // The row, in the background rows' grid: swatch, name, and the picker on the right (#2179).
    const wrap = h('div', 'p3-fillrow-wrap');
    const row = hook(h('div', 'p3-fillrow'), 'surface-row');
    row.dataset.role = FLOOR_ROW;
    const sw = h('span', 'p3-fill-sw');
    sw.dataset.content = '';
    sw.style.background = (floorAt && stepHex(floorAt.palette, floorAt.step)) ?? roles[SURFACE_TOKENS.secondary]?.hex ?? '#ffffff';
    const lab = h('label', 'p3-fill-label', FLOOR_COPY.label);
    lab.htmlFor = 'p3-surf-floor';
    const nm = h('div', 'p3-fill-name');
    const line = h('div', 'p3-fill-nameline');
    line.append(lab);
    // #3366: a setting says so where a row's token sits (Q3366.6 A), in the page's secondary line, not in mono.
    nm.append(line, hook(h('span', 'p3-sub', FLOOR_COPY.sub), 'surface-floor-sub'));
    const btn = hook(h('button', 'p3-btn p3-btn-page p3-pick'), 'surface-floor-pick');
    btn.type = 'button';
    btn.id = 'p3-surf-floor';
    const open = pickerOpen && editable;
    btn.setAttribute('aria-expanded', String(open));
    // The accessible name starts with the visible label's heading, word for word (WCAG 2.5.3), and an Auto floor on a
    // tier's step adds the role it follows (owner, option 1 on #2193). The tooltip is the floor's full sentence (FL1 A).
    btn.setAttribute('aria-label', `${FLOOR_COPY.heading}, ${modeLabel(currentMode)}: ${now}${follows ? `, follows ${follows}` : ''}. Pick a step`);
    btn.title = floorKey != null ? `${nPal} ${floorKey}` : floorAutoLabel(fm);
    btn.append(h('span', 'p3-btn-label', now), glyph('chev'));
    btn.disabled = !editable;
    btn.onclick = () => {
      pickerOpen = !pickerOpen;
      render();
      if (pickerOpen) focusPicker?.();
    };
    row.append(sw, nm, btn);
    wrap.append(row);
    focusPicker = null;
    if (open) {
      const pk = stepPicker({
        name: FLOOR_HEADING, palettes: [{ palette: nPal, steps: floorGround }], current: floorAt,
        against: null, overridden: floorKey != null, modeLabel: modeLabel(currentMode),
        onPick: (_p, step) => edit('surfaces', () => setSurfaceFloor(m, step)), onAuto: () => edit('surfaces', () => setSurfaceFloor(m, '')),
        onClose: () => { pickerOpen = false; render(); root.querySelector<HTMLElement>('#p3-surf-floor')?.focus(); },
      });
      wrap.append(pk.el);
      focusPicker = pk.focusCurrent;
    }
    flr.append(wrap);
    // No ground on a neutral step (Q70 A): the picker offers Auto alone, and the line says why. A background that
    // moved off a set floor reset it to Auto (Q69 A), and the line says so until the next edit.
    if (!floorGround.length) flr.append(hook(stateLine(floorNoneText(m)), 'surface-floor-none'));
    const reset = floorResetNotice(m);
    if (reset) flr.append(hook(stateLine(reset), 'surface-floor-reset'));
    // What it checks, in the mode the preview shows (a custom or derived mode is resolved in its own right).
    const live = rolesIn(currentMode);
    const gov = floorGroups(live);
    const shown = gov.other.length ? [...gov.groups, { id: 'other', label: 'Other', roles: gov.other, sample: gov.other[0] }] : gov.groups;
    const what = hook(h('div', 'p3-floor-what'), 'surface-floor-what');
    what.append(hook(h('p', 'p3-sub', FLOOR_COPY.line(gov.total)), 'surface-floor-line'));
    const list = hook(h('ul', 'p3-floor-groups'), 'surface-floor-groups');
    for (const g of shown) {
      const li = h('li', 'p3-floor-group');
      li.dataset.group = g.id;
      const gs = h('span', 'p3-floor-sw');
      gs.setAttribute('aria-hidden', 'true');
      gs.dataset.content = '';   // the brand's color, as a fill row's swatch: content, not chrome
      gs.style.backgroundColor = live[g.sample]?.hex ?? 'transparent';
      li.append(gs, h('span', undefined, FLOOR_COPY.group(g.label, g.roles.length)));
      list.append(li);
    }
    const not = FLOOR_COPY.notChecked(hasSubtleInks(live));
    what.append(list, hook(h('p', 'p3-sub', not), 'surface-floor-not'));
    flr.append(what);
    const said = `${FLOOR_COPY.heading} ${FLOOR_COPY.label} ${FLOOR_COPY.sub} ${FLOOR_COPY.line(gov.total)} ${not} floorstep`.toLowerCase();
    return [{ el: flr, said, key: 'surfaces' }];
  };

  // ── Strict interactive contrast (moved from Interactive settings, #4804) ─────────────────────────────
  const strict = (): Item[] => {
    const L = leverOf('strictInteractiveContrast')!;
    const b = leverBlock('strictInteractiveContrast', { forId: 'p3-strict-switch' });
    const sw = switchButton('p3-strict-switch', L.label, 'strict-contrast-switch',
      (v) => edit('strictInteractiveContrast', () => setStrictInteractiveContrast(v)));
    sw.set(!!brandState.strictInteractiveContrast);
    b.ctl.append(sw.el, subLine(STRICT_CAPTION));
    return [{ el: b.el, said: `${b.said} ${STRICT_CAPTION}`.toLowerCase(), key: 'strictInteractiveContrast', block: b }];
  };

  // ── Subtle text and icons (#5185 slice B): the opt-in for the twenty subtle inks, off by default ────────────
  const statusSubtleInks = (): Item[] => {
    const L = leverOf('statusSubtleInks')!;
    const b = leverBlock('statusSubtleInks', { forId: 'p3-subtle-inks-switch' });
    const sw = switchButton('p3-subtle-inks-switch', L.label, 'subtle-inks-switch',
      (v) => edit('statusSubtleInks', () => setStatusSubtleInks(v)));
    sw.set(!!brandState.statusSubtleInks);
    // No caption: the ⓘ already carries the lever's tip (#4193 decision 1), so a caption would say it twice.
    b.ctl.append(sw.el);
    return [{ el: b.el, said: b.said.toLowerCase(), key: 'statusSubtleInks', block: b }];
  };

  // ── Disabled: the "Full contrast" switch, and the floor as four chips while it is off (QA-I8, Q37; moved, #4804) ──
  const isFull = (): boolean => normalizeDisabledStrategy(getPath(brandState, 'disabledStrategy') as string | undefined) === 'full';
  /** On writes `'full'`, off writes `'reduced'`: the two values the segmented control it replaces wrote, so the
   *  persisted brand is the same byte for byte. Under Full it keeps the approved Full note (#1974). */
  const disabledSwitch = (): Item[] => {
    const b = leverBlock('disabledStrategy', { label: DISABLED_SWITCH.label, forId: 'p3-disabled-switch', desc: PRISM3_HOST === 'figma' ? undefined : DISABLED_SWITCH.tip });
    const full = isFull();
    const sw = switchButton('p3-disabled-switch', DISABLED_SWITCH.label, 'disabled-full-switch',
      (on) => edit('disabledStrategy', () => setLever('disabledStrategy', on ? 'full' : 'reduced')));
    sw.set(full);
    const caption = full ? DISABLED_SWITCH.on : DISABLED_SWITCH.off;
    b.ctl.append(sw.el, hook(subLine(caption), 'disabled-full-caption'));
    if (full) b.setState(stateLine('At 4.5:1 disabled text looks like body text. Fill, border and cursor show the state.'));
    return [{ el: b.el, said: `${b.said} ${caption}`.toLowerCase(), key: 'disabledStrategy', block: b }];
  };
  /** The floor chips, drawn only while the switch is off: under Full the floor is 4.5:1 and the chips do nothing. */
  const disabledMin = (): Item[] => {
    if (isFull()) return [];
    const L = leverOf('disabledMin')!;
    const b = leverBlock('disabledMin', { group: true });
    const c = choice(L.label, 'disabled-min-chips', [3, 3.5, 4, 4.5].map((v) => ({ v: String(v), l: `${v}:1` })), (v) => edit('disabledMin', () => setLever('disabledMin', Number(v))));
    c.set(String(getPath(brandState, 'disabledMin') ?? L.default));
    b.ctl.append(c.el);
    return [{ el: b.el, said: b.said, key: 'disabledMin', block: b }];
  };

  /** #5428 (the owner's decision of 2026-12-16): the line to the disabled colors, which live on Color › Interactive. Its
   *  value counts the disabled colors picked in the previewed mode. */
  const disabledColorsLink = (): Item[] => {
    const forMode = brandState.overrides?.[currentMode] ?? {};
    const n = DISABLED_ROWS.filter((r) => forMode[r.role] !== undefined).length;
    const el = homeLine({
      role: 'disabled-colors', label: DISABLED_COLORS_COPY.linkLabel, value: DISABLED_COLORS_COPY.linkValue(n),
      link: DISABLED_COLORS_COPY.link, go: () => { setLandOnDisabledColors(true); setPage('interactive'); },
    });
    return [{ el, said: `${DISABLED_COLORS_COPY.linkLabel} ${DISABLED_COLORS_COPY.link}`.toLowerCase(), key: 'disabledColorsLink' }];
  };

  const ROWS: Record<string, () => Item[]> = { floor, toggle: strict, statusSubtleInks, disabledSwitch, disabledMin, disabledColorsLink };

  // ── What is below contrast, and its fix in place (#5484, Q-CT5 A) ────────────────────────────────────────────
  const fixButton = (label: string, hk: string, cls: string, go: () => void): HTMLButtonElement => {
    const b = hook(h('button', `p3-btn ${cls}`), hk);
    b.type = 'button';
    b.append(h('span', 'p3-btn-label', label));
    b.onclick = go;
    return b;
  };
  const fixCard = (fix: Fix, still: boolean): HTMLElement => {
    const { lead, set } = fix, mode = currentMode, role = set?.role ?? lead.role, derived = isDerived(mode);
    const el = hook(h('div', 'p3-cfix'), 'contrast-fix');
    el.dataset.role = lead.role;
    if (!still) el.dataset.fixed = 'true';
    const roles = rolesIn(mode), ink = roles[lead.role]?.hex ?? lead.inkHex, ground = roles[lead.check.against]?.hex ?? lead.groundHex;
    const sw = h('span', 'p3-cfix-sw', lead.kind === 'text' ? 'Aa' : '');
    sw.dataset.content = '';
    sw.setAttribute('aria-hidden', 'true');
    sw.style.background = ground;
    sw.style.color = ink;
    if (lead.kind !== 'text') { const block = h('i'); block.style.background = ink; sw.append(block); }
    const name = h('h3', 'p3-cfix-name', lead.label), id = `p3-cfix-${lead.role.replace(/[^\w]/g, '-')}`;
    name.id = id;
    const now = resolvedModes(theme).find((m) => m.mode === mode);
    const ratio = now ? Math.min(...contrastChecks(now, theme.colorFormat).filter((c) => c.role === lead.role).map((c) => c.ratio)) : lead.check.ratio;
    const said = h('p', 'p3-cfix-line', still ? FIX_COPY.measures(fmtRatio(lead.check.ratio), groundName(lead.check.against), lead.kind, `${lead.check.min}:1`) : FIX_COPY.fixed(fmtRatio(ratio)));
    said.prepend(glyph(still ? 'x' : 'check'), ' ');
    const words = h('div', 'p3-cfix-words');
    words.append(name, said);
    const auto = set?.held ? set.auto() : null;
    if (still && set?.held && auto) {
      const r = autoRatio(fix, auto);
      words.append(h('p', 'p3-sub', FIX_COPY.chose(shadeName(set.held), role === lead.role ? null : set.label.charAt(0).toLowerCase() + set.label.slice(1), resolvedShade(auto), r === null ? null : fmtRatio(r))));
    }
    if (still && fix.also.length) words.append(hook(h('p', 'p3-sub', FIX_COPY.also(fix.also.map((f) => f.label))), 'contrast-fix-also'));
    const top = h('div', 'p3-cfix-top');
    top.append(sw, words);
    el.append(top);
    if (derived) return el;   // the whole panel is read-only here
    const acts = h('div', 'p3-cfix-acts');
    acts.setAttribute('role', 'group');
    acts.setAttribute('aria-labelledby', id);
    const key = `row:${role}`;
    if (set) {
      const open = fixing?.fix.lead.role === lead.role;
      if (set.held) acts.append(fixButton(FIX_COPY.auto, 'contrast-fix-auto', 'p3-btn-page', () => {
        fixing = null;
        edit(key, () => set.write(undefined));
        (root.querySelector<HTMLElement>('[data-p3="contrast-fix"] button') ?? root.querySelector<HTMLElement>('[data-p3="contrast-state"]'))?.focus();
      }));
      const pick = fixButton(FIX_COPY.choose, 'contrast-fix-choose', 'p3-btn-page', () => {
        fixing = open ? null : { fix, focus: () => {} };
        render();
        fixing?.focus();
      });
      pick.setAttribute('aria-expanded', String(open));
      acts.append(pick);
      el.append(acts);
      if (open) {
        const at = stepOfPath(roles[role]?.path), onInk = role === lead.role;
        const pk = stepPicker({
          name: set.label, token: `color.${role}`, modeLabel: modeLabel(mode), current: set.held ?? at, overridden: !!set.held, blockBelow: set.blockBelow,
          palettes: set.palettes.map((p) => ({ palette: p, steps: stepsOf(p).map((k) => ({ key: k, hex: stepHex(p, k)! })) })),
          against: {
            hex: onInk ? ground : ink, name: onInk ? lead.check.against : lead.role, floor: lead.check.min,
            also: set.also?.map((g) => roles[g]?.hex).filter((x): x is string => !!x),
          },
          autoShade: auto ? resolvedShade(auto) : shadeName(at),
          onPick: (palette, step) => edit(key, () => set.write({ palette, step })), onAuto: () => edit(key, () => set.write(undefined)),
          onClose: () => {
            fixing = null;
            render();
            (root.querySelector<HTMLElement>(`[data-p3="contrast-fix"][data-role="${lead.role}"] [data-p3="contrast-fix-choose"]`) ?? root.querySelector<HTMLElement>('[data-p3="contrast-state"]'))?.focus();
          },
        });
        el.append(pk.el);
        fixing!.focus = pk.focusCurrent;
      }
    } else {
      if (fix.page !== 'contrast') { acts.append(fixButton(FIX_COPY.open(pageOf(placeOfPage(fix.page)!)!.label), 'contrast-fix-open', 'p3-btn-page', () => setPage(fix.page))); el.append(acts); }
    }
    return el;
  };
  const failing = (): HTMLElement => {
    const mode = currentMode, name = modeLabel(mode), v = verdictOf(theme, rp.modes), fixes = fixesIn(mode);
    const n = v.per.find((m) => m.mode === mode)?.n ?? 0;
    const sec = hook(h('section', 'p3-lsec p3-cfixes'), 'contrast-failing');
    const colors = fixes.reduce((s, f) => s + 1 + f.also.length, 0);
    const title = hook(h('h2', 'p3-lsec-title', colors ? FIX_COPY.below(colors, name) : FIX_COPY.passes(name)), 'contrast-state');
    title.dataset.state = colors ? 'below' : 'pass';
    title.tabIndex = -1;
    title.prepend(glyph(colors ? 'x' : 'check'), ' ');
    sec.append(title);
    if (!colors) sec.append(h('p', 'p3-sub', FIX_COPY.checks(n)));
    const held = fixing?.fix;
    const here = held ? fixes.find((f) => f.lead.role === held.lead.role) : undefined;
    if (held && !here) sec.append(fixCard(held, false));
    for (const f of fixes) sec.append(fixCard(f, true));
    // The first other mode with a failure, one press away.
    const other = v.per.find((m) => m.mode !== mode && m.f > 0);
    if (other) {
      const line = h('div', 'p3-cfix-acts');
      line.append(h('p', 'p3-sub', FIX_COPY.elsewhere(modeLabel(other.mode), other.f)), fixButton(FIX_COPY.show(modeLabel(other.mode)), 'contrast-other-mode', 'p3-btn-ghost p3-deplink', () => setCurrentMode(other.mode as typeof currentMode)));
      sec.append(line);
    }
    const all = resolvedModes(theme).find((m) => m.mode === mode);
    const near = all ? contrastChecks(all, theme.colorFormat).filter((c) => c.ratio + 1e-9 >= c.min && c.ratio - c.min < NEAR_FLOOR_MARGIN).length : 0;
    if (near && lend?.nearLimit) sec.append(homeLine({ role: 'contrast-near', label: FIX_COPY.near, value: '', link: FIX_COPY.nearLine(near), go: lend.nearLimit }));
    return sec;
  };

  // ── the page ──────────────────────────────────────────────────────────────────────────────────
  const section = (s: Section, i: number): { el: HTMLElement; items: Item[] } => {
    const el = hook(h('section', 'p3-lsec'), 'lever-section');
    el.id = `p3-lsec-contrast-${i}`;
    const head = h('div', 'p3-lsec-head');
    const title = h('h2', 'p3-lsec-title', s.title);
    title.id = `${el.id}-t`;
    // No name, so not a landmark: only Inspect and Activity carry landmark names (Q197, #2487).
    head.append(title);
    if (s.desc) head.append(h('p', 'p3-lsec-desc', s.desc));
    el.append(head);
    const out: Item[] = [];
    for (const r of s.rows) {
      const its = ROWS[r.ctl]?.() ?? [];
      if (its[0]) el.append(its[0].el);
      // BG1 A, HP5: a lever named as its section (Strict interactive contrast) says its name once, in the title.
      if (its[0]?.block && its[0].block.label === s.title) promoteLever(el, its[0].block);
      out.push(...its);
    }
    return { el, items: out };
  };

  const render = (): void => {
    // What had focus, found again after the redraw (`keepFocus`, #2487 B5).
    const { had, key: focusKey, again } = keepFocus(root);
    const focusStep = had?.dataset.step ?? null;
    items = [];
    const parts: HTMLElement[] = [h('p', 'p3-intro', PAGE.intro)];
    parts.push(failing());
    const how = hook(h('div', 'p3-cfix-how'), 'contrast-how');
    how.id = 'p3-advb-contrast-how';   // a fold's id, so it opens in a read-only mode too (`STAYS_LIVE`, frame.ts)
    PAGE.sections.forEach((s, i) => { const x = section(s, i); how.append(x.el); items.push(...x.items); });
    const fold = hook(h('button', 'p3-btn p3-btn-ghost p3-cp-optstoggle'), 'contrast-how-toggle');
    fold.type = 'button';
    fold.setAttribute('aria-controls', how.id);
    fold.append(glyph('chevr'), h('span', 'p3-btn-label', FIX_COPY.how), h('span', 'p3-sub', FIX_COPY.settings(items.length)));
    fold.onclick = () => { howOpen = !howOpen; showHow(); };
    parts.push(fold, how);
    const next = hook(h('button', 'p3-btn p3-btn-page p3-next'), 'contrast-continue');
    next.type = 'button';
    next.append(h('span', 'p3-btn-label', `Continue to ${NEXT.label}`), glyph('chevr'));
    next.onclick = () => setPage(NEXT.page);
    const nr = h('div', 'p3-nextrow');
    nr.append(next);
    parts.push(nr);
    root.replaceChildren(...parts);
    markRefused(items, lastEdited);   // the shared mark (#2487 B5)
    filter();
    if (focusKey) {
      again(focusStep ? (same) => same.find((n) => n.dataset.step === focusStep) : undefined)?.focus({ preventScroll: true });
      // A control disabled by the edit (Return to Auto, once there is nothing to return) cannot hold focus; the open
      // picker's current step takes it, so Escape still reaches the picker.
      if (!root.contains(document.activeElement) && pickerOpen) focusPicker?.();
    }
  };

  /** Open while asked for, while a search looks in it, and while an edit in it was refused. */
  const showHow = (): void => {
    const open = howOpen || !!searchQuery.trim() || (!!lastError && !!lastEdited && !lastEdited.startsWith('row:'));
    root.querySelector('[data-p3="contrast-how-toggle"]')!.setAttribute('aria-expanded', String(open));
    root.querySelector<HTMLElement>('[data-p3="contrast-how"]')!.hidden = !open;
  };

  /** Search (Q3): hide what does not match, report the count. A section with nothing shown hides. */
  const filter = (): void => {
    const q = searchQuery.trim().toLowerCase();
    const shown = items.filter((it) => it.said);
    for (const it of shown) it.el.hidden = !!q && !it.said.includes(q);
    for (const s of root.querySelectorAll<HTMLElement>('[data-p3="contrast-how"] > .p3-lsec')) {
      s.hidden = !!q && !s.querySelector(':is(.p3-lever[data-p3], .p3-fillrows):not([hidden])');
    }
    for (const n of root.querySelectorAll<HTMLElement>('.p3-intro, .p3-nextrow, .p3-cfixes, [data-p3="contrast-how-toggle"]')) n.hidden = !!q;
    showHow();
    setSearchHits(q ? shown.filter((it) => !it.el.hidden).length : null);
  };

  cleanups.push(subscribe('brand', render), subscribe('mode', () => { pickerOpen = false; fixing = null; render(); }), subscribe('search', filter));
  // Leaving the page clears its count, so the next page's search starts from its own.
  cleanups.push(() => { if (searchQuery.trim()) setSearchHits(null); });
  render();
};
