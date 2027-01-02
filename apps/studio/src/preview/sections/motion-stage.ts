/** The motion stage (#4571, the motion editor's PR 3; `docs/superpowers/motion-editor-proposal.md` §3.1, §3.2 and
 *  wireframes A and B): each preset playing on what it moves, and each component pattern in context, with its timeline.
 *
 *  WHAT IT DRAWS. The preset the settings' wall chose (#5484), named with what it moves; the transport, one row (#5484): Play or Replay, Loop, Slow motion, Compare and Reduced
 *  motion; "Used by", one chip per pattern that names
 *  the chosen preset or its exit half (`patternsReachedBy`, from the patterns the engine resolved), a click playing that
 *  one; the stage, the pattern drawn over a small page in the brand's paints; and under it the timeline, one bar per
 *  track (element · property), its length the track's duration and its offset the track's delay, labeled with the
 *  preset's name (§3.2). A preset no pattern names yet plays on a plain specimen (§3.1 item 2): a square that fades and
 *  rises for reveal and settle, a line drawn on for draw, a row of cards that advances for step. What each specimen
 *  does is the owner's (it is in the PR's owner questions), so the drawing lives in `SPECIMENS` alone.
 *
 *  THE RULE (§3, held by `test-plays-the-data.ts` in Chromium): every moving element's transition is the timing its
 *  track's preset resolves to, in the mode in view, and nothing else. `trackTiming` is the one place a timing is read,
 *  from `theme.motion` (the resolved presets, the mode's duration ramp, its easing roles, the springs and the delays).
 *  No timing is typed here. The gate reads the same values from the emitted token tree instead, so a timing written
 *  here, or read from the wrong mode, fails it by pattern and track.
 *
 *  WHEN IT PLAYS is the caller's (`preview/motion.ts`), (D9 A): once after a Motion edit, and on Play
 *  or Replay; never by itself under reduced motion. At rest an entrance and a change show their end, and an exit its
 *  start; an exit snaps back to its start a moment after it plays (`EXIT_HOLD_MS`), so the stage is never left empty.
 *  The Slow motion divisor stretches durations and delays alike, for legibility only; the timeline's labels stay the
 *  real values.
 *
 *  LOOP (#5484) plays the pattern again each time it ends, after the hold an exit already takes. The loop is the caller's
 *  view state, and a stage taken off the page stops by itself.
 *
 *  REDUCED MOTION (#4571 PR 4, §3.3). The Reduced motion switch plays the stage as it plays under
 *  `prefers-reduced-motion`, whatever the viewer's OS says: each track as its reduced kind (`reducedKindOf`) says, on its
 *  preset's `duration-reduced`, with no delay and a curve in place of a spring (#1756), as the "… / reduced" styles play
 *  them. On the timeline an off track draws no bar and grays out, and a fade track says so.
 *
 *  PHONE (Q-MH7 A, #1756). The Phone switch, drawn once the brand sets a preset for phones, plays both sides as a phone does: the caller hands in each side's motion with
 *  its phone presets in place (`motionOnPhone`), so the stage has no rule of its own for it.
 *
 *  COMPARE (§3.4; Q-MO5 A, #5484). The Compare choice splits the stage in two, a baseline then this brand, both playing from
 *  one Play on one time axis: the brand as it was when Motion opened, or Prism3's default at this brand's tempo (the
 *  caller builds either, `state/motion-default.ts`). A brand track that plays otherwise than the baseline's is marked:
 *  with the time it had, where the time moved, else "changed" (another preset, curve, delay, distance or start scale). With Compare off the one timeline is marked against the
 *  brand as it was, so an edit always says what it changed. All of it is view state, kept by the caller and never written
 *  to the brand.
 *
 *  LOOPS (#4693, owner decision A, 2026-12-04). Under the timeline, a Loops row: the spinner's turn and the progress
 *  sweep, each beside its reduced-motion substitute (`loopsRow`). They stand still until the stage's own Play or Replay
 *  is pressed, and a Motion edit's play never starts them: nothing loops on its own (R8, WCAG 2.2.2).
 *
 *  Each moving element carries `data-motion-pattern` (the pattern's name, or `specimen:<preset>`) and
 *  `data-motion-element`, each timeline row and bar `data-motion-track`, each bar `data-preset`, a reduced row its kind
 *  in `data-reduced`, and each side's scene and timeline `data-motion-side` (`brand`, `base`): what the gate finds
 *  them by.
 *
 *  WHAT IT IS HANDED. The style-guide context, each side's resolved motion axis and distance resolver, the mode in view, the view state and the block's copy. Nothing here reads the
 *  session. */
import { SPIN_ROLE, SWEEP_ROLE, reducedEasingRole, reducedKeepsDelay, reducedKindOf, springLinearEasing, trackKey, type MotionPattern, type MotionTrack, type Theme } from '@prism3/engine';
import { switchEl } from '../../shell/dom';
import { caret, el, hook, specimen, viewOnly, type SgCtx } from './kit';
import { curveOfRole } from './motion-curves';

type Motion = Theme['motion'];

/** The playback divisors the Slow motion select offers, real speed first (D9: Off, 1/2, 1/4, 1/8). */
export const MOTION_SLOWMO_OPTIONS = [1, 2, 4, 8];

