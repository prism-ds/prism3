/**
 * Prism3 engine — Figma animation styles, one per motion pattern, and its reduced sibling (#2857, motion phase 3).
 *
 * PURE: no `node:*`, no I/O. The plugin writes this plan (`apps/plugin/src/write-animation-styles.ts`).
 *
 * WHAT A STYLE IS. Each motion pattern (`motion-patterns.ts`, Q-PT1 A) becomes a Figma animation style whose entries are
 * its tracks. Every entry binds the published PRESET variables the track names (`<root>/motion/preset/<name>[/exit]/
 * duration`, `…/easing`, `…/delay`), never a hidden primitive (Q-MS1 A; the structure review's Q-MO1 and Q-M7 A, as
 * revised). So re-pointing a preset, which is one alias move on its variables, re-times every style that plays on it,
 * live, with no style rewritten.
 *
 * THE REDUCED SIBLING (Q-PT20, as revised 2026-11-26; Q-PT11 A). Each track plays as its reduced kind says: `keep` plays
 * the same entry on the preset's `duration-reduced`; `fade` swaps the movement for an opacity entry on `duration-reduced`;
 * `off` adds nothing (the element takes its end state at once). A reduced style with no entry is not written: the element
 * does not move.
 *
 * NAMES (Q-PT17, Q-PT19 A; Q-PT20 as revised 2026-11-26). Every pattern is a folder holding its `default` and `reduced`
 * styles, with nothing loose beside it: "Dialog/enter/default", "Dialog/enter/reduced". The component is capitalized
 * and the rest of the pattern path follows as written; a state change sits under "State/". Where a pattern moves several
 * elements, each element is a folder of its own inside the pattern's ("Dialog/enter/panel/default"). The segments are
 * joined by a plain slash (owner decision B, 2026-12-01, #4764), as every other Prism3 variable and style is named; they
 * were joined by " / " before, and `formerAnimationStyleName` gives that old name, so a file holding it is renamed in
 * place rather than given a second style.
 *
 * DECIDED BY THE 2026-11-26 CHECKS ON #2857: no animation entry carries a fill color, so a color track has no entry, and
 * hover and press (whose cue is color) are style-guide rows only (Q-PT18 A's condition, not met). The entry kinds' names
 * are the host's (`write-animation-styles.ts`), and TIMING is in seconds (`emit-figma-dims.ts`).
 *
 * A TRAVEL IS STYLE-GUIDE ONLY TOO (owner decision Q-MF3 A on #2857, 2026-12-07). A travel (the Tabs underline, the
 * Switch thumb, the Segmented pill) moves between two places in a layout. Figma's Position plays one only as `custom`,
 * from a start to an end position that differs on every instance and that no token holds (#4765), so a written travel
 * style played the host's default, a 200px slide in from the left. A travel track has no entry, and each travel element
 * is a style-guide row of its own, with its reason. `ANIMATION_STYLE_SWITCHES.travelEntries`.
 *
 * STILL THE OWNER'S (posted on #2857 by this build): the GRAIN. A Figma animation style plays on the one layer it is
 * applied to, and a pattern can move several (a dialog's scrim, panel and content). As built, a pattern that moves more
 * than one element is a style per element; one that moves one element is one style. `ANIMATION_STYLE_SWITCHES.grain`.
 */
import type { Theme } from './theme';
import { at, buildTree, deref } from './tree';
import { nsName } from './emit-figma-color';
import { RTL_SET_PREFIX } from './rtl-components';
import { reducedEasingRole, reducedKeepsDelay } from './theme-motion';
import { MOTION_PATTERNS, motionPlainWords, reducedKindOf, type MotionPattern, type MotionTrack, type PatternHalf, type SlideFrom } from './motion-patterns';

export const ANIMATION_STYLE_SWITCHES: {
  /** Can a Figma animation style carry a fill color? No: the 2026-11-26 check found no entry kind that animates a fill. So
   *  a color track has no entry, and hover and press are style-guide rows only (Q-PT18 A). */
  colorEntries: boolean;
  /** OWNER DECISION (this build): one style per moving element of a pattern that moves several (`element`), or one style
   *  per pattern holding every element's entries (`pattern`). */
  grain: 'element' | 'pattern';
  /** Can a Figma animation style carry a travel, from one place in a layout to another? No (owner decision Q-MF3 A on
   *  #2857, 2026-12-07; #4765): so a travel track has no entry, and its element is a style-guide row only. */
  travelEntries: boolean;
  /** Can a Figma animation style draw a line on or off? Not settled (#1756 Q-MH2 A: "`draw` is probably a style guide
   *  row"): so a draw track has no entry, and its pattern is a style-guide row only. */
  drawEntries: boolean;
} = { colorEntries: false, grain: 'element', travelEntries: false, drawEntries: false };

