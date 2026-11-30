/**
 * Prism3 Figma plugin — the ANIMATION STYLES write adapter (#2857, motion phase 3).
 *
 * The live executor for the engine's `AnimationStylesPlan` (`figma-animation-styles.ts`): one Figma custom animation
 * style per motion pattern (or per moving element of one), and its reduced sibling. Each entry binds the published
 * preset variables (`<root>/motion/preset/<name>[/exit]/duration`, `…/easing`), never a hidden primitive, so re-pointing
 * a preset re-times every style that plays on it with no style rewritten.
 *
 * REPLACE, NEVER EDIT. An animation entry's properties cannot be edited after it is added (the 2026-11-24 app check on
 * #2857). So an update keeps the STYLE, found by name, which keeps its id and key, and so every layer and instance that
 * uses it, and replaces its ENTRIES: every entry the style holds is removed, then the plan's are added. A re-apply with
 * nothing changed writes the same entries again; the style the layers point at never changes.
 *
 * NOT EVERY FIGMA HAS IT. `supportsAnimationStyles` reads the host for the API; a host without it (an older Figma, the
 * paste harness) skips the stage and says so, and every other stage of the apply is unaffected.
 *
 * THE HOST'S IDS. Figma offers exactly seven animations an entry can be added from: `Position`, `Scale`, `Rotation`,
 * `Size`, `Opacity`, `Path` and `TextStagger` (the 2026-11-26 check on #2857). Those are each animation's `styleId`, the
 * argument `addAnimationEntryAsync` takes: both app checks passed them there (`addAnimationEntryAsync('Position', …)`),
 * and a refused one answered "No available animation found with presetId". An animation's `name` is its label, which the
 * checks never recorded, so it is never matched: matching it wrote 59 empty styles on a real host (#4690). None animates a fill, so a color track has
 * no entry (`FIGMA_ENTRY_KINDS.color` is null, and the engine's plan writes none). Each value is written under the
 * property `FIGMA_ENTRY_PROPS` names, a scale under `FIGMA_SCALE_PROPS`'s (#4690: Figma's `Scale` has no `scale`), and a
 * fade's direction under `FIGMA_OPACITY_PROPS`'s (#4690: an exit left at the host's default faded in);
 * the 2026-11-24 check bound an entry's distance, duration and easing. The executor
 * reads each animation's own property list from `figma.motion.figmaAnimationStyles()` and names a property the
 * animation does not have as a miss, rather than write it blind. A kind this Figma does not list is a miss too.
 *
 * Compiled under `tsconfig.main.json`. The `AnimationStylesApi` port is the slice of `figma` this touches, so it runs
 * against the in-memory shim in `test-write-animation-styles.ts`; the real `figma` satisfies it structurally.
 */
import type { AnimationEntryKind, AnimationStylesPlan } from '@prism3/engine/figma';
import { bindingTargets } from './binding-targets';
import { failureDetail } from './host-detail';
import { markOwned, type Markable } from './provenance';

/** The Figma animation each entry kind is added from, by its `styleId` in `figma.motion.figmaAnimationStyles()` (the seven
 *  the 2026-11-26 check found; #4690: an id, not a name). `null`: no animation does it, so the kind has no entry. */
export const FIGMA_ENTRY_KINDS: Record<AnimationEntryKind, string | null> = {
  opacity: 'Opacity', scale: 'Scale', slide: 'Position', travel: 'Position', turn: 'Rotation', size: 'Size', color: null,
};
/** The property each value is written under on an entry. `null` is a value this build does not write: a preset's delay
 *  (0 for every default preset; a delayed preset plays at once in Figma until its property is named), and the edge a
 *  self-sized slide comes from (`Dialog / bottom`, `Dialog / end`). */
export const FIGMA_ENTRY_PROPS: { duration: string; easing: string; delay: string | null; distance: string; from: string | null } = {
  duration: 'duration', easing: 'easing', delay: null, distance: 'distance', from: null,
};
/** How a scale is written on Figma's `Scale` animation (#4690). It has no `scale` property: the 2026-11-29 Mac check on
 *  #4694 (issue comment 7260597183) read its props as `type, axis, amount, wStartWithDivider, wEndWithoutDivider,
 *  hStartWithoutDivider, wEndWithDivider, hStartWithDivider, hEndWithoutDivider, delay, duration, easing`, and an entry
 *  added without them played Figma's default, `type: scaleIn, amount: 120`, width and height from 120 to 100
 *  (comment 7260611251). So `amount` is the scale the element moves away from, in percent, and the start and end fields
 *  are the two ends of the move in percent. The engine's `scale` is that same away-from scale as a fraction (0.96).
 *  An enter scales in from it to 100 (`scaleIn`, the observed default); an exit scales out from 100 to it (`scaleOut`,
 *  not yet seen on a host). Every start and end field is written, with and without its divider, since the check did not
 *  say which ones Figma plays. */
