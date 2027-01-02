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
 * RENAMED IN PLACE (#4764). The names lost the spaces around their slashes ("Toast / enter / default" became
 * "Toast/enter/default", owner decision B, 2026-12-01). Since a style is found by name, a file written before that holds
 * every style under its former name. A row whose name the file lacks is looked for under `formerAnimationStyleName`,
 * and a style found there is renamed, not replaced: it keeps its id and key, so every frame that plays it still does,
 * and the file holds one style per row, not two. Only a style carrying the ownership mark is renamed (#4777): one
 * without it is someone else's, and is left under the name they gave it. The mark alone decides, with no description
 * fallback as #1040's pass (`rename-styles.ts`) has, because every animation style Prism3 wrote carries it: the stage
 * came after the mark (#1884). That pass is not reused: it renames by a recorded rule table, one rule per name, and
 * this is one rule over every name (the separator), applied by the row loop where it finds the style.
 *
 * HAND EDITS ARE KEPT, AND A STRANGER'S STYLE IS NEVER TAKEN OVER (owner decision Q-MF4 A on #2857, 2026-12-07). Each
 * write leaves a record on the style (`WRITTEN_KEY`, shared plugin data beside the ownership mark): its entries' props
 * as Figma reads them back right after the write, key-sorted. A later run reads the entries again and compares. Equal:
 * nobody changed them since Prism3 did, so the style is rewritten. Different: a designer did, so the style is kept
 * whole and named in the run's summary. The record is read off the HOST, never off the plan, for `member-baseline.ts`'s
 * reason (docs/34 shape 11): a record computed from the plan would agree with any plan and see no hand edit at all. A
 * brand change moves the plan, not the record, so an untouched style is still rewritten. A marked style with no record
 * was written before the record existed, and is Prism3's to rewrite, the posture Q113 A and the description record
 * (#2865, `descriptionIsOurs`) take; the write that follows leaves it recorded. A style under a row's name WITHOUT the
 * ownership mark is someone else's: it is left exactly as it is and named in the summary, and no second style is made
 * under the same name. Only the entries are compared: a designer's description is replaced, as before.
 *
 * A STYLE THE BRAND NO LONGER WRITES IS LEFT IN PLACE, AND LISTED (owner decision Q-MF3 A on #2857, 2026-12-07). The
 * three travel styles (the Tabs underline, the Switch thumb, the Segmented pill) are style-guide rows now, so the plan
 * has no row for them. A file an earlier build themed still holds them, and layers may play them, so they are never
 * removed or rewritten: each style carrying Prism3's mark under a name no row has is named, in one line of the run's
 * summary, as a style the brand no longer writes, as the orphan variables and styles are (`main.ts`, #1737).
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
 * fade's direction under `FIGMA_OPACITY_PROPS`'s (#4690: an exit left at the host's default faded in), and a slide's
 * under `FIGMA_POSITION_PROPS`'s (#4755: an exit left at the host's default slid in);
 * the 2026-11-24 check bound an entry's distance, duration and easing. The executor
 * reads each animation's own property list from `figma.motion.figmaAnimationStyles()` and names a property the
 * animation does not have as a miss, rather than write it blind. A kind this Figma does not list is a miss too.
 *
 * Compiled under `tsconfig.main.json`. The `AnimationStylesApi` port is the slice of `figma` this touches, so it runs
 * against the in-memory shim in `test-write-animation-styles.ts`; the real `figma` satisfies it structurally.
 */
import type { AnimationEntryKind, AnimationEntryRow, AnimationStylesPlan } from '@prism3/engine/figma';
import { formerAnimationStyleName, TRAVEL_GUIDE_ONLY_WHY, DRAW_GUIDE_ONLY_WHY } from '@prism3/engine/figma';
import type { Tick } from './write-figma';
import { bindingTargets } from './binding-targets';
import { failureDetail } from './host-detail';
import { canon } from './persist-figma';
import { isMarkedOwned, markOwned, type Markable } from './provenance';

/** The Figma animation each entry kind is added from, by its `styleId` in `figma.motion.figmaAnimationStyles()` (the seven
 *  the 2026-11-26 check found; #4690: an id, not a name). `null`: no animation does it, so the kind has no entry. */
export const FIGMA_ENTRY_KINDS: Record<AnimationEntryKind, string | null> = {
  opacity: 'Opacity', scale: 'Scale', slide: 'Position', travel: 'Position', turn: 'Rotation', draw: null, size: 'Size', color: null,
};
/** The property each value is written under on an entry. The 2026-11-29 Mac check on #4694 (issue comment 7260597183)
 *  read `delay` on all seven animations and `direction` on `Position` (#4707). A delay binds the preset's delay variable
 *  (`<root>/motion/preset/<name>[/exit]/delay`, TIMING in seconds, as duration is); a file without it gets the value, in
 *  seconds (the Mac probe on #4694, comment 7283831907: `delay: number // default: 0 (s)`). A slide's edge is written
 *  under `direction`, as `FIGMA_SLIDE_DIRECTIONS` maps it. */
export const FIGMA_ENTRY_PROPS = {
  duration: 'duration', easing: 'easing', delay: 'delay', distance: 'distance', from: 'direction',
} as const;
/** The `direction` a slide's edge is written as on Figma's `Position` (#4707). The host's default is `left`, so an
 *  entry written without it slid in from the left (the 2026-11-29 Mac check). Recorded on the real host, RESULT 112,
 *  2026-12-01 (#4758 comment 7328674251): `direction` takes `left, right, top, bottom, top_left, top_right, bottom_left,
 *  bottom_right`, and names the side the element slides from or to. `bottom` is the sheet's edge; `below` is the toast's
 *  nudge up from under its rest, which plays as a slide from the bottom. `end` is `right`, by owner decision A on #4768
 *  (2026-12-02, comment 7334551861, moving off Q-4707-1 C): the host has no logical end, and a Figma style holds one
 *  direction, so the end panel enters from and exits to the right, as in a left-to-right product. A brand with a
 *  right-to-left script also gets a mirrored style, whose end is `left` (#4823, Q-MH11 A). An edge mapped to `null` would
 *  stay a named not-carried miss. */
export const FIGMA_SLIDE_DIRECTIONS: Record<NonNullable<AnimationEntryRow['from']>, string | null> = {
  bottom: 'bottom', below: 'bottom', end: 'right',
};
/** The edge a right-to-left twin writes in place of the one above. Only `end` has a side. */
const RTL_SLIDE_DIRECTIONS: typeof FIGMA_SLIDE_DIRECTIONS = { ...FIGMA_SLIDE_DIRECTIONS, end: 'left' };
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
 *  comment 7283745987) saw "Dialog / exit / panel / default" (now "Dialog/exit/panel/default") fade IN: an entry added with only its duration and easing
 *  plays the host's default, `type: fadeIn`. The Mac probe on #4694 (comment 7283831907) read the props as `type, amount,
 *  startFrame, endFrame, delay, duration, easing`, with `type` one of `fadeIn` (0 → 1), `fadeOut` (1 → 0) or `custom`.
 *  So an enter writes `fadeIn` and an exit `fadeOut`. `amount` (the opacity at the faded end, default 0) is left at the
 *  host's default: no motion token holds a start or end opacity other than 0, so there is nothing to write.
 *  A CROSS-FADE (#4761, owner decision A, 2026-12-02) is two styles, one per panel (the engine's `CROSS_FADE_SIDES`), and
 *  each side's entry is `custom`: the outgoing one from `startFrame` 100 to `endFrame` 0, the incoming one from 0 to 100.
 *  Recorded on the real host, RESULT 114, 2026-12-02 (#4761): with `custom`, `startFrame` and `endFrame` are opacity in
 *  percent (0 to 100), not fractions (0 → 1 plays invisible) and not time; the two played together read as a true
 *  cross-fade. `custom` shows no Amount, so none is written. */
export const FIGMA_OPACITY_PROPS = {
  type: 'type', fadeIn: 'fadeIn', fadeOut: 'fadeOut', custom: 'custom', start: 'startFrame', end: 'endFrame',
} as const;
/** A cross-fade side's opacity at its start and its end, in Figma's percent (RESULT 114). */
export const CROSS_FADE_FRAMES = { out: { start: 100, end: 0 }, in: { start: 0, end: 100 } } as const;
/** How a slide's direction of play is written on Figma's `Position` animation (#4755). Recorded on the real host, RESULT
 *  112, 2026-12-01 (#4755): `Position.props.type` is `slide_in`, `slide_out` or `custom`, default `slide_in`, and
 *  the sheet's exit panel style read `slide_in`, so an exit written without it slid IN, as a fade did before #4690.
 *  So a slide on an enter writes `slide_in` and one on an exit `slide_out`. `custom` (which reads `startX`…`endY`) is
 *  never written. Only a `slide` entry takes it: a `travel` entry (the Tabs underline, the Switch thumb, the Segmented
 *  pill) is a `change` half that also lands on `Position`. It writes no `type` and plays the host's default, by owner
 *  decision B on #4765 (2026-12-04, comment 7429616234), and its style records the travel as not carried
 *  (`NOT_CARRIED.travel`), as an unwritten edge or distance is. `custom` is revisited once a Mac check shows whether it
 *  reads as a travel. */
export const FIGMA_POSITION_PROPS = { type: 'type', slideIn: 'slide_in', slideOut: 'slide_out' } as const;
/** A fraction as Figma's percent, to a tenth (0.96 → 96). */
const percentOf = (scale: number): number => Math.round(scale * 1000) / 10;

/** What a style doesn't carry, in the plain words the style guide's row says them in (the edge's and the distance's,
 *  #2857, the distance's DRAFT: an executor-revision follow-up rewords it; the travel's: owner wording, Q-4765-1 A, 2026-12-05). */
export const NOT_CARRIED = { edge: 'the edge it slides from', distance: 'its own-size distance', travel: 'where it travels from and to' } as const;
/** Why each is not written, as the report's miss says it. An edge waits on a host property, a distance can't be written; a travel's
 *  property is named (RESULT 112) but held by owner decision B on #4765 (the travel's reason: owner wording, Q-4765-2 A). */
const NOT_CARRIED_WHY: Record<keyof typeof NOT_CARRIED, string> = {
  edge: "Figma's property for it is not named (#2857)",
  // Checked in Figma, 2027-01-01 (#1756): a slide's distance takes a number only, so an element's own size can't be written. DRAFT.
  distance: 'a Figma slide takes a number, not a share of the element',
  travel: 'how Figma plays a travel is not settled (#4765)',
};
/** Where the list rides on the style: Prism3's shared plugin data, as the ownership mark does. */
export const NOT_CARRIED_NS = 'prism3';
export const NOT_CARRIED_KEY = 'animation-not-carried';

/** Where the record of what Prism3 last wrote rides on the style (Q-MF4 A): the same namespace as the mark. */
export const WRITTEN_KEY = 'animation-written';
/** What a style's entries hold, as Figma reads them back: each entry's props, in order, key-sorted. Never the entry's id,
 *  which a host may mint afresh, and never its name, which is a label (#4690). */
export const entriesPrint = (s: { readonly animationEntries: readonly AnimationEntryNode[] }): string =>
  canon(s.animationEntries.map((e) => e.props ?? {}));
/** The record on a style, or '' when it has none or it cannot be read. */
const recordOf = (s: Markable): string => {
  try { return s.getSharedPluginData?.(NOT_CARRIED_NS, WRITTEN_KEY) ?? ''; } catch { return ''; }
};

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
  /** Styles found under their former, spaced name and renamed in place (#4764). */
  renamed?: number;
  /** Entries added, across every style, after the style's old entries were removed. */
  entries: number;
  /** Entry values bound to a variable. */
  bound: number;
  misses: string[];
  /** Q-MF4 A: Prism3's styles a designer changed since Prism3 last wrote them, kept as they are. */
  kept?: string[];
  /** Q-MF4 A: rows whose name a style without Prism3's mark already holds, left alone. */
  theirs?: string[];
  /** Q-MF3 A: Prism3's styles under a name the plan no longer has (the travel styles an earlier build wrote), left in
   *  place, in the file's order. */
  noLongerWritten?: string[];
  /** The general patterns Theme previews that get no style (#2857): those that only travel (`step`, `settle`) and those
   *  that draw a line (`draw`). */
  travelOnly?: string[];
  drawOnly?: string[];
};

/** Writes the plan. Idempotent: a style is found by name and keeps its identity; its entries are replaced. */
/** The names a row's style may have had, in the order they are looked for (#4764, #4761). */
const formerNamesOf = (row: AnimationStylesPlan['styles'][number]): string[] =>
  [formerAnimationStyleName(row.name), ...(row.formerName ? [row.formerName, formerAnimationStyleName(row.formerName)] : [])].filter((n) => n !== row.name);
/** The styles the plan would write over with no record to tell a person's edit by (#6804): each row's own, or the one it would rename. */
export const unrecordedOf = (plan: AnimationStylesPlan, local: readonly AnimationStyleNode[]): AnimationStyleNode[] => plan.styles.flatMap((row) => {
  const under = (n: string) => local.filter((s) => s.name === n), owned = (l: AnimationStyleNode[]) => l.find(isMarkedOwned);
  const named = under(row.name), s = named.length ? owned(named) : formerNamesOf(row).map((n) => owned(under(n))).find(Boolean);
  return s && s.animationEntries.length && !recordOf(s) ? [s] : [];
});

export const applyAnimationStylesPlan = async (plan: AnimationStylesPlan, host: unknown, tick?: Tick, bindIn?: readonly string[]): Promise<AnimationStylesResult> => {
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
  // Two styles under one name: Prism3's own wins, so a stranger's same-named style never hides it.
  const byName = new Map<string, AnimationStyleNode>();
  const local = await api.getLocalCustomAnimationStylesAsync();
  for (const s of local) {
    const had = byName.get(s.name);
    if (!had || (!isMarkedOwned(had) && isMarkedOwned(s))) byName.set(s.name, s);
  }
  const misses: string[] = [], kept: string[] = [], theirs: string[] = [];
  let created = 0, renamed = 0, entries = 0, bound = 0;
  for (const row of plan.styles) {
    let s = byName.get(row.name);
    // Q-MF4 A: a style under this name without the mark is someone else's. Left alone, and named.
    if (s && !isMarkedOwned(s)) { theirs.push(row.name); continue; }
    // #4764: a style written under the former name is renamed in place, keeping its id and every frame that plays it.
    // Only Prism3's own (#4777): renaming moves a name someone chose, so a style without the ownership mark is left alone
    // and the row gets a new style, as #1040's pass leaves a client's style (`rename-styles.ts`).
    // #4761: a cross-fade's incoming side also takes over the single style it was before the split, under either separator.
    const formers = formerNamesOf(row);
    const former = formers.find((n) => { const f = byName.get(n); return !!f && isMarkedOwned(f); });
    const formerStyle = former === undefined ? undefined : byName.get(former);
    if (!s && former !== undefined && formerStyle) {
      s = formerStyle;
      s.name = row.name;
      byName.delete(former);
      byName.set(row.name, s);
      renamed++;
    }
    if (!s) { s = api.createCustomAnimationStyle(); s.name = row.name; byName.set(row.name, s); created++; }
    // Q-MF4 A: entries that no longer match the record are a designer's edit. Kept whole, and named.
    const rec = recordOf(s);
    if (rec && rec !== entriesPrint(s)) { kept.push(row.name); continue; }
    markOwned(s);   // the ownership mark (#1884), as every style this plugin writes carries
    s.description = row.description;
    // #6019: the record goes before the entries do. Each addition below waits on Figma, so Prism3 can be closed part-way; a
    // record left standing beside a part-written style would read as the designer's edit on every later run.
    try { s.setSharedPluginData?.(NOT_CARRIED_NS, WRITTEN_KEY, ''); } catch { /* best-effort, as the ownership mark is */ }
    for (const e of [...s.animationEntries]) s.removeAnimationEntry(e.id);
    // WHAT THIS STYLE DOESN'T CARRY (#4608 review, finding 3): a value the plan holds that the host gives no property for
    // yet (#2857). Each is a named miss in the report, never a silent drop, and the list rides on the style itself
    // (`NOT_CARRIED_KEY`), so the style guide's row says it to a designer who never saw the report.
    const notCarried = new Set<string>();
    const unwritten = (key: keyof typeof NOT_CARRIED, detail: string): void => {
      const what = NOT_CARRIED[key];
      if (!notCarried.has(what)) misses.push(`${row.name}: ${detail} is not written${key === 'distance' ? '' : ' yet'}, because ${NOT_CARRIED_WHY[key]}`);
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
      // The delay binds its preset's variable, zero or not, so a brand that re-points a preset's delay re-times every style
      // on it with none rewritten (#4707). A file without the variable gets the value, in seconds. A non-zero delay baked
      // that way is a named miss, in the shape duration and easing report theirs (#4759): the style plays the delay, but
      // re-pointing the preset will not re-time it, and nothing else would say so. A zero delay with no variable stays
      // silent: zero is the host's own default, so the baked value is the one an unbound entry plays anyway.
      if (takes(FIGMA_ENTRY_PROPS.delay)) {
        const v = varByName.get(entry.delay);
        if (v) { props[FIGMA_ENTRY_PROPS.delay] = api.variables.createVariableAlias(v); bound++; }
        else {
          props[FIGMA_ENTRY_PROPS.delay] = entry.delayMs / 1000;
          if (entry.delayMs !== 0) misses.push(`${row.name}: ${entry.delay}`);
        }
      }
      // A distance binds its variable, `motion/distance/*` (#4589) or a `space/*` step (#6777), as the delay binds its
      // preset's. A file without the variable gets the px, and a named miss: the style plays the distance, but
      // re-pointing the token will not move it. A self-sized slide has no px: it is a miss until the host names how a
      // slide takes its own size.
      if (entry.distance && 'px' in entry.distance && takes(FIGMA_ENTRY_PROPS.distance)) {
        const v = entry.distance.variable ? varByName.get(entry.distance.variable) : undefined;
        if (v) { props[FIGMA_ENTRY_PROPS.distance] = api.variables.createVariableAlias(v); bound++; }
        else {
          props[FIGMA_ENTRY_PROPS.distance] = entry.distance.px;
          if (entry.distance.variable) misses.push(`${row.name}: ${entry.distance.variable}`);
        }
      }
      if (entry.distance && 'self' in entry.distance) unwritten('distance', NOT_CARRIED.distance);
      // The edge, as Figma's `direction` (#4707). An edge with no mapping is a miss (none today: `end` is `right` since #4768).
      if (entry.from) {
        const direction = (row.rtl ? RTL_SLIDE_DIRECTIONS : FIGMA_SLIDE_DIRECTIONS)[entry.from];
        if (!direction) unwritten('edge', `${NOT_CARRIED.edge} (${entry.from})`);
        else if (takes(FIGMA_ENTRY_PROPS.from)) props[FIGMA_ENTRY_PROPS.from] = direction;
      }
      if (entry.scale !== undefined) {
        // In on an enter, out on an exit (a `change` half has no scale entry today: hover and press are style-guide only).
        const away = percentOf(entry.scale), out = row.half === 'exit';
        const P = FIGMA_SCALE_PROPS;
        if (takes(P.type)) props[P.type] = out ? P.scaleOut : P.scaleIn;
        if (takes(P.amount)) props[P.amount] = away;
        for (const k of P.start) if (takes(k)) props[k] = out ? 100 : away;
        for (const k of P.end) if (takes(k)) props[k] = out ? away : 100;
      }
      if (entry.kind === 'slide' && row.half !== 'change') {
        // In on an enter, out on an exit (#4755, RESULT 112: an exit left at the host's default slid in).
        const P = FIGMA_POSITION_PROPS;
        if (takes(P.type)) props[P.type] = row.half === 'exit' ? P.slideOut : P.slideIn;
      }
      // A travel writes no `type` (owner decision B on #4765): it plays the host's default, and the style says so.
      if (entry.kind === 'travel') unwritten('travel', NOT_CARRIED.travel);
      if (entry.kind === 'opacity' && entry.fade) {
        // A cross-fade's side (#4761): custom, from 100% to 0% on the outgoing panel and from 0% to 100% on the incoming one.
        const O = FIGMA_OPACITY_PROPS, f = CROSS_FADE_FRAMES[entry.fade];
        if (takes(O.type)) props[O.type] = O.custom;
        if (takes(O.start)) props[O.start] = f.start;
        if (takes(O.end)) props[O.end] = f.end;
      } else if (entry.kind === 'opacity' && row.half !== 'change') {
        // In on an enter, out on an exit (#4690, the 2026-11-30 replay).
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
    // In one stated order, edge, distance, travel, whatever order the entries met them in.
    const said = Object.values(NOT_CARRIED).filter((w) => notCarried.has(w));
    try { s.setSharedPluginData?.(NOT_CARRIED_NS, NOT_CARRIED_KEY, said.length ? JSON.stringify(said) : ''); } catch { /* best-effort, as the ownership mark is */ }
    // Q-MF4 A: the record, read back off the host after the write, so a value the host rounded or filled in is recorded
    // as the host holds it.
    try { s.setSharedPluginData?.(NOT_CARRIED_NS, WRITTEN_KEY, entriesPrint(s)); } catch { /* best-effort, as the ownership mark is */ }
    tick?.wrote?.(s);
    await tick?.();
  }
  // Q-MF3 A: Prism3's own styles that no row wrote, read after the loop so a style renamed in place is under its new name.
  const planned = new Set(plan.styles.map((r) => r.name));
  const noLongerWritten = local.filter((s) => isMarkedOwned(s) && !planned.has(s.name)).map((s) => s.name);
  // The general patterns, whose names have no component in them, are previewed in Theme as the others are, so the run says
  // when one gets no style (#2857). A component's travel is not listed: its component still gets its other styles.
  const travelOnly = plan.guideOnly.filter((g) => !g.reduced && !g.element && !g.pattern.includes('/') && g.why === TRAVEL_GUIDE_ONLY_WHY).map((g) => g.pattern);
  // `draw/in` and `draw/out` are the two halves of `draw`.
  const drawOnly = [...new Set(plan.guideOnly.filter((g) => !g.reduced && g.why === DRAW_GUIDE_ONLY_WHY).map((g) => g.pattern.split('/')[0]!))];
  return { written: true, total: plan.styles.length, created, renamed, entries, bound, misses, kept, theirs, noLongerWritten, travelOnly, drawOnly };
};

/** Apply Theme's summary line for this stage (#2857): how many styles, and how many values they don't carry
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

/** The first three names, and how many more (#2857; the overflow's wording owner-approved 2026-12-07, on #5102). */
const namedFew = (names: readonly string[]): string =>
  `${names.slice(0, 3).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}`;
/** Q-MF4 A: the summary's lines for the styles this stage left alone, one item each (#2857; owner-approved 2026-12-07,
 *  on #5102): the hand-edited styles it kept, in one line, and each row a stranger's style already holds, the first three
 *  named. Q-MF3 A: Prism3's styles the brand no longer writes, in one line, the first three named (owner-approved 2026-12-07). */
export const animationStylesLeftNotes = (r: AnimationStylesResult): string[] => {
  const kept = r.kept ?? [], theirs = r.theirs ?? [], gone = r.noLongerWritten ?? [], travel = r.travelOnly ?? [], draw = r.drawOnly ?? [];
  return [
    ...(gone.length ? [`${gone.length} animation ${gone.length === 1 ? 'style' : 'styles'} the brand no longer writes: ${namedFew(gone)}.`] : []),
    // One kept style is "it", two or more "them" (owner decision 2026-12-07, on #5116). The overflow needs more than three,
    // so it is always "them".
    ...(kept.length ? [`Kept your edits to ${kept.length} animation ${kept.length === 1 ? 'style' : 'styles'}: ${namedFew(kept)}. Prism3 didn't rewrite ${kept.length === 1 ? 'it' : 'them'}.`] : []),
    ...theirs.slice(0, 3).map((n) => `${n}: a style of yours already has this name, so Prism3 left it alone.`),
    ...(theirs.length > 3 ? [`${theirs.length - 3} more styles of yours already have Prism3's names, so Prism3 left them alone.`] : []),
    // Last, since it is about the file's motion, not about a style left alone. DRAFT copy (#2857).
    ...(travel.length ? [`No Figma style for ${travel.join(' or ')}: ${travel.length === 1 ? 'it moves' : 'each moves'} between two places.`] : []),
    ...(draw.length ? [`No Figma style for ${draw.join(' or ')}: how a style draws a line isn't settled.`] : []),
  ];
};