/** One track's timing in `mode`: its duration and delay in ms, and its easing as CSS. */
export type TrackTiming = { ms: number; delayMs: number; easing: string };

/** The timing a preset path (`surface`, `surface.exit`) resolves to in `mode`. The one read of a timing in the stage.
 *  `reduced` (#4571 PR 4, §3.3): the preset's `duration-reduced` in place of its duration, no delay, and the preset's
 *  default curve role in place of a spring (Q-MH6 A, #1756), the rule every reduced output follows. */
export const trackTiming = (mo: Motion, mode: string, presetPath: string, reduced = false, after?: MotionTrack['after']): TrackTiming => {
  const exit = presetPath.endsWith('.exit');
  const name = exit ? presetPath.slice(0, -'.exit'.length) : presetPath;
  const p = mo.presets.find((x) => x.preset === name);
  const half = exit ? p?.exit : p;
  if (!half) throw new Error(`motion stage: no preset '${presetPath}'`);
  const steps = mo.motionByMode?.[mode]?.duration ?? mo.duration;
  const twins = mo.motionByMode?.[mode]?.durationReduced ?? mo.durationReduced;
  const ms = reduced ? ('step' in half.reduced ? twins[half.reduced.step] : half.reduced.ms)
    : 'step' in half.duration ? steps[half.duration.step] : mo.springSettle[half.duration.spring];
  if (ms === undefined) throw new Error(`motion stage: preset '${presetPath}' has no duration in ${mode}`);
  let easing: string;
  if ('spring' in half.easing && !reduced) {
    const s = mo.spring[half.easing.spring];
    if (!s) throw new Error(`motion stage: no spring '${half.easing.spring}'`);
    easing = springLinearEasing(s);
  } else {
    const curve = 'spring' in half.easing ? curveOfRole(mo, mode, reducedEasingRole(name, exit)) : 'role' in half.easing ? curveOfRole(mo, mode, half.easing.role) : half.easing.curve;
    const b = mo.easing[curve];
    if (!b) throw new Error(`motion stage: no curve '${curve}'`);
    easing = `cubic-bezier(${b.join(', ')})`;
  }
  // A track that starts after a step waits for it in place of its preset's delay, and under reduced motion it has no
  // delay at all (#1756). Both the stagger and the steps are read in the mode in view.
  const stagger = mo.motionByMode?.[mode]?.stagger ?? mo.stagger;
  const waits = after ? (reduced ? 0 : after === 'stagger' ? stagger : steps[after.slice('duration.'.length)]) : undefined;
  const delayMs = waits ?? (half.delay === null || (reduced && !reducedKeepsDelay(half.delay)) ? 0 : mo.delay[half.delay]);
  if (delayMs === undefined) throw new Error(`motion stage: no delay '${after ?? half.delay}'`);
  return { ms, delayMs, easing };
};

/** The CSS properties a track's property group moves (Q-MS7 A). */
export const CSS_OF: Record<MotionTrack['property'], readonly string[]> = {
  opacity: ['opacity'], transform: ['transform'], size: ['height'], color: ['background-color', 'color'],
};

/** The components that arrive over a page, so the stage draws one behind them. */
const OVERLAYS: readonly string[] = ['dialog', 'toast', 'tooltip', 'popover', 'fade'];

/** How long an exit holds its end before the stage snaps back to its start, and any pattern before Loop plays it again, in
 *  ms. View behavior, not a timing. */
const EXIT_HOLD_MS = 600;

/** A specimen pattern for a preset no pattern names (§3.1 item 2). DRAFT, the owner's: each is the proposal's words. */
const SPECIMENS: Record<string, (preset: string) => MotionPattern> = {
  reveal: (p) => ({ name: `specimen:${p}`, half: 'enter', tracks: [
    { element: 'square', property: 'opacity', preset: p }, { element: 'square', property: 'transform', transform: 'slide', from: 'below', distance: { token: 'distance.nudge' }, preset: p }] }),
  settle: (p) => SPECIMENS.reveal!(p),
  draw: (p) => ({ name: `specimen:${p}`, half: 'enter', tracks: [{ element: 'line', property: 'transform', transform: 'draw', preset: p }] }),
  step: (p) => ({ name: `specimen:${p}`, half: 'change', tracks: [{ element: 'slide', property: 'transform', transform: 'travel', preset: p }] }),
};
/** The specimen for any other preset a brand's track override leaves unnamed: a square that fades in. */
const plainSpecimen = (p: string): MotionPattern => ({ name: `specimen:${p}`, half: 'enter', tracks: [{ element: 'square', property: 'opacity', preset: p }] });
export const specimenOf = (preset: string): MotionPattern => (SPECIMENS[preset] ?? plainSpecimen)(preset);

export type StageCopy = {
  readonly usedBy: string; readonly specimen: string;
  /** #5484: the transport row's name, and its Loop switch. */
  readonly transport: string; readonly loop: string;
  readonly timeline: string; readonly play: string; readonly replay: string; readonly slow: string; readonly off: string; readonly reduced: string;
  readonly ms: (ms: number) => string; readonly delay: (ms: number) => string; readonly pattern: (name: string) => string;
  /** #4571 PR 4: the Reduced motion switch, the Compare choice and its sides, a changed track's marks, and a reduced
   *  track's kind. */
  readonly reducedView: string; /** #1756: the Phone switch. */ readonly phoneView: string; readonly compare: string; readonly compareWith: Readonly<Record<CompareWith, string>>;
  /** Each comparison's two captions, the baseline's first. */
  readonly side: Readonly<Record<Exclude<CompareWith, 'off'>, readonly [string, string]>>;
  readonly changed: string; readonly was: (ms: number) => string; readonly kind: { readonly fade: string; readonly off: string };
  /** #4693: the Loops row's label (owner decision A). */
  readonly loops: string;
};