export const FIGMA_SCALE_PROPS = {
  type: 'type', amount: 'amount',
  start: ['wStartWithDivider', 'hStartWithoutDivider', 'hStartWithDivider'],
  end: ['wEndWithoutDivider', 'wEndWithDivider', 'hEndWithoutDivider'],
  scaleIn: 'scaleIn', scaleOut: 'scaleOut',
} as const;
/** How a fade's direction is written on Figma's `Opacity` animation (#4690). The owner's replay on 2026-11-30 (#4719,
 *  comment 7283745987) saw "Dialog / exit / panel / default" fade IN: an entry added with only its duration and easing
 *  plays the host's default, `type: fadeIn`. The Mac probe on #4694 (comment 7283831907) read the props as `type, amount,
 *  startFrame, endFrame, delay, duration, easing`, with `type` one of `fadeIn` (0 → 1), `fadeOut` (1 → 0) or `custom`.
 *  So an enter writes `fadeIn` and an exit `fadeOut`. `amount` (the opacity at the faded end, default 0) is left at the
 *  host's default: no motion token holds a start or end opacity other than 0, so there is nothing to write. `startFrame`
 *  and `endFrame` are read only by `custom`, which this build never writes. A `change` half (a cross-fade) writes no
 *  `type`, so it still plays the host's default: which way it should play is the owner's call, not this build's. */
export const FIGMA_OPACITY_PROPS = { type: 'type', fadeIn: 'fadeIn', fadeOut: 'fadeOut' } as const;
/** A fraction as Figma's percent, to a tenth (0.96 → 96). */
const percentOf = (scale: number): number => Math.round(scale * 1000) / 10;

/** What a style doesn't carry, in the plain words the style guide's row says them in (DRAFT copy, #2857). */
export const NOT_CARRIED = { delay: 'its delay', edge: 'the edge it slides from', distance: 'its own-size distance' } as const;
/** Where the list rides on the style: Prism3's shared plugin data, as the ownership mark does. */
export const NOT_CARRIED_NS = 'prism3';
export const NOT_CARRIED_KEY = 'animation-not-carried';

type Alias = { type: 'VARIABLE_ALIAS'; id: string };
export type AnimationEntryNode = { readonly id: string; readonly name: string; readonly props?: Readonly<Record<string, unknown>> };
/** The slice of Figma's `CustomAnimationStyle` this writes. */
export interface AnimationStyleNode extends Markable {
  readonly id: string;
  name: string;
  description: string;
  readonly animationEntries: readonly AnimationEntryNode[];
  addAnimationEntryAsync(styleId: string, props?: Record<string, unknown>): Promise<AnimationEntryNode>;
  removeAnimationEntry(id: string): void;
}
export interface AnimationStylesApi {
  getLocalCustomAnimationStylesAsync(): Promise<AnimationStyleNode[]>;
  createCustomAnimationStyle(): AnimationStyleNode;
  motion: { figmaAnimationStyles(): readonly { styleId: string; name: string; props?: Readonly<Record<string, unknown>> }[] };
  variables: {
    getLocalVariablesAsync(type?: string): Promise<{ id: string; name: string; variableCollectionId?: string }[]>;
    getLocalVariableCollectionsAsync(): Promise<readonly { id: string; name: string }[]>;
    createVariableAlias(target: { id: string }): Alias;
  };
}

/** True when this host can hold custom animation styles. */
export const supportsAnimationStyles = (host: unknown): host is AnimationStylesApi => {
  const h = host as Partial<AnimationStylesApi> | null;
  return !!h && typeof h.createCustomAnimationStyle === 'function' && typeof h.getLocalCustomAnimationStylesAsync === 'function'
    && typeof h.motion?.figmaAnimationStyles === 'function';
};

