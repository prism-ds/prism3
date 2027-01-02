/**
 * The step picker (concept v6's V9, which the owner asked to keep): a swatch grid of one palette's steps,
 * each with its contrast ratio against what the role is measured on, a below-floor mark, the current step
 * checked, a palette select, Return to Auto and Close.
 *
 * SHIPPED UNMOUNTED IN S2. The plan lists it under Color › Palettes, but concept v6 gives Palettes no
 * use for it: its home is the Surfaces & fills rows (the Roles matrix cells v6 also drew are not built,
 * owner decision Q31), which write a role override (`overrides[mode][role] = { palette, step }`). So S2 ships the shared component and its
 * tests, and S4's fill rows are its first product mount. `test:chrome` drives it on a fixture page built
 * from this file, never from a shipped route.
 *
 * WHAT IT WRITES: nothing itself. A chosen step calls `onPick(palette, step)`, except the step Auto resolves to while
 * the role is on Auto, which does nothing (#5186 A); Return to Auto calls
 * `onAuto()`, and the host writes the brand and repaints by store subscription, as every new control does.
 * Escape and Close call `onClose()`; the host returns focus to the control that opened it.
 *
 * KEYBOARD: arrow keys move along the grid (Up and Down by a row), Home and End go to the first and last
 * step, Enter or Space chooses, Escape closes. A choice does not move the picker's focus.
 */
import { contrast, formatRatio, hexToRgb } from '@prism3/engine';
import { glyph, h, hook, pickedMark } from '../shell/dom';
import { tokenLine } from './token-line';
import { RESET_AUTOMATIC } from './changed';

export type PickerStep = { readonly key: string; readonly hex: string };
export type PickerPalette = { readonly palette: string; readonly steps: readonly PickerStep[] };
export type StepPickerOpts = {
  /** What is being picked for, in plain words: the picker's title. */
  readonly name: string;
  /** Its token, drawn under the steps with Copy (#5484, Q-CT3 A). A setting that has none leaves it out. */
  readonly token?: string;
  /** The mode, in words (`Light (base)`). */
  readonly modeLabel: string;
  readonly palettes: readonly PickerPalette[];
  /** The step the role resolves to now. */
  readonly current: { readonly palette: string; readonly step: string } | null;
  /** The color the role is measured against, its name, and its floor; null when the role has no floor. `also`
   *  names the other surfaces the role sits on (a link's page tiers, #2990): a step is rated at its worst across
   *  `hex` and every one of them. */
  readonly against: { readonly hex: string; readonly name: string; readonly floor: number; readonly also?: readonly string[] } | null;
  /** #5484: each step's ratio measured by the host, in place of `against`. A step is measured after the picker is on the
   *  page, a slice at a time, so a slow measure never holds the panel; null when it has none. */
  readonly rate?: (palette: string, step: string) => { readonly ratio: number; readonly below: boolean } | null;
  /** The line over the steps, when `rate` measures them. */
  readonly hint?: string;
  /** True when a step below the floor cannot be chosen (a link, #2990): it stays in the grid, marked and
   *  focusable, but `aria-disabled` and its click does nothing. Otherwise a below-floor step is marked only. */
  readonly blockBelow?: boolean;
  /** Which steps can't be chosen, where that isn't every one below the floor (a focus ring, #1966): by the step's hex. */
  readonly blocks?: (hex: string) => boolean;
  /** True when the role is overridden now, so Return to Auto has something to undo. */
  readonly overridden: boolean;
  /** False for a control with no Auto to return to (the page surface, Q21 and Q45): no Return to Auto. */
  readonly auto?: boolean;
  /** The shade the role has when nothing is picked, by its plain name, where the page knows it (#5484). */
  readonly autoShade?: string;
  readonly onPick: (palette: string, step: string) => void;
  readonly onAuto: () => void;
  readonly onClose: () => void;
};