/** What Compare compares the brand with (#5484, Q-MO5 A): nothing, the brand as it was when Motion opened, or Prism3's default. */
export type CompareWith = 'off' | 'before' | 'default';

/** `reduced` is the viewer's own OS setting (D9 A: nothing plays by itself); `reducedView` is the Reduced motion switch
 *  (§3.3: the stage plays as it would under reduced motion), and `compare` the Compare choice (§3.4). All three are view
 *  state, never written to the brand. */
export type StageState = {
  /** Whether the pane is narrow, where "Used by" is a menu. */
  narrow: boolean;
  preset: string; pattern: string | null; slowmo: number; played: boolean; reduced: boolean; reducedView: boolean; compare: CompareWith;
  /** What the preset moves, in words, beside its name. */
  says: string;
  /** Another pattern of the same preset. The preset itself is chosen on the settings' wall (#5484). */
  onPick: (pattern: string) => void; onSlowmo: (v: number) => void; onPlay: () => void;
  /** #1756: whether the stage plays as a phone does, or null, with no switch, where neither side plays otherwise on one. Each side
   *  is handed in already in that form. */
  phoneView: boolean | null; onPhoneView: (on: boolean) => void;
  onReducedView: (on: boolean) => void; onCompare: (w: CompareWith) => void;
  /** #5484: whether the stage plays again each time it ends. View state; never on under the viewer's reduced motion. */
  loop: boolean; onLoop: (on: boolean) => void;
  /** The brand's shadows, for the shapes whose component has one (#5816). */
  shadow: ShadowOf;
};

/** One side of the stage: the brand's motion, or a baseline's, and how far its distances reach. */
export type StageSide = { mo: Motion; distancePx: (token: string) => number };
/** A shadow step (`shadow.lg`) as CSS in the mode in view. */
export type ShadowOf = (token: string) => string;

/** The two looks each moving element alternates between, and its transition. */
type Mover = { el: HTMLElement; from: Record<string, string>; to: Record<string, string>; props: string[]; timings: TrackTiming[] };

