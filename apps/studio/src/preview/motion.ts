/**
 * Motion, the preview (#4571, owner decision Q-ME3 A: split from the Depth & motion preview, UI redesign S9.2).
 *
 * WHAT IT SHOWS, in the legacy Style guide's markup: one section, **Motion**, headed and described as the lever section
 * it pairs with (Q23): the brand's curves with the roles that use each; the durations, with the spinner's turn apart as a
 * loop (T9), the stagger and the millisecond building blocks; springs; and the presets traced, with Play or Replay and a
 * Slow motion choice (D7 A, D9 A). All of it in the previewed mode only. A Presets edit on the levers re-times the traces.
 *
 * WHEN THE TRACES PLAY (owner decision D9 A): once after any Motion edit, and on Play or Replay, at real speed unless a
 * Slow motion divisor is chosen. A Motion edit is a repaint from the `brand` topic that changes what the traces draw in
 * the same mode (a duration or a preset's curve); a mode change or a mount plays nothing. With reduced motion on they
 * never play by themselves, and the section says "Reduced motion is on: playing once on request."; Play still plays
 * them once. The Slow motion choice is view state, kept here across repaints, and never written to the brand (#574).
 *
 * WHAT THE STAGE SHOWS (#5484): the preset last edited on the levers or chosen on the stage (`state/motion-view.ts`).
 *
 * LOOP (#5484): the stage plays again each time it ends, until it is turned off. Turning it on is the request, so it plays at
 * once; it is off on every visit and held under reduced motion, whenever that is turned on, so nothing loops unasked.
 *
 * THE STAGE'S TWO SWITCHES (#4571 PR 4, §3.3, §3.4): Reduced motion and Compare are view state like Slow motion, kept here
 * across repaints and never written to the brand. A switch repaints as a mode change does, so it plays nothing by itself.
 *
 * COMPARE (#5484, Q-MO5 A): with the brand's motion as it was when Motion opened, or with Prism3's default. The stage's
 * timeline says what changed since Motion opened with Compare off too, so that side's motion is resolved after an edit;
 * the default's is built only when it is chosen.
 *
 * LEGACY MARKUP IN A LIGHT-PINNED HOST, SPECIMENS ON THE BRAND'S PAGE (plan §9.1), as `preview/depth.ts`.
 *
 * HOW IT REPAINTS: by store subscription (`brand`, `mode`), never through a legacy tier.
 */
import { redrawKept } from '../ui/lever-kit';
import { currentMode, lastGoodInput, rebuild, rp, subscribe, theme } from '../state/store';
import { motionBeforeInput, motionDefaultInput } from '../state/motion-default';
import { homePattern, motionView } from '../state/motion-view';
import { everywhereReach, presetEverywhere, resetTrack, setTrackField, trackSet } from '../state/track-input';
import { isDerived, resolvedModes } from '../state/verdict';
import { h, hook } from '../shell/dom';
import { DOMAINS, type PageData } from '../shell/pages';
import { modeLabel } from '../shell/preview';
import {
  durationRampSection, motionCurvesSection, motionStageSection, motionTransitionsSection, presetCurveOf, springsSection,
  type CompareWith, type DurationsCopy, type StageCopy, type StageSide, type TransitionsCopy,
} from './sections/index';
import { brandTheme, buildTree, pxOf, subNode, type BrandInput, type Theme } from '@prism3/engine';
import { SG_SURFACES, ground, oppositeOf, palSection, sgContext, type SgRole } from './sections/kit';
import { must } from '../must';

const PAGE = DOMAINS.find((d) => d.id === 'motion') as PageData;
/** A lever section's heading and description, from the page data the levers draw them from (Q23). */
const copyOf = (title: string): { title: string; desc: string } => ({ title, desc: PAGE.sections.find((x) => x.title === title)?.desc ?? '' });

/** The preview's own copy. APPROVED (owner, 2026-10-04) unless marked DRAFT; the DRAFT strings are in the S9.2
 *  fragment's "Copy for owner approval" block. */
/** A Used by chip's label (owner, #4665, 2026-11-28: human labels, as in wireframe A). No display name for a pattern
 *  exists in the engine, so the label is composed: the component, or the dialog placement's name, then the rest of the
 *  pattern's path as written ("dialog/bottom/enter" → "Bottom sheet enter", "tooltip/show" → "Tooltip show"). The
 *  engine name stays on the chip as `data-pattern`. Three are the owner's own words instead (#4676, 2026-11-28). */