/** Why a draw has no style. DRAFT copy, the owner's. */
export const DRAW_GUIDE_ONLY_WHY = 'How a Figma animation style draws a line is not settled.';

/** The patterns under "State/" in the picker (Q-PT19 A): changes of a control's state, not a component arriving. Typed:
 *  a new state pattern is named here on purpose. */
export const STATE_PATTERNS: readonly string[] = ['hover', 'pressed', 'pressed/release'];
/** Why a state pattern has no style (Q-PT18 A; the 2026-11-26 check on #2857). */
const GUIDE_ONLY_WHY = 'a state change, and no Figma animation entry carries a fill color (the 2026-11-26 check on #2857, Q-PT18 A)';
/** Why a travel has no style (Q-MF3 A on #2857, 2026-12-07). Copy owner-approved 2026-12-07, from the options comment. */
export const TRAVEL_GUIDE_ONLY_WHY = 'A travel moves between two places in the layout, and no token holds that distance.';

/** What an entry animates. The host maps each to one of its own animation kinds (`write-animation-styles.ts`). */
export type AnimationEntryKind = 'opacity' | 'scale' | 'slide' | 'travel' | 'turn' | 'draw' | 'size' | 'color';

export type AnimationEntryRow = {
  kind: AnimationEntryKind;
  /** The pattern element the entry moves (`panel`), for the description and the style guide. */
  element: string;
  /** The preset path the track names (`surface.exit`). */
  preset: string;
  /** The Figma variables the entry binds, by name: the preset's TIMING and EASING slots. */
  duration: string;
  easing: string;
  delay: string;
  /** The delay that variable resolves to for this brand, in ms. Zero for every default preset; a brand that re-points a
   *  preset's delay (`motionPersonality.presets.<name>.delay`) makes it more. The host may not take a delay yet, so the
   *  executor names any it can't write. */
  delayMs: number;
  /** A slide's distance: the px its token resolves to for this brand and the Figma variable the entry binds, or the
   *  element's own size. The variable is `<root>/motion/distance/<name>` for a `distance.*` token (#4589) and
   *  `<root>/space/<step>` for a space step (#6777). A file without it gets the px. */
  distance?: { px: number; token?: string; variable?: string } | { self: true };
  from?: SlideFrom;
  /** A scale's start scale (Q-PT10 A), a track value, not a token. */
  scale?: number;
  /** Which way a cross-fade's side fades (#4761): `out` on the outgoing element, `in` on the incoming one. Only an opacity
   *  entry on a `change` half carries it; the host writes it as a custom fade from 100% to 0% or from 0% to 100%. */
  fade?: 'out' | 'in';
};

export type AnimationStyleRow = {
  name: string;
  description: string;
  pattern: string;
  /** The pattern's half (`enter`, `exit`, `change`), which way its entries play: a scale entry scales in on an enter
   *  and out on an exit (#4690). */
  half: PatternHalf;
  /** The element it moves, or null for a style holding a whole pattern. */
  element: string | null;
  /** A cross-fade's side (#4761): the outgoing or the incoming element. Unset on every other style. */
  side?: CrossFadeSide;
  /** The name this style was written under before #4761 split the cross-fade, so a file holding it renames it in place.
   *  Only the incoming side has one: the single style before the split played the host's default fade-in. */
  formerName?: string;
  reduced: boolean;
  /** The right-to-left twin (#4823, Q-MH11 A): its slide from the end comes from the left. */
  rtl?: true;
  entries: AnimationEntryRow[];
};

export type AnimationStylesPlan = {
  styles: AnimationStyleRow[];
  /** Patterns with no style, and why: a style-guide row only. A travel's row names its element (Q-MF3 A): its pattern
   *  may still write a style for another element (the Tabs panel's cross-fade). */
  guideOnly: { pattern: string; element?: string; reduced: boolean; why: string }[];
};

