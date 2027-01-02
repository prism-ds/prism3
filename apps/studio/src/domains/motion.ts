/**
 * Motion, the levers panel (#4571, the motion editor's PR 2; owner decision Q-ME3 A split it from Depth & motion).
 *
 * WHAT IT DRAWS: the intro; **Motion**: the tempo chips, then one value picker per motion role (default, enter, exit,
 * emphasized), each listing the brand's curves, drawn (D10 A, D15), moved here whole from Depth & motion; **Presets**:
 * one row per preset, in the engine's order, with three pickers (duration, easing, delay), each showing its token
 * name and the value it resolves to in the mode in view. An arriving preset has an Exit disclosure with the same three
 * pickers for its closing half. Last, the way on to Layout.
 *
 * WHAT A PRESET PICKER OFFERS (owner decision Q-ME1 A): everything the engine accepts, read from the engine's own lists
 * (`presetSlotTargets`, `durationTargetsFor`), grouped roles first, then curves, then springs. The spring rule is held
 * by the list: a spring easing offers only its own settle time. Where a motion rule would object (an exit as long as
 * its entrance, a delay), the row says so and still takes the edit (`presetAdvisories`). An easing that follows a role
 * says which role; one pointed at a curve or spring says it is fixed (the proposal's §2.1 behavior 1). An exit slot
 * the brand has not set follows the entrance (behavior 2).
 *
 * WHICH MODE A CONTROL EDITS (owner decision Q22): tempo and easing edit the mode the preview shows, as they did on Depth
 * & motion. Presets have no per-mode form (the proposal's §4.1), so previewing any mode but Light their rows show the
 * brand value with every picker disabled, under one line saying so. A derived mode is read-only, held by the frame.
 *
 * Every write goes through `state/depth-motion-input.ts` (tempo, easing) or `state/motion-input.ts` (presets).
 *
 * HOW IT REPAINTS: by store subscription only (`brand`, `mode`, `search`), as Depth does.
 */
import { MODE_NOTE } from '../state/mode-label';
import {
  durationTargetsFor, easingSourceOf, motionOnPhone, phoneSlotTargets, presetAdvisories, presetSlotTargets, slotPathsOf,
  type SlotTarget, EVEN_EXIT_PRESETS,
} from '@prism3/engine';
import { brandState, currentMode, getPath, lastError, searchQuery, setPage, setSearchHits, subscribe, theme } from '../state/store';
import { isDerived } from '../state/verdict';
import { easingOverride, setEasingRole, setTempo, tempoOverride } from '../state/depth-motion-input';
import { phoneIsSet, phoneSlotSet, presetSlotSet, resetPhone, resetPreset, setPhoneSlot, setPresetSlot, type PresetHalf, type PresetSlot } from '../state/motion-input';
import { brandCurves, curveRefusal, setCurve } from '../state/curve-input';
import { followPreset, motionView, onView } from '../state/motion-view';
import { presetEverywhere, resetTrack, setTrackField } from '../state/track-input';
import { feelNow, hasMix, ownMotionValues, presetIsOwn, setFeel } from '../state/feel-input';
import { MOTION_FEELS } from '@prism3/engine';
import { DETAILS_COPY, DIALS_COPY, PHONE_COPY } from '../ui/motion-words';
import { motionReference } from './motion-reference';
import { motionTracks } from './motion-tracks';
import { motionWall } from './motion-wall';
import { DOMAINS, pageOfTab, type PageData } from '../shell/pages';
import { modeLabel } from '../shell/preview';
import { glyph, h, hook } from '../shell/dom';
import { valuePicker, type PickerValue } from '../ui/value-picker';
import { leverInUse } from '../state/lever-in-use';
import { addRowButton, choice, leverBlock, leverOf, promoteLever, stateLine, subLine, textField, plainLabel, type LeverBlock, keepFocus, pageEdit, filterLevers, sayPersonality } from '../ui/lever-kit';
import { nameNote } from '../ui/token-line';

const PAGE = DOMAINS.find((d) => d.id === 'motion') as PageData;
const section = (title: string) => PAGE.sections.find((s) => s.title === title)!;

/** The page's own copy. Tempo's and easing's are APPROVED (owner, 2026-10-04) unless marked DRAFT, as they were on
 *  Depth & motion. Everything under `presets` is DRAFT (#4571, listed in the PR's "Strings for owner approval"). */
export const MOTION_COPY = {
  autoLight: (v: string): string => `Automatic · follows Light (${v})`,
  toAuto: 'Return to Automatic',
  easingRow: (role: string): string => `Easing for ${role}`,
  easingHint: 'The six curves are fixed. Each role picks one.',
  next: 'Continue to Layout',
  /** the easing rows' group label (concept v6's), and the tempo info text, in D16's plain words. */
  easingLabel: 'Easing per motion role',
  easingTip: 'Which of the six curves each kind of motion follows, by its role.',
  tempoTip: 'How fast every duration runs: Snappy 0.8×, Standard 1×, Relaxed 1.3×.',
  presets: {
    /** The three slots' names, as a picker's title and its button's label. */
    slot: { duration: 'Duration', easing: 'Easing', delay: 'Delay' } as Record<PresetSlot, string>,
    exit: 'Exit',
    /** A picker's title: `surface, duration` or `surface exit, easing`. */
    title: (preset: string, half: PresetHalf, slot: PresetSlot): string => `${preset}${half === 'exit' ? ' exit' : ''}, ${slot}`,
    hint: {
      duration: 'A step of the duration scale. With a spring easing, the spring’s settle time.',
      easing: 'An easing role, a curve or a spring. A role follows the brand’s choice for it.',
      delay: 'How long the preset waits before it starts. The steps are tooltip thresholds.',
    } as Record<PresetSlot, string>,
    groups: { step: 'Steps', 'spring-duration': 'Spring settle time', role: 'Roles', curve: 'Curves', spring: 'Springs', delay: 'Delays' } as Record<SlotTarget['group'], string>,
    noDelay: 'None',
    noDelayNote: 'Starts at once',
    follows: (role: string): string => `follows ${role}`,
    fixed: 'fixed',
    followsEntrance: 'Follows the entrance until set: one step shorter, on the exit role.',
    followsEntranceEven: 'Follows the entrance until set: timed the same.', // DRAFT
    reset: 'Reset',
    brandWide: MODE_NOTE.same('Presets'),
    advisory: {
      // Rendered after the half's name ("Exit: plays as long as…"), so it does not name the exit again (owner, 2026-11-27).
      'exit-not-shorter': 'plays as long as its entrance or longer. Leaving usually runs one step shorter.',
      'exit-longer': 'plays longer than its entrance.', // DRAFT (#1756): an exit timed like its opening by default.
      delay: 'Every motion on this preset waits before it starts, except a track with its own start.', // DRAFT (#1756)
    } as Record<string, string>,
  },
  /** #4571 PR 6 (Q-ME6 A): the brand curves block. DRAFT: only the "Brand curves" heading on its own. A refusal is never worded here: it is the engine's. */
  curves: {
    label: 'Brand curves',
    tip: 'The brand’s own curves. Roles and presets use them like the six fixed curves.',
    add: 'Add a curve',
    name: 'Name of the new curve',
    starts: 'A new curve starts as a copy of standard. Drag a handle, or type its numbers.',
    taken: (n: string): string => `The brand already has a curve named '${n}'.`,
    remove: 'Remove',
    handle: (curve: string, i: number): string => `${curve}, handle ${i}`,
    brandWide: MODE_NOTE.same('Curves'),
  },
} as const;

