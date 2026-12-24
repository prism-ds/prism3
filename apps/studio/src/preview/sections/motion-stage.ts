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
 *  WHEN IT PLAYS is the caller's (`preview/motion.ts`), as for the traces (D9 A): once after a Motion edit, and on Play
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
 *  preset's `duration-reduced`, with the preset's own easing and delay, as phase 3's "… / reduced" Figma styles bind
 *  them. On the timeline an off track draws no bar and grays out, and a fade track says so.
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
import { MOTION_PATTERNS, SPIN_ROLE, SWEEP_ROLE, reducedKindOf, springLinearEasing, trackKey, trackTargets, type MotionPattern, type MotionTrack, type Theme } from '@prism3/engine';
import { glyph, switchEl } from '../../shell/dom';
import { el, hook, specimen, viewOnly, type SgCtx } from './kit';
import { curveOfRole } from './motion-curves';
import { MOTION_SLOWMO_OPTIONS } from './motion-transitions';

type Motion = Theme['motion'];

/** One track's timing in `mode`: its duration and delay in ms, and its easing as CSS. */
export type TrackTiming = { ms: number; delayMs: number; easing: string };

/** The timing a preset path (`surface`, `surface.exit`) resolves to in `mode`. The one read of a timing in the stage.
 *  `reduced` (#4571 PR 4, §3.3): the preset's `duration-reduced` in place of its duration, with its own easing and delay,
 *  as phase 3's "…/reduced" Figma styles bind them (`figma-animation-styles.ts`). */
export const trackTiming = (mo: Motion, mode: string, presetPath: string, reduced = false): TrackTiming => {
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
  if ('spring' in half.easing) {
    const s = mo.spring[half.easing.spring];
    if (!s) throw new Error(`motion stage: no spring '${half.easing.spring}'`);
    easing = springLinearEasing(s);
  } else {
    const curve = 'role' in half.easing ? curveOfRole(mo, mode, half.easing.role) : half.easing.curve;
    const b = mo.easing[curve];
    if (!b) throw new Error(`motion stage: no curve '${curve}'`);
    easing = `cubic-bezier(${b.join(', ')})`;
  }
  const delayMs = half.delay === null ? 0 : mo.delay[half.delay];
  if (delayMs === undefined) throw new Error(`motion stage: no delay '${half.delay}'`);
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
  draw: (p) => ({ name: `specimen:${p}`, half: 'change', tracks: [{ element: 'line', property: 'transform', transform: 'travel', preset: p }] }),
  step: (p) => ({ name: `specimen:${p}`, half: 'change', tracks: [{ element: 'cards', property: 'transform', transform: 'travel', preset: p }] }),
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
  readonly reducedView: string; readonly compare: string; readonly compareWith: Readonly<Record<CompareWith, string>>;
  /** Each comparison's two captions, the baseline's first. */
  readonly side: Readonly<Record<Exclude<CompareWith, 'off'>, readonly [string, string]>>;
  readonly changed: string; readonly was: (ms: number) => string; readonly kind: { readonly fade: string; readonly off: string };
  /** #4571 PR 5: the track editor (§4.3, wireframe B). DRAFT, the owner's. */
  readonly track: {
    readonly preset: string; readonly distance: string; readonly px: string; readonly scale: string; readonly reduced: string;
    readonly dflt: (v: string) => string; readonly self: string; readonly ask: (track: string, preset: string) => string;
    readonly only: (track: string) => string; readonly everywhere: (preset: string, patterns: number) => string;
    readonly cancel: string; readonly reset: string; readonly brandWide: string;
  };
  /** #4693: the Loops row's label (owner decision A). */
  readonly loops: string;
};

/** A select with Studio's caret, as the settings' own have: without it, it reads as a text field. */
const caret = (sel: HTMLSelectElement): HTMLElement => { const w = el('span', 'p3-selwrap'); w.append(sel, glyph('chev')); return w; };

/** What Compare compares the brand with (#5484, Q-MO5 A): nothing, the brand as it was when Motion opened, or Prism3's default. */
export type CompareWith = 'off' | 'before' | 'default';

/** A track override's fields (Q-PT15 A). */
export type TrackField = 'preset' | 'distance' | 'scale' | 'reduced';
/** The track editor's writes (#4571 PR 5, §4.3), the caller's: a track override, field by field, or the lever change
 *  that points the track's preset half at another preset's slots everywhere it plays. */
