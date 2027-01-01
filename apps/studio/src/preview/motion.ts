/**
 * Motion, the preview (#4571, owner decision Q-ME3 A: split from the Depth & motion preview, UI redesign S9.2).
 *
 * WHAT IT SHOWS, in the legacy Style guide's markup: one section, **Motion**, headed and described as the lever section
 * it pairs with, holding the stage. The curves, durations, building blocks and springs are under All details on the settings
 * (`domains/motion-reference.ts`; Q-MO7 A, #5484, which ends Q23's pairing for Motion).
 *
 * WHEN IT PLAYS (owner decision D9 A): once after any Motion edit, and on Play or Replay, at real speed unless a Slow
 * motion divisor is chosen. A Motion edit is a repaint from the `brand` topic that changes what the stage could draw in
 * the same mode; a mode change or a mount plays nothing. With reduced motion on it never plays by itself, and the section
 * says "Reduced motion is on: playing once on request."; Play still plays it once. The Slow motion choice is view state,
 * kept here across repaints, and never written to the brand (#574).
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
import { lastGoodInput, subscribe, theme } from '../state/store';
import { motionBeforeInput, motionDefaultInput } from '../state/motion-default';
import { choosePattern, homePattern, motionView, onView } from '../state/motion-view';
import { h, hook } from '../shell/dom';
import { PRESET_SAYS } from '../ui/motion-words';
import { DOMAINS, type PageData } from '../shell/pages';
import { motionStageSection, type CompareWith, type StageCopy } from './sections/index';
import { brandTheme, motionOnPhone, type BrandInput, type Theme } from '@prism3/engine';
import { SG_SURFACES, ground, palSection } from './sections/kit';
import { motionContext, sideOf } from './motion-context';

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
  /** #4571 PR 3: the stage. The owner approved these on #4665 (2026-11-28): the delay suffix B, and the Used by chips in
   *  human labels as in wireframe A. Its own title and description went with #5484: the stage opens the section. */
  stage: {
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
    phoneView: 'Phone',                                                 // DRAFT (#1756)
    /** #5484 (Q-MO5 A): the choice and the Before side. DRAFT. "This brand" and "Default" are the approved words (#4680). */
    compare: 'Compare', compareWith: { off: 'Off', before: 'Before', default: 'Default' },
    side: { before: ['Before', 'Now'], default: ['Default', 'This brand'] },
    changed: 'changed',
    was: (ms: number) => `was ${ms}ms`,                                 // DRAFT (#5484)
    kind: { fade: 'fades instead', off: 'off' },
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
/** A baseline: the engine run again on `make(lastGoodInput)`, once per input. */
const baseline = (make: (now: BrandInput) => BrandInput): (() => Theme) => {
  let kept: { input: BrandInput; theme: Theme } | null = null;
  return () => {
    if (kept?.input !== lastGoodInput) kept = { input: lastGoodInput, theme: brandTheme(make(lastGoodInput)) };
    return kept.theme;
  };
};
const defaultTheme = baseline(motionDefaultInput);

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
  // Crossing it repaints, since the stage draws "Used by" as a menu below it (Q-MO10 A). A hidden pane has no width and keeps its class.
  let narrow = false;
  const fit = new ResizeObserver(() => {
    const w = stack.clientWidth;
    if (!w) return;
    const now = w < STACK_SNUG_MAX;
    stack.dataset.fit = now ? 'snug' : 'full';
    if (now !== narrow) { narrow = now; paint('mode'); }
  });
  fit.observe(stack);
  cleanups.push(() => fit.disconnect());
  /** Whether the stage has played on this visit: Play becomes Replay. */
  let played = false;
  /** What the stage drew from last, and in which mode: a change in the same mode is a Motion edit. */
  let lastDrawn: string | null = null;
  let lastMode: string | null = null;
  let playStage: () => void = () => {};
  /** Whether the stage plays again each time it ends (#5484). Off on every visit, so nothing loops unasked. */
  let loop = false;
  /** The motion this visit opened on, and the brand with it (`lastGoodInput` is replaced by an edit, never changed). */
  const opened = lastGoodInput;
  const beforeTheme = baseline((now) => motionBeforeInput(now, opened));

  const paint = (why: 'mount' | 'brand' | 'mode'): void => redrawKept(card, () => draw(why));
  const draw = (why: 'mount' | 'brand' | 'mode'): void => {
    const { c, cur, shadow } = motionContext();
    const page = SG_SURFACES[0];
    /** A side as the Phone switch has it (#1756). */
    const baseTheme = compare === 'default' ? defaultTheme() : lastGoodInput === opened ? theme : beforeTheme();
    // Either side: a brand that has just lost its phone settings still has them to compare with.
    const differs = !!theme.motion.phonePresets || !!baseTheme.motion.phonePresets, phone = differs && motionView.phone;
    const seen = (t: Theme): ReturnType<typeof sideOf> => { const s = sideOf(t); return phone ? { ...s, mo: motionOnPhone(s.mo, reducedView) } : s; };
    const brand = seen(theme), mo = brand.mo;
    const C = MOTION_PREVIEW_COPY;

    const mot = copyOf('Motion');
    const m = palSection(mot.title, mot.desc);
    const reduced = reducedMotion();
    const base = seen(baseTheme);
    const stage = motionStageSection(c, brand, base, cur, {
        preset: motionView.preset, pattern: motionView.pattern ?? homePattern(mo.patterns ?? [], motionView.preset), slowmo, reduced, played, narrow, reducedView, compare, loop: loop && !reduced,
        onPick: (pattern) => choosePattern(mo.patterns ?? [], pattern, false),
        says: PRESET_SAYS[motionView.preset] ?? '',
        onLoop: (on) => { loop = on; if (on) played = true; paint('mode'); },
        onSlowmo: (v) => { slowmo = v; paint('mode'); },
        onPlay: () => { played = true; },
        onReducedView: (on) => { reducedView = on; paint('mode'); },
        phoneView: differs ? phone : null, onPhoneView: (on) => { motionView.phone = on; paint('mode'); },
        onCompare: (on) => { compare = on; paint('mode'); },
        shadow,
      }, C.stage);
    playStage = stage.play;
    m.append(stage.node);

    const secs = [m];
    // Q24: each section's container on the levers panel's gray, as the other previews' are.
    for (const s of secs) s.classList.add('p3-sgsec');
    card.replaceChildren(...secs.map((s) => ground(c, s, page)));

    // D9: a Motion edit plays the stage once, at the chosen speed, unless reduced motion is on.
    const drawn = JSON.stringify([mo.motionByMode?.[cur]?.duration ?? mo.duration, mo.presets, mo.patterns, mo.easing, mo.easingRolesByMode?.[cur], mo.easingRoles]);
    if (why === 'brand' && lastDrawn !== null && lastMode === cur && drawn !== lastDrawn && !reduced) {
      played = true;
      playStage();
      card.querySelector<HTMLElement>('[data-p3="motion-stage-play"]')!.textContent = C.stage.replay;
    }
    // A repaint draws a new stage, so a stage that was looping picks up again on it.
    else if (loop && !reduced) stage.play();
    lastDrawn = drawn;
    lastMode = cur;
  };
  cleanups.push(subscribe('brand', () => paint('brand')), subscribe('mode', () => paint('mode')));
  // #5484: a tile chosen on the settings is a request to see it, so the stage draws it and plays it once (D9 A), never by
  // itself under reduced motion.
  cleanups.push(onView((play) => {
    paint('mode');
    if (play && !loop && !reducedMotion()) {
      played = true;
      playStage();
      card.querySelector<HTMLElement>('[data-p3="motion-stage-play"]')!.textContent = MOTION_PREVIEW_COPY.stage.replay;
    }
  }));
  // The viewer's reduced motion turned on while the page is open ends a running loop at once, and leaves it off after (#5484).
  const asked = matchMedia('(prefers-reduced-motion: reduce)');
  const onAsked = (): void => { loop = false; paint('mode'); };
  asked.addEventListener('change', onAsked);
  cleanups.push(() => asked.removeEventListener('change', onAsked));
  paint('mount');
};