/** A cross-fade's two sides (#4761, owner decision A, 2026-12-02). A Figma animation style plays on the one layer it is
 *  applied to, and an Opacity entry is one start-to-end on that layer (the Mac probe, RESULT 114), so a cross-fade is two
 *  styles: one on the outgoing element, which fades out, and one on the incoming element, which fades in at the same time.
 *  A `change` half's opacity track is a cross-fade (the Tabs panel, the only one today). */
export type CrossFadeSide = 'outgoing' | 'incoming';
export const CROSS_FADE_SIDES: readonly CrossFadeSide[] = ['outgoing', 'incoming'];
/** Each side's plain words, as a style's description (DRAFT copy for the owner, #4761). */
const crossFadeWords = (element: string, side: CrossFadeSide, reduced: boolean): string =>
  `The ${side} ${element} fades ${side === 'outgoing' ? 'out' : 'in'}${reduced ? ' quickly' : ''}.`;

const entryKind = (tr: MotionTrack): AnimationEntryKind =>
  tr.property === 'transform' ? (tr.transform ?? 'travel') : tr.property;

/** The published variable of one preset slot, by its Figma name (`<root>/motion/preset/surface/exit/duration`). */
export const presetVariable = (root: string, preset: string, slot: 'duration' | 'easing' | 'delay' | 'duration-reduced'): string =>
  nsName(root, `motion/preset/${preset.split('.').join('/')}/${slot}`);

/** What joins a style name's segments: a plain slash (owner decision B, 2026-12-01, #4764). */
export const ANIMATION_STYLE_SEPARATOR = '/';
/** What joined them before #4764. Read only to find a style a file already holds under its old name. */
export const FORMER_ANIMATION_STYLE_SEPARATOR = ' / ';
/** A pattern's folder (Q-PT17, Q-PT19 A): its component capitalized and the rest of its path as written, under "State/"
 *  for a state change, then the element where the pattern moves several. "Dialog/enter", "State/hover",
 *  "Dialog/enter/panel". */
export const animationStyleFolder = (pattern: string, element: string | null): string => {
  const path = [...(STATE_PATTERNS.includes(pattern) ? ['state'] : []), ...pattern.split('/'), ...(element ? [element] : [])];
  return path.map((seg, i) => (i === 0 ? `${seg.charAt(0).toUpperCase()}${seg.slice(1)}` : seg)).join(ANIMATION_STYLE_SEPARATOR);
};
/** A style's name: its folder, then `default` or `reduced` (Q-PT20 as revised 2026-11-26). */
export const animationStyleName = (pattern: string, element: string | null, reduced: boolean): string =>
  `${animationStyleFolder(pattern, element)}${ANIMATION_STYLE_SEPARATOR}${reduced ? 'reduced' : 'default'}`;
/** The name a style had before #4764 ("Toast / enter / default" for "Toast/enter/default"), so Apply Theme can find a
 *  style a file already holds and rename it in place, keeping its id and every layer that plays it. */
export const formerAnimationStyleName = (name: string): string =>
  name.split(ANIMATION_STYLE_SEPARATOR).join(FORMER_ANIMATION_STYLE_SEPARATOR);

const msOf = (v: unknown): number | undefined => {
  const m = typeof v === 'string' ? /^(\d+(?:\.\d+)?)ms$/.exec(v) : null;
  return m ? Number(m[1]) : undefined;
};

const pxOf = (v: unknown): number | undefined => {
  const m = typeof v === 'string' ? /^(-?\d+(?:\.\d+)?)px$/.exec(v) : null;
  return m ? Number(m[1]) : typeof v === 'number' ? v : undefined;
};

