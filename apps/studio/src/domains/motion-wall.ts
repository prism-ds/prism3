/**
 * Motion's wall (#5484, Q-MO1 A): the presets as tiles, each the stage's own scene, grouped by what a person does, and the chosen
 * tile's stepper, shorter or longer.
 *
 * A TILE PLAYS ONCE when a person points at it, reaches it with the keyboard, or presses it, and never under reduced motion
 * (Q-MO4 A). It is drawn by `tileScene`, so it plays the brand's resolved presets in the mode in view, as the stage does.
 * Pressing one chooses it (`choosePreset`), and the stage shows it. That is a view choice: it writes nothing, so the tiles
 * stay live where the settings are read-only.
 *
 * THE STEPPER moves one preset half one step along the engine's own scale (Q-MS2 A: never a typed number). A step that is the
 * half's default is written as a reset, so shorter then longer again leaves the brand byte for byte as it was. A half eased
 * by a spring plays for that spring's settle time and has no steps. An exit nobody set follows its entrance. Presets are
 * brand-wide (§4.1), so outside Light the stepper is held.
 *
 * THE FOUR PRESETS NO COMPONENT USES wait behind "4 more" (Q-MO6 A). Which are unused is read from the patterns the engine
 * resolved, less the general patterns no component plays (`PATTERNS_WITHOUT_COMPONENT`), so a brand that moves a component's
 * track onto one brings it out.
 */
import { MOTION_PRESET_DEFAULTS, motionOnPhone, PATTERNS_WITHOUT_COMPONENT, exitStepOf, presetAdvisories, presetSlotTargets, type Theme } from '@prism3/engine';
import { currentMode, theme } from '../state/store';
import { presetIsOwn } from '../state/feel-input';
import { presetSlotSet, type PresetHalf } from '../state/motion-input';
import { choosePreset, homePattern, motionView } from '../state/motion-view';
import { motionContext, sideOf } from '../preview/motion-context';
import { tileScene, trackTiming } from '../preview/sections/index';
import { glyph, h, hook, pickedMark } from '../shell/dom';
import { stateLine, subLine } from '../ui/lever-kit';
import { DETAILS_COPY, PHONE_COPY, PRESET_GROUPS, PRESET_SAYS, WALL_COPY as W } from '../ui/motion-words';

const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The bar's full length, in ms: the longest a preset plays at Standard by default is well inside it. */
const BAR_MS = 800;

export type WallOpts = {
  /** Whether presets can be edited here (Light). */
  readonly editable: boolean;
  /** The words of an advisory, by its code (the page's own copy). */
  readonly advisory: (half: PresetHalf, code: string, preset: string) => string;
  /** Point one half's duration at `path`, or reset it with `undefined`. */
  readonly onStep: (preset: string, half: PresetHalf, path: string | undefined) => void;
  readonly onReset: (preset: string) => void;
  /** Open the preset's own row under All details. */
  readonly onDetails: (preset: string) => void;
  readonly resetLabel: string;
};

/** Whether the four unused presets are shown: view state, kept for the session. */
let showUnused = false;

type Half = Pick<Theme['motion']['presets'][number], 'duration'>;
/** A half's step, or null where a spring times it. */
const stepOf = (x: Half): string | null => ('step' in x.duration ? x.duration.step : null);

