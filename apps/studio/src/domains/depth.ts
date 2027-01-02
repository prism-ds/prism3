/**
 * Depth's levers, drawn on the Shape & depth page (UI redesign S9.2; concept v6's Depth & motion page, V4). #4571
 * (owner decision Q-ME3 A) split Depth & motion in two, tempo and easing moving to Motion (`domains/motion.ts`); #4812
 * (owner decisions, 2026-12-02) merged what was left, the shadow, into Shape's tab, "Shape & depth". So this module
 * mounts no page: it builds the shadow's two lever blocks, and `domains/shape.ts` places them in their sections.
 *
 * WHAT IT DRAWS: **Elevation**'s shadow softness slider, on the manifest's range and named stops, and **Shadow tint**'s
 * hue and amount sliders. #4812 retired Shadow tint's own Show advanced (owner decision D8 A had drawn it inside
 * Elevation): the tint is its own section now, every setting shown.
 *
 * WHICH MODE A CONTROL EDITS (owner decision Q22): the mode the preview shows (softness and tint are per mode).
 * Previewing Light writes the brand value; previewing Dark or a custom mode writes `modeLevers[mode].*`, and the control
 * says "Auto: follows Light (‹value›)" until it is set, with Return to Auto once it is. Auto names LIGHT's value in every
 * mode, a custom mode included: the engine resolves these levers from the brand value, never from a custom mode's base
 * (the S9 scoping report, finding 7). A derived mode (HC light, HC dark, wireframe) is read-only, held by the frame.
 *
 * BEHAVIOR-NEUTRAL (the S2 rule). Every write goes through `state/depth-motion-input.ts`, which writes what the legacy
 * Elevation page wrote, byte for byte, its traps included: Light's tint is written one key at a time, and a mode's
 * shadow slider landing exactly on the brand value clears the override.
 *
 * HOW IT REPAINTS: the page redraws on `brand`, except while one of these sliders edits: then `sync()` updates the
 * sliders, their readouts and their Auto lines in place, so a drag survives every repaint (`domains/shape.ts`). It never
 * names a legacy repaint tier and never imports `main.ts` (`test-shell-imports.ts`).
 */
import { brandState, currentMode, getPath, theme } from '../state/store';
import { stopNumber } from '../state/named-stop';
import { isDerived } from '../state/verdict';
import { authoredTint, inheritedShadow, setShadow, shadowOverride, tintIsLightOnly, type ShadowKey } from '../state/depth-motion-input';
import { brandNameOf } from '../state/file-brands';
import { inSentence } from '../state/mode-label';
import { modeLabel } from '../shell/preview';
import { h, hook } from '../shell/dom';
import { leverBlock, leverOf, setText, slider, sliderReadout, stateLine, type LeverBlock, sayPersonality } from '../ui/lever-kit';

/** The shadow levers' own copy. APPROVED (owner, 2026-10-04) unless marked DRAFT; the DRAFT strings are in the S9.2
 *  fragment's "Copy for owner approval" block. */
export const DEPTH_COPY = {
  /** A per-mode control's Auto, previewing another mode (Q22, APPROVED; Type's wording). */
  autoLight: (v: string): string => `Automatic · follows Light (${v})`,
  /** DRAFT (#5792): a dark mode's tint amount under Auto, where shadows are black. */
  autoBlack: 'Automatic · black',
  /** DRAFT (#6431): an added brand's dark, where its one tint goes to its light alone, so both sliders are off. */
  brandBlack: (name: string): string => `${name}’s dark shadows are always black. Switch to its Light to set its tint.`,
  toAuto: 'Return to Automatic',
  /** DRAFT: the tint info text, in D16's plain words. */
  tintTip: 'How far shadows move off pure black, and toward which hue. 0 is pure black.',
  /** The two tint sliders' names (the legacy page's). */
  hue: 'Tint hue',
  amount: 'Tint amount',
  /** The hue slider's readout, and the line under it, when the shadow has no hue to follow: the neutral ramp is gray
   *  and no tint hue is set (#2184). The pinned form is approved (owner Q58 B, Q72 A); so is the general form, for a
   *  Custom tint or Follow primary at chroma 0 (Q73 A, Q82). */
  noHue: 'None',
  noHuePinned: 'Your brand gray has no hue, so shadows are untinted.',
  noHueGray: 'The grays have no hue, so shadows are untinted.',
} as const;