export type TrackEdits = {
  set: (pattern: string, track: string) => Partial<Record<TrackField, string | number>> | undefined;
  field: (pattern: string, track: string, field: TrackField, v: string | number | undefined) => void;
  everywhere: (from: string, to: string) => void;
  /** How many patterns that lever change actually re-times (#4705, owner decision A), for the button's count. */
  reach: (from: string, to: string) => number;
  reset: (pattern: string, track: string) => void;
};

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
  onReducedView: (on: boolean) => void; onCompare: (w: CompareWith) => void;
  /** #5484: whether the stage plays again each time it ends. View state; never on under the viewer's reduced motion. */
  loop: boolean; onLoop: (on: boolean) => void;
  /** #4571 PR 5: the open track (its key), view state; and the writes, or null where tracks are read-only (a mode but
   *  Light, as for the preset rows, §4.1). */
  track: string | null; onTrack: (key: string | null) => void; edits: TrackEdits | null;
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
    const rows = pat.tracks.map((t) => ({ t, kind: rv ? reducedKindOf(t, pat) : null, tm: trackTiming(side.mo, mode, t.preset, rv) }));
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
      // #4571 PR 5 (§4.3): on the brand's side, a pattern's track name is the handle that opens its editor, and so is
      // its bar; an off track, which draws no bar, still has its name.
      const editable = key === 'brand' && !pat.name.startsWith('specimen:');
      const name = el(editable ? 'button' : 'span', `mo-tl-name mono${editable ? ' mo-tl-edit' : ''}`, `${t.element} · ${t.property}`);
      const open = (): void => s.onTrack(s.track === trackKey(t) ? null : trackKey(t));
      if (editable) {
        hook(name, 'motion-timeline-edit');
        (name as HTMLButtonElement).type = 'button';
        name.setAttribute('aria-expanded', String(s.track === trackKey(t)));
        name.onclick = open;
      }
      row.append(name);
      const lane = el('div', 'mo-tl-lane');
      // §3.3: an off track jumps to its end, so it draws no bar and its row grays out.
      if (kind === 'off') row.classList.add('mo-tl-off');
      else {
        const b = hook(el('div', 'mo-tl-bar'), 'motion-timeline-bar');
        b.dataset.motionTrack = trackKey(t);
        b.dataset.preset = t.preset;
        b.style.left = `${(tm.delayMs / total) * 100}%`;
        b.style.width = `${(tm.ms / total) * 100}%`;
        if (editable) b.onclick = open;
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
    const opened = key === 'brand' && !pat.name.startsWith('specimen:') ? pat.tracks.find((t) => trackKey(t) === s.track) : undefined;
    if (opened) col.append(trackPanel(side, pat, opened, s.edits, copy.track));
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
      : !t.distance || 'self' in t.distance ? '100%' : 'px' in t.distance ? `${t.distance.px}px` : `${distancePx(t.distance.token)}px`;

/** The track editor (#4571 PR 5, §4.3, wireframe B): one track's preset, distance (a slide's), start scale (a scale's)
 *  and reduced kind, each offered from the lists the engine checks (`trackTargets`, the resolved presets), the engine's
 *  own value marked as the default. A preset change asks the one question: this element only (a track override) or the
 *  preset everywhere it plays (a lever change, with its reach). Distance, scale and reduced kind are the element's own,
 *  so they are always an override. With no `edits` every control is disabled, under one line saying why. */
const trackPanel = (side: StageSide, pat: MotionPattern, t: MotionTrack, edits: TrackEdits | null, C: StageCopy['track']): HTMLElement => {
  const mo = side.mo;
  const key = trackKey(t);
  const engine = MOTION_PATTERNS.find((p) => p.name === pat.name);
  const base = engine?.tracks.find((x) => trackKey(x) === key) ?? t;
  const set = edits?.set(pat.name, key) ?? {};
  const write = (f: TrackField, v: string | number | undefined): void => edits?.field(pat.name, key, f, v);
  const box = hook(el('div', 'mo-track'), 'motion-track-panel');
  box.dataset.motionTrack = key;
  box.append(el('p', 'mo-side-cap', `${t.element} · ${t.property}`));
  if (!edits) box.append(el('p', 'dm-desc', C.brandWide));
  const field = <T extends HTMLElement>(label: string, c: T): T => {
    const l = el('label', 'mo-slowmo');
    l.append(document.createTextNode(`${label} `), c instanceof HTMLSelectElement ? caret(c) : c);
    box.append(l);
    (c as unknown as HTMLInputElement).disabled = !edits;
    return c;
  };
  const select = (role: string, opts: readonly (readonly [string, string])[], cur: string, on: (v: string) => void): HTMLSelectElement => {
    const x = hook(el('select', 'p3-select'), role) as HTMLSelectElement;
    for (const [v, l] of opts) { const o = el('option', undefined, l) as HTMLOptionElement; o.value = v; o.selected = v === cur; x.append(o); }
    x.onchange = () => on(x.value);
    return x;
  };
  const num = (role: string, v: number | undefined, ok: (n: number) => boolean, f: TrackField, dflt?: number): HTMLInputElement => {
    const x = hook(el('input', 'p3-select mo-track-num'), role) as HTMLInputElement;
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
  const button = (role: string, label: string, go: () => void): HTMLButtonElement => {
    const b = hook(el('button', 'p3-btn p3-btn-page', label), role) as HTMLButtonElement;
    b.type = 'button';
    b.onclick = go;
    return b;
  };

  // The preset: every half the engine lets this pattern's half play on (an entrance not on an exit half, an exit not on
  // an arriving preset's entering half).
  const arriving = new Set(mo.presets.filter((p) => p.exit).map((p) => p.preset));
  const paths = mo.presets.flatMap((p) => [p.preset, ...(p.exit ? [`${p.preset}.exit`] : [])])
    .filter((p) => (pat.half === 'enter' ? !p.endsWith('.exit') : pat.half === 'exit' ? !arriving.has(p) : true));
  const ask = el('div', 'mo-track-ask');
  const presetSel = field(C.preset, select('motion-track-preset', paths.map((p) => [p, p === base.preset ? C.dflt(p) : p] as const), t.preset, (v) => {
    ask.replaceChildren();
    if (v === t.preset) return;
    // The patterns this edit actually re-times (#4705, owner decision A), the caller's: an entering half's exits count
    // only when the edit moves the duration they follow. The Used by row still counts where the preset plays.
    const reach = edits?.reach(t.preset, v) ?? 0;
    // Named as the timeline names them: the track by its row's label, an exit half as the preset rows title it.
    const label = `${t.element} · ${t.property}`, named = t.preset.replace(/\.exit$/, ' exit');
    // An edit that re-times no pattern is a no-op, so its button is disabled, for assistive tech too (#4723, owner
    // decision B): the label is kept as it is.
    const all = button('motion-track-everywhere', C.everywhere(named, reach), () => edits?.everywhere(t.preset, v));
    all.disabled = reach === 0;
    ask.append(el('p', 'dm-desc', C.ask(label, named)),
      button('motion-track-only', C.only(label), () => write('preset', v === base.preset ? undefined : `preset.${v}`)),
      all,
      button('motion-track-cancel', C.cancel, () => { presetSel.value = t.preset; ask.replaceChildren(); }));
  }));
  box.append(ask);

  // A slide's distance: a token, or a number of px (Q-PT9 A).
  // Read from the resolved track, not the setter, so a mode but Light shows the brand's value read-only (§4.1).
  if (t.transform === 'slide') {
    const td = t.distance, bd = base.distance;
    const said = (d: MotionTrack['distance']): string => (!d || 'self' in d ? C.self : 'px' in d ? `${d.px}px` : `${d.token} · ${side.distancePx(d.token)}px`);
    field(C.distance, select('motion-track-distance', [['', C.dflt(said(base.distance))], ...trackTargets().distance.map((d) => [d, said({ token: d })] as const)],
      td && 'token' in td && !(bd && 'token' in bd && bd.token === td.token) ? td.token : '', (v) => write('distance', v || undefined)));
    field(C.px, num('motion-track-px', td && 'px' in td ? td.px : undefined, (n) => n > 0, 'distance'));
  }
  // A scale's start scale, above 0 and at most 1 (Q-PT10 A).
  if (t.transform === 'scale') field(C.scale, num('motion-track-scale', t.scale, (n) => n > 0 && n <= 1, 'scale', base.scale)).step = '0.01';
  // The reduced kind (Q-PT11 A), the engine's own marked.
  const dk = reducedKindOf(base, engine ?? pat);
  field(C.reduced, select('motion-track-reduced', trackTargets().reduced.map((k) => [k, k === dk ? C.dflt(k) : k] as const), reducedKindOf(t, pat),
    (v) => write('reduced', v === dk ? undefined : v)));
  if (Object.keys(set).length) box.append(button('motion-track-reset', C.reset, () => edits?.reset(pat.name, key)));
  return box;
};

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
  else if (p.tracks.some((t) => t.element === 'cards')) {
    const win = el('div', 'mo-cardwin');
    const row = add('cards', make('mo-cards', 'cards'), win);
    for (let i = 0; i < 4; i++) { const k = el('div', 'mo-card'); k.style.background = paint('foreground.raised'); k.style.borderColor = paint('border.secondary'); row.append(k); }
    stage.append(win);
  } else add('square', make('mo-square', 'square', 'interactive.primary.fill.rest'));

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
      return [{ backgroundColor: paint('text.tertiary') }, { backgroundColor: paint('interactive.primary.on-fill') }];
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
    // travel: the underline, thumb and pill move one stop; the draw specimen's line grows from its start; step's cards advance one.
    if (comp.startsWith('specimen:') && t.element === 'line') return [{ transform: 'scaleX(0)' }, { transform: 'none' }];
    if (t.element === 'cards') return [{ transform: 'none' }, { transform: 'translateX(-25%)' }];
    return [{ transform: 'none' }, { transform: 'translateX(100%)' }];
  };

  const movers: Mover[] = [];
  for (const [name, e] of els) {
    const tracks = p.tracks.filter((t) => t.element === name);
    if (!tracks.length) continue;
    const m: Mover = { el: e, from: {}, to: {}, props: [], timings: [] };
    for (const t of tracks) {
      const tm = trackTiming(mo, mode, t.preset, reduced);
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
