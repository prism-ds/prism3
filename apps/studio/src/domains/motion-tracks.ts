/**
 * Motion's track settings (#4571 PR 5, §4.3; moved to All details by #5484, Q-MO7 A): one pattern at a time, and for each of its
 * tracks the preset it plays on, a slide's distance, a scale's start and what it does under reduced motion.
 *
 * Every list is the engine's own (`trackTargets`, the resolved presets), its value marked as the default. A preset change asks
 * the one question: this element only (a track override), or the preset everywhere it plays (a lever change, with its reach).
 * Distance, scale and the reduced kind are the element's own, so they are always an override. Tracks are brand-wide (§4.1), so
 * outside Light every control is held, under one line saying why.
 *
 * THE PATTERN CHOSEN HERE IS THE STAGE'S. Choosing one shows it there, and an edit plays it.
 */
import { MOTION_PATTERNS, reducedKindOf, trackKey, trackTargets, type MotionPattern, type MotionTrack } from '@prism3/engine';
import { currentMode, theme } from '../state/store';
import { choosePattern, homePattern, motionView } from '../state/motion-view';
import { everywhereReach, trackSet, type TrackField } from '../state/track-input';
import { sideOf } from '../preview/motion-context';
import { patternLabel } from '../preview/motion';
import { caret, h, hook } from '../shell/dom';
import { trackTiming } from '../preview/sections/motion-stage';
import { stateLine } from '../ui/lever-kit';
import { TRACK_COPY as C } from '../ui/motion-words';

export type TrackWrites = {
  readonly field: (pattern: string, track: string, field: TrackField, v: string | number | undefined) => void;
  readonly everywhere: (pattern: string, from: string, to: string) => void;
  readonly reset: (pattern: string, track: string) => void;
};

const button = (role: string, label: string, go: () => void): HTMLButtonElement => {
  const b = hook(h('button', 'p3-btn p3-btn-page'), role);
  b.type = 'button';
  b.append(h('span', 'p3-btn-label', label));
  b.onclick = go;
  return b;
};
const select = (role: string, opts: readonly (readonly [string, string])[], cur: string, on: (v: string) => void): HTMLSelectElement => {
  const x = hook(h('select', 'p3-select'), role);
  for (const [v, l] of opts) { const o = h('option', undefined, l); o.value = v; o.selected = v === cur; x.append(o); }
  x.onchange = () => on(x.value);
  return x;
};