/** The tempo chips, from the manifest's options. */
const tempoOptions = (): { v: string; l: string }[] => (leverOf('motionPersonality.tempo')?.options ?? []).map((o) => ({ v: String(o.value), l: String(o.label) }));
const tempoName = (v: string): string => tempoOptions().find((o) => o.v === v)?.l ?? v;

/** A cubic-bezier, drawn: the curve a value picker row shows (D10). Inline SVG, stroked in the row's ink. */
const SVGNS = 'http://www.w3.org/2000/svg';
export const curveSvg = (b: readonly number[]): SVGElement => {
  const svg = document.createElementNS(SVGNS, 'svg');
  svg.setAttribute('viewBox', '-6 -6 112 112');
  svg.setAttribute('class', 'p3-curve');
  svg.setAttribute('aria-hidden', 'true');
  const axis = document.createElementNS(SVGNS, 'path');
  axis.setAttribute('d', 'M0,0 L0,100 L100,100');
  axis.setAttribute('fill', 'none');
  axis.setAttribute('stroke', 'currentColor');
  axis.setAttribute('stroke-opacity', '0.35');
  axis.setAttribute('stroke-width', '3');
  const line = document.createElementNS(SVGNS, 'path');
  line.setAttribute('d', `M0,100 C${b[0] * 100},${100 - b[1] * 100} ${b[2] * 100},${100 - b[3] * 100} 100,0`);
  line.setAttribute('fill', 'none');
  line.setAttribute('stroke', 'currentColor');
  line.setAttribute('stroke-width', '7');
  line.setAttribute('stroke-linecap', 'round');
  svg.append(axis, line);
  return svg;
};

/** Something drawn that search can hide and a refusal can mark. */
type Item = { el: HTMLElement; said: string; key: string; block: LeverBlock };