const stepper = (mo: Theme['motion'], preset: string, half: PresetHalf, o: WallOpts, say: (t: string) => void): HTMLElement => {
  const p = mo.presets.find((x) => x.preset === preset)!;
  const x = half === 'exit' ? p.exit! : p;
  const words = half === 'exit' ? W.leaving : p.exit ? W.arriving : W.duration;
  const what = `${preset}, ${words.toLowerCase()}`;
  const steps = presetSlotTargets(mo).duration.filter((t) => t.group === 'step').map((t) => t.path.slice('duration.'.length));
  const step = stepOf(x), at = step === null ? -1 : steps.indexOf(step);
  const ms = trackTiming(mo, currentMode, half === 'exit' ? `${preset}.exit` : preset).ms;
  const dflt = half === 'exit' ? exitStepOf(stepOf(p) ?? MOTION_PRESET_DEFAULTS.find((d) => d.preset === preset)!.step) : MOTION_PRESET_DEFAULTS.find((d) => d.preset === preset)!.step;
  const row = hook(h('div', 'p3-mo-step'), 'preset-stepper');
  row.dataset.half = half;
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', what);
  const button = (dir: -1 | 1): HTMLButtonElement => {
    const b = hook(h('button', 'p3-btn p3-btn-page p3-mo-step-btn', dir < 0 ? '\u2212' : '+'), `preset-${dir < 0 ? 'shorter' : 'longer'}-${half}`);
    b.type = 'button';
    b.setAttribute('aria-label', dir < 0 ? W.shorter(what) : W.longer(what));
    const to = steps[at + dir];
    const none = at < 0 || to === undefined;
    b.disabled = !o.editable || at < 0;
    // At an end of the scale the button stays in the tab order, so a keyboard that walked there keeps its place.
    if (none && !b.disabled) b.setAttribute('aria-disabled', 'true');
    b.onclick = () => {
      if (none) return;
      o.onStep(preset, half, to === dflt ? undefined : `duration.${to}`);
      const now = theme.motion;
      say(W.now(what, `${trackTiming(now, currentMode, half === 'exit' ? `${preset}.exit` : preset).ms}ms`));
    };
    return b;
  };
  const value = h('span', 'p3-mo-step-now');
  value.append(h('b', undefined, `${ms}ms`), h('small', undefined, step ?? W.settles('spring' in x.duration ? x.duration.spring : '')));
  const ctl = h('span', 'p3-mo-step-ctl');
  ctl.append(button(-1), value, button(1));
  row.append(h('span', 'p3-mo-step-name', words), ctl);
  return row;
};

/** The chosen tile's own controls. */
const chosen = (mo: Theme['motion'], o: WallOpts, say: (t: string) => void): HTMLElement => {
  const preset = motionView.preset;
  const p = mo.presets.find((x) => x.preset === preset)!;
  const box = hook(h('div', 'p3-mo-tweak'), 'preset-tweak');
  box.dataset.preset = preset;
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', preset);
  const head = h('div', 'p3-mo-tweak-head');
  head.append(h('b', undefined, preset), h('span', 'p3-sub', PRESET_SAYS[preset] ?? ''));
  if (o.editable && presetIsOwn(preset)) {
    const r = hook(h('button', 'p3-btn p3-btn-page'), 'preset-tweak-reset');
    r.type = 'button';
    r.setAttribute('aria-label', `${o.resetLabel} ${preset}`);
    r.append(h('span', 'p3-btn-label', o.resetLabel));
    r.onclick = () => o.onReset(preset);
    head.append(r);
  }
  box.append(head, stepper(mo, preset, 'own', o, say));
  if (p.exit) {
    box.append(stepper(mo, preset, 'exit', o, say));
    if (presetSlotSet(preset, 'exit', 'duration') === undefined && stepOf(p.exit) !== null) box.append(subLine(W.follows));
  }
  // What a phone plays instead (#1756), where the brand says so: read here, set under All details.
  if (mo.phonePresets?.some((x) => x.preset === preset)) {
    const ms = (path: string): string => `${trackTiming(motionOnPhone(mo), currentMode, path).ms}ms`;
    box.append(hook(subLine(PHONE_COPY.now(ms(preset), p.exit ? ms(`${preset}.exit`) : null)), 'preset-tweak-phone'));
  }
  const all = hook(h('button', 'p3-btn p3-btn-ghost p3-mo-nav'), 'preset-tweak-details');
  all.type = 'button';
  all.setAttribute('aria-label', DETAILS_COPY.openAt(preset));
  all.append(h('span', 'p3-btn-label', DETAILS_COPY.open), glyph('chevr'));
  all.onclick = () => o.onDetails(preset);
  for (const a of presetAdvisories(mo, currentMode).filter((x) => x.preset === preset)) box.append(hook(stateLine(o.advisory(a.half, a.code, preset), 'warn'), 'preset-tweak-advisory'));
  box.append(all);
  return box;
};