/** The plan: every pattern the brand resolved (its track overrides applied), as styles. */
export const buildAnimationStylesPlan = (theme: Theme, sw = ANIMATION_STYLE_SWITCHES): AnimationStylesPlan => {
  const root = theme.root;
  const patterns: readonly MotionPattern[] = (theme.motion as { patterns?: MotionPattern[] } | undefined)?.patterns ?? MOTION_PATTERNS;
  let tree: unknown;
  const distanceOf = (tr: MotionTrack): AnimationEntryRow['distance'] => {
    const d = tr.distance;
    if (!d) return undefined;
    if ('self' in d) return { self: true };
    tree ??= buildTree(theme).tree;
    const path = d.token.startsWith('distance.') ? `${root}.motion.${d.token}` : `${root}.${d.token}`;
    const node = at(tree, path);
    const px = node ? pxOf(deref(tree, node)?.$value) : undefined;
    if (px === undefined) throw new Error(`figma animation styles: track '${tr.element}.${tr.property}' names distance '${d.token}', which resolves to no px value`);
    // The variable the token is published as: `motion/distance/<name>`, or the space step itself (#6777).
    const name = d.token.split('.').join('/');
    return { px, token: d.token, variable: nsName(root, d.token.startsWith('distance.') ? `motion/${name}` : name) };
  };
  const delayMsOf = (preset: string): number => {
    tree ??= buildTree(theme).tree;
    const node = at(tree, `${root}.motion.preset.${preset}.delay`);
    const ms = node ? msOf(deref(tree, node)?.$value) : undefined;
    if (ms === undefined) throw new Error(`figma animation styles: preset '${preset}' has no delay in milliseconds`);
    return ms;
  };
  const halfOf = (preset: string) => {
    const [name, half] = preset.split('.') as [string, string | undefined];
    const p = theme.motion.presets.find((x) => x.preset === name);
    return half === 'exit' ? p?.exit : p;
  };
  const dropsDelay = (preset: string, slot: 'duration' | 'duration-reduced'): boolean => {
    const delay = halfOf(preset)?.delay;
    return slot === 'duration-reduced' && !!delay && delayMsOf(preset) !== 0 && !reducedKeepsDelay(delay);
  };
  const springOf = (preset: string): boolean => {
    const h = halfOf(preset);
    return !!h && 'spring' in h.easing;
  };
  // A track that starts after another (Q-MH1 A, #1756) binds that step's variable in place of its preset's delay. A
  // reduced entry does not wait for another track.
  const afterOf = (tr: MotionTrack, slot: 'duration' | 'duration-reduced'): { delay: string; delayMs: number } | null => {
    if (!tr.after || slot !== 'duration') return null;
    tree ??= buildTree(theme).tree;
    const node = at(tree, `${root}.motion.${tr.after}`);
    const ms = node ? msOf(deref(tree, node)?.$value) : undefined;
    if (ms === undefined) throw new Error(`figma animation styles: track '${tr.element}.${tr.property}' starts after '${tr.after}', which has no time in milliseconds`);
    return { delay: nsName(root, `motion/${tr.after.split('.').join('/')}`), delayMs: ms };
  };
  const entryOf = (tr: MotionTrack, kind: AnimationEntryKind, durationSlot: 'duration' | 'duration-reduced'): AnimationEntryRow => ({
    kind, element: tr.element, preset: tr.preset,
    duration: presetVariable(root, tr.preset, durationSlot),
    // A reduced entry keeps no spring (Q-MH6 A, #1756): a preset eased by one takes its default curve role's variable.
    // It keeps no delay either: a preset's delay is written 0 (all but `hold`), and so is the delay of a track that
    // starts after another, whatever its preset says.
    easing: durationSlot === 'duration-reduced' && springOf(tr.preset) ? nsName(root, `motion/easing-role/${reducedEasingRole(tr.preset.split('.')[0]!, tr.preset.endsWith('.exit'))}`) : presetVariable(root, tr.preset, 'easing'),
    delay: durationSlot === 'duration-reduced' && (tr.after || dropsDelay(tr.preset, durationSlot)) ? '' : presetVariable(root, tr.preset, 'delay'),
    delayMs: durationSlot === 'duration-reduced' && (tr.after || dropsDelay(tr.preset, durationSlot)) ? 0 : delayMsOf(tr.preset),
    ...afterOf(tr, durationSlot),
    ...(kind === 'slide' || kind === 'travel' ? { ...(tr.distance ? { distance: distanceOf(tr) } : {}), ...(tr.from ? { from: tr.from } : {}) } : {}),
    ...(kind === 'scale' && tr.scale !== undefined ? { scale: tr.scale } : {}),
  });
  const styles: AnimationStyleRow[] = [];
  const guideOnly: AnimationStylesPlan['guideOnly'] = [];
  for (const p of patterns) {
    // Hover and press are styles only if a style can carry their color (Q-PT18 A); until then, style-guide rows only.
    if (!sw.colorEntries && STATE_PATTERNS.includes(p.name)) {
      const why = GUIDE_ONLY_WHY;
      guideOnly.push({ pattern: p.name, reduced: false, why }, { pattern: p.name, reduced: true, why });
      continue;
    }
    const elements = [...new Set(p.tracks.map((tr) => tr.element))];
    const split = sw.grain === 'element' && elements.length > 1;
    const groups: { element: string | null; tracks: MotionTrack[] }[] = split
      ? elements.map((el) => ({ element: el, tracks: p.tracks.filter((tr) => tr.element === el) }))
      : [{ element: null, tracks: [...p.tracks] }];
    // A travel has no entry (Q-MF3 A): its element is a style-guide row of its own, named as its style was.
    const travels = sw.travelEntries ? [] : [...new Set(p.tracks.filter((tr) => entryKind(tr) === 'travel').map((tr) => tr.element))];
    for (const el of travels) guideOnly.push({ pattern: p.name, ...(split ? { element: el } : {}), reduced: false, why: TRAVEL_GUIDE_ONLY_WHY });
    const draws = !sw.drawEntries && p.tracks.some((tr) => entryKind(tr) === 'draw');
    if (draws) guideOnly.push({ pattern: p.name, reduced: false, why: DRAW_GUIDE_ONLY_WHY });
    const say = (el: string | null, reduced: boolean): string =>
      el ? motionPlainWords(p, el, reduced) : elements.map((e) => motionPlainWords(p, e, reduced)).join(' ');
    let wrote = 0, wroteReduced = 0;
    for (const g of groups) {
      const usable = g.tracks.filter((tr) => (sw.colorEntries || tr.property !== 'color') && (sw.travelEntries || entryKind(tr) !== 'travel') && (sw.drawEntries || entryKind(tr) !== 'draw'));
      // A cross-fade is a style per side (#4761); every other group is one style, as before.
      const crossFade = p.half === 'change' && usable.some((tr) => tr.property === 'opacity');
      for (const side of crossFade ? CROSS_FADE_SIDES : [undefined]) {
        const folder = side ? [g.element, side].filter(Boolean).join('/') : g.element;
        const sided = (e: AnimationEntryRow): AnimationEntryRow => (side && e.kind === 'opacity' ? { ...e, fade: side === 'outgoing' ? 'out' : 'in' } : e);
        const words = (reduced: boolean): string => (side ? crossFadeWords(g.element ?? 'element', side, reduced) : say(g.element, reduced));
        const sideOf = (reduced: boolean) => (side ? { side, ...(side === 'incoming' ? { formerName: animationStyleName(p.name, g.element, reduced) } : {}) } : {});
        const full = usable.map((tr) => sided(entryOf(tr, entryKind(tr), 'duration')));
        if (!full.length) continue;
        styles.push({ name: animationStyleName(p.name, folder, false), description: words(false), pattern: p.name, half: p.half, element: g.element, ...sideOf(false), reduced: false, entries: full });
        wrote++;
        const reduced = usable.flatMap((tr): AnimationEntryRow[] => {
          const k = reducedKindOf(tr, p);
          return k === 'off' ? [] : [sided(entryOf(tr, k === 'fade' ? 'opacity' : entryKind(tr), 'duration-reduced'))];
        });
        if (reduced.length) { styles.push({ name: animationStyleName(p.name, folder, true), description: words(true), pattern: p.name, half: p.half, element: g.element, ...sideOf(true), reduced: true, entries: reduced }); wroteReduced++; }
      }
    }
    const why = 'its cue is a color change, and no Figma animation entry carries a fill color (the 2026-11-26 check on #2857, Q-PT18 A)';
    // A pattern whose travel is a row of its own already has its default row (Q-MF3 A); what is left of it is color.
    // A pattern left with no style because it only travels, or only draws, is told that: its cue is no color.
    const unstyled = draws ? DRAW_GUIDE_ONLY_WHY : travels.length && p.tracks.every((tr) => entryKind(tr) === 'travel') ? TRAVEL_GUIDE_ONLY_WHY : undefined;
    if (!wrote && !travels.length && !draws) guideOnly.push({ pattern: p.name, reduced: false, why });
    if (!wroteReduced) guideOnly.push({ pattern: p.name, reduced: true, why: unstyled ?? (wrote || travels.length ? "under reduced motion its cue is a color change, and no Figma animation entry carries a fill color (the 2026-11-26 check on #2857, Q-PT18 A)" : why) });
  }
  // A BRAND WITH A RIGHT-TO-LEFT SCRIPT (#4823, Q-MH11 A) also gets a mirrored style for each one that slides from the
  // end, beside its own, since a Figma style holds one direction and the file holds both layouts. Every script the engine
  // takes reads right to left. The name takes the right-to-left sets' prefix, and the words a second sentence (DRAFT).
  if (theme.typography.scripts?.length) {
    styles.push(...styles.filter((s) => s.entries.some((e) => e.from === 'end')).map(({ formerName: _f, ...s }): AnimationStyleRow =>
      ({ ...s, name: `${RTL_SET_PREFIX}${s.name}`, description: `${s.description} For right-to-left layouts.`, rtl: true })));
  }
  return { styles, guideOnly };
};