/** What a screen reader hears after "below floor" on a step that cannot be chosen (#2990; owner decision Q2990 A, APPROVED as drafted). */
export const STEP_BLOCKED = ', not available';

/** A color's worst ratio against `against` and every surface it also sits on. */
export const worstRatio = (hex: string, against: NonNullable<StepPickerOpts['against']>): number =>
  Math.min(...[against.hex, ...(against.also ?? [])].map((g) => contrast(hexToRgb(hex), hexToRgb(g))));

/** A ratio as the chrome prints one: the engine's one formatter (`formatRatio`, #3697 L3), two decimals, floored, so a
 *  pick never reads above what it measures. */
export const fmtRatio = formatRatio;

/** The picker. `el` is the group; `focusCurrent` puts focus on the current step (or the first). */
export const stepPicker = (o: StepPickerOpts): { el: HTMLElement; focusCurrent: () => void } => {
  const el = hook(h('div', 'p3-picker'), 'step-picker');
  el.setAttribute('role', 'group');
  el.setAttribute('aria-label', `Pick a step for ${o.name} in ${o.modeLabel}`);
  let shown = o.palettes.find((p) => p.palette === o.current?.palette) ?? o.palettes[0];

  const head = h('div', 'p3-picker-head');
  head.append(h('b', 'p3-picker-role', o.name), h('span', 'p3-picker-mode', o.modeLabel), h('span', 'p3-spacer'));
  const close = hook(h('button', 'p3-btn p3-btn-page p3-btn-ghost'), 'step-picker-close');
  close.type = 'button';
  close.append(glyph('x'), h('span', 'p3-btn-label', 'Close'));
  close.onclick = () => o.onClose();
  head.append(close);
  const hint = h('p', 'p3-picker-hint', o.hint ?? (o.against
    ? `Floor ${o.against.floor}:1 against ${o.against.name}${o.against.also?.length ? ' and the surfaces it sits on' : ''}. Each step shows its ratio before you choose.`
    : 'No contrast floor on this role.'));

  const tools = h('div', 'p3-picker-tools');
  const selWrap = h('label', 'p3-picker-pal');
  selWrap.append(h('span', 'p3-picker-pal-name', 'Palette'));
  const sw = h('div', 'p3-selwrap');
  const sel = hook(h('select', 'p3-select'), 'step-picker-palette');
  sel.setAttribute('aria-label', 'Palette');
  for (const p of o.palettes) { const x = h('option', undefined, p.palette); x.value = p.palette; sel.append(x); }
  sel.value = shown.palette;
  sw.append(sel, glyph('chev'));
  selWrap.append(sw);
  const auto = hook(h('button', 'p3-btn p3-btn-page'), 'step-picker-auto');
  auto.type = 'button';
  auto.textContent = RESET_AUTOMATIC;
  auto.disabled = !o.overridden;
  auto.onclick = () => o.onAuto();
  tools.append(selWrap, h('span', 'p3-spacer'));
  if (o.auto !== false) tools.append(auto);

  const grid = hook(h('div', 'p3-picker-steps'), 'step-picker-steps');
  let buttons: HTMLButtonElement[] = [];
  /** A step's ratio, its mark and its name. `pending` while the host has yet to measure it. */
  const paint = (b: HTMLButtonElement, s: PickerStep, ratio: number | null, below: boolean, cur: boolean, pending = false): void => {
    if (below) b.dataset.below = 'true';
    const blocked = o.blocks ? o.blocks(s.hex) : !!o.blockBelow && (below || pending);
    if (blocked) b.setAttribute('aria-disabled', 'true');
    else b.removeAttribute('aria-disabled');
    b.setAttribute('aria-label', `${shown.palette} ${s.key}${ratio !== null ? `, ${fmtRatio(ratio)}` : ''}${below ? ', below floor' : ''}${blocked && below ? STEP_BLOCKED : ''}${cur ? ', current' : ''}`);
    const r = b.querySelector('.p3-step-ratio')!;
    r.textContent = ratio !== null ? fmtRatio(ratio) : pending ? '…' : '';
    if (below) r.append(glyph('x'));
  };
  /** Measures the drawn steps in slices of about a frame, until a newer grid or a closed picker ends it. */
  let drawn = 0;
  const measure = (of: number, i: number): void => {
    setTimeout(() => {
      if (of !== drawn || !el.isConnected) return;
      const until = performance.now() + 16;
      do {
        const s = shown.steps[i], b = buttons[i];
        if (!s || !b) return;
        const got = o.rate!(shown.palette, s.key);
        paint(b, s, got?.ratio ?? null, got?.below ?? false, b.getAttribute('aria-pressed') === 'true');
        i++;
      } while (performance.now() < until);
      measure(of, i);
    }, 0);
  };
  const drawSteps = (): void => {
    drawn++;
    buttons = shown.steps.map((s) => {
      const ratio = o.against ? worstRatio(s.hex, o.against) : null;
      const below = !!o.against && ratio !== null && ratio + 1e-9 < o.against.floor;
      const cur = o.current?.palette === shown.palette && o.current.step === s.key;
      const b = hook(h('button', 'p3-step'), 'step-picker-step');
      b.type = 'button';
      b.dataset.step = s.key;
      b.dataset.palette = shown.palette;
      b.setAttribute('aria-pressed', String(cur));
      b.tabIndex = -1;
      const chip = h('span', 'p3-step-chip');
      chip.dataset.content = '';
      chip.style.background = s.hex;
      const key = h('span', 'p3-step-key', s.key);
      if (cur) key.append(pickedMark());
      b.append(chip, key, h('span', 'p3-step-ratio'));
      paint(b, s, ratio, below, cur, !!o.rate);
      // #5186 (owner decision A): the step Auto already resolves to is a no-op while the role is on Auto. Picking it
      // writes nothing, so the row stays Auto and Return to Auto stays disabled, in every picker alike (a fill row
      // wrote an equal Override, a background row dropped its Auto label).
      const autoNow = cur && !o.overridden;
      b.onclick = () => { if (b.getAttribute('aria-disabled') !== 'true' && !autoNow) o.onPick(shown.palette, s.key); };
      return b;
    });
    const start = buttons.find((b) => b.getAttribute('aria-pressed') === 'true') ?? buttons[0];
    if (start) start.tabIndex = 0;
    grid.replaceChildren(...buttons);
    if (o.rate) measure(drawn, 0);
  };
  sel.onchange = () => { shown = o.palettes.find((p) => p.palette === sel.value) ?? shown; drawSteps(); };

  /** The grid's column count, as laid out (it fills its width with steps of a fixed minimum). */
  const columns = (): number => {
    const tops = buttons.map((b) => b.offsetTop);
    const n = tops.filter((t) => t === tops[0]).length;
    return Math.max(1, n);
  };
  grid.addEventListener('keydown', (e) => {
    const i = buttons.indexOf(e.target as HTMLButtonElement);
    if (i < 0) return;
    const c = columns();
    const to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'ArrowDown' ? i + c : e.key === 'ArrowUp' ? i - c
      : e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const t = buttons[Math.max(0, Math.min(buttons.length - 1, to))];
    for (const b of buttons) b.tabIndex = b === t ? 0 : -1;
    t.focus();
  });
  el.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    o.onClose();
  });

  drawSteps();
  if (o.autoShade) hint.prepend(o.overridden ? `Changed by you. Automatic is ${o.autoShade}. ` : `Automatic: ${o.autoShade}. `);   // #5484, approved by the owner, 2027-01-01
  el.append(head, hint, tools, grid, ...(o.token ? [tokenLine(o.token)] : []));
  return {
    el,
    focusCurrent: () => (buttons.find((b) => b.tabIndex === 0) ?? buttons[0])?.focus(),
  };
};