export const motionStageSection = (
  c: SgCtx, brand: StageSide, base: StageSide, mode: string, s: StageState, copy: StageCopy,
): { node: HTMLElement; play: () => void } => {
  const mo = brand.mo;
  const patterns = mo.patterns ?? [];
  const wrap = hook(el('div', 'dm-block mo-stage-wrap'), 'motion-stage-block');
  wrap.dataset.sgSection = 'motion-stage';
  wrap.dataset.compare = s.compare;

  // ── what plays: the preset the settings chose and what it moves, then the patterns that use it (below) ──
  const pick = el('div', 'mo-toolbar p3-mo-pick');
  // On the brand's page, so in the brand's ink (`.dm-desc`), never the chrome's.
  const name = hook(el('p', 'dm-desc p3-mo-now'), 'motion-stage-preset');
  name.dataset.preset = s.preset;
  name.append(el('b', undefined, s.preset), document.createTextNode(` ${s.says}`));
  pick.append(name);

  // ── the transport, one row (#5484): Play, Loop, Slow motion, Compare, Reduced motion ──────────
  const bar = hook(el('div', 'mo-toolbar p3-mo-transport'), 'motion-transport');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', copy.transport);
  const btn = hook(el('button', 'p3-btn p3-btn-page p3-mo-play', s.played ? copy.replay : copy.play), 'motion-stage-play') as HTMLButtonElement;
  btn.type = 'button';
  btn.dataset.wide = copy.replay;   // the wider label's room from the start, so the first press moves nothing
  /** A view choice: its label and select, view state only, never a brand write. */
  const viewSelect = (role: string, cls: string, label: string, opts: readonly (readonly [string, string])[], cur: string, set: (v: string) => void): HTMLElement => {
    const l = el('label', 'mo-slowmo');
    const sel = hook(viewOnly(el('select', `p3-select ${cls}`)), role) as HTMLSelectElement;
    for (const [v, t] of opts) { const o = el('option', undefined, t) as HTMLOptionElement; o.value = v; o.selected = v === cur; sel.append(o); }
    sel.onchange = () => set(sel.value);
    l.append(document.createTextNode(`${label} `), caret(sel));
    return l;
  };
  /** A view switch (§3.3, §3.4): the chrome's one switch, view state only, never a brand write. */
  const viewSwitch = (role: string, label: string, on: boolean, set: (v: boolean) => void, off = false): HTMLElement => {
    const l = el('label', 'mo-slowmo');
    const sw = switchEl(role, label, set);
    sw.set(on);
    sw.el.disabled = off;
    l.append(document.createTextNode(`${label} `), viewOnly(sw.el));
    return l;
  };
  bar.append(btn, viewSwitch('motion-stage-loop', copy.loop, s.loop, s.onLoop, s.reduced),
    viewSelect('motion-stage-slowmo', 'p3-mo-slowmo', copy.slow, MOTION_SLOWMO_OPTIONS.map((v) => [String(v), v === 1 ? copy.off : `1/${v}`] as const), String(s.slowmo), (v) => s.onSlowmo(Number(v) || 1)),
    viewSelect('motion-stage-compare', 'p3-mo-compare', copy.compare, (['off', 'before', 'default'] as const).map((k) => [k, copy.compareWith[k]] as const), s.compare, (v) => s.onCompare(v as CompareWith)),
    ...(s.phoneView === null ? [] : [viewSwitch('motion-stage-phone-view', copy.phoneView, s.phoneView, s.onPhoneView)]),
    viewSwitch('motion-stage-reduced-view', copy.reducedView, s.reducedView, s.onReducedView));
  // ── Used by ──────────────────────────────────────────────────────────────────────────────────
  const users = patterns.filter((p) => p.tracks.some((t) => t.preset === s.preset || t.preset === `${s.preset}.exit`));
  const chosen = users.find((p) => p.name === s.pattern) ?? users[0] ?? specimenOf(s.preset);
  const used = hook(el('div', 'mo-usedby'), 'motion-used-by');
  used.setAttribute('role', 'group');
  used.setAttribute('aria-label', `${copy.usedBy}: ${s.preset}`);
  used.append(el('span', 'mo-usedby-lab', copy.usedBy));
  if (!users.length) used.append(hook(el('span', 'mo-usedby-none', copy.specimen), 'motion-used-by-none'));
  // In a narrow pane, one menu: it says what is playing and lists the rest, in one line (#5484, Q-MO10 A).
  if (s.narrow && users.length) {
    const menu = hook(viewOnly(el('select', 'p3-select p3-mo-usedby')), 'motion-used-by-menu') as HTMLSelectElement;
    menu.setAttribute('aria-label', copy.usedBy);
    for (const p of users) { const o = el('option', undefined, copy.pattern(p.name)) as HTMLOptionElement; o.value = p.name; o.selected = p === chosen; menu.append(o); }
    menu.onchange = () => s.onPick(menu.value);
    used.append(caret(menu));
  } else for (const p of users) {
    const chip = hook(el('button', 'p3-btn p3-btn-page mo-usedby-chip', copy.pattern(p.name)), 'motion-used-by-chip') as HTMLButtonElement;
    chip.type = 'button';
    chip.dataset.pattern = p.name;
    chip.setAttribute('aria-pressed', String(p === chosen));
    chip.onclick = () => s.onPick(p.name);
    used.append(chip);
  }
  pick.append(used);
  wrap.append(pick, bar);
  if (s.reduced) wrap.append(hook(el('p', 'dm-desc', copy.reduced), 'motion-stage-reduced'));

  // ── each side: the baseline's while comparing, then the brand's (§3.4), the same pattern on each ─────
  const rv = s.reducedView;
  const both = [{ key: 'base', side: base }, { key: 'brand', side: brand }].map(({ key, side }) => {
    // The same pattern by name on the baseline; a brand's track override can point its tracks elsewhere.
    const pat = chosen.name.startsWith('specimen:') ? chosen : (side.mo.patterns ?? []).find((p) => p.name === chosen.name) ?? chosen;
    const rows = pat.tracks.map((t) => ({ t, kind: rv ? reducedKindOf(t, pat) : null, tm: trackTiming(side.mo, mode, t.preset, rv, t.after) }));
    return { key, side, pat, rows };
  });
  const sides = s.compare === 'off' ? both.slice(1) : both;
  // One time axis across both sides, so a longer bar reads longer wherever it is. An off track takes no time.
  const total = Math.max(1, ...sides.flatMap((x) => x.rows.filter((r) => r.kind !== 'off').map((r) => r.tm.delayMs + r.tm.ms)));
  const baseRows = both[0]!.rows;
  const movers: Mover[] = [];
  const stages: HTMLElement[] = [];
  const halves = sides.map(({ key, side, pat, rows }) => {
    const col = el('div', 'mo-side');
    col.dataset.motionSide = key;
    if (s.compare !== 'off') col.append(hook(el('p', 'mo-side-cap', copy.side[s.compare][key === 'brand' ? 1 : 0]), 'motion-side-cap'));
    const drawn = drawScene(c, side, mode, pat, s.shadow, s.slowmo, rv);
    const stage = hook(drawn.scene, 'motion-scene');
    movers.push(...drawn.movers);
    stages.push(stage);
    // A specimen's caption is its preset's name (owner, #4665); a pattern's is its chip label and its placement (#4676).
    const cap = chosen.name.startsWith('specimen:') ? s.preset : `${copy.pattern(chosen.name)}${chosen.label ? ` · ${chosen.label}` : ''}`;
    col.append(stage, el('p', 'mo-scene-cap', cap));

    // ── the timeline ───────────────────────────────────────────────────────────────────────────
    const tl = hook(el('div', 'mo-timeline'), 'motion-timeline');
    tl.setAttribute('role', 'list');
    tl.setAttribute('aria-label', `${copy.timeline}: ${chosen.name}`);
    for (const { t, kind, tm } of rows) {
      const row = hook(el('div', 'mo-tl-row'), 'motion-timeline-row');
      row.setAttribute('role', 'listitem');
      row.dataset.motionTrack = trackKey(t);
      if (kind) row.dataset.reduced = kind;
      row.append(el('span', 'mo-tl-name mono', `${t.element} · ${t.property}`));
      const lane = el('div', 'mo-tl-lane');
      // §3.3: an off track jumps to its end, so it draws no bar and its row grays out.
      if (kind === 'off') row.classList.add('mo-tl-off');
      else {
        const b = hook(el('div', 'mo-tl-bar'), 'motion-timeline-bar');
        b.dataset.motionTrack = trackKey(t);
        b.dataset.preset = t.preset;
        b.style.left = `${(tm.delayMs / total) * 100}%`;
        b.style.width = `${(tm.ms / total) * 100}%`;
        lane.append(b);
      }
      // The preset's name sits beside the lane, not on the bar: on the page's own ink, at any bar's length. A reduced
      // track that fades or goes off says so (§3.3).
      const say = kind === 'off' ? `${t.preset} · ${copy.kind.off}`
        : `${t.preset}${kind === 'fade' ? ` · ${copy.kind.fade}` : ''} · ${copy.ms(tm.ms)}${tm.delayMs ? ` · ${copy.delay(tm.delayMs)}` : ''}`;
      const label = el('span', 'mo-tl-ms mono', say);
      // §3.4: on the brand's side, a track that plays otherwise than the baseline is marked: with the time it had, where
      // that moved since Motion opened (#5484), else as changed.
      const d = key === 'brand' ? baseRows.find((x) => trackKey(x.t) === trackKey(t)) : undefined;
      if (key === 'brand' && (!d || d.t.preset !== t.preset || d.kind !== kind || d.tm.ms !== tm.ms || d.tm.delayMs !== tm.delayMs || d.tm.easing !== tm.easing || (!kind && reachOf(t, side.distancePx) !== reachOf(d.t, base.distancePx)))) {
        row.dataset.changed = 'true';
        const mark = s.compare !== 'default' && d && kind !== 'off' && d.kind !== 'off' && d.tm.ms !== tm.ms ? copy.was(d.tm.ms) : copy.changed;
        label.append(' ', hook(el('span', 'mo-tl-changed', mark), 'motion-timeline-changed'));
      }
      row.append(lane, label);
      tl.append(row);
    }
    col.append(tl);
    return col;
  });
  if (halves.length > 1) {
    const pair = hook(el('div', 'mo-compare'), 'motion-compare');
    pair.append(...halves);
    wrap.append(pair);
  } else wrap.append(...halves[0]!.children);
  // Without Compare the one side's elements sit straight in the block, as before; the side still marks its scene.
  if (halves.length === 1) for (const n of wrap.querySelectorAll<HTMLElement>('.mo-scene, .mo-timeline')) n.dataset.motionSide = 'brand';
  const loops = loopsRow(c, mo, mode, copy.loops);
  wrap.append(loops.node);

  let after: ReturnType<typeof setTimeout> | undefined;
  const longest = Math.max(0, ...movers.flatMap((m) => m.timings.map((t) => t.delayMs + t.ms))) * s.slowmo;
  /** Play every side once, together: jump to its start with no transition, force a reflow, then move to its end. */
  const play = (): void => {
    clearTimeout(after);
    playMovers(movers, s.slowmo);
    if (s.loop || chosen.half === 'exit') after = setTimeout(() => {
      // A repaint or a page left behind takes this stage off the page, and its loop ends with it.
      if (s.loop) { if (wrap.isConnected) play(); return; }
      restMovers(movers, s.slowmo);
    }, longest + EXIT_HOLD_MS);
  };
  // The loops start here, on the button alone: `play` is also what a Motion edit calls (D9 A), and a loop must not.
  btn.onclick = () => { s.onPlay(); play(); loops.play(s.slowmo); btn.textContent = copy.replay; };
  return { node: wrap, play };
};