const PLACEMENT_NAMES: Record<string, string> = { 'dialog/bottom': 'bottom sheet', 'dialog/end': 'end panel' };
const OWNER_LABELS: Record<string, string> = { pressed: 'Press', 'pressed/release': 'Release', 'segmented/select': 'Segmented control select' };
export const patternLabel = (name: string): string => {
  if (OWNER_LABELS[name]) return OWNER_LABELS[name];
  const segs = name.split('/');
  const placed = PLACEMENT_NAMES[segs.slice(0, 2).join('/')];
  const words = placed ? [placed, ...segs.slice(2)] : segs;
  const text = words.join(' ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
};

export const MOTION_PREVIEW_COPY = {
  curves: { title: 'Curves', desc: 'The six curves are fixed. Each role picks one.' },   // title DRAFT (concept v6's)
  durations: {
    title: 'Durations',
    desc: 'Each duration at this tempo, and its reduced-motion value.',
    head: ['Step', 'Duration', 'Reduced motion'],                     // DRAFT
    eliminated: 'none',                                               // DRAFT
    stagger: 'Between items that animate one after another.',         // DRAFT
    spinTitle: 'spin',                                                // the token's own name
    spinNote: 'A loop, not a step: the same at every tempo.',
    perTurn: (ms: number) => `${ms}ms per turn`,                       // DRAFT
    // #4693: approved by the owner (2026-12-05, decision A) as written.
    reducedTurn: (ms: number) => `reduced ${ms}ms`,
    // #2790: approved by the owner (2026-12-04, decision A) as written.
    sweepTitle: 'Progress sweep',
    sweepNote: 'The same at every tempo. Under reduced motion it sweeps slower, never stops.',
    perSweep: (ms: number) => `${ms}ms per sweep`,
    blocksTitle: 'Building blocks',
    blocksDesc: 'Every millisecond value the durations use.',
  } satisfies DurationsCopy,
  springs: { title: 'Springs', desc: 'For platforms that animate with springs. Read-only.' },
  transitions: {
    title: 'Presets',                                                 // DRAFT (#2857, for the owner)
    desc: 'Each preset at this tempo, along its easing curve.',   // DRAFT (#2857, for the owner)
    play: 'Play', replay: 'Replay', slow: 'Slow motion', off: 'Off',
    reduced: 'Reduced motion is on: playing once on request.',
  } satisfies TransitionsCopy,
  /** #4571 PR 3: the stage. The owner approved these on #4665 (2026-11-28): the delay suffix B, and the Used by chips in
   *  human labels as in wireframe A. Its own title and description went with #5484: the stage opens the section. */
  stage: {
    preset: 'Preset',
    usedBy: 'Used by',
    specimen: 'No pattern uses this preset yet, so it plays on a sample.',
    timeline: 'Timeline',
    play: 'Play', replay: 'Replay', slow: 'Slow motion', off: 'Off',
    transport: 'Playback', loop: 'Loop',                               // DRAFT (#5484)
    reduced: 'Reduced motion is on: playing once on request.',
    ms: (ms: number) => `${ms}ms`,
    delay: (ms: number) => `${ms}ms delay`,
    pattern: patternLabel,
    /** #4571 PR 4: approved by the owner on #4680 (2026-11-29). The switches and sides are wireframe A's words; an off
     *  track reads the engine's own kind name, and a fade track reads "fades instead" (the owner's B). */
    reducedView: 'Reduced motion',
    /** #5484 (Q-MO5 A): the choice and the Before side. DRAFT. "This brand" and "Default" are the approved words (#4680). */
    compare: 'Compare', compareWith: { off: 'Off', before: 'Before', default: 'Default' },
    side: { before: ['Before', 'Now'], default: ['Default', 'This brand'] },
    changed: 'changed',
    was: (ms: number) => `was ${ms}ms`,                                 // DRAFT (#5484)
    kind: { fade: 'fades instead', off: 'off' },
    /** #4571 PR 5: the track editor. DRAFT, in the PR's "Strings for owner approval"; the question is wireframe B's. */
    track: {
      preset: 'Preset', distance: 'Distance', px: 'px', scale: 'Start scale', reduced: 'Reduced',
      dflt: (v: string) => `${v} (default)`,
      self: 'its own size',
      // The track by its timeline label (`toast · transform`), an exit half as the preset rows title it (`fade exit`).
      ask: (track: string, preset: string) => `Change ${track} only, or ${preset} everywhere it plays?`,
      only: (track: string) => `${track} only`,
      everywhere: (preset: string, n: number) => `${preset} everywhere · ${n} ${n === 1 ? 'pattern' : 'patterns'}`,
      cancel: 'Cancel',
      reset: 'Reset',
      brandWide: 'Tracks are brand-wide. Preview Light to edit them.',
    },
    /** #4693: approved by the owner (2026-12-04, decision A). */
    loops: 'Loops',
  } satisfies StageCopy,
} as const;

/** Whether the viewer asked for reduced motion. Read on every paint, so a change applies at the next one. */
const reducedMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The Slow motion divisor: view state, kept for the session (a page visit never resets it), never a token. */
let slowmo = 1;
/** The Reduced motion switch (#4571 PR 4, §3.3) and the Compare choice (#5484): view state, kept for the session, never
 *  written to the brand. Reduced motion starts off whatever the OS says: the OS decides only whether the stage plays by
 *  itself. */
let reducedView = false;
let compare: CompareWith = 'off';
/** The open track on the stage's timeline (#4571 PR 5), by its key: view state, closed when the pattern changes. */
let stageTrack: string | null = null;

/** A baseline: the engine run again on `make(lastGoodInput)`, once per input. */
const baseline = (make: (now: BrandInput) => BrandInput): (() => Theme) => {
  let kept: { input: BrandInput; theme: Theme } | null = null;
  return () => {
    if (kept?.input !== lastGoodInput) kept = { input: lastGoodInput, theme: brandTheme(make(lastGoodInput)) };
    return kept.theme;
  };
};
const defaultTheme = baseline(motionDefaultInput);

/** A distance token's px (`distance.nudge`, `space.<step>`), read from the brand's tree once per theme. Drawing only:
 *  where an element travels, never when. */
const treeOf = new WeakMap<Theme, unknown>();
const distancePxOf = (t: Theme) => (token: string): number => {
  let tree = treeOf.get(t);
  if (!tree) { tree = buildTree(t).tree; treeOf.set(t, tree); }
  const n = subNode(tree, `${t.root}.motion.${token}`) ?? subNode(tree, `${t.root}.${token}`);
  return n ? pxOf(tree, n) : 0;
};

/** #5484: the pane width below which the stage draws compact: both panes of a panel at 760, and the one of a panel at 380. */
const STACK_SNUG_MAX = 480;

/** Mount the Motion preview into `host`. Subscriptions are released through `cleanups`. */
export const mountMotionPreview = (host: HTMLElement, cleanups: (() => void)[]): void => {
  const stack = hook(h('div', 'p3-stack p3-preview-stack'), 'motion-preview');
  const card = hook(h('div', 'p3-legacy-card'), 'motion-style-guide');
  card.dataset.theme = 'light';
  stack.append(card);
  host.replaceChildren(stack);
  // #5484: a width class on the pane, as the levers' (`frame.ts`), so a narrow pane keeps the scene in view.
  /** The chip in hand, focused or else playing, whole inside its row: a narrow pane's row scrolls, and a repaint draws it at
   *  its start. Read again when the pane is shown, since a hidden row has no width to scroll in. */
  const showChip = (): void => {
    const row = card.querySelector<HTMLElement>('.mo-usedby');
    const chip = row?.querySelector<HTMLElement>('.mo-usedby-chip:focus') ?? row?.querySelector<HTMLElement>('.mo-usedby-chip[aria-pressed="true"]');
    if (!row || !chip || row.scrollWidth <= row.clientWidth) return;
    const r = row.getBoundingClientRect(), c = chip.getBoundingClientRect();
    if (c.left < r.left || c.right > r.right) row.scrollLeft += c.left - r.left - (r.width - c.width) / 2;
  };
  const fit = new ResizeObserver(() => { stack.dataset.fit = stack.clientWidth > 0 && stack.clientWidth < STACK_SNUG_MAX ? 'snug' : 'full'; showChip(); });
  fit.observe(stack);
  cleanups.push(() => fit.disconnect());
  /** Whether the traces have played on this visit: Play becomes Replay. */
  let played = false;
  /** What the traces drew last, and in which mode: a change in the same mode is a Motion edit. */
  let lastDrawn: string | null = null;
  let lastMode: string | null = null;
  let play: () => void = () => {};
  /** Whether the stage plays again each time it ends (#5484). Off on every visit, so nothing loops unasked. */
  let loop = false;
  /** The motion this visit opened on, and the brand with it (`lastGoodInput` is replaced by an edit, never changed). */
  const opened = lastGoodInput;
  const beforeTheme = baseline((now) => motionBeforeInput(now, opened));

  const paint = (why: 'mount' | 'brand' | 'mode'): void => { redrawKept(card, () => draw(why)); showChip(); };
  const draw = (why: 'mount' | 'brand' | 'mode'): void => {
    const all = resolvedModes(theme);
    const rolesByMode = new Map<string, Record<string, SgRole | undefined>>(all.map((x) => [x.mode as string, x.roles as Record<string, SgRole | undefined>]));
    const cur: string = rolesByMode.has(currentMode) ? currentMode : must(rp.modes[0], 'the first mode');
    const c = sgContext({
      rolesByMode, cur, opp: oppositeOf(cur, rp.modes, (m) => rolesByMode.has(m)), namespace: theme.namespace, modeLabel, badges: false,
      paletteHex: (p, s) => theme.palettes.find((x) => x.palette === p)?.steps.find((x) => x.key === s)?.hex ?? null,
    });
    const page = SG_SURFACES[0];
    const mo = theme.motion;
    const C = MOTION_PREVIEW_COPY;

    const mot = copyOf('Motion');
    const m = palSection(mot.title, mot.desc);
    const reduced = reducedMotion();
    const traces = motionTransitionsSection(mo, cur, {
      slowmo, reduced, played,
      onSlowmo: (v) => { slowmo = v; paint('mode'); },
      onPlay: () => { played = true; },
    }, C.transitions);
    if (!mo.presets.some((p) => p.preset === motionView.preset)) motionView.preset = mo.presets[0]?.preset ?? '';
    const side = (t: Theme): StageSide => ({ mo: t.motion, distancePx: distancePxOf(t) });
    const base = side(compare === 'default' ? defaultTheme() : lastGoodInput === opened ? theme : beforeTheme());
    const stage = motionStageSection(c, side(theme), base, cur, {
        preset: motionView.preset, pattern: motionView.pattern ?? homePattern(mo.patterns ?? [], motionView.preset), slowmo, reduced, played, reducedView, compare, loop: loop && !reduced,
        onPick: (preset, pattern) => { motionView.preset = preset; motionView.pattern = pattern; stageTrack = null; paint('mode'); },
        onLoop: (on) => { loop = on; if (on) played = true; paint('mode'); },
        onSlowmo: (v) => { slowmo = v; paint('mode'); },
        onPlay: () => { played = true; },
        onReducedView: (on) => { reducedView = on; paint('mode'); },
        onCompare: (on) => { compare = on; paint('mode'); },
        // #4571 PR 5: the track editor's writes, brand-wide, so in Light only (§4.1). Each rebuilds, and the brand
        // repaint plays the edit once (D9 A).
        shadow: (token) => rp.shadows[token]?.[cur] ?? 'none',
        track: stageTrack, onTrack: (k) => { stageTrack = k; paint('mode'); },
        edits: cur === 'light' && !isDerived(cur) ? {
          set: trackSet,
          field: (p, k, f, v) => { setTrackField(p, k, f, v); rebuild(); },
          everywhere: (from, to) => { presetEverywhere(mo, from, to); rebuild(); },
          reach: (from, to) => everywhereReach(mo, from, to).length,
          reset: (p, k) => { resetTrack(p, k); rebuild(); },
        } : null,
      }, C.stage);
    play = () => { traces.play(); stage.play(); };
    m.append(stage.node, motionCurvesSection(mo, cur, C.curves), durationRampSection(mo, cur, C.durations), springsSection(mo.spring, C.springs), traces.node);

    const secs = [m];
    // Q24: each section's container on the levers panel's gray, as the other previews' are.
    for (const s of secs) s.classList.add('p3-sgsec');
    card.replaceChildren(...secs.map((s) => ground(c, s, page)));

    // D9: a Motion edit plays the traces once, at the chosen speed, unless reduced motion is on.
    const drawn = JSON.stringify([mo.motionByMode?.[cur]?.duration ?? mo.duration, mo.presets, mo.patterns, mo.presets.map((p) => presetCurveOf(mo, cur, p))]);
    if (why === 'brand' && lastDrawn !== null && lastMode === cur && drawn !== lastDrawn && !reduced) {
      played = true;
      play();
      card.querySelector<HTMLElement>('[data-p3="motion-play"]')!.textContent = C.transitions.replay;
      card.querySelector<HTMLElement>('[data-p3="motion-stage-play"]')!.textContent = C.stage.replay;
    }
    // A repaint draws a new stage, so a stage that was looping picks up again on it.
    else if (loop && !reduced) stage.play();
    lastDrawn = drawn;
    lastMode = cur;
  };
  cleanups.push(subscribe('brand', () => paint('brand')), subscribe('mode', () => paint('mode')));
  // The viewer's reduced motion turned on while the page is open ends a running loop at once, and leaves it off after (#5484).
  const asked = matchMedia('(prefers-reduced-motion: reduce)');
  const onAsked = (): void => { loop = false; paint('mode'); };
  asked.addEventListener('change', onAsked);
  cleanups.push(() => asked.removeEventListener('change', onAsked));
  paint('mount');
};