/** Mount the Motion levers into `host`. Subscriptions are released through `cleanups`. */
export const mountMotionLevers = (host: HTMLElement, cleanups: (() => void)[]): void => {
  const root = hook(h('div', 'p3-levers-body'), 'motion-levers');
  // The wall's one live region (#5484), beside the page rather than in it, so no redraw replaces it.
  const live = hook(h('p', 'p3-sr'), 'motion-wall-live');
  live.setAttribute('role', 'status');
  host.replaceChildren(root, live);
  let wall: { el: HTMLElement; sync: () => void } | null = null;
  /** Whether the settings show All details (#5484, Q-MO7 A). A visit opens on the presets. */
  let details = false;
  /** The curve whose dot plays once on the next draw: the one an edit just wrote. */
  let runCurve: string | null = null;
  /** The value picker that is open, by its key (a role, or `<preset>/<half>/<slot>`), or null; one at a time. */
  let openPick: string | null = null;
  let focusPick = false;
  let pickFocus: (() => void) | null = null;
  /** The arriving presets whose Exit disclosure is open. */
  const exitsOpen = new Set<string>();
  /** The presets whose On phones disclosure is open (#1756). */
  const phonesOpen = new Set<string>();
  let lastEdited: string | null = null;
  let items: Item[] = [];
  let shapeKey = '';

  const edit = pageEdit((k) => { lastEdited = k; });
  /** A preset edit, which the stage follows (#5484). */
  const editPreset = (preset: string, half: PresetHalf, write: () => void): void => {
    motionView.phone = false;
    followPreset(theme.motion.patterns ?? [], preset, half);
    edit('motionPersonality.presets', write);
  };
  /** An edit for phones (#1756): the stage turns to Phone, so it plays what was edited. */
  const editPhone = (preset: string, half: PresetHalf, write: () => void): void => {
    motionView.phone = true;
    followPreset(theme.motion.patterns ?? [], preset, half);
    edit('motionPersonality.phonePresets', write);
  };
  const light = (): boolean => currentMode === 'light';
  const derived = (): boolean => isDerived(currentMode);

  const autoPair = (role: string, onReset: () => void): { el: HTMLElement; auto: HTMLElement; reset: HTMLButtonElement } => {
    const el = h('div', 'p3-autorow');
    const auto = hook(h('p', 'p3-sub', ''), `${role}-auto`);
    const reset = hook(h('button', 'p3-btn p3-btn-page'), `${role}-reset`);
    reset.type = 'button';
    reset.append(h('span', 'p3-btn-label', MOTION_COPY.toAuto));
    reset.onclick = onReset;
    el.append(auto, reset);
    return { el, auto, reset };
  };

  // ── Motion: tempo and easing per role (moved from Depth & motion, unchanged) ─────────────────────
  const tempo = (): Item => {
    const b = leverBlock('motionPersonality.tempo', { label: DIALS_COPY.speed, desc: MOTION_COPY.tempoTip, group: true });
    const mode = currentMode;
    const brandV = theme.motion.tempo;
    const ov = light() ? undefined : tempoOverride(mode);
    const c = choice(`${DIALS_COPY.speed}, ${modeLabel(mode)}`, 'tempo', tempoOptions(),
      (v) => edit('motionPersonality.tempo', () => setTempo(mode, v)));
    c.set((light() ? (getPath(brandState, 'motionPersonality.tempo') as string | undefined) : ov) ?? brandV, light() && !!leverInUse('motionPersonality.tempo').word);
    b.ctl.append(c.el);
    if (light()) sayPersonality(b, 'motionPersonality.tempo');
    if (!light() && !derived()) {
      const pair = autoPair('tempo', () => edit('motionPersonality.tempo', () => setTempo(mode, undefined)));
      pair.auto.textContent = MOTION_COPY.autoLight(tempoName(brandV));
      pair.auto.hidden = ov !== undefined;
      pair.reset.hidden = ov === undefined;
      b.ctl.append(pair.el);
    }
    return { el: b.el, said: b.said, key: 'motionPersonality.tempo', block: b };
  };

  // ── Feel (#5484, Q-MO2 A): a named set of the engine's, or the brand's own mix ───────────────────
  const feel = (): Item => {
    const D = DIALS_COPY;
    const b = leverBlock('motionPersonality.feel', { label: D.feel, desc: D.feelTip, group: true });
    const now = feelNow();
    const opts = [...MOTION_FEELS.map((f) => f.feel), ...(hasMix() ? ['custom'] : [])].map((v) => ({ v, l: D.feels[v] ?? v }));
    const c = choice(D.feel, 'feel', opts, (v) => edit('motionPersonality.feel', () => setFeel(v)));
    c.set(now);
    // It writes `move`, which is brand-wide (§4.1), so outside Light it is held, as the presets are.
    if (!light()) for (const o of c.el.querySelectorAll('button')) o.disabled = true;
    b.ctl.append(c.el);
    if (!light() && !derived()) b.ctl.append(hook(stateLine(D.brandWide), 'feel-brand-wide'));
    else if (now === 'custom') b.ctl.append(hook(subLine(D.mix), 'feel-mix'));
    return { el: b.el, said: `${b.said} ${Object.values(D.feels).join(' ')}`.toLowerCase(), key: 'motionPersonality.feel', block: b };
  };

  /** A button that opens the picker keyed `key`. */
  const pickButton = (key: string, hookName: string, id: string, now: string, aria: string, set: boolean, disabled = false): HTMLButtonElement => {
    const btn = hook(h('button', 'p3-btn p3-btn-page p3-pick'), hookName);
    btn.type = 'button';
    btn.id = id;
    if (set) btn.dataset.set = 'true';
    btn.setAttribute('aria-expanded', String(openPick === key));
    btn.setAttribute('aria-label', aria);
    btn.append(h('span', 'p3-btn-label', now), glyph('chev'));
    btn.disabled = disabled;
    btn.onclick = () => {
      const opening = openPick !== key;
      openPick = opening ? key : null;
      focusPick = opening;
      render();
    };
    return btn;
  };

  const easing = (): Item => {
    const b = leverBlock('motionPersonality.easingRoles', { label: MOTION_COPY.easingLabel, desc: MOTION_COPY.easingTip, group: true });
    const mode = currentMode;
    const curves = Object.entries(theme.motion.easing);
    const names = curves.map(([n]) => n);
    const rows = hook(h('div', 'p3-fillrows'), 'easing-rows');
    for (const r of theme.motion.easingRoles) {
      const brandCurve = r.curve;
      const ov = light() ? undefined : easingOverride(mode, r.role);
      const cur = ov ?? brandCurve;
      const id = `p3-easing-${r.role}`;
      const row = hook(h('div', 'p3-tweight p3-easing-row'), 'easing-row');
      row.dataset.role = r.role;
      const now = !light() && ov === undefined ? MOTION_COPY.autoLight(brandCurve) : cur;
      const btn = pickButton(r.role, 'easing-pick', id, now, `${MOTION_COPY.easingRow(r.role)}, ${modeLabel(mode)}: ${now}. Pick a value`, ov !== undefined);
      btn.dataset.role = r.role;
      row.append(plainLabel(`motion.easing-role.${r.role}`, MOTION_COPY.easingRow(r.role), id), btn);
      rows.append(row);
      if (openPick === r.role && !derived()) {
        const pk = valuePicker({
          name: MOTION_COPY.easingRow(r.role), token: `motion.easing-role.${r.role}`, modeLabel: modeLabel(mode), hint: MOTION_COPY.easingHint,
          current: names.indexOf(cur),
          values: curves.map(([n, bez], i) => ({
            v: i, label: n,
            sample: (e: HTMLElement) => { e.dataset.curve = n; e.append(curveSvg(bez)); },
          })),
          ...(light() ? {} : { reset: { label: MOTION_COPY.toAuto, enabled: ov !== undefined } }),
          // In a mode, Light's own curve is Auto: the legacy table never offered the self-map.
          onPick: (i) => edit('motionPersonality.easingRoles', () => setEasingRole(mode, r.role, light() || names[i] !== brandCurve ? names[i] : undefined)),
          onReset: () => edit('motionPersonality.easingRoles', () => setEasingRole(mode, r.role, undefined)),
          onClose: () => { openPick = null; render(); root.querySelector<HTMLElement>(`#${id}`)?.focus(); },
        });
        pickFocus = pk.focusCurrent;
        rows.append(pk.el);
      }
    }
    b.ctl.append(rows);
    return { el: b.el, said: `${b.said} ${theme.motion.easingRoles.map((r) => `${MOTION_COPY.easingRow(r.role)} motion.easing-role.${r.role}`).join(' ')}`.toLowerCase(), key: 'motionPersonality.easingRoles', block: b };
  };

  // ── Brand curves (#4571 PR 6, Q-ME6 A) ─────────────────────────────────────────────────────────
  const C = MOTION_COPY.curves;
  /** The last refusal the curve editor showed, by curve ('' for the add row), kept across a repaint. */
  let curveNo: { curve: string; text: string } | null = null;
  let addName = '';
  /** A handle coordinate to two places, so design.md stays legible. */
  const r2 = (n: number): number => Number(n.toFixed(2));
  /** The dot under a curve's plot (#5484): it crosses on the curve while a handle is dragged, again and again, and once after
   *  an edit, over the brand's own `duration.longest` in the mode in view. Never under reduced motion. */
  const curveRun = (name: string, b0: readonly number[]): { el: HTMLElement; follow: (b: readonly number[]) => void; once: (b: readonly number[]) => void; end: () => void } => {
    const el = hook(h('div', 'p3-curve-run'), 'curve-run');
    el.dataset.curve = name;
    el.setAttribute('aria-hidden', 'true');
    const dot = h('i');
    el.append(dot);
    let anim: Animation | null = null;
    const start = (b: readonly number[], iterations: number): void => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      anim?.cancel();
      anim = dot.animate([{ left: '0%' }, { left: '100%' }], { duration: durations().longest, easing: `cubic-bezier(${b.join(', ')})`, iterations });
      anim.onfinish = () => { anim = null; };
    };
    return {
      el,
      // The curve changes under the dot without starting it over, so a drag shows one run becoming another.
      // A drag that starts while the run after an edit is still playing takes over from it: only a run that repeats lasts a drag.
      follow: (b) => { if (anim?.effect?.getTiming().iterations === Infinity) anim.effect.updateTiming({ easing: `cubic-bezier(${b.join(', ')})` }); else start(b, Infinity); },
      once: (b) => start(b, 1),
      end: () => { anim?.cancel(); anim = null; },
    };
  };
  /** One curve's editor: its plot with two handles, dragged or moved by the arrow keys. Every move asks the engine
   *  first; a refused move keeps the handle where it was and shows the engine's message. A drag writes on release. */
  const curveEditor = (name: string, b0: readonly number[], readOnly: boolean, say: (t: string | null) => void): HTMLElement => {
    const box = h('div', 'p3-curve-plot');
    const run = curveRun(name, b0);
    const svg = document.createElementNS(SVGNS, 'svg');
    svg.setAttribute('viewBox', '-25 -25 150 150');
    svg.setAttribute('class', 'p3-curve-edit');
    const mk = (tag: string, a: Record<string, string>): SVGElement => {
      const e = document.createElementNS(SVGNS, tag);
      for (const [k, v] of Object.entries(a)) e.setAttribute(k, v);
      svg.append(e);
      return e;
    };
    mk('path', { d: 'M0,0 L0,100 L100,100 L100,0 Z', fill: 'none', stroke: 'currentColor', 'stroke-opacity': '0.35', 'stroke-width': '1' });
    const arms = [mk('path', { stroke: 'currentColor', 'stroke-width': '1.5' }), mk('path', { stroke: 'currentColor', 'stroke-width': '1.5' })];
    const line = mk('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': '3', 'stroke-linecap': 'round' });
    let b = [...b0];
    // Each handle's hit area is a transparent circle of radius 16, at least 24 px across (WCAG 2.5.8), and paints
    // nothing. Both hit areas come first in the DOM and both drawn handles after them, so a drawn handle is always on
    // top of the other handle's hit area: a press on a handle's own dot takes that handle, however near the two are.
    const hits = readOnly ? [] : [0, 1].map((i) => {
      const t = hook(mk('circle', { r: '16', class: 'p3-curve-hit', fill: 'transparent', 'aria-hidden': 'true' }) as unknown as HTMLElement, 'curve-hit');
      t.dataset.curve = name;
      t.dataset.handle = String(i + 1);
      return t;
    });
    const handles = [0, 1].map((i) => {
      const c = hook(mk('circle', { r: '6', class: 'p3-curve-handle' }) as unknown as HTMLElement, 'curve-handle');
      c.dataset.curve = name;
      c.dataset.handle = String(i + 1);
      if (!readOnly) { c.setAttribute('tabindex', '0'); c.setAttribute('role', 'slider'); c.setAttribute('aria-label', C.handle(name, i + 1)); c.setAttribute('aria-valuemin', '0'); c.setAttribute('aria-valuemax', '1'); }
      return c;
    });
    const draw = (): void => {
      const P = (x: number, y: number): string => `${x * 100},${100 - y * 100}`;
      line.setAttribute('d', `M${P(0, 0)} C${P(b[0]!, b[1]!)} ${P(b[2]!, b[3]!)} ${P(1, 1)}`);
      arms[0]!.setAttribute('d', `M${P(0, 0)} L${P(b[0]!, b[1]!)}`);
      arms[1]!.setAttribute('d', `M${P(1, 1)} L${P(b[2]!, b[3]!)}`);
      handles.forEach((c, i) => {
        for (const e of [c, hits[i]]) { e?.setAttribute('cx', String(b[i * 2]! * 100)); e?.setAttribute('cy', String(100 - b[i * 2 + 1]! * 100)); }
        // A slider's value is one number (ARIA 1.2 requires it): the handle's x, in [0, 1]. The text gives x and y.
        if (!readOnly) c.setAttribute('aria-valuenow', String(b[i * 2]));
        c.setAttribute('aria-valuetext', `x ${b[i * 2]!.toFixed(2)}, y ${b[i * 2 + 1]!.toFixed(2)}`);
      });
    };
    /** Move handle `i` to (x, y) if the engine takes the curve so moved. */
    const tryMove = (i: number, x: number, y: number): boolean => {
      const next = [...b];
      next[i * 2] = r2(x);
      next[i * 2 + 1] = r2(y);
      const no = curveRefusal(name, next);
      say(no);
      if (no !== null) return false;
      b = next;
      draw();
      run.follow(b);
      return true;
    };
    const commit = (): void => { if (b.some((v, k) => v !== b0[k])) { const nb = [...b]; runCurve = name; edit('motionPersonality.curves', () => { setCurve(name, nb); }); } };
    draw();
    box.append(svg, run.el);
    if (runCurve === name) { runCurve = null; requestAnimationFrame(() => run.once(b0)); }
    if (readOnly) return box;
    handles.forEach((c, i) => {
      // A press on the drawn handle or on its hit area drags the handle; the handle holds the pointer until release.
      const press = (e: PointerEvent): void => {
        e.preventDefault();
        c.setPointerCapture(e.pointerId);
        const m = svg.getScreenCTM()?.inverse();
        const move = (ev: PointerEvent): void => {
          if (!m) return;
          const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m);
          tryMove(i, pt.x / 100, (100 - pt.y) / 100);
        };
        const was = [...b];
        const stop = (): void => { c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', cancel); run.end(); };
        const up = (): void => { stop(); commit(); };
        // A drag the browser takes away (a touch it turns into a gesture) writes nothing: the handle goes back to where it was.
        const cancel = (): void => { stop(); b = was; say(null); draw(); };
        c.addEventListener('pointermove', move);
        c.addEventListener('pointerup', up);
        c.addEventListener('pointercancel', cancel);
      };
      c.addEventListener('pointerdown', press);
      hits[i]!.addEventListener('pointerdown', press);
      c.addEventListener('keydown', (e) => {
        const step = e.shiftKey ? 0.1 : 0.01;
        const d = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] } as Record<string, number[]>)[e.key];
        if (!d) return;
        e.preventDefault();
        if (tryMove(i, b[i * 2]! + d[0]!, b[i * 2 + 1]! + d[1]!)) commit();
      });
    });
    return box;
  };

  const curves = (): Item => {
    const b = leverBlock('motionPersonality.curves', { label: C.label, desc: C.tip, group: true });
    const readOnly = !light();
    if (readOnly && !derived()) b.ctl.append(hook(stateLine(C.brandWide), 'curves-brand-wide'));
    const list = hook(h('div', 'p3-presets'), 'curve-rows');
    /** The engine's refusal under the row it was made in, kept until the next move the engine takes. */
    const refusal = (key: string): { el: HTMLElement; say: (t: string | null) => void } => {
      const el = hook(h('p', 'p3-state p3-state-warn'), 'curve-refusal');
      el.setAttribute('role', 'alert');
      el.dataset.curve = key;
      const show = (t: string | null): void => { curveNo = t === null ? null : { curve: key, text: t }; el.hidden = t === null; el.replaceChildren(...(t === null ? [] : [glyph('warn'), h('span', undefined, t)])); };
      show(curveNo?.curve === key ? curveNo.text : null);
      return { el, say: show };
    };
    const own = Object.entries(brandCurves());
    for (const [name, bez] of own) {
      const row = hook(h('div', 'p3-preset'), 'curve-row');
      row.dataset.curve = name;
      const head = h('div', 'p3-preset-head');
      head.append(nameNote(`motion.easing.${name}`, name));
      const no = refusal(name);
      if (!readOnly) {
        const rm = hook(h('button', 'p3-btn p3-btn-page'), 'curve-remove');
        rm.type = 'button';
        rm.dataset.curve = name;
        rm.setAttribute('aria-label', `${C.remove} ${name}`);
        rm.append(h('span', 'p3-btn-label', C.remove));
        rm.onclick = () => { const t = curveRefusal(name, undefined); if (t !== null) { no.say(t); return; } curveNo = null; edit('motionPersonality.curves', () => { setCurve(name, undefined); }); };
        head.append(rm);
      }
      const body = h('div', 'p3-curve-body');
      body.append(curveEditor(name, bez, readOnly, no.say));
      const nums = h('div', 'p3-curve-nums');
      ['x1', 'y1', 'x2', 'y2'].forEach((k, i) => {
        const id = `p3-curve-${name}-${k}`;
        const f = textField(id, 'curve-num', { mono: true, label: `${name}, ${k}`, onCommit: (v, field) => {
          const next = [...bez];
          next[i] = v.trim() === '' ? NaN : Number(v);
          const t = curveRefusal(name, next);
          if (t !== null) { no.say(t); field.value = String(bez[i]); return; }
          curveNo = null;
          runCurve = name;
          edit('motionPersonality.curves', () => { setCurve(name, next); });
        } });
        f.el.dataset.curve = name;
        f.el.dataset.k = k;
        f.el.inputMode = 'decimal';
        f.el.disabled = readOnly;
        f.set(String(bez[i]));
        const cell = h('div', 'p3-field');
        cell.append(h('label', 'p3-fill-name', k), f.el);
        (cell.firstChild as HTMLLabelElement).htmlFor = id;
        nums.append(cell);
      });
      body.append(nums);
      row.append(head, body, no.el);
      list.append(row);
    }
    b.ctl.append(list);
    if (!readOnly) {
      const add = h('div', 'p3-curve-add');
      const no = refusal('');
      const f = textField('p3-curve-add-name', 'curve-add-name', { mono: true, label: C.name, onInput: (v) => { addName = v; } });
      const named = h('div', 'p3-field');
      const lab = h('label', 'p3-field-label', C.name);
      lab.htmlFor = f.el.id;
      named.append(lab, f.el);
      f.set(addName);
      // #6335: the field the message is about says so, and names it, until the next name that is taken.
      no.el.id = 'p3-curve-add-refusal';
      const mark = (bad: boolean): void => {
        if (bad) { f.el.setAttribute('aria-invalid', 'true'); f.el.setAttribute('aria-describedby', no.el.id); }
        else { f.el.removeAttribute('aria-invalid'); f.el.removeAttribute('aria-describedby'); }
      };
      mark(!no.el.hidden);
      const go = (): void => {
        const n = addName.trim();
        const t = Object.prototype.hasOwnProperty.call(brandCurves(), n) ? C.taken(n) : curveRefusal(n, theme.motion.easing.standard);
        if (t !== null) { no.say(t); mark(true); return; }
        curveNo = null;
        addName = '';
        edit('motionPersonality.curves', () => { setCurve(n, theme.motion.easing.standard); });
      };
      f.el.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      add.append(named, addRowButton('curve-add', C.add, go));
      b.ctl.append(add, subLine(C.starts), no.el);
    }
    return { el: b.el, said: `${b.said} ${own.map(([n]) => n).join(' ')}`.toLowerCase(), key: 'motionPersonality.curves', block: b };
  };

  // ── Presets (#4571) ──────────────────────────────────────────────────────────────────────────────
  const P = MOTION_COPY.presets;
  /** The duration steps in the mode in view (a mode's tempo re-derives them). */
  const durations = (): Record<string, number> => theme.motion.motionByMode?.[currentMode]?.duration ?? theme.motion.duration;
  /** The curve a role uses in the mode in view. */
  const roleCurve = (role: string): string =>
    theme.motion.easingRolesByMode?.[currentMode]?.[role] ?? theme.motion.easingRoles.find((r) => r.role === role)?.curve ?? 'standard';
  /** What a target resolves to, in grey beside its token name: `300ms`, a curve's name, a spring's settle time. */
  const resolved = (path: string): string => {
    const [kind, name] = [path.slice(0, path.indexOf('.')), path.slice(path.indexOf('.') + 1)];
    if (kind === 'duration') return `${durations()[name] ?? '?'}ms`;
    if (kind === 'spring-duration') return `${theme.motion.springSettle[name] ?? '?'}ms`;
    if (kind === 'easing-role') return roleCurve(name);
    if (kind === 'spring') return `${theme.motion.springSettle[name] ?? '?'}ms`;
    if (kind === 'delay') return `${theme.motion.delay[name] ?? '?'}ms`;
    return '';
  };
  /** A target's curve, for its sample: a role's curve in the mode, a curve's own; null for a spring. */
  const bezierOf = (path: string): readonly number[] | null => {
    if (path.startsWith('easing-role.')) return theme.motion.easing[roleCurve(path.slice('easing-role.'.length))] ?? null;
    if (path.startsWith('easing.')) return theme.motion.easing[path.slice('easing.'.length)] ?? null;
    return null;
  };

  /** One slot: its name, a button with the token and its value, and its picker when open. */
  const slotControl = (preset: string, half: PresetHalf, slot: PresetSlot, now: string | null, easingNow: string, readOnly: boolean, into: HTMLElement, phone = false): void => {
    const key = `${preset}/${half}/${slot}${phone ? '/phone' : ''}`;
    const id = `p3-preset-${preset}-${half}-${slot}${phone ? '-phone' : ''}`;
    const set = (phone && slot !== 'delay' ? phoneSlotSet(preset, half, slot) : presetSlotSet(preset, half, slot)) !== undefined;
    const slotName = P.slot[slot].toLowerCase() as PresetSlot;
    const title = phone ? PHONE_COPY.title(preset, half === 'exit', slotName) : P.title(preset, half, slotName);
    const shown = now === null ? P.noDelay : [now, resolved(now)].filter(Boolean).join(' · ');
    const cell = hook(h('div', 'p3-tweight p3-preset-slot'), 'preset-slot');
    cell.dataset.slot = slot;
    // The easing rows' label (QA-B2): the slot's name first, its token under it.
    const token = `motion.preset.${preset}${half === 'exit' ? '.exit' : ''}.${slot}`;
    const name = plainLabel(token, P.slot[slot], id);
    const btn = pickButton(key, phone ? 'preset-phone-pick' : 'preset-pick', id, shown, `${title}: ${shown}. Pick a value`, set, readOnly);
    btn.dataset.preset = preset;
    btn.dataset.half = half;
    btn.dataset.slot = slot;
    btn.dataset.path = now ?? '';
    cell.append(name, btn);
    into.append(cell);
    if (openPick !== key || readOnly) return;
    const targets: SlotTarget[] = phone && slot !== 'delay' ? phoneSlotTargets(theme.motion)[slot] : slot === 'duration' ? durationTargetsFor(theme.motion, easingNow)
      : slot === 'easing' ? presetSlotTargets(theme.motion).easing : presetSlotTargets(theme.motion).delay;
    const values: PickerValue[] = targets.map((t, i) => ({
      v: i + 1, label: t.path, group: P.groups[t.group],
      // The sample: what the target resolves to in the mode in view, and its curve where it has one.
      sample: (e: HTMLElement) => { e.dataset.path = t.path; e.append(h('span', 'p3-preset-resolved', resolved(t.path))); const b = bezierOf(t.path); if (b) e.append(curveSvg(b)); },
    }));
    // "No delay" is the slot unset: v 0 resets it.
    // An even exit follows the opening's delay, and unsetting the slot would leave it there, so "None" isn't offered then.
    const followsDelay = half === 'exit' && EVEN_EXIT_PRESETS.includes(preset) && (theme.motion.presets.find((x) => x.preset === preset)?.delay ?? null) !== null;
    if (slot === 'delay' && !followsDelay) values.unshift({ v: 0, label: P.noDelay, group: P.groups.delay, sample: (e) => { e.dataset.path = ''; e.append(h('span', 'p3-preset-resolved', P.noDelayNote)); } });
    const cur = now === null ? 0 : targets.findIndex((t) => t.path === now) + 1;
    const point = (path: string | undefined): void => (phone && slot !== 'delay' ? editPhone(preset, half, () => setPhoneSlot(preset, half, slot, path))
      : editPreset(preset, half, () => setPresetSlot(preset, half, slot, path)));
    const pk = valuePicker({
      name: title, token, modeLabel: modeLabel(currentMode), hint: phone && slot !== 'delay' ? PHONE_COPY.hint[slot] : P.hint[slot],
      current: cur, values,
      reset: { label: P.reset, enabled: set },
      onPick: (v) => point(v === 0 ? undefined : targets[v - 1]!.path),
      onReset: () => point(undefined),
      onClose: () => { openPick = null; render(); root.querySelector<HTMLElement>(`#${id}`)?.focus(); },
    });
    pickFocus = pk.focusCurrent;
    into.append(pk.el);
  };

  /** A preset's On phones disclosure (Q-MH7 A, #1756), its closing half's slots under its own. */
  const onPhones = (preset: string, readOnly: boolean, row: HTMLElement): void => {
    const open = phonesOpen.has(preset), set = phoneIsSet(preset);
    const head = h('div', 'p3-preset-head');
    const toggle = hook(h('button', 'p3-btn p3-btn-page p3-preset-exit-toggle'), 'preset-phone-toggle');
    toggle.type = 'button';
    toggle.dataset.preset = preset;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.append(glyph(open ? 'chev' : 'chevr'), h('span', 'p3-btn-label', PHONE_COPY.label));
    toggle.onclick = () => { if (open) phonesOpen.delete(preset); else phonesOpen.add(preset); render(); };
    head.append(toggle);
    if (set) head.append(hook(h('span', 'p3-preset-tag', PHONE_COPY.set), 'preset-phone-set'));
    if (set && !readOnly) {
      const reset = hook(h('button', 'p3-btn p3-btn-page'), 'preset-phone-reset');
      reset.type = 'button';
      reset.dataset.preset = preset;
      reset.setAttribute('aria-label', PHONE_COPY.reset(preset));
      reset.append(h('span', 'p3-btn-label', P.reset));
      reset.onclick = () => editPhone(preset, 'own', () => resetPhone(preset));
      head.append(reset);
    }
    row.append(head);
    if (!open) return;
    const body = hook(h('div', 'p3-preset-exit'), 'preset-phone');
    body.append(subLine(PHONE_COPY.says));
    const p = motionOnPhone(theme.motion).presets.find((x) => x.preset === preset)!;
    for (const half of p.exit ? ['own', 'exit'] as const : ['own'] as const) {
      if (half === 'exit') body.append(h('p', 'p3-sub', PHONE_COPY.exit));
      const paths = slotPathsOf(half === 'exit' ? p.exit! : p), slots = h('div', 'p3-fillrows p3-preset-slots');
      for (const slot of ['duration', 'easing'] as const) slotControl(preset, half, slot, paths[slot], paths.easing, readOnly, slots, true);
      body.append(slots);
    }
    row.append(body);
  };

  const presets = (): Item => {
    const s = section('Presets');
    // Named for its section, so the promoted ⓘ reads "About Presets" (BG1 A); search still finds "Motion presets",
    // the manifest's label, through the block's words.
    const b = leverBlock('motionPersonality.presets', { label: s.title, group: true });
    const readOnly = !light();
    if (readOnly && !derived()) b.ctl.append(hook(stateLine(P.brandWide), 'presets-brand-wide'));
    const advisories = presetAdvisories(theme.motion, currentMode);
    const list = hook(h('div', 'p3-presets'), 'preset-rows');
    const said: string[] = [];
    for (const p of theme.motion.presets) {
      const row = hook(h('div', 'p3-preset'), 'preset-row');
      row.dataset.preset = p.preset;
      // The preset's name is the group's heading (L2, as Surfaces & fills' subgroups are), its source and reset under it.
      row.append(h('h3', p.preset === theme.motion.presets[0]?.preset ? 'p3-rows-sub p3-rows-sub-first' : 'p3-rows-sub', p.preset));
      const head = h('div', 'p3-preset-head');
      const src = easingSourceOf(p);
      const tag = hook(h('span', 'p3-preset-tag', 'follows' in src ? P.follows(src.follows) : P.fixed), 'preset-source');
      tag.dataset.source = 'follows' in src ? 'follows' : 'fixed';
      head.append(tag);
      const anySet = presetIsOwn(p.preset);
      if (anySet && !readOnly) {
        const reset = hook(h('button', 'p3-btn p3-btn-page'), 'preset-reset');
        reset.type = 'button';
        reset.dataset.preset = p.preset;
        reset.setAttribute('aria-label', `${P.reset} ${p.preset}`);
        reset.append(h('span', 'p3-btn-label', P.reset));
        reset.onclick = () => editPreset(p.preset, 'own', () => resetPreset(p.preset));
        head.append(reset);
      }
      row.append(head);
      const slots = h('div', 'p3-fillrows p3-preset-slots');
      const paths = slotPathsOf(p);
      for (const slot of ['duration', 'easing', 'delay'] as const) slotControl(p.preset, 'own', slot, paths[slot], paths.easing, readOnly, slots);
      row.append(slots);
      for (const a of advisories.filter((x) => x.preset === p.preset && x.half === 'own')) row.append(hook(stateLine(advisoryWords(p.preset, a.code), 'warn'), 'preset-advisory'));
      if (p.exit) {
        const open = exitsOpen.has(p.preset);
        const toggle = hook(h('button', 'p3-btn p3-btn-page p3-preset-exit-toggle'), 'preset-exit-toggle');
        toggle.type = 'button';
        toggle.dataset.preset = p.preset;
        toggle.setAttribute('aria-expanded', String(open));
        toggle.append(glyph(open ? 'chev' : 'chevr'), h('span', 'p3-btn-label', P.exit));
        toggle.onclick = () => { if (open) exitsOpen.delete(p.preset); else exitsOpen.add(p.preset); render(); };
        row.append(toggle);
        const exitAdv = advisories.filter((x) => x.preset === p.preset && x.half === 'exit');
        if (open) {
          const body = hook(h('div', 'p3-preset-exit'), 'preset-exit');
          const xp = slotPathsOf(p.exit);
          const exitSet = getPath(brandState, `motionPersonality.presets.${p.preset}.exit`) !== undefined;
          if (!exitSet) body.append(subLine(EVEN_EXIT_PRESETS.includes(p.preset) ? P.followsEntranceEven : P.followsEntrance));
          const xs = h('div', 'p3-fillrows p3-preset-slots');
          for (const slot of ['duration', 'easing', 'delay'] as const) slotControl(p.preset, 'exit', slot, xp[slot], xp.easing, readOnly, xs);
          body.append(xs);
          row.append(body);
        }
        // An exit's advisory shows with its disclosure closed too, so an objection is never hidden.
        for (const a of exitAdv) row.append(hook(stateLine(`${P.exit}: ${advisoryWords(p.preset, a.code)}`, 'warn'), 'preset-advisory'));
      }
      onPhones(p.preset, readOnly, row);
      list.append(row);
      said.push(p.preset);
    }
    b.ctl.append(list);
    const phones = leverOf('motionPersonality.phonePresets');
    return { el: b.el, said: `${b.said} ${s.title} ${said.join(' ')} ${phones?.label ?? ''} ${phones?.description ?? ''} ${PHONE_COPY.says}`.toLowerCase(), key: 'motionPersonality.presets', block: b };
  };

  // ── the sections ──────────────────────────────────────────────────────────────────────────────
  const sectionShell = (title: string, desc: string | undefined, i: number): HTMLElement => {
    const el = hook(h('section', 'p3-lsec'), 'lever-section');
    el.id = `p3-lsec-motion-${i}`;
    const head = h('div', 'p3-lsec-head');
    const t = h('h2', 'p3-lsec-title', title);
    t.id = `${el.id}-t`;
    head.append(t);
    if (desc) head.append(h('p', 'p3-lsec-desc', desc));
    el.append(head);
    return el;
  };

  const shape = (): string => JSON.stringify([currentMode, details, !!searchQuery.trim(), openPick, [...exitsOpen], [...phonesOpen], lastError && lastEdited,
    getPath(brandState, 'motionPersonality'), light() ? null : [tempoOverride(currentMode), getPath(brandState, `modeLevers.${currentMode}.easings`)]]);

  /** A preset advisory's words. An exit timed like its opening by default (`expand`) is only objected to when longer. */
  const advisoryWords = (preset: string, code: string): string =>
    P.advisory[code === 'exit-not-shorter' && EVEN_EXIT_PRESETS.includes(preset) ? 'exit-longer' : code] ?? code;

  /** The first view: Speed and Feel, the presets, and the way to the details. */
  const front = (): HTMLElement[] => {
    const mot = section('Motion');
    const m = sectionShell(mot.title, mot.desc, 0);
    const t = tempo();
    const fl = feel();
    wall = motionWall({
      editable: light(),
      advisory: (half, code, preset) => `${half === 'exit' ? `${P.exit}: ` : ''}${advisoryWords(preset, code)}`,
      onStep: (preset, half, path) => editPreset(preset, half, () => setPresetSlot(preset, half, 'duration', path)),
      onReset: (preset) => editPreset(preset, 'own', () => resetPreset(preset)),
      onDetails: (preset) => showDetails(true, preset),
      resetLabel: P.reset,
    }, (said) => { live.textContent = said; });
    const own = ownMotionValues();
    const dials = h('div', 'p3-mo-dials');
    dials.append(t.el, fl.el);
    const all = hook(h('button', 'p3-btn p3-btn-page p3-mo-nav p3-mo-all'), 'motion-details');
    all.type = 'button';
    all.append(h('span', 'p3-btn-label', DETAILS_COPY.open), glyph('chevr'));
    all.onclick = () => showDetails(true);
    m.append(dials, ...(own ? [hook(subLine(DIALS_COPY.own(own)), 'motion-own-values')] : []), wall.el, all);
    items.push(t, fl);
    return [h('p', 'p3-intro', PAGE.intro), m];
  };
  /** The details' way back, and their title. */
  const detailsHead = (): HTMLElement[] => {
    const D = DETAILS_COPY;
    const head = h('div', 'p3-mo-dhead');
    const back = hook(h('button', 'p3-btn p3-btn-ghost p3-mo-nav'), 'motion-details-back');
    back.type = 'button';
    back.setAttribute('aria-label', D.backLabel);
    back.append(glyph('chevl'), h('span', 'p3-btn-label', D.back));
    back.onclick = () => showDetails(false);
    head.append(back, hook(h('p', 'p3-mo-dtitle', D.open), 'motion-details-title'));
    return [head];
  };
  /** Every setting the first view leaves out: the presets slot by slot, the curves, the tracks, and the tables to read. */
  const detailSections = (searching: boolean): HTMLElement[] => {
    const D = DETAILS_COPY;
    const pre = section('Presets');
    const ps = sectionShell(pre.title, pre.desc, 1);
    const pr = presets();
    ps.append(pr.el);
    // The Presets title says it once (owner, 2026-11-27): the lever's own label, "Motion presets", stays in the
    // manifest for wherever settings are listed on their own, and its info button moves up beside the title.
    promoteLever(ps, pr.block);
    const cs = sectionShell(D.curves.title, D.curves.desc, 2);
    const ez = easing(), cv = curves();
    cs.append(ez.el, cv.el);
    items.push(pr, ez, cv);
    if (searching) return [ps, cs];
    const ts = sectionShell(D.tracks.title, D.tracks.desc, 3);
    /** A track edit plays on the pattern it was made on, whatever preset it moves to. */
    const track = (pattern: string, write: () => void): void => { motionView.pattern = pattern; edit('motionPersonality.patterns', write); };
    ts.append(motionTracks(light() ? {
      field: (p, k, f, v) => track(p, () => setTrackField(p, k, f, v)),
      everywhere: (p, from, to) => track(p, () => presetEverywhere(theme.motion, from, to)),
      reset: (p, k) => track(p, () => resetTrack(p, k)),
    } : null, !light() && !derived()));
    const rs = sectionShell(D.reference.title, D.reference.desc, 4);
    rs.append(motionReference());
    return [ps, cs, ts, rs];
  };
  const nextRow = (): HTMLElement => {
    const next = hook(h('button', 'p3-btn p3-btn-page p3-next'), 'motion-continue');
    next.type = 'button';
    next.append(h('span', 'p3-btn-label', MOTION_COPY.next), glyph('chevr'));
    next.onclick = () => setPage(pageOfTab('layout'));
    const nr = h('div', 'p3-nextrow');
    nr.append(next);
    return nr;
  };
  /** Show the details, at `preset`'s row where one is named, or go back to the presets. Focus goes where the viewer went. */
  const showDetails = (on: boolean, preset?: string): void => {
    details = on;
    openPick = null;
    render();
    host.scrollTop = 0;
    const to = !on ? root.querySelector<HTMLElement>('[data-p3="motion-details"]')
      : preset ? root.querySelector<HTMLElement>(`#p3-preset-${preset}-own-duration`) : root.querySelector<HTMLElement>('[data-p3="motion-details-back"]');
    if (preset) to?.closest('.p3-preset')?.scrollIntoView({ block: 'start' });
    to?.focus({ preventScroll: true });
  };

  const render = (): void => {
    const { had, key: focusKey, again } = keepFocus(root);
    // A track's question and its Reset go once they are used, so focus stays in that track: the same control, else its preset.
    const track = focusKey ? had?.closest<HTMLElement>('[data-p3="motion-track-panel"]')?.dataset.motionTrack : undefined;
    const inTrack = (): HTMLElement | null => {
      const p = root.querySelector(`[data-p3="motion-track-panel"][data-motion-track="${track}"]`);
      return p?.querySelector<HTMLElement>(`[data-p3="${focusKey}"]`) ?? p?.querySelector<HTMLElement>('[data-p3="motion-track-preset"]') ?? null;
    };
    // A preset's Reset goes too, and another preset may have one: focus stays in the row it was pressed in, never on the next
    // preset's Reset, which a second press would use (#1756).
    const resetIn = focusKey === 'preset-phone-reset' || focusKey === 'preset-reset' ? had?.dataset.preset : undefined;
    const inRow = (): HTMLElement | null => root.querySelector<HTMLElement>(`[data-p3="${focusKey}"][data-preset="${resetIn}"]`)
      ?? root.querySelector<HTMLElement>(focusKey === 'preset-reset' ? `#p3-preset-${resetIn}-own-duration` : `[data-p3="preset-phone-toggle"][data-preset="${resetIn}"]`);
    const scrollTop = host.scrollTop;
    shapeKey = shape();
    items = [];
    pickFocus = null;
    wall = null;
    // Search reaches every setting, so while it runs both views are drawn, the details after the first.
    const searching = !!searchQuery.trim();
    const parts: HTMLElement[] = [...(details && !searching ? detailsHead() : front()), ...(details || searching ? detailSections(searching) : []), ...(details && !searching ? [] : [nextRow()])];
    root.replaceChildren(...parts);
    for (const it of items) it.block.setRefused(!!lastError && !!lastEdited && it.key === lastEdited);
    filter();
    if (focusPick && pickFocus) { focusPick = false; (pickFocus as () => void)(); }
    else if (focusKey) (track ? inTrack() : resetIn ? inRow() : again())?.focus({ preventScroll: true });
    if (host.scrollTop !== scrollTop) host.scrollTop = scrollTop;
  };

  const filter = (): void => filterLevers(root, items);

  cleanups.push(subscribe('brand', () => {
    if (shape() !== shapeKey) { render(); return; }
    for (const it of items) it.block.setRefused(!!lastError && !!lastEdited && it.key === lastEdited);
  }));
  cleanups.push(onView(() => {
    if (details) { render(); return; }
    const { key, again } = keepFocus(root); wall?.sync(); if (key) again()?.focus({ preventScroll: true });
  }));
  cleanups.push(subscribe('mode', () => { openPick = null; curveNo = null; render(); }));
  cleanups.push(subscribe('search', () => { if (shape() !== shapeKey) render(); else filter(); }));
  cleanups.push(() => { if (searchQuery.trim()) setSearchHits(null); });
  render();
};