/** A pattern on its page: the brand's page, and, behind what arrives over one (a dialog, a toast, a tooltip, a popover, the
 *  generic fade), a few faint lines, so a scrim and an end panel read at their scale. An in-place pattern plays on the
 *  page alone. */
const drawScene = (c: SgCtx, side: StageSide, mode: string, pat: MotionPattern, shadow: ShadowOf, slowmo: number, reduced: boolean): { scene: HTMLElement; movers: Mover[] } => {
  const scene = el('div', 'mo-scene');
  scene.dataset.pattern = pat.name;
  scene.style.background = c.paint(c.cur, 'background.primary');
  if (OVERLAYS.includes(pat.name.split('/')[0]!)) {
    const page = el('div', 'mo-scene-page');
    for (let i = 0; i < 4; i++) { const l = el('div', 'mo-scene-line'); l.style.background = c.paint(c.cur, 'border.secondary'); page.append(l); }
    scene.append(page);
  }
  return { scene, movers: drawPattern(c, side.mo, mode, pat, scene, side.distancePx, shadow, slowmo, reduced) };
};
/** Every mover to its start, with no transition, and its transition set again. Reads one layout to make the jump stick. */
const restMovers = (movers: readonly Mover[], slowmo: number): void => {
  for (const m of movers) { m.el.style.transition = 'none'; Object.assign(m.el.style, m.from); }
  void movers[0]?.el.offsetWidth;
  for (const m of movers) setTransition(m, slowmo);
};
const playMovers = (movers: readonly Mover[], slowmo: number): void => {
  restMovers(movers, slowmo);
  for (const m of movers) Object.assign(m.el.style, m.to);
};