/** The style guide's rows for the patterns with no style (Q-PT18 A, Q-PT22 A): what each does, in the same plain words a
 *  style's description uses, and why it has no style. One row per pattern, its reduced behavior in the same row. A
 *  travel is a row per travel element (Q-MF3 A), under the folder its style had ("Tabs/select/underline"), and
 *  `replacesStyle`: a file an earlier build themed still holds that style, left in place because layers may play it,
 *  and the row is drawn in its place, so the table says the same in every file. */
export const animationGuideOnlyRows = (sw = ANIMATION_STYLE_SWITCHES): { pattern: string; name: string; description: string; reduced: string; why: string; replacesStyle?: true }[] =>
  MOTION_PATTERNS.flatMap((p) => {
    const els = [...new Set(p.tracks.map((tr) => tr.element))];
    if (!sw.colorEntries && STATE_PATTERNS.includes(p.name)) {
      return [{
        pattern: p.name,
        name: animationStyleFolder(p.name, null),
        description: els.map((e) => motionPlainWords(p, e)).join(" "),
        reduced: els.map((e) => motionPlainWords(p, e, true)).join(" "),
        why: GUIDE_ONLY_WHY,
      }];
    }
    if (!sw.drawEntries && p.tracks.some((tr) => entryKind(tr) === 'draw')) {
      return [{
        pattern: p.name,
        name: animationStyleFolder(p.name, null),
        description: els.map((e) => motionPlainWords(p, e)).join(' '),
        reduced: els.map((e) => motionPlainWords(p, e, true)).join(' '),
        why: DRAW_GUIDE_ONLY_WHY,
      }];
    }
    if (sw.travelEntries) return [];
    const split = sw.grain === 'element' && els.length > 1;
    return [...new Set(p.tracks.filter((tr) => entryKind(tr) === 'travel').map((tr) => tr.element))].map((el) => {
      const name = animationStyleFolder(p.name, split ? el : null);
      return {
        pattern: p.name,
        name,
        description: motionPlainWords(p, el),
        reduced: motionPlainWords(p, el, true),
        why: TRAVEL_GUIDE_ONLY_WHY,
        ...(EARLIER_TRAVEL_STYLE_FOLDERS.includes(name) ? { replacesStyle: true as const } : {}),
      };
    });
  });