/** One track's controls. `w` null: held. */
const trackPanel = (pat: MotionPattern, t: MotionTrack, w: TrackWrites | null): HTMLElement => {
  const mo = theme.motion, side = sideOf(theme);
  const key = trackKey(t);
  const engine = MOTION_PATTERNS.find((p) => p.name === pat.name);
  const base = engine?.tracks.find((x) => trackKey(x) === key) ?? t;
  const write = (f: TrackField, v: string | number | undefined): void => w?.field(pat.name, key, f, v);
  const label = `${t.element} · ${t.property}`;
  const box = hook(h('div', 'p3-mo-track'), 'motion-track-panel');
  box.dataset.motionTrack = key;
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);
  const head = h('div', 'p3-mo-tweak-head');
  head.append(h('b', undefined, label));
  if (w && Object.keys(trackSet(pat.name, key) ?? {}).length) {
    const r = button('motion-track-reset', C.reset, () => w.reset(pat.name, key));
    r.setAttribute('aria-label', `${C.reset} ${label}`);
    head.append(r);
  }
  const fields = h('div', 'p3-mo-track-fields');
  box.append(head, fields);
  const field = <T extends HTMLSelectElement | HTMLInputElement>(name: string, c: T, wide = false): T => {
    const l = h('label', `p3-mo-track-field${wide ? ' p3-mo-track-wide' : ''}`);
    l.append(h('span', 'p3-sub', name), c instanceof HTMLSelectElement ? caret(c) : c);
    c.disabled = !w;
    fields.append(l);
    return c;
  };
  const num = (role: string, v: number | undefined, ok: (n: number) => boolean, f: TrackField, dflt?: number): HTMLInputElement => {
    const x = hook(h('input', 'p3-text-input'), role);
    x.type = 'number';
    x.value = v === undefined ? '' : String(v);
    if (dflt !== undefined) x.placeholder = String(dflt);
    x.onchange = () => {
      const n = Number(x.value);
      if (x.value === '' || n === dflt) write(f, undefined);
      else if (ok(n)) write(f, n);
      else x.value = v === undefined ? '' : String(v);
    };
    return x;
  };

  // The preset: every half the engine lets this pattern's half play on (an entrance not on an exit half, an exit not on
  // an arriving preset's entering half).
  const arriving = new Set(mo.presets.filter((p) => p.exit).map((p) => p.preset));
  const paths = mo.presets.flatMap((p) => [p.preset, ...(p.exit ? [`${p.preset}.exit`] : [])])
    .filter((p) => (pat.half === 'enter' ? !p.endsWith('.exit') : pat.half === 'exit' ? !arriving.has(p) : true));
  const ask = h('div', 'p3-mo-track-ask');
  ask.hidden = true;
  const close = (): void => { ask.hidden = true; ask.replaceChildren(); };
  const presetSel = field(C.preset, select('motion-track-preset', paths.map((p) => [p, p === base.preset ? C.dflt(p) : p] as const), t.preset, (v) => {
    close();
    if (v === t.preset || !w) return;
    // The patterns this edit actually re-times (#4705, owner decision A): an entering half's exits count only when the edit
    // moves the duration they follow.
    const reach = everywhereReach(mo, t.preset, v).length;
    const named = t.preset.replace(/\.exit$/, ' exit');
    // An edit that re-times no pattern is a no-op, so its button is disabled, for assistive tech too (#4723, owner decision B).
    const all = button('motion-track-everywhere', C.everywhere(named, reach), () => w.everywhere(pat.name, t.preset, v));
    all.disabled = reach === 0;
    const q = hook(h('p', 'p3-sub', C.ask(label, named)), 'motion-track-question');
    ask.append(q, button('motion-track-only', C.only(label), () => write('preset', v === base.preset ? undefined : `preset.${v}`)), all,
      button('motion-track-cancel', C.cancel, () => { presetSel.value = t.preset; close(); presetSel.focus(); }));
    ask.hidden = false;
  }));
  // A slide's distance: a token, never a typed number (#6777). Read from the resolved track, so a mode but Light shows the
  // brand's value read-only (§4.1).
  if (t.transform === 'slide') {
    const td = t.distance, bd = base.distance;
    const said = (d: MotionTrack['distance']): string => (!d || 'self' in d ? C.self : `${d.token} · ${side.distancePx(d.token)}px`);
    field(C.distance, select('motion-track-distance', [['', C.dflt(said(base.distance))], ...trackTargets().distance.map((d) => [d, said({ token: d })] as const)],
      td && 'token' in td && !(bd && 'token' in bd && bd.token === td.token) ? td.token : '', (v) => write('distance', v || undefined)), true);   // its longest choice needs the row
  }
  // A scale's start, above 0 and at most 1 (Q-PT10 A).
  if (t.transform === 'scale') field(C.scale, num('motion-track-scale', t.scale, (n) => n > 0 && n <= 1, 'scale', base.scale)).step = '0.01';
  // When it starts (Q-MH1 A, #1756): a named step, with the time it resolves to in the mode in view.
  const times = mo.motionByMode?.[currentMode]?.duration ?? mo.duration;
  const stagger = mo.motionByMode?.[currentMode]?.stagger ?? mo.stagger;
  // With no start of its own the track waits as its preset says, which is at once only where the preset has no delay.
  const presetDelay = trackTiming(mo, currentMode, t.preset).delayMs;
  const startWords = (a: string): string => (a === 'stagger' ? `${C.afterStagger} · ${stagger}ms` : `${C.afterStep(a.slice('duration.'.length))} · ${times[a.slice('duration.'.length)]}ms`);
  field(C.after, select('motion-track-after', [['', presetDelay ? C.afterPreset(presetDelay) : C.atOnce], ...trackTargets().after.map((a) => [a, startWords(a)] as const)], t.after ?? '', (v) => write('after', v || undefined)), true);
  // The reduced kind (Q-PT11 A), the engine's own marked.
  const dk = reducedKindOf(base, engine ?? pat);
  field(C.reduced, select('motion-track-reduced', trackTargets().reduced.map((k) => [k, k === dk ? C.dflt(k) : k] as const), reducedKindOf(t, pat),
    (v) => write('reduced', v === dk ? undefined : v)));
  box.append(ask);
  return box;
};

/** The pattern in view: the stage's, or the first one where the stage plays a preset no pattern uses. */
const patternNow = (): MotionPattern => {
  const all = theme.motion.patterns ?? [];
  const name = motionView.pattern ?? homePattern(all, motionView.preset);
  return all.find((p) => p.name === name) ?? all[0]!;
};

/** Track settings, for the pattern in view. */
export const motionTracks = (w: TrackWrites | null, brandWide: boolean): HTMLElement => {
  const box = hook(h('div', 'p3-mo-tracks'), 'motion-tracks');
  const pat = patternNow();
  if (brandWide) box.append(hook(stateLine(C.brandWide), 'tracks-brand-wide'));
  const l = h('label', 'p3-mo-track-field p3-mo-pattern');
  // A view choice: it writes nothing, so it stays live where the settings are read-only.
  l.append(h('span', 'p3-sub', C.pattern), caret(select('motion-track-pattern', (theme.motion.patterns ?? []).map((p) => [p.name, patternLabel(p.name)] as const), pat.name, (v) => choosePattern(theme.motion.patterns ?? [], v))));
  box.append(l, ...pat.tracks.map((t) => trackPanel(pat, t, w)));
  return box;
};