/** #5484: the stage's own scene for one tile of the settings' wall, the preset at `pattern` (its home) or on its specimen, at
 *  real speed. Drawn at rest; `play` runs it once, and when to is the caller's. A tile is never an exit, so it ends
 *  where it rests. */
export const tileScene = (c: SgCtx, side: StageSide, mode: string, preset: string, pattern: string | null, shadow: ShadowOf): { scene: HTMLElement; play: () => void } => {
  const pat = (side.mo.patterns ?? []).find((p) => p.name === pattern) ?? specimenOf(preset);
  const { scene, movers } = drawScene(c, side, mode, pat, shadow, 1, false);
  scene.dataset.motionSide = 'tile';
  return { scene, play: () => playMovers(movers, 1) };
};

/** The loops (#4693): each role with the curve its component names (the spinner's turn linear, the progress sweep calm,
 *  `components/spinner.ts`, `components/progress.ts`) and the keyframes that draw it (`styles.css`). */
const LOOPS: readonly (readonly [role: string, curve: string, frames: string])[] = [[SPIN_ROLE, 'linear', 'mo-loop-turn'], [SWEEP_ROLE, 'calm', 'mo-loop-sweep']];

/** The Loops row (#4693, owner decision A): each loop on the mode's `motion.duration.<role>`, beside its substitute on
 *  `motion.duration-reduced.<role>`, both on the loop's curve, drawn on the brand's page. Still until `play`, which runs
 *  each for as many whole passes as fit in two of the longest period shown, then stops (R8: a loop ends). */
const loopsRow = (c: SgCtx, mo: Motion, mode: string, label: string): { node: HTMLElement; play: (slowmo: number) => void } => {
  const paint = (k: string): string => c.paint(c.cur, k);
  const dur = mo.motionByMode?.[mode]?.duration ?? mo.duration;
  const red = mo.motionByMode?.[mode]?.durationReduced ?? mo.durationReduced;
  const row = hook(el('div', 'mo-loops'), 'motion-loops');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', label);
  const page = el('div', 'mo-loops-page');
  page.style.background = paint('background.primary');
  row.append(el('span', 'mo-usedby-lab', label), page);
  const shown = LOOPS.filter(([r]) => dur[r] !== undefined && red[r] !== undefined);
  const span = 2 * Math.max(0, ...shown.flatMap(([r]) => [dur[r]!, red[r]!]));
  const runs: { e: HTMLElement; anim: (slowmo: number) => string }[] = [];
  for (const [role, curve, frames] of shown) {
    const b = mo.easing[curve];
    if (!b) throw new Error(`motion stage: no curve '${curve}'`);
    const box = el('div', 'mo-loop');
    box.dataset.motionLoop = role;
    for (const [kind, ms, token] of [['full', dur[role]!, `motion.duration.${role}`], ['reduced', red[role]!, `motion.duration-reduced.${role}`]] as const) {
      const cell = el('figure', 'mo-loop-cell');
      cell.dataset.loopKind = kind;
      const mover = el('div', role === SPIN_ROLE ? 'mo-loop-turn' : 'mo-loop-seg');
      mover.dataset.motionLoopEl = kind;
      mover.setAttribute('aria-hidden', 'true');
      if (role === SPIN_ROLE) {
        mover.style.borderColor = paint('border.secondary');
        mover.style.borderTopColor = paint('interactive.primary.fill.rest');
        cell.append(mover);
      } else {
        mover.style.background = paint('interactive.primary.fill.rest');
        const track = el('div', 'mo-loop-track');
        track.style.background = paint('border.secondary');
        track.append(mover);
        cell.append(track);
      }
      const cap = el('figcaption', 'mono');
      cap.append(el('span', undefined, token), el('span', undefined, `${ms}ms`));
      // The brand's ink on the brand's page: a specimen, not chrome (#779).
      specimen(cap).style.color = paint('text.secondary');
      cell.append(cap);
      box.append(cell);
      const n = Math.max(1, Math.floor(span / ms)), easing = `cubic-bezier(${b.join(', ')})`;
      runs.push({ e: mover, anim: (slowmo) => `${frames} ${ms * slowmo}ms ${easing} ${n}` });
    }
    page.append(box);
  }
  const play = (slowmo: number): void => {
    for (const r of runs) r.e.style.animation = 'none';
    void row.offsetWidth;
    for (const r of runs) r.e.style.animation = r.anim(slowmo);
  };
  return { node: row, play };
};

/** How far a slide goes, or the scale it starts from, as CSS: what `drawPattern` draws and what an edit is told by. */
const reachOf = (t: MotionTrack, distancePx: (token: string) => number): string =>
  t.transform === 'scale' ? `scale(${t.scale ?? 1})`
    : t.transform !== 'slide' ? ''
      : !t.distance || 'self' in t.distance ? '100%' : `${distancePx(t.distance.token)}px`;