/** Draw the wall for the mode in view. `say` reaches the page's one live region, which no redraw touches. */
export const motionWall = (o: WallOpts, say: (t: string) => void): { el: HTMLElement; sync: () => void } => {
  const mo = theme.motion;
  const { c, cur, shadow } = motionContext();
  const side = sideOf(theme);
  const wall = hook(h('div', 'p3-mo-wall'), 'motion-wall');
  wall.setAttribute('role', 'group');
  wall.setAttribute('aria-label', W.label);
  const used = new Set((mo.patterns ?? []).filter((p) => !PATTERNS_WITHOUT_COMPONENT.includes(p.name)).flatMap((p) => p.tracks.map((t) => t.preset.replace(/\.exit$/, ''))));
  const idle = PRESET_GROUPS.flatMap((g) => g.presets).filter((n) => !used.has(n));

  const tile = (name: string): HTMLButtonElement => {
    const { scene, play } = tileScene(c, side, cur, name, homePattern(mo.patterns ?? [], name), shadow);
    const once = (): void => { if (!reducedMotion()) play(); };
    const ms = trackTiming(mo, cur, name).ms;
    const b = hook(h('button', 'p3-mo-tile'), 'motion-tile');
    b.type = 'button';
    b.dataset.preset = name;
    const frame = h('span', 'p3-mo-tile-scene');
    frame.setAttribute('aria-hidden', 'true');
    frame.dataset.content = '';
    frame.append(scene);
    const title = h('span', 'p3-mo-tile-name');
    title.append(h('b', undefined, name), ' ', pickedMark());
    if (presetIsOwn(name)) title.append(' ', hook(h('span', 'p3-mo-custom', W.custom), 'motion-tile-custom'));
    const time = h('span', 'p3-mo-tile-time');
    const bar = h('span', 'p3-mo-tile-bar');
    bar.setAttribute('aria-hidden', 'true');
    const fill = h('i');
    fill.dataset.content = '';
    fill.style.width = `${Math.max(4, Math.min(100, (ms / BAR_MS) * 100))}%`;
    bar.append(fill);
    time.append(bar, h('span', 'p3-mo-tile-ms', `${ms}ms`));
    b.append(frame, title, h('span', 'p3-mo-tile-says', PRESET_SAYS[name] ?? ''), time);
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') once(); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) once(); });
    b.onclick = () => { choosePreset(name); once(); };
    return b;
  };

  const sync = (): void => {
    if (idle.includes(motionView.preset)) showUnused = true;
    const groups = [
      ...PRESET_GROUPS.map((g) => ({ title: g.title, presets: g.presets.filter((n) => !idle.includes(n)) })),
      ...(showUnused && idle.length ? [{ title: W.unused, presets: idle }] : []),
    ].filter((g) => g.presets.length);
    const tiles = new Map([...wall.querySelectorAll<HTMLButtonElement>('.p3-mo-tile')].map((t) => [t.dataset.preset!, t]));
    const kids: HTMLElement[] = groups.map((g) => {
      const box = h('div', 'p3-mo-group');
      const grid = h('div', 'p3-mo-tiles');
      for (const n of g.presets) {
        const t = tiles.get(n) ?? tile(n);
        t.setAttribute('aria-pressed', String(n === motionView.preset));
        grid.append(t);
      }
      box.append(h('h3', 'p3-rows-sub', g.title), grid);
      if (g.presets.includes(motionView.preset)) box.append(chosen(mo, o, say));
      return box;
    });
    if (idle.length) {
      const more = hook(h('button', 'p3-btn p3-btn-page p3-btn-ghost p3-mo-more'), 'motion-wall-more');
      more.type = 'button';
      more.setAttribute('aria-expanded', String(showUnused));
      more.append(h('span', 'p3-btn-label', showUnused ? W.fewer : W.more(idle.length)));
      more.disabled = showUnused && idle.includes(motionView.preset);
      more.onclick = () => { showUnused = !showUnused; sync(); wall.querySelector<HTMLElement>('.p3-mo-more')?.focus({ preventScroll: true }); };
      kids.push(more);
    }
    wall.replaceChildren(...kids);
  };
  sync();
  return { el: wall, sync };
};