/** The travel folders an earlier build wrote a style under (Q-MF3 A): only there does the style-guide row take that
 *  style's place. A style a team made under another travel's folder, such as "Step", is theirs and is drawn. */
const EARLIER_TRAVEL_STYLE_FOLDERS: readonly string[] = ['Tabs/select/underline', 'Switch/toggle/thumb', 'Segmented/select/pill'];

/** What reduced motion does to the element a style folder names, in plain words (the owner's decision of 2026-11-26 on
 *  #4608: an element reduced motion turns off has no reduced style, and its style guide row still says what reduced
 *  motion does). From the engine's patterns; `undefined` for a folder no pattern names. */
export const animationReducedWords = (named: string, sw = ANIMATION_STYLE_SWITCHES): string | undefined => {
  // A right-to-left twin moves what its own style moves, so its folder is read without the prefix (#4823).
  const folder = named.startsWith(RTL_SET_PREFIX) ? named.slice(RTL_SET_PREFIX.length) : named;
  for (const p of MOTION_PATTERNS) {
    const els = [...new Set(p.tracks.map((tr) => tr.element))];
    const split = sw.grain === 'element' && els.length > 1;
    for (const el of split ? els : [null]) {
      if (animationStyleFolder(p.name, el) === folder) return el ? motionPlainWords(p, el, true) : els.map((e) => motionPlainWords(p, e, true)).join(' ');
    }
  }
  return undefined;
};