/** Write a mover's transition: one entry per CSS property its tracks move, each on its own track's timing. */
const setTransition = (m: Mover, slowmo: number): void => {
  m.el.style.transition = '';
  // Every track off (§3.3): nothing transitions, rather than the empty list's `all`.
  m.el.style.transitionProperty = m.props.length ? m.props.join(', ') : 'none';
  m.el.style.transitionDuration = m.timings.map((t) => `${t.ms * slowmo}ms`).join(', ');
  m.el.style.transitionTimingFunction = m.timings.map((t) => t.easing).join(', ');
  m.el.style.transitionDelay = m.timings.map((t) => `${t.delayMs * slowmo}ms`).join(', ');
};

/** Draw a pattern's elements into `stage` and work out each one's two looks. At rest: an exit at its start, anything
 *  else at its end. `reduced` (§3.3) plays each track as its reduced kind says (`reducedKindOf`, Q-PT11 A), the way
 *  phase 3's "… / reduced" Figma styles do: `keep` moves as it would, on the preset's `duration-reduced`; `fade` holds the
 *  element where it is seen and fades it instead, on the same; `off` jumps to its end, with no transition. */
const drawPattern = (c: SgCtx, mo: Motion, mode: string, p: MotionPattern, stage: HTMLElement, distancePx: (t: string) => number, shadow: ShadowOf, slowmo: number, reduced = false): Mover[] => {
  const paint = (k: string): string => c.paint(c.cur, k);
  const make = (cls: string, name: string, bg?: string): HTMLElement => {
    const e = el('div', `mo-el ${cls}`);
    e.dataset.motionPattern = p.name;
    e.dataset.motionElement = name;
    if (bg) e.style.background = paint(bg);
    return e;
  };
  const comp = p.name.startsWith('specimen:') ? p.name : p.name.split('/')[0]!;
  const placement = p.name.split('/')[1];
  const els = new Map<string, HTMLElement>();
  const add = (name: string, e: HTMLElement, into: HTMLElement = stage): HTMLElement => { els.set(name, e); into.append(e); return e; };

  // The elements each component draws, named as its tracks name them. A surface takes its component's own fill, edge and
  // shadow (`components/{dialog,toast,tooltip,popover}.ts`): white on a white page, the fill alone draws nothing (#5816).
  if (comp === 'dialog') {
    add('scrim', make('mo-scrim', 'scrim', 'scrim.default'));
    const panel = add('panel', make(placement === 'bottom' ? 'mo-panel mo-panel-bottom' : placement === 'end' ? 'mo-panel mo-panel-end' : 'mo-panel', 'panel', 'foreground.raised'));
    panel.style.boxShadow = shadow('shadow.xl');
    const content = make('mo-content', 'content');
    for (const w of ['70%', '90%', '55%']) { const l = el('div', 'mo-bar'); l.style.width = w; l.style.background = paint('border.primary'); content.append(l); }
    if (p.tracks.some((t) => t.element === 'content')) add('content', content, panel);
    else { delete content.dataset.motionPattern; delete content.dataset.motionElement; panel.append(content); }
  } else if (comp === 'toast') add('toast', make('mo-toast', 'toast', 'inverse.background.primary')).style.boxShadow = shadow('shadow.lg');
  else if (comp === 'tooltip') add('tooltip', make('mo-tooltip', 'tooltip', 'inverse.background.primary'));
  else if (comp === 'popover') {
    const pop = add('popover', make('mo-popover', 'popover', 'foreground.raised'));
    pop.style.borderColor = paint('border.secondary');
    pop.style.boxShadow = shadow('shadow.lg');
  } else if (comp === 'fade') add('element', make('mo-square', 'element', 'interactive.primary.fill.rest'));
  else if (comp === 'accordion') {
    const acc = el('div', 'mo-acc');
    acc.style.borderColor = paint('border.primary');
    const head = el('div', 'mo-acc-head');
    const bar = el('div', 'mo-bar'); bar.style.width = '50%'; bar.style.background = paint('border.primary');
    head.append(bar, add('indicator', make('mo-acc-ind', 'indicator'), head));
    els.get('indicator')!.style.borderColor = paint('icon.primary');
    acc.append(head);
    const panel = add('panel', make('mo-acc-panel', 'panel'), acc);
    for (const w of ['80%', '60%']) { const l = el('div', 'mo-bar'); l.style.width = w; l.style.background = paint('border.secondary'); panel.append(l); }
    stage.append(acc);
  } else if (comp === 'hover' || comp === 'pressed') add('control', make('mo-control', 'control'));
  else if (comp === 'tabs') {
    const tabs = el('div', 'mo-tabs');
    tabs.style.borderColor = paint('border.secondary');
    for (let i = 0; i < 3; i++) { const l = el('div', 'mo-bar mo-tab'); l.style.background = paint('border.primary'); tabs.append(l); }
    add('underline', make('mo-underline', 'underline', 'interactive.primary.indicator.rest'), tabs);
    stage.append(tabs);
    add('panel', make('mo-tabpanel', 'panel', 'background.secondary'));
  } else if (comp === 'switch') {
    const track = add('track', make('mo-switch', 'track'));
    add('thumb', make('mo-thumb', 'thumb', 'interactive.primary.on-fill'), track);
  } else if (comp === 'segmented') {
    const seg = el('div', 'mo-seg');
    seg.style.borderColor = paint('border.primary');
    add('pill', make('mo-pill', 'pill', 'interactive.primary.fill.rest'), seg);
    add('label', make('mo-seglabel', 'label'), seg);
    stage.append(seg);
  } else if (p.tracks.some((t) => t.element === 'line')) add('line', make('mo-line', 'line', 'interactive.primary.fill.rest'));
  else if (p.tracks.some((t) => t.element === 'slide')) {
    const win = el('div', 'mo-cardwin');
    const row = add('slide', make('mo-cards', 'slide'), win);
    for (let i = 0; i < 4; i++) { const k = el('div', 'mo-card'); k.style.background = paint('foreground.raised'); k.style.borderColor = paint('border.secondary'); row.append(k); }
    stage.append(win);
  } else add(p.tracks[0]!.element, make('mo-square', p.tracks[0]!.element, 'interactive.primary.fill.rest'));

  // Each track's two looks, by its property group and what its transform does.
  const looks = (t: MotionTrack): [Record<string, string>, Record<string, string>] => {
    const inOut = <T extends Record<string, string>>(hidden: T, shown: T): [T, T] => (p.half === 'exit' ? [shown, hidden] : [hidden, shown]);
    if (t.property === 'opacity') {
      if (comp === 'tabs') return [{ opacity: '0.3' }, { opacity: '1' }];
      return inOut({ opacity: '0' }, { opacity: '1' });
    }
    if (t.property === 'size') return comp === 'accordion' && p.half === 'exit' ? [{ height: '44px' }, { height: '0px' }] : [{ height: '0px' }, { height: '44px' }];
    if (t.property === 'color') {
      if (comp === 'hover') return [{ backgroundColor: paint('interactive.primary.fill.rest') }, { backgroundColor: paint('interactive.primary.fill.hover') }];
      if (comp === 'pressed' && placement === 'release') return [{ backgroundColor: paint('interactive.primary.fill.pressed') }, { backgroundColor: paint('interactive.primary.fill.hover') }];
      if (comp === 'pressed') return [{ backgroundColor: paint('interactive.primary.fill.hover') }, { backgroundColor: paint('interactive.primary.fill.pressed') }];
      if (comp === 'switch') return [{ backgroundColor: paint('interactive.neutral.fill.rest') }, { backgroundColor: paint('interactive.primary.fill.rest') }];
      return [{ backgroundColor: paint('text.secondary') }, { backgroundColor: paint('interactive.primary.on-fill') }];
    }
    // transform
    if (t.transform === 'scale') {
      const sc = reachOf(t, distancePx);
      if (comp === 'pressed') return placement === 'release' ? [{ transform: sc }, { transform: 'none' }] : [{ transform: 'none' }, { transform: sc }];
      return inOut({ transform: sc }, { transform: 'none' });
    }
    if (t.transform === 'slide') {
      const d = reachOf(t, distancePx);
      const off = t.from === 'end' ? `translateX(${d})` : `translateY(${d})`;
      return inOut({ transform: off }, { transform: 'none' });
    }
    if (t.transform === 'turn') return p.half === 'exit' ? [{ transform: 'rotate(180deg)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'rotate(180deg)' }];
    // draw: the line grows from its start, and leaves by shrinking toward its other end.
    if (t.transform === 'draw') return p.half === 'exit'
      ? [{ transform: 'none', transformOrigin: 'right center' }, { transform: 'scaleX(0)', transformOrigin: 'right center' }]
      : [{ transform: 'scaleX(0)', transformOrigin: 'left center' }, { transform: 'none', transformOrigin: 'left center' }];
    // travel: the underline, thumb and pill move one stop; step's row of cards advances one; a settling square comes in to rest.
    if (t.element === 'slide') return [{ transform: 'none' }, { transform: 'translateX(-25%)' }];
    if (t.element === 'element') return [{ transform: 'translateX(-100%)' }, { transform: 'none' }];
    return [{ transform: 'none' }, { transform: 'translateX(100%)' }];
  };

  const movers: Mover[] = [];
  for (const [name, e] of els) {
    const tracks = p.tracks.filter((t) => t.element === name);
    if (!tracks.length) continue;
    const m: Mover = { el: e, from: {}, to: {}, props: [], timings: [] };
    for (const t of tracks) {
      const tm = trackTiming(mo, mode, t.preset, reduced, t.after);
      const kind = reduced ? reducedKindOf(t, p) : 'keep';
      const [a, b] = looks(t);
      if (kind === 'fade') {
        // Seen where it rests (an exit's start, anything else's end), fading in, or out on an exit.
        const seen = p.half === 'exit' ? a : b;
        Object.assign(m.from, seen, { opacity: p.half === 'exit' ? '1' : '0' });
        Object.assign(m.to, seen, { opacity: p.half === 'exit' ? '0' : '1' });
        if (!m.props.includes('opacity')) { m.props.push('opacity'); m.timings.push(tm); }
        continue;
      }
      Object.assign(m.from, a);
      Object.assign(m.to, b);
      // An off track's property is left out of the transition, so it takes its end look at once.
      if (kind === 'off') continue;
      for (const css of CSS_OF[t.property]) { m.props.push(css); m.timings.push(tm); }
    }
    Object.assign(e.style, p.half === 'exit' ? m.from : m.to);
    setTransition(m, slowmo);
    movers.push(m);
  }
  return movers;
};