/** Something drawn that search can hide and a refusal can mark. */
export type ShadowItem = { el: HTMLElement; said: string; key: string; block: LeverBlock };
/** A shadow slider drawn this render, synced in place on every brand change. */
type ShadowCtl = { key: ShadowKey; set: (v: number) => void; readout: (t: string) => void; auto: HTMLElement; reset: HTMLButtonElement; fmt: (v: number) => string;
  /** The hue slider only: disabled, its readout and hint saying so, while the shadow has no hue (#2184 Q58 B). */
  noHue?: (none: boolean) => void;
  /** Softness only: says which personality word sets it (#6062). */
  source?: () => void };

/** The shadow's lever blocks. `edit` is the page's shared edit (`pageEdit`), wrapped so the brand repaint it causes
 *  syncs in place (`sync`) rather than redrawing the page under a drag. `reset` forgets the sliders before a redraw. */
export const shadowLevers = (edit: (key: string, write: () => void) => void): {
  softness: () => ShadowItem; tint: () => ShadowItem; reset: () => void; sync: () => void;
} => {
  let shadows: ShadowCtl[] = [];
  /** The unset value each shadow slider lands against, as it was drawn (the legacy closure's `global`). */
  const drawnBrand: Partial<Record<ShadowKey, number | null>> = {};
  const light = (): boolean => currentMode === 'light';
  const derived = (): boolean => isDerived(currentMode);
  /** #6431: a tint slider here would change the brand's light and nothing on the page, so it is off. */
  const off = (key: ShadowKey): boolean => key !== 'softness' && tintIsLightOnly(currentMode);
  /** Auto and Return to Auto, both drawn and one shown, so the line flips in place while a slider is dragged. */
  const autoPair = (role: string, onReset: () => void): { el: HTMLElement; auto: HTMLElement; reset: HTMLButtonElement } => {
    const el = h('div', 'p3-autorow');
    const auto = hook(h('p', 'p3-sub', ''), `${role}-auto`);
    const reset = hook(h('button', 'p3-btn p3-btn-page'), `${role}-reset`);
    reset.type = 'button';
    reset.append(h('span', 'p3-btn-label', DEPTH_COPY.toAuto));
    reset.onclick = onReset;
    el.append(auto, reset);
    return { el, auto, reset };
  };

  // ── Elevation ─────────────────────────────────────────────────────────────────────────────────
  /** One shadow slider for the previewed mode. Light: the brand value (the tint one key at a time). Another mode: its
   *  override, or the brand value under Auto; landing on the brand value clears it (`setShadow`). */
  const shadowSlider = (key: ShadowKey, role: string, label: string | null, b: LeverBlock,
    part?: { id: string; min: number; max: number; step: number; unit?: string }): HTMLElement => {
    const L = leverOf('shadow.softness')!;
    const fmt = (v: number): string => (part ? `${Number(v).toFixed(String(part.step).includes('.') ? String(part.step).split('.')[1].length : 0)}${part.unit ?? ''}` : sliderReadout(L, v));
    const wrap = h('div', 'p3-field');
    const lever = part ? 'shadow.tint' : 'shadow.softness';
    const name = label ?? L.label;
    const s = slider(lever, role, `${name}, ${modeLabel(currentMode)}`, (v) => {
      edit(lever, () => { setShadow(currentMode, key, v, drawnBrand[key]); });
    }, part);
    // Softness is its lever block's one control, so the block's own name labels it and its readout sits in the head;
    // the tint's two sliders each carry a name and a readout of their own.
    let readout: (t: string) => void = b.setReadout;
    if (label) {
      const head = h('div', 'p3-slider-head');
      const lab = h('label', 'p3-field-label', label);
      lab.htmlFor = s.el.id;
      const read = h('span', 'p3-readout');
      head.append(lab, read);
      wrap.append(head);
      readout = (t) => setText(read, t);
    }
    wrap.append(s.el);
    // No hue to follow (a pure-gray pin, no tint hue set): the hue slider is disabled, reads None, and says why
    // (#2184, owner Q58 B). The engine reports it as `tint.hue: null`; it never shows the converter's noise hue.
    let noHue: ShadowCtl['noHue'];
    if (off(key)) s.el.disabled = true;
    else if (key === 'tint.hue') {
      const why = stateLine(DEPTH_COPY.noHuePinned);
      why.hidden = true;
      wrap.append(why);
      noHue = (none) => {
        if (s.el.disabled !== none) s.el.disabled = none;
        if (none) {
          s.el.setAttribute('aria-valuetext', DEPTH_COPY.noHue);
          // The reason names the source: a pinned gray, or a hue-and-chroma neutral at chroma 0 (Q73 A).
          setText(why.querySelector('span')!, brandState.neutral?.anchor ? DEPTH_COPY.noHuePinned : DEPTH_COPY.noHueGray);
        }
        if (why.hidden === none) why.hidden = !none;
      };
    }
    const pair = autoPair(role, () => edit(lever, () => { setShadow(currentMode, key, undefined, drawnBrand[key]); }));
    if (!light() && !derived() && !off(key)) wrap.append(pair.el);
    shadows.push({ key, set: s.set, readout, auto: pair.auto, reset: pair.reset, fmt, noHue, ...(part || !light() ? {} : { source: () => sayPersonality(b, lever) }) });
    return wrap;
  };
  const softness = (): ShadowItem => {
    const b = leverBlock('shadow.softness', { forId: 'p3-shadow-softness' });
    b.ctl.append(shadowSlider('softness', 'shadow-softness', null, b));
    return { el: b.el, said: b.said, key: 'shadow.softness', block: b };
  };
  /** #4812: Shadow tint is its own section, which says its name and description, so the block takes the section's
   *  title (the page promotes it, BG1 A) and draws no description line of its own. */
  const tint = (): ShadowItem => {
    const b = leverBlock('shadow.tint', { label: 'Shadow tint', desc: DEPTH_COPY.tintTip, group: true });
    b.ctl.append(
      shadowSlider('tint.hue', 'shadow-tint-hue', DEPTH_COPY.hue, b, { id: 'hue', min: 0, max: 360, step: 1, unit: '°' }),
      shadowSlider('tint.amount', 'shadow-tint-amount', DEPTH_COPY.amount, b, { id: 'amount', min: 0, max: 1, step: 0.05 }),
    );
    if (off('tint.hue')) b.setState(hook(stateLine(DEPTH_COPY.brandBlack(inSentence(brandNameOf(brandState.customModes!.find((m) => m.name === currentMode)!.brand!)))), 'shadow-tint-black'));
    return { el: b.el, said: `${b.said} ${DEPTH_COPY.hue} ${DEPTH_COPY.amount}`.toLowerCase(), key: 'shadow.tint', block: b };
  };
  /** The value a shadow slider shows: the brand's in Light (the authored tint key, else the resolved), the mode's
   *  override or the brand's elsewhere. */
  const shadowShown = (key: ShadowKey): number | null => {
    if (light()) {
      if (key === 'softness') return stopNumber('shadow.softness', getPath(brandState, 'shadow.softness') ?? theme.shadow.softness);
      const k = key === 'tint.hue' ? 'hue' : 'amount';
      return authoredTint()?.[k] ?? theme.shadow.tint[k];
    }
    return (key === 'tint.amount' && off(key) ? undefined : shadowOverride(currentMode, key)) ?? inheritedShadow(currentMode, key);
  };
  const syncShadows = (): void => {
    for (const c of shadows) {
      const unset = inheritedShadow(currentMode, c.key);
      drawnBrand[c.key] = unset;
      const v = shadowShown(c.key);
      const show = (x: number | null): string => (x === null ? DEPTH_COPY.noHue : c.fmt(x));
      if (v !== null) c.set(v);
      c.noHue?.(v === null);
      c.readout(show(v));
      c.source?.();
      const set = !light() && shadowOverride(currentMode, c.key) !== undefined;
      setText(c.auto, c.key === 'tint.amount' && unset === 0 ? DEPTH_COPY.autoBlack : DEPTH_COPY.autoLight(show(unset)));
      if (c.auto.hidden !== set) c.auto.hidden = set;
      if (c.reset.hidden !== !set) c.reset.hidden = !set;
    }
  };

  return { softness, tint, reset: () => { shadows = []; }, sync: syncShadows };
};