export type AnimationStylesResult = {
  /** False when the host has no animation styles: nothing was written, and `skipped` says why. */
  written: boolean;
  skipped?: string;
  /** Set when the host has the API but lists none of the animations the plan's entries are added from (#4690): nothing was
   *  created, and the summary says so once. How many animations the host did list, for the report. */
  listed?: number;
  total: number;
  created: number;
  /** Entries added, across every style, after the style's old entries were removed. */
  entries: number;
  /** Entry values bound to a variable. */
  bound: number;
  misses: string[];
};

/** Writes the plan. Idempotent: a style is found by name and keeps its identity; its entries are replaced. */
export const applyAnimationStylesPlan = async (plan: AnimationStylesPlan, host: unknown, tick?: () => Promise<void>, bindIn?: readonly string[]): Promise<AnimationStylesResult> => {
  if (!supportsAnimationStyles(host)) {
    return { written: false, skipped: 'this Figma has no animation styles, so none were written', total: plan.styles.length, created: 0, entries: 0, bound: 0, misses: [] };
  }
  const api = host;
  // Each animation, by its id, and the properties it takes where the host lists them (a host that lists none is not
  // second-guessed). Keyed by `styleId`, never `name` (#4690).
  const listed = api.motion.figmaAnimationStyles();
  const kinds = new Map(listed.map((s) => [s.styleId, { styleId: s.styleId, props: s.props ? new Set(Object.keys(s.props)) : null }] as const));
  // A HOST THAT LISTS NONE OF THEM (#4690). Say it once, up front, and create nothing, rather than an empty style per row
  // and a miss per entry. One kind it does list is enough to go on: each one it lacks is then a named miss, as before.
  const wanted = new Set(plan.styles.flatMap((r) => r.entries.map((e) => FIGMA_ENTRY_KINDS[e.kind]).filter((k): k is string => !!k)));
  if (wanted.size && ![...wanted].some((k) => kinds.has(k))) {
    return { written: false, skipped: `This Figma lists none of the animations they're built from (${[...wanted].join(', ')}).`, listed: listed.length, total: plan.styles.length, created: 0, entries: 0, bound: 0, misses: [] };
  }
  const varByName = await bindingTargets(api.variables, bindIn);
  const byName = new Map((await api.getLocalCustomAnimationStylesAsync()).map((s) => [s.name, s] as const));
  const misses: string[] = [];
  let created = 0, entries = 0, bound = 0;
  for (const row of plan.styles) {
    let s = byName.get(row.name);
    if (!s) { s = api.createCustomAnimationStyle(); s.name = row.name; byName.set(row.name, s); created++; }
    markOwned(s);   // the ownership mark (#1884), as every style this plugin writes carries
    s.description = row.description;
    for (const e of [...s.animationEntries]) s.removeAnimationEntry(e.id);
    // WHAT THIS STYLE DOESN'T CARRY (#4608 review, finding 3): a value the plan holds that the host gives no property for
    // yet (#2857). Each is a named miss in the report, never a silent drop, and the list rides on the style itself
    // (`NOT_CARRIED_KEY`), so the style guide's row says it to a designer who never saw the report.
    const notCarried = new Set<string>();
    const unwritten = (what: string, detail: string): void => {
      if (!notCarried.has(what)) misses.push(`${row.name}: ${detail} is not written yet, because Figma's property for it is not named (#2857)`);
      notCarried.add(what);
    };
    for (const entry of row.entries) {
      const kindName = FIGMA_ENTRY_KINDS[entry.kind];
      const kind = kindName ? kinds.get(kindName) : undefined;
      if (!kindName || !kind) { misses.push(`${row.name}: this Figma has no ${kindName ? `'${kindName}' animation` : 'animation'} for its ${entry.kind} entry`); continue; }
      const props: Record<string, unknown> = {};
      const boundBefore = bound;
      const takes = (key: string): boolean => {
        if (!kind.props || kind.props.has(key)) return true;
        misses.push(`${row.name}: the '${kindName}' animation has no '${key}' property`);
        return false;
      };
      const bind = (key: string | null, name: string): void => {
        if (!key || !takes(key)) return;
        const v = varByName.get(name);
        if (!v) { misses.push(`${row.name}: ${name}`); return; }
        props[key] = api.variables.createVariableAlias(v);
        bound++;
      };
      bind(FIGMA_ENTRY_PROPS.duration, entry.duration);
      bind(FIGMA_ENTRY_PROPS.easing, entry.easing);
      // A delay of 0 plays the same unwritten; any other is a miss until the host names a delay property.
      if (FIGMA_ENTRY_PROPS.delay) bind(FIGMA_ENTRY_PROPS.delay, entry.delay);
      else if (entry.delayMs > 0) unwritten(NOT_CARRIED.delay, `its ${entry.delayMs}ms delay (${entry.delay})`);
      // A distance is written as its px (no motion distance variable exists in Figma yet, #4589). A self-sized slide has
      // no px: it is a miss until the host names how a slide takes its own size.
      if (entry.distance && 'px' in entry.distance && takes(FIGMA_ENTRY_PROPS.distance)) props[FIGMA_ENTRY_PROPS.distance] = entry.distance.px;
      if (entry.distance && 'self' in entry.distance) unwritten(NOT_CARRIED.distance, 'its own-size distance');
      if (entry.from && FIGMA_ENTRY_PROPS.from && takes(FIGMA_ENTRY_PROPS.from)) props[FIGMA_ENTRY_PROPS.from] = entry.from;
      else if (entry.from && !FIGMA_ENTRY_PROPS.from) unwritten(NOT_CARRIED.edge, `the edge it slides from (${entry.from})`);
      if (entry.scale !== undefined) {
        // In on an enter, out on an exit (a `change` half has no scale entry today: hover and press are style-guide only).
        const away = percentOf(entry.scale), out = row.half === 'exit';
        const P = FIGMA_SCALE_PROPS;
        if (takes(P.type)) props[P.type] = out ? P.scaleOut : P.scaleIn;
        if (takes(P.amount)) props[P.amount] = away;
        for (const k of P.start) if (takes(k)) props[k] = out ? 100 : away;
        for (const k of P.end) if (takes(k)) props[k] = out ? away : 100;
      }
      if (entry.kind === 'opacity' && row.half !== 'change') {
        // In on an enter, out on an exit (#4690, the 2026-11-30 replay). A `change` half is left at the host's default.
        const O = FIGMA_OPACITY_PROPS;
        if (takes(O.type)) props[O.type] = row.half === 'exit' ? O.fadeOut : O.fadeIn;
      }
      // ONE ENTRY THE HOST REFUSES IS ONE MISS (#4690 review, should-fix 1). A throw here would end Apply Theme before the
      // brand input is saved; instead it is named, the host's reason in `failureDetail` form after a head the report cuts at
      // (#4253), and the other entries are still written.
      try {
        await s.addAnimationEntryAsync(kind.styleId, props);
      } catch (err) {
        bound = boundBefore;   // its bindings never landed
        misses.push(`${row.name}: the ${entry.kind} entry ('${kindName}') was not added, Figma refused the write (${failureDetail(err)})`);
        continue;
      }
      entries++;
    }
    // In one stated order, delay, edge, distance, whatever order the entries met them in.
    const said = Object.values(NOT_CARRIED).filter((w) => notCarried.has(w));
    try { s.setSharedPluginData?.(NOT_CARRIED_NS, NOT_CARRIED_KEY, said.length ? JSON.stringify(said) : ''); } catch { /* best-effort, as the ownership mark is */ }
    await tick?.();
  }
  return { written: true, total: plan.styles.length, created, entries, bound, misses };
};

/** Apply Theme's summary line for this stage (DRAFT copy, #2857): how many styles, and how many values they don't carry
 *  yet, the first three named. Empty when this Figma has no animation styles API at all; one line when it has the API but
 *  lists none of the animations (#4690, wording approved as AS-4690-2 A). */
export const animationStylesNote = (r: AnimationStylesResult): string => {
  // #4690: the API is there but lists none of the animations, so the stage says so, once (the owner's wording, AS-4690-2 A,
  // 2026-11-29). The list is the plan's own kinds, in `skipped`.
  if (!r.written && r.listed !== undefined) return `Animation styles: none written. ${r.skipped}`;
  if (!r.written) return '';
  const head = `Animation styles: ${r.total} (+${r.created})`;
  if (!r.misses.length) return head;
  const shown = r.misses.slice(0, 3).join('; ');
  return `${head}; ${r.misses.length} ${r.misses.length === 1 ? 'value' : 'values'} not written: ${shown}${r.misses.length > 3 ? '; …' : ''}`;
};
