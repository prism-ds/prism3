/**
 * Plugin ANIMATION STYLES write-adapter test (#2857, motion phase 3): drives the REAL `applyAnimationStylesPlan` against
 * an in-memory shim of Figma's custom animation styles and its variables, so the styles are verified with no live Figma.
 *
 *   npx tsx apps/plugin/test-write-animation-styles.ts
 *
 * The shim models what the plugin typings and the 2026-11-24 app check on #2857 say the host does:
 *   - `createCustomAnimationStyle` mints a style with a stable `id` and `key`, `name`, `description` and its entries;
 *   - `addAnimationEntryAsync(styleId, props)` appends an entry, built from one of `figma.motion.figmaAnimationStyles()`,
 *     and an entry's props CANNOT be edited after it is added (the shim freezes them);
 *   - `removeAnimationEntry(id)` removes one, and throws for an id the style does not hold;
 *   - each of `figma.motion.figmaAnimationStyles()` has a `styleId` (`Position`, `Opacity`, …: the ids both app checks
 *     passed to `addAnimationEntryAsync`) and a `name` that is NOT its id (#4690: on a real host, matching the seven by
 *     `name` found none, and 59 styles were written empty). The 2026-11-29 Mac check on #4694 (issue comment 7260597183)
 *     recorded the real ones: each `name` is a localization key (`motion.preset_name.scale`), and each animation lists
 *     its props. The shim's host lists exactly those (`HOST_NAMES`, `HOST_PROPS`), so an entry property the real host
 *     does not have is a miss here too (#4690: `scale` on `Scale` was one, on the real host and not in the old shim);
 *     an unknown id throws the host's own words.
 * Its variables are the motion collection the plugin writes (`buildMotionVarPlan`), each with the published or hidden
 * flag the plan gives it, so "no primitive is bound" is read off the same flags Figma gets.
 *
 * INDEPENDENCE (docs/34): the expected style names, the patterns and which are style-guide only are TYPED here, never
 * read from `figma-animation-styles.ts` or `MOTION_PATTERNS`. What is read back is what landed in the shim.
 */
import { animationReducedWords, buildAnimationStylesPlan, buildMotionVarPlan } from '@prism3/engine/figma';
import { brandTheme, type BrandInput, EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { applyAnimationStylesPlan, animationStylesLeftNotes, animationStylesNote, type AnimationStylesResult } from './src/write-animation-styles';
import { planStyleGuide } from './src/style-guide';
import { FileShim } from './file-shim';
import { themePlans } from './src/apply-theme';
import { emissionOf, fnv } from './src/theme-emission';
import { heldAgrees, readValues } from './src/file-moved';
import { markOf } from './src/persist-figma';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { themeDue, emissionOf } from './src/theme-emission';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
/** Every apply goes through here, so a throw that escapes the executor fails by name rather than crashing the suite
 *  (#4690 review: a host throw used to end the run with no assertion naming it). */
const THREW: AnimationStylesResult = { written: false, skipped: 'the apply threw', total: 0, created: 0, entries: 0, bound: 0, misses: [] };
const apply = async (what: string, ...args: Parameters<typeof applyAnimationStylesPlan>): Promise<AnimationStylesResult> => {
  try { return await applyAnimationStylesPlan(...args); } catch (e) {
    ok(false, `${what}: the apply completes rather than throwing (threw: ${e instanceof Error ? e.message : String(e)})`);
    return THREW;
  }
};

// ---- the shim ----------------------------------------------------------------------------------------------------
type Entry = { id: string; name: string; styleId: string; props: Readonly<Record<string, unknown>> };
/** Each animation's `name` as the real host gives it, a localization key, never its id (the 2026-11-29 Mac check on #4694,
 *  issue comment 7260597183), typed. Never derived by the executor. */
const HOST_NAMES: Record<string, string> = {
  TextStagger: 'motion.preset_name.text_stagger', Position: 'motion.preset_name.position', Scale: 'motion.preset_name.scale',
  Rotation: 'motion.preset_name.rotation', Size: 'motion.preset_name.size', Opacity: 'motion.preset_name.opacity', Path: 'motion.preset_name.path',
};
const LABEL_OF = (styleId: string): string => HOST_NAMES[styleId] ?? `motion.preset_name.${styleId.toLowerCase()}`;
/** Each animation's props, in the order the real host listed them (same check, same comment), typed. */
const HOST_PROPS: Record<string, string[]> = {
  TextStagger: ['positionEnabled', 'positionVisible', 'rotationEnabled', 'rotationVisible', 'scaleEnabled', 'scaleVisible', 'opacityEnabled', 'opacityVisible',
    'blurEnabled', 'blurVisible', 'animationDirection', 'direction', 'distance', 'rotationDirection', 'rotationAmount', 'scaleAmount', 'opacityAmount', 'blurAmount',
    'delay', 'duration', 'easing', 'textDelayGrouping', 'presetStaggerOverlap', 'textDelayOrder', 'clipContent', 'elementTransformOriginMode',
    'elementTransformOriginX', 'elementTransformOriginY'],
  Position: ['type', 'direction', 'distance', 'axis', 'startX', 'startY', 'endX', 'endY', 'delay', 'duration', 'easing'],
  Scale: ['type', 'axis', 'amount', 'wStartWithDivider', 'wEndWithoutDivider', 'hStartWithoutDivider', 'wEndWithDivider', 'hStartWithDivider', 'hEndWithoutDivider', 'delay', 'duration', 'easing'],
  Rotation: ['type', 'direction', 'amount', 'start', 'end', 'delay', 'duration', 'easing'],
  Size: ['type', 'amount', 'axis', 'startWidth', 'startHeight', 'endWidth', 'endHeight', 'delay', 'duration', 'easing'],
  Opacity: ['type', 'amount', 'startFrame', 'endFrame', 'delay', 'duration', 'easing'],
  Path: ['type', 'direction', 'axis', 'segment', 'pathStartStartFrame', 'pathStartEndWithoutDivider', 'pathEndStartWithoutDivider', 'pathStartEndWithDivider',
    'pathEndStartWithDivider', 'pathEndEndFrame', 'delay', 'duration', 'easing'],
};
/** The values an animation's enum prop takes, where a host check recorded them, typed: Opacity's `type` (the 2026-11-30 Mac
 *  probe on #4694, comment 7283831907), Position's `direction` (#4707) and Position's `type` (#4755). A value outside it is refused, as a host
 *  refuses a bad write. */
const HOST_ENUMS: Record<string, Record<string, readonly string[]>> = {
  Opacity: { type: ['fadeIn', 'fadeOut', 'custom'] },
  // Recorded on the real host, RESULT 112, 2026-12-01 (#4758 comment 7328674251): `figma.motion.figmaAnimationStyles()`
  // → `Position.props.direction`, default `left`, described as the side the element slides from or to.
  // `type` likewise, RESULT 112, 2026-12-01 (#4755): `Position.props.type`, default `slide_in`.
  Position: {
    direction: ['left', 'right', 'top', 'bottom', 'top_left', 'top_right', 'bottom_left', 'bottom_right'],
    type: ['slide_in', 'slide_out', 'custom'],
  },
};
let nextId = 0;
class ShimAnimationStyle {
  readonly id = `S:${++nextId}`;
  readonly key = `key-${this.id}`;
  name = '';
  description = '';
  #entries: Entry[] = [];
  #plugin = new Map<string, string>();
  /** `refuse`: the host's throw for one style's entry, or null (#4690 review: a host that refuses one entry). `fill`: props
   *  the host fills in on add where the write left them out, so what it reads back differs from what it was given (the
   *  Q-MF4 arms only; see `FILLING`). */
  constructor(private readonly kinds: ReadonlyMap<string, string>, private readonly refuse?: (style: string, styleId: string) => string | null,
    private readonly fill: Readonly<Record<string, unknown>> = {}) {}
  get animationEntries(): readonly Entry[] { return [...this.#entries]; }
  async addAnimationEntryAsync(styleId: string, props: Record<string, unknown> = {}): Promise<Entry> {
    const name = this.kinds.get(styleId);
    if (!name) throw new Error(`No available animation found with presetId ${styleId}`);
    const refused = this.refuse?.(this.name, styleId);
    if (refused) throw new Error(refused);
    for (const [k, allowed] of Object.entries(HOST_ENUMS[styleId] ?? {})) {
      if (k in props && !allowed.includes(props[k] as string)) throw new Error(`Invalid value for ${styleId}.${k}: ${JSON.stringify(props[k])}, expected one of ${allowed.join(', ')}`);
    }
    const e: Entry = Object.freeze({ id: `E:${++nextId}`, name, styleId, props: Object.freeze({ ...this.fill, ...props }) });
    this.#entries.push(e);
    return e;
  }
  removeAnimationEntry(id: string): void {
    const i = this.#entries.findIndex((e) => e.id === id);
    if (i < 0) throw new Error(`this style has no entry ${id}`);
    this.#entries.splice(i, 1);
  }
  getSharedPluginData(ns: string, k: string): string { return this.#plugin.get(`${ns}:${k}`) ?? ''; }
  setSharedPluginData(ns: string, k: string, v: string): void { this.#plugin.set(`${ns}:${k}`, v); }
}
type ShimVar = { id: string; name: string; hidden: boolean; variableCollectionId: string };
const shimOf = (vars: ShimVar[], kindIds: readonly string[], propsOf: Record<string, string[]> = {}, refuse?: (style: string, styleId: string) => string | null,
  fill?: Readonly<Record<string, unknown>>) => {
  const kinds = new Map(kindIds.map((id) => [id, LABEL_OF(id)] as const));
  const styles: ShimAnimationStyle[] = [];
  return {
    styles,
    getLocalCustomAnimationStylesAsync: async () => [...styles],
    createCustomAnimationStyle: () => { const s = new ShimAnimationStyle(kinds, refuse, fill); styles.push(s); return s; },
    motion: { figmaAnimationStyles: () => [...kinds].map(([styleId, name]) => ({ styleId, name, ...(propsOf[styleId] ? { props: Object.fromEntries(propsOf[styleId].map((k) => [k, 'number'])) } : {}) })) },
    variables: {
      getLocalVariablesAsync: async () => vars,
      getLocalVariableCollectionsAsync: async () => [{ id: 'C:motion', name: 'motion' }],
      createVariableAlias: (v: { id: string }) => ({ type: 'VARIABLE_ALIAS' as const, id: v.id }),
    },
  };
};
const varsOf = (theme: ReturnType<typeof brandTheme>): ShimVar[] =>
  buildMotionVarPlan(theme).flatMap((c) => c.rows.map((r, i) => ({ id: `V:${c.name}:${i}`, name: r.name, hidden: r.hidden, variableCollectionId: 'C:motion' })));

// ---- the expected side, typed ------------------------------------------------------------------------------------
// A brand with no `root` emits under the engine's default token root, `prism`.
const ROOT = 'prism';
const input: BrandInput = { id: 'probe', primary: { l: 0.55, c: 0.15, h: 262 }, neutral: { hue: 262, chroma: 0.008 } } as BrandInput;
/** Every style, by name, as the decisions name them: the pattern a folder, its component capitalized, "State /" for a
 *  state change (Q-PT17, Q-PT19 A), each folder holding `default` and `reduced` (Q-PT20 as revised 2026-11-26); a style per
 *  moving element of a pattern that moves several (this build's grain); and no color entries (the 2026-11-26 check). */
const pair = (folder: string) => [`${folder}/default`, `${folder}/reduced`];
const EXPECTED_STYLES = [
  ...['Dialog/enter', 'Dialog/exit', 'Dialog/bottom/enter', 'Dialog/bottom/exit'].flatMap((p) => ['scrim', 'panel', 'content'].flatMap((e) => pair(`${p}/${e}`))),
  ...['Dialog/end/enter', 'Dialog/end/exit'].flatMap((p) => ['scrim', 'panel'].flatMap((e) => pair(`${p}/${e}`))),
  ...['Toast/enter', 'Toast/exit', 'Tooltip/show', 'Tooltip/hide', 'Popover/open', 'Popover/close', 'Fade/in', 'Fade/out'].flatMap(pair),
  ...pair('Accordion/expand/panel'), 'Accordion/expand/indicator/default',
  ...pair('Accordion/collapse/panel'), 'Accordion/collapse/indicator/default',
  // #4761 (owner decision A, 2026-12-02): the Tabs panel's cross-fade is a style per panel, the outgoing and the incoming.
  // Q-MF3 A (2026-12-07): the Tabs underline, the Switch thumb and the Segmented pill travel, and have no style.
  ...pair('Tabs/select/panel/outgoing'), ...pair('Tabs/select/panel/incoming'),
  // #1756 Q-MH2 A: of the general patterns only `reveal` has a style. `step` and `settle` travel, and a draw isn't settled.
  ...pair('Reveal'),
];
/** The three travel styles a build before Q-MF3 A wrote (#4765 decision B), typed: a file it themed still holds them. */
const TRAVEL_STYLES = ['Tabs/select/underline/default', 'Switch/toggle/thumb/default', 'Segmented/select/pill/default'];
/** The 59 names a file written before #4761 holds, typed: the same, with the Tabs panel one style, not two sides, and
 *  the three travel styles. */
const BEFORE_4761 = [...EXPECTED_STYLES.filter((n) => !/^Tabs\/select\/panel\//.test(n)), ...pair('Tabs/select/panel'), ...TRAVEL_STYLES];
/** Which style each pre-#4761 one becomes: itself, but the Tabs panel, which is now its incoming side (it played the host's
 *  default fade-in before). Typed by hand. */
const AFTER_4761: Record<string, string> = { 'Tabs/select/panel/default': 'Tabs/select/panel/incoming/default', 'Tabs/select/panel/reduced': 'Tabs/select/panel/incoming/reduced' };
/** The seven animations Figma offers an entry, by `styleId` (the 2026-11-26 check on #2857; #4690), typed: the shim's host. */
const HOST_KINDS = ['Position', 'Scale', 'Rotation', 'Size', 'Opacity', 'Path', 'TextStagger'];
/** The 22 starter patterns (Q-PT16 A) and the five general ones (#1756). */
const PATTERNS = ['dialog/enter', 'dialog/exit', 'dialog/bottom/enter', 'dialog/bottom/exit', 'dialog/end/enter', 'dialog/end/exit', 'toast/enter', 'toast/exit',
  'tooltip/show', 'tooltip/hide', 'popover/open', 'popover/close', 'accordion/expand', 'accordion/collapse', 'fade/in', 'fade/out', 'hover', 'pressed',
  'pressed/release', 'tabs/select', 'switch/toggle', 'segmented/select', 'step', 'reveal', 'draw/in', 'draw/out', 'settle'];
/** Style-guide only, since no animation entry carries a fill color (the 2026-11-26 check, Q-PT18 A): hover and press
 *  entirely, and the switch's and the segmented control's reduced cue, which is their color change. And each travel
 *  (Q-MF3 A, 2026-12-07): the switch and the segmented control move nothing else, so they have no style at all. */
const GUIDE_ONLY = ['hover', 'pressed', 'pressed/release'];
const REDUCED_GUIDE_ONLY = ['switch/toggle', 'segmented/select'];
const TRAVEL_ONLY = ['switch/toggle', 'segmented/select'];
/** #1756: the patterns that only travel or only draw, so they have no style and their rows say why. */
const UNSTYLED = ['step', 'draw/in', 'draw/out', 'settle'];
const PRESET_VAR = new RegExp(`^${ROOT}/motion/preset/[a-z]+(/exit)?/(duration|easing|delay|duration-reduced)$`);

// ---- run ----------------------------------------------------------------------------------------------------------
const theme = brandTheme(input);
const plan = buildAnimationStylesPlan(theme);
const vars = varsOf(theme);
const byId = new Map(vars.map((v) => [v.id, v] as const));
const host = shimOf(vars, HOST_KINDS, HOST_PROPS);
const first = await apply('the first apply', plan, host);
const written = host.styles.map((s) => s.name);

console.log('\nanimation styles: one per pattern (or moving element), and its reduced sibling');
const missing = EXPECTED_STYLES.filter((n) => !written.includes(n));
const extra = written.filter((n) => !EXPECTED_STYLES.includes(n));
ok(first.written && missing.length === 0 && extra.length === 0 && written.length === EXPECTED_STYLES.length,
  `every expected animation style is written, and nothing else (${written.length} written, ${EXPECTED_STYLES.length} expected; missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'})`);
// A written name's pattern, read back from its folder: "Dialog/bottom/enter/panel/default" → dialog/bottom/enter.
const pathOf = (name: string) => name.split('/').map((seg) => seg.toLowerCase()).join('/');
const patternOf = (name: string) => PATTERNS.filter((p) => pathOf(name).startsWith(`${p}/`) || pathOf(name).startsWith(`state/${p}/`)).sort((a, b) => b.length - a.length)[0];
const noStyle = PATTERNS.filter((p) => !GUIDE_ONLY.includes(p) && !TRAVEL_ONLY.includes(p) && !UNSTYLED.includes(p) && !written.some((n) => patternOf(n) === p && n.endsWith('/default')));
const noReduced = PATTERNS.filter((p) => !GUIDE_ONLY.includes(p) && !REDUCED_GUIDE_ONLY.includes(p) && !UNSTYLED.includes(p) && !written.some((n) => patternOf(n) === p && n.endsWith('/reduced')));
ok(written.every((n) => /\/(default|reduced)$/.test(n)), `every style sits in its pattern's folder as default or reduced, with nothing loose beside it (loose: ${written.filter((n) => !/\/(default|reduced)$/.test(n)).join(', ') || 'none'})`);
ok(noStyle.length === 0 && noReduced.length === 0,
  `every pattern has a style and a reduced style, but the style-guide-only ones (no style: ${noStyle.join(', ') || 'none'}; no reduced style: ${noReduced.join(', ') || 'none'})`);
const guide = new Set(plan.guideOnly.map((g) => `${g.pattern}${g.element ? ` ${g.element}` : ''}${g.reduced ? ' (reduced)' : ''}`));
const wantGuide = [...GUIDE_ONLY.flatMap((p) => [p, `${p} (reduced)`]), ...REDUCED_GUIDE_ONLY.map((p) => `${p} (reduced)`),
  'tabs/select underline', 'switch/toggle thumb', 'segmented/select pill', ...UNSTYLED.flatMap((p) => [p, `${p} (reduced)`])];
// #1756: an unstyled general pattern's two rows give its own reason, never the color one.
const unstyledWhy = plan.guideOnly.filter((g) => UNSTYLED.includes(g.pattern)).map((g) => `${g.pattern}: ${g.why}`);
ok(unstyledWhy.length === 8 && unstyledWhy.every((w) => w === `${w.split(':')[0]}: ${w.startsWith('draw/') ? 'How a Figma animation style draws a line is not settled.' : 'A travel moves between two places in the layout, and no token holds that distance.'}`),
  `#1756: step and settle say they travel, and the two draws that a draw is not settled (${unstyledWhy.join(' | ')})`);
ok(wantGuide.every((g) => guide.has(g)) && guide.size === wantGuide.length,
  `the style-guide-only rows are hover and press, the switch's and segmented control's reduced cue, and the three travels, each with its reason (${[...guide].join(', ')})`);
// Q-MF3 A (2026-12-07): each travel's reason, typed whole (owner-approved 2026-12-07, from the options comment), and no travel entry
// anywhere in the plan.
const travelWhy = plan.guideOnly.filter((g) => g.element && ['underline', 'thumb', 'pill'].includes(g.element)).map((g) => g.why);
ok(travelWhy.length === 3 && travelWhy.every((w) => w === 'A travel moves between two places in the layout, and no token holds that distance.'),
  `Q-MF3: each travel's style-guide row gives its reason (${JSON.stringify([...new Set(travelWhy)])})`);
const travelEntries = plan.styles.filter((st) => st.entries.some((e) => e.kind === 'travel')).map((st) => st.name);
ok(travelEntries.length === 0 && TRAVEL_STYLES.every((n) => !written.includes(n)),
  `Q-MF3: no style holds a travel, and none of the three travel styles is written (with a travel: ${travelEntries.join(', ') || 'none'}; written: ${TRAVEL_STYLES.filter((n) => written.includes(n)).join(', ') || 'none'})`);

console.log('\nevery entry binds a published preset variable, never a primitive');
const entries = host.styles.flatMap((s) => s.animationEntries.map((e) => ({ style: s.name, e })));
const aliasesOf = (props: Readonly<Record<string, unknown>>) => Object.entries(props).filter(([, v]) => (v as { type?: string })?.type === 'VARIABLE_ALIAS').map(([k, v]) => [k, byId.get((v as { id: string }).id)] as const);
const unbound = entries.filter(({ e }) => { const a = Object.fromEntries(aliasesOf(e.props)); return !a.duration || !a.easing; }).map(({ style }) => style);
ok(entries.length > 0 && unbound.length === 0,
  `every entry binds a duration and an easing variable (${entries.length} entries; unbound: ${[...new Set(unbound)].join(', ') || 'none'})`);
// The one exception, a slide's distance, binds the motion distance variable (#4589), typed here by name and by style.
const NUDGE_VAR = `${ROOT}/motion/distance/nudge`;
const offPreset = entries.flatMap(({ style, e }) => aliasesOf(e.props).filter(([k, v]) => !v || (k === 'distance' ? v.name !== NUDGE_VAR : !PRESET_VAR.test(v.name))).map(([k, v]) => `${style} ${k} → ${v?.name ?? 'an unknown variable'}`));
ok(offPreset.length === 0, `every bound variable is a preset slot, motion/preset/<name>[/exit]/<slot>, or a slide's distance on motion/distance/nudge (off: ${offPreset.slice(0, 4).join('; ') || 'none'})`);
const distanceBound = entries.filter(({ e }) => aliasesOf(e.props).some(([k]) => k === 'distance')).map(({ style }) => style);
ok(JSON.stringify(distanceBound) === JSON.stringify(['Toast/enter/default', 'Reveal/default']),
  `#4589: exactly two entries bind a distance, the toast's slide and reveal's, in Toast/enter/default and Reveal/default (got ${JSON.stringify(distanceBound)})`);
const primitives = entries.flatMap(({ style, e }) => aliasesOf(e.props).filter(([, v]) => v?.hidden).map(([k, v]) => `${style} ${k} → ${v!.name}`));
ok(primitives.length === 0, `no entry binds a hidden primitive (bound: ${primitives.slice(0, 4).join('; ') || 'none'})`);
const reducedOff = host.styles.filter((s) => s.name.endsWith('/reduced')).flatMap((s) => s.animationEntries.filter((e) => !String(byId.get((e.props.duration as { id: string })?.id)?.name).endsWith('/duration-reduced')).map(() => s.name));
const fullOff = host.styles.filter((s) => s.name.endsWith('/default')).flatMap((s) => s.animationEntries.filter((e) => !String(byId.get((e.props.duration as { id: string })?.id)?.name).endsWith('/duration')).map(() => s.name));
ok(reducedOff.length === 0 && fullOff.length === 0,
  `a reduced style plays on each preset's duration-reduced, and a full one on its duration (wrong: ${[...new Set([...reducedOff, ...fullOff])].join(', ') || 'none'})`);
const panel = host.styles.find((s) => s.name === 'Dialog/enter/panel/default');
ok(JSON.stringify(panel?.animationEntries.map((e) => [e.styleId, byId.get((e.props.duration as { id: string }).id)?.name])) === JSON.stringify([
  ['Opacity', `${ROOT}/motion/preset/surface/duration`], ['Scale', `${ROOT}/motion/preset/surface/duration`]]),
`Dialog/enter/panel/default fades (Opacity) and scales (Scale), both on the surface preset (got ${JSON.stringify(panel?.animationEntries.map((e) => e.styleId))})`);
// #4690 (the 2026-11-29 Mac check on #4694, comment 7260611251): Figma's Scale has no `scale` property, and an entry
// without its own values plays Figma's default, in from 120% (`type: scaleIn, amount: 120`, width and height 120 → 100).
// Each of the three scale entries carries its token's start scale instead, as a percent: in from it on an enter, out to
// it on an exit. Typed: dialog 0.96 and popover 0.95 are the owner's (Q-PT10 A).
const START = ['wStartWithDivider', 'hStartWithoutDivider', 'hStartWithDivider'], END = ['wEndWithoutDivider', 'wEndWithDivider', 'hEndWithoutDivider'];
const scaleWant = (type: string, amount: number, from: number, to: number) => ({ type, amount, ...Object.fromEntries(START.map((k) => [k, from])), ...Object.fromEntries(END.map((k) => [k, to])) });
const SCALE_WANT: Record<string, ReturnType<typeof scaleWant>> = {
  'Dialog/enter/panel/default': scaleWant('scaleIn', 96, 96, 100),
  'Dialog/exit/panel/default': scaleWant('scaleOut', 96, 100, 96),
  'Popover/open/default': scaleWant('scaleIn', 95, 95, 100),
};
/** The props an entry binds to its preset's timing (#4707 added `delay`), dropped where an arm reads the rest. */
const TIMING = ['duration', 'easing', 'delay'];
const scaleGot = (name: string) => { const e = host.styles.find((st) => st.name === name)?.animationEntries.find((x) => x.styleId === 'Scale'); return e ? Object.fromEntries(Object.entries(e.props).filter(([k]) => !TIMING.includes(k))) : null; };
const scaleOff = Object.entries(SCALE_WANT).filter(([n, w]) => JSON.stringify(scaleGot(n)) !== JSON.stringify(w)).map(([n]) => `${n}: ${JSON.stringify(scaleGot(n))}`);
const scaleStyles = host.styles.filter((st) => st.animationEntries.some((e) => e.styleId === 'Scale')).map((st) => st.name);
ok(scaleOff.length === 0 && scaleStyles.length === Object.keys(SCALE_WANT).length && !first.misses.some((m) => /'Scale' animation has no/.test(m)),
  `#4690: each Scale entry carries its token's start scale in Figma's own props, never Figma's 120 default (off: ${scaleOff.join('; ') || 'none'}; ${scaleStyles.length} scale styles; Scale misses: ${first.misses.filter((m) => /'Scale'/.test(m)).length})`);
// #4690 (the owner's replay, 2026-11-30, #4719 comment 7283745987): "Dialog/exit/panel/default" faded IN, since an
// Opacity entry with only its duration and easing plays the host's default, `fadeIn`. The fade's direction is written by
// the pattern's half, and nothing else is: `amount` stays at the host's default 0, since no token holds another opacity.
// Typed (the Mac probe on #4694, comment 7283831907).
const opacityGot = (name: string) => { const e = host.styles.find((st) => st.name === name)?.animationEntries.find((x) => x.styleId === 'Opacity'); return e ? Object.fromEntries(Object.entries(e.props).filter(([k]) => !TIMING.includes(k))) : null; };
const OPACITY_WANT: Record<string, Record<string, string>> = {
  'Dialog/enter/panel/default': { type: 'fadeIn' },
  'Dialog/exit/panel/default': { type: 'fadeOut' },
};
const opacityOff = Object.entries(OPACITY_WANT).filter(([n, w]) => JSON.stringify(opacityGot(n)) !== JSON.stringify(w)).map(([n]) => `${n}: ${JSON.stringify(opacityGot(n))}`);
ok(opacityOff.length === 0 && !first.misses.some((m) => /'Opacity'/.test(m)),
  `#4690: the dialog panel's exit fades out (Opacity fadeOut) and its enter fades in (fadeIn), with no other Opacity prop written (off: ${opacityOff.join('; ') || 'none'})`);
// Every exit's fades, counted from the plan's entries, with which patterns are exits TYPED here (Q-PT16 A's starter set),
// never read from the plan's `half`, which is what the executor reads. Enters likewise, the other way.
const EXIT_PATTERNS = ['dialog/exit', 'dialog/bottom/exit', 'dialog/end/exit', 'toast/exit', 'tooltip/hide', 'popover/close', 'accordion/collapse', 'fade/out', 'draw/out'];
const ENTER_PATTERNS = ['dialog/enter', 'dialog/bottom/enter', 'dialog/end/enter', 'toast/enter', 'tooltip/show', 'popover/open', 'accordion/expand', 'fade/in', 'reveal', 'draw/in'];
const fadesIn = (pats: string[]) => plan.styles.filter((st) => pats.includes(patternOf(st.name))).reduce((n, st) => n + st.entries.filter((e) => e.kind === 'opacity').length, 0);
const typesIn = (pats: string[]) => host.styles.filter((st) => pats.includes(patternOf(st.name))).flatMap((st) => st.animationEntries.filter((e) => e.styleId === 'Opacity').map((e) => `${st.name}=${String(e.props.type)}`));
const exitTypes = typesIn(EXIT_PATTERNS), enterTypes = typesIn(ENTER_PATTERNS);
const exitWant = fadesIn(EXIT_PATTERNS), enterWant = fadesIn(ENTER_PATTERNS);
const exitOff = exitTypes.filter((t) => !t.endsWith('=fadeOut')), enterOff = enterTypes.filter((t) => !t.endsWith('=fadeIn'));
ok(exitWant > 0 && exitTypes.length === exitWant && exitOff.length === 0,
  `#4690: every exit's Opacity entry fades out (${exitTypes.length - exitOff.length} fadeOut of ${exitWant} exit fades in the plan; off: ${exitOff.slice(0, 3).join(', ') || 'none'})`);
ok(enterWant > 0 && enterTypes.length === enterWant && enterOff.length === 0,
  `#4690: every enter's Opacity entry fades in (${enterTypes.length - enterOff.length} fadeIn of ${enterWant} enter fades in the plan; off: ${enterOff.slice(0, 3).join(', ') || 'none'})`);
// #4761, OWNER DECISION A (2026-12-02, replacing the HELD arm of #4694's fix-delta review S1): the Tabs panel is a true
// cross-fade. The outgoing panel's style fades it from 100% to 0% while the incoming panel's fades it from 0% to 100%,
// each one Opacity entry of type `custom`, its start and end in percent (the Mac probe, RESULT 114: 0 → 1 plays
// invisible). Typed by hand, never read from the plan's `fade` or `side`.
const CROSS_FADE_WANT: Record<string, Record<string, string | number>> = {
  'Tabs/select/panel/outgoing/default': { type: 'custom', startFrame: 100, endFrame: 0 },
  'Tabs/select/panel/outgoing/reduced': { type: 'custom', startFrame: 100, endFrame: 0 },
  'Tabs/select/panel/incoming/default': { type: 'custom', startFrame: 0, endFrame: 100 },
  'Tabs/select/panel/incoming/reduced': { type: 'custom', startFrame: 0, endFrame: 100 },
};
const crossOff = Object.entries(CROSS_FADE_WANT).filter(([n, w]) => JSON.stringify(opacityGot(n)) !== JSON.stringify(w)).map(([n]) => `${n}: ${JSON.stringify(opacityGot(n))}`);
ok(crossOff.length === 0 && !first.misses.some((m) => /'Opacity'/.test(m)),
  `#4761: the Tabs panel cross-fades: the outgoing panel custom 100 → 0, the incoming custom 0 → 100, default and reduced (off: ${crossOff.join('; ') || 'none'})`);
// Each side is exactly one entry, an Opacity one, on the crossfade preset: the full style on its duration, the reduced on
// duration-reduced, both on its easing and delay. And no other style in the plan writes `custom`. Typed.
const timingOf = (e: { props: Readonly<Record<string, unknown>> }) => TIMING.map((k) => byId.get((e.props[k] as { id?: string })?.id ?? '')?.name ?? null);
const CROSS_FADE_TIMING = (slot: string) => [`${ROOT}/motion/preset/crossfade/${slot}`, `${ROOT}/motion/preset/crossfade/easing`, `${ROOT}/motion/preset/crossfade/delay`];
const crossShapeOff = Object.keys(CROSS_FADE_WANT).filter((n) => {
  const es = host.styles.find((st) => st.name === n)?.animationEntries ?? [];
  return es.length !== 1 || es[0].styleId !== 'Opacity' || JSON.stringify(timingOf(es[0])) !== JSON.stringify(CROSS_FADE_TIMING(n.endsWith('/reduced') ? 'duration-reduced' : 'duration'));
}).map((n) => `${n}: ${JSON.stringify(host.styles.find((st) => st.name === n)?.animationEntries.map((e) => [e.styleId, ...timingOf(e)]))}`);
const customs = host.styles.flatMap((st) => st.animationEntries.filter((e) => e.props.type === 'custom').map(() => st.name));
ok(crossShapeOff.length === 0 && customs.length === 4,
  `#4761: each cross-fade side is one Opacity entry bound to the crossfade preset's duration (reduced: duration-reduced), easing and delay, and only those four write custom (off: ${crossShapeOff.join('; ') || 'none'}; custom in: ${customs.join(', ')})`);
const toast = host.styles.find((s) => s.name === 'Toast/enter/default');
const toastDistance = toast?.animationEntries.find((e) => e.styleId === 'Position')?.props.distance as { type?: string; id?: string } | undefined;
ok(toastDistance?.type === 'VARIABLE_ALIAS' && byId.get(toastDistance.id ?? '')?.name === NUDGE_VAR && !first.misses.some((m) => m.includes(NUDGE_VAR)),
  `#4589: Toast/enter/default slides (Position) by distance.nudge, bound to ${NUDGE_VAR}, not a px literal (got ${JSON.stringify(toast?.animationEntries.map((e) => e.props.distance ?? null))})`);
// A file without the distance variable: the slide is written as distance.nudge's 8px (typed: space.100), and the
// variable it could not bind is a named miss, in the shape a missing delay reports (#4759).
{
  const hn = shimOf(vars.filter((v) => v.name !== NUDGE_VAR), HOST_KINDS, HOST_PROPS);
  const rn = await apply('a file without the distance variable', plan, hn);
  const baked = hn.styles.find((st) => st.name === 'Toast/enter/default')?.animationEntries.find((e) => e.styleId === 'Position')?.props.distance;
  ok(baked === 8 && rn.misses.filter((m) => m.includes(NUDGE_VAR)).join() === `Toast/enter/default: ${NUDGE_VAR},Reveal/default: ${NUDGE_VAR}`,
    `#4589: without ${NUDGE_VAR} the toast slides by 8px and the miss names the variable (distance ${JSON.stringify(baked)}; misses ${JSON.stringify(rn.misses.filter((m) => m.includes('distance')))})`);
}
// #6777: a distance picked as a space step binds that step's variable, typed: `prism/space/400`, which is 32px. A file
// without it gets the 32px and the named miss. MUTATION: the space branch dropped from `distanceOf` → both fail by name.
{
  const STEP_VAR = `${ROOT}/space/400`;
  const moved = brandTheme({ ...input, motionPersonality: { patterns: { 'toast/enter': { 'toast.transform': { distance: 'space.400' } } } } } as BrandInput);
  const slideOf = (h: ReturnType<typeof shimOf>) => h.styles.find((st) => st.name === 'Toast/enter/default')?.animationEntries.find((e) => e.styleId === 'Position')?.props.distance;
  const hs = shimOf([...varsOf(moved), { id: 'V:space:400', name: STEP_VAR, hidden: false, variableCollectionId: 'C:space' }], HOST_KINDS, HOST_PROPS);
  await apply('a slide by a space step', buildAnimationStylesPlan(moved), hs);
  const got = slideOf(hs) as { type?: string; id?: string } | undefined;
  ok(got?.type === 'VARIABLE_ALIAS' && got.id === 'V:space:400', `#6777: a slide by space.400 binds ${STEP_VAR}, not a px literal (got ${JSON.stringify(got)})`);
  const hn = shimOf(varsOf(moved), HOST_KINDS, HOST_PROPS);
  const rn = await apply('a file without the space variable', buildAnimationStylesPlan(moved), hn);
  ok(slideOf(hn) === 32 && rn.misses.includes(`Toast/enter/default: ${STEP_VAR}`),
    `#6777: without ${STEP_VAR} the toast slides by 32px and the miss names the variable (distance ${JSON.stringify(slideOf(hn))}; misses ${JSON.stringify(rn.misses.filter((m) => m.includes('space')))})`);
}
// #6777: a file themed while a space-step slide was written as a number reads as due once. The print before the mark is
// the other plans' alone, computed here. A brand with no such slide prints as it did. MUTATION: `STEP_LINKED` out of the
// print → `#6777 due`; put in always → `#6777 no step`.
{
  const before = (p: ReturnType<typeof themePlans>): string => fnv(JSON.stringify([p.colorPlan, p.floatPlan, p.fontPlan, p.motionPlan, p.stylesPlan, p.gridPlan, p.textPlan]));
  const moved = themePlans({ ...input, motionPersonality: { patterns: { 'toast/enter': { 'toast.transform': { distance: 'space.400' } } } } } as BrandInput);
  const plain = themePlans(input);
  ok(emissionOf(moved) !== before(moved), '#6777 due: a file from before, with a slide by a space step, reads as Theme due');
  ok(emissionOf(plain) === before(plain), '#6777 no step: a brand with no space-step slide keeps its print');
}
// #4823 (Q-MH11 A): a brand with a right-to-left script also gets a mirrored style for the end panel. Names and edges typed.
// MUTATIONS: the twin not added → `#4823 a right-to-left brand`; the writer's `row.rtl` ignored → `#4823 … from the left`.
{
  const arabic = brandTheme({ ...input, typography: { scripts: { arabic: { font: 'Noto Sans Arabic' } } } } as BrandInput);
  const ha = shimOf(varsOf(arabic), HOST_KINDS, HOST_PROPS);
  await apply('a brand with a right-to-left script', buildAnimationStylesPlan(arabic), ha);
  const edgeOf = (h: ReturnType<typeof shimOf>, n: string) => h.styles.find((st) => st.name === n)?.animationEntries.find((e) => e.styleId === 'Position')?.props.direction;
  const added = ha.styles.map((s) => s.name).filter((n) => !EXPECTED_STYLES.includes(n)).sort();
  ok(JSON.stringify(added) === JSON.stringify(['rtl/Dialog/end/enter/panel/default', 'rtl/Dialog/end/exit/panel/default']),
    `#4823 a right-to-left brand also gets the end panel's two mirrored styles, and no others (${JSON.stringify(added)})`);
  for (const half of ['enter', 'exit']) {
    const own = edgeOf(ha, `Dialog/end/${half}/panel/default`), twin = edgeOf(ha, `rtl/Dialog/end/${half}/panel/default`);
    ok(own === 'right' && twin === 'left', `#4823 Dialog/end/${half}: its own style slides from the right and its mirrored one from the left (${own}, ${twin})`);
  }
  ok(host.styles.every((s) => !s.name.startsWith('rtl/')) && edgeOf(host, 'Dialog/end/enter/panel/default') === 'right',
    '#4823 a brand with no right-to-left script gets no mirrored style, and its end panel still slides from the right');
  // A file themed before the twins reads as due once. The print before the mark is the other plans' alone, computed here.
  // MUTATION: `RTL_TWINS` out of the print → `#4823 due`.
  const before = (p: ReturnType<typeof themePlans>): string => fnv(JSON.stringify([p.colorPlan, p.floatPlan, p.fontPlan, p.motionPlan, p.stylesPlan, p.gridPlan, p.textPlan, ...(p.brandPlan?.length ? [p.brandPlan] : [])]));
  const themed = themePlans({ ...input, typography: { scripts: { arabic: { font: 'Noto Sans Arabic' } } } } as BrandInput);
  ok(emissionOf(themed) !== before(themed), '#4823 due: a file from before, with a right-to-left script, reads as Theme due');
  // The style guide's row for a twin says what reduced motion does, as its own style's row does. Typed.
  // MUTATION: the prefix not taken off in `animationReducedWords` → `#4823 reduced words`.
  for (const half of ['enter', 'exit']) {
    const own = animationReducedWords(`Dialog/end/${half}/panel`), twin = animationReducedWords(`rtl/Dialog/end/${half}/panel`);
    ok(!!own && twin === own, `#4823 reduced words: the mirrored ${half} row says what its own does (${JSON.stringify([own, twin])})`);
  }
  // A brand that keeps the end panel's slide under reduced motion mirrors that reduced style too.
  const kept = buildAnimationStylesPlan(brandTheme({ ...input, typography: { scripts: { arabic: { font: 'Noto Sans Arabic' } } }, motionPersonality: { patterns: { 'dialog/end/enter': { 'panel.transform': { reduced: 'keep' } } } } } as BrandInput));
  ok(kept.styles.some((s) => s.name === 'rtl/Dialog/end/enter/panel/reduced' && s.rtl),
    '#4823 a slide kept under reduced motion gets a mirrored reduced style too');
}
const exitPanel = host.styles.find((s) => s.name === 'Dialog/exit/panel/default');
ok(byId.get((exitPanel?.animationEntries[0]?.props.easing as { id: string })?.id)?.name === `${ROOT}/motion/preset/surface/exit/easing`,
  'an exit pattern binds its preset\'s exit half (Dialog/exit/panel on surface/exit/easing)');
ok(host.styles.every((s) => s.description.length > 0 && !/motion\.|preset/.test(s.description)),
  'every style has a plain-words description that names no token (Q-PT21 A)');

console.log('\nan update replaces the entries and keeps each style');
const idsBefore = new Map(host.styles.map((s) => [s.name, { id: s.id, key: s.key, entries: s.animationEntries.map((e) => e.id) }]));
const second = await apply('the second apply', plan, host);
const kept = host.styles.filter((s) => idsBefore.get(s.name)?.id === s.id && idsBefore.get(s.name)?.key === s.key).length;
const stale = host.styles.filter((s) => s.animationEntries.some((e) => idsBefore.get(s.name)?.entries.includes(e.id))).map((s) => s.name);
ok(second.created === 0 && host.styles.length === EXPECTED_STYLES.length && kept === EXPECTED_STYLES.length,
  `a second apply creates no style and keeps every style's id and key (created ${second.created}, ${host.styles.length} styles, ${kept} kept)`);
ok(stale.length === 0 && second.entries === first.entries,
  `a second apply replaces every entry rather than editing one: none of the old entries is left, and as many are written (left: ${stale.slice(0, 3).join(', ') || 'none'}; ${second.entries} of ${first.entries})`);

console.log('\nre-pointing a preset re-times the styles without touching them');
// A brand whose surface preset is re-pointed to a longer step: the styles bind the same preset variables, so nothing in
// them changes. Only the variables' values would, and they are the motion stage's.
const slower = brandTheme({ ...input, motionPersonality: { presets: { surface: { duration: 'duration.slow' } } } } as BrandInput);
const host2 = shimOf(varsOf(slower), HOST_KINDS, HOST_PROPS);
await apply('the re-pointed brand', buildAnimationStylesPlan(slower), host2);
const bindings = (h: typeof host, vs: ShimVar[]) => { const m = new Map(vs.map((v) => [v.id, v.name])); return JSON.stringify(h.styles.map((s) => [s.name, s.animationEntries.map((e) => [e.name, ...aliasesOf(e.props).map(([k, v]) => `${k}=${v && m.get(v.id)}`)])])); };
ok(bindings(host, vars) === bindings(host2, varsOf(slower)),
  'a brand that re-points the surface preset writes the same styles, bound to the same preset variables');

console.log('\nwhat is reported');
const noKinds = await apply('a Figma that lists one kind', plan, shimOf(vars, ['Opacity']));
ok(noKinds.misses.some((m) => /this Figma has no 'Scale' animation for its scale entry/.test(m)) && noKinds.misses.every((m) => !/'Opacity'/.test(m)),
  `an entry kind this Figma does not list is a miss, named, and the rest are written (${noKinds.misses.length} misses, e.g. ${JSON.stringify(noKinds.misses[0])})`);
const noVars = await apply('a file without the preset variables', plan, shimOf([], HOST_KINDS));
ok(noVars.bound === 0 && noVars.misses.some((m) => m.endsWith(`${ROOT}/motion/preset/surface/duration`)),
  `a file without the preset variables reports each binding it could not make (${noVars.misses.length} misses)`);
// An animation that lists the properties it takes is held to them: a Scale without an `amount` property is a named miss.
const noScaleProp = await apply('a Scale with no amount property', plan, shimOf(vars, HOST_KINDS, { ...HOST_PROPS, Scale: ['duration', 'easing'] }));
ok(noScaleProp.misses.some((m) => m === "Dialog/enter/panel/default: the 'Scale' animation has no 'amount' property"),
  `a property an animation does not list is a miss, named, not written blind (${JSON.stringify(noScaleProp.misses.find((m) => /'Scale'/.test(m)))})`);
// #4690: a host with the API that lists none of the animations the entries are added from says so once, and creates
// nothing: no empty style per row, no miss per entry.
const unlistedHost = shimOf(vars, []);
const unlisted = await apply('a Figma that lists none', plan, unlistedHost);
ok(!unlisted.written && unlisted.created === 0 && unlistedHost.styles.length === 0 && unlisted.misses.length === 0
  && unlisted.listed === 0 && /lists none of the animations/.test(unlisted.skipped ?? '') && animationStylesNote(unlisted).includes(unlisted.skipped ?? '\u0000'),
`#4690: a Figma that lists none of the animations creates no empty style and says so once (${unlistedHost.styles.length} styles, ${unlisted.misses.length} misses, note ${JSON.stringify(animationStylesNote(unlisted))})`);
// AS-4690-2 A (owner, 2026-11-29): the line's approved wording, typed here, never read from the source.
ok(animationStylesNote(unlisted) === "Animation styles: none written. This Figma lists none of the animations they're built from (Opacity, Scale, Position, Size, Rotation).",
  `#4690 AS-4690-2: the none-listed line reads the owner's approved wording (${JSON.stringify(animationStylesNote(unlisted))})`);
// #4690: an entry is found by the animation's styleId, never its label, and every one of the 65 is written on a host whose
// labels are not its ids.
ok(first.written && first.entries === plan.styles.reduce((n, r) => n + r.entries.length, 0) && host.styles.every((s) => s.animationEntries.length > 0)
  && !first.misses.some((m) => /has no '.*' animation/.test(m)),
`#4690: every entry is added by the animation's styleId, not its label, so no style is empty (${first.entries} entries; empty: ${host.styles.filter((s) => !s.animationEntries.length).length})`);
// #4690 review, should-fix 1: the host throws on ONE entry (Dialog/enter/panel's Scale). That entry is a named miss in
// the host's words, its bindings are not counted, and every other entry is still written. The throw is caught here too,
// so the mutation that drops the executor's catch fails by THIS name, not by a crash.
const REFUSED_STYLE = 'Dialog/enter/panel/default';
const REFUSAL = 'in addAnimationEntryAsync: test host refuses this entry';
const refuseOne = (style: string, styleId: string): string | null => (style === REFUSED_STYLE && styleId === 'Scale' ? REFUSAL : null);
const refusingHost = shimOf(vars, HOST_KINDS, {}, refuseOne);
let refusedThrew = '';
let refused = THREW;
try { refused = await applyAnimationStylesPlan(plan, refusingHost); } catch (e) { refusedThrew = e instanceof Error ? e.message : String(e); }
const allEntries = plan.styles.reduce((n, r) => n + r.entries.length, 0);
const refusedStyle = refusingHost.styles.find((st) => st.name === REFUSED_STYLE);
const refusalMisses = refused.misses.filter((m) => m.includes(REFUSAL));
const emptyElsewhere = refusingHost.styles.filter((st) => st !== refusedStyle && !st.animationEntries.length).map((st) => st.name);
ok(!refusedThrew && refused.written && refused.entries === allEntries - 1 && refusingHost.styles.length === EXPECTED_STYLES.length && emptyElsewhere.length === 0
  && JSON.stringify(refusedStyle?.animationEntries.map((e) => e.styleId)) === JSON.stringify(['Opacity'])
  && JSON.stringify(refusalMisses) === JSON.stringify([`${REFUSED_STYLE}: the scale entry ('Scale') was not added, Figma refused the write (Error: ${REFUSAL})`])
  && refused.bound === first.bound - 3 && refused.misses.length === first.misses.length + 1,
`#4690: an entry the host throws on is a named miss, and every other entry is still written (threw: ${refusedThrew || 'no'}; ${refused.entries} of ${allEntries - 1} entries; ${REFUSED_STYLE} holds ${JSON.stringify(refusedStyle?.animationEntries.map((e) => e.styleId))}; empty elsewhere: ${emptyElsewhere.length}; misses ${JSON.stringify(refusalMisses)}; bound ${refused.bound} of ${first.bound - 3})`);
const skipped = await apply('a Figma with no animation styles', plan, { variables: host.variables });
ok(!skipped.written && /no animation styles/.test(skipped.skipped ?? ''),
  `a Figma with no animation styles skips them and says so (${JSON.stringify(skipped.skipped)})`);

console.log('\nAS-1 (owner, 2026-11-26): an element level only where a pattern moves more than one element');
/** The patterns that move several elements, typed from the starter set (Q-PT16 A). */
const MULTI = ['dialog/enter', 'dialog/exit', 'dialog/bottom/enter', 'dialog/bottom/exit', 'dialog/end/enter', 'dialog/end/exit', 'accordion/expand', 'accordion/collapse', 'tabs/select', 'switch/toggle', 'segmented/select'];
const depthOff = written.filter((n) => {
  const p = patternOf(n);
  if (!p) return true;   // a name no pattern reads back from is off, named, rather than a crash
  const levels = n.split('/').length - 1;   // the folder's segments, less the default or reduced leaf
  // #4761: a cross-fade side is a folder inside its element's ("Tabs/select/panel/outgoing"), typed.
  const want = p.split('/').length + (MULTI.includes(p) ? 1 : 0) + (/^Tabs\/select\/panel\/(outgoing|incoming)\//.test(n) ? 1 : 0);
  return levels !== want;
});
ok(depthOff.length === 0, `a single-element pattern is <Pattern>/<half>/default|reduced, and a multi-element one adds its element (off: ${depthOff.join(', ') || 'none'})`);

console.log('\nnothing the plan carries is dropped silently (#4608 review, finding 3)');
// What is not written yet (#2857): a self-sized slide's distance (no property for it is named). Each one the executor
// drops must be a named miss, and must ride on the style. Typed for the default brand: the four self-sized panel slides
// carry their own-size distance. Every edge is written now (bottom sheet and toast #4707, end panel #4768), so none is here.
// A travel (#4765) is no longer a style at all (Q-MF3 A), so it is no miss either.
const NOT_CARRIED_WANT: Record<string, string[]> = {
  'Dialog/bottom/enter/panel/default': ['its own-size distance'],
  'Dialog/bottom/exit/panel/default': ['its own-size distance'],
  'Dialog/end/enter/panel/default': ['its own-size distance'],
  'Dialog/end/exit/panel/default': ['its own-size distance'],
};
// Each one's miss, typed whole: what it names and why.
const MISS_WANT: Record<string, RegExp> = {
  'its own-size distance': /: its own-size distance is not written, because a Figma slide takes a number, not a share of the element$/,
};
const TRAVEL_LINE = 'No Figma style for step or settle: each moves between two places.';
const DRAW_LINE = "No Figma style for draw: how a style draws a line isn't settled.";
// #2857: the two general patterns Theme previews that only travel are said in the run. Typed. MUTATION: `travelOnly` left
// empty → `#2857 the run says`.
ok(JSON.stringify(animationStylesLeftNotes(first)) === JSON.stringify([TRAVEL_LINE, DRAW_LINE]),
  `#2857 the run says step, settle and draw get no Figma style, and no component's travel (${JSON.stringify(animationStylesLeftNotes(first))})`);
const stamped = (h: typeof host, name: string): string[] => { const raw = h.styles.find((s) => s.name === name)?.getSharedPluginData('prism3', 'animation-not-carried'); return raw ? JSON.parse(raw) : []; };
const stampOff = host.styles.filter((s) => JSON.stringify(stamped(host, s.name).sort()) !== JSON.stringify([...(NOT_CARRIED_WANT[s.name] ?? [])].sort())).map((s) => `${s.name}: ${JSON.stringify(stamped(host, s.name))}`);
ok(stampOff.length === 0, `#4765: each style carries the list of what it doesn't carry yet, and only those four do, the own-size distances (off: ${stampOff.slice(0, 3).join('; ') || 'none'})`);
const missFor = (r: { misses: string[] }, style: string, what: RegExp) => r.misses.some((m) => m.startsWith(`${style}: `) && what.test(m));
const missOff = Object.entries(NOT_CARRIED_WANT).flatMap(([style, whats]) => whats.filter((w) => !missFor(first, style, MISS_WANT[w])).map((w) => `${style}: ${w}`));
ok(missOff.length === 0 && first.misses.length === 4, `#4765: every own-size distance the executor doesn't write is a named miss in its report, with its reason, 4 in all (missing: ${missOff.join('; ') || 'none'}; ${first.misses.length} misses)`);
// No silent drop, read off the plan the executor was given: every entry with an edge or a self-sized distance has, in
// what landed, either the value or a miss naming its style.
const silent = plan.styles.flatMap((st) => st.entries.filter((e) => (e.from || (e.distance && 'self' in e.distance)))
  .filter((e) => {
    const landed = host.styles.find((h) => h.name === st.name)?.animationEntries.find((x) => x.styleId === 'Position');
    const edgeOk = !e.from || landed?.props.direction !== undefined || first.misses.some((m) => m.startsWith(`${st.name}: the edge it slides from`));
    const sizeOk = !(e.distance && 'self' in e.distance) || first.misses.some((m) => m.startsWith(`${st.name}: its own-size distance`));
    return !edgeOk || !sizeOk;
  }).map(() => st.name));
ok(silent.length === 0, `#4765: no entry's edge or own-size distance is dropped without a miss (silent: ${[...new Set(silent)].join(', ') || 'none'})`);

console.log('\n#4707: each entry binds its preset\'s delay');
// Every entry's `delay` binds the delay variable of the same preset its duration binds, zero or not, so re-pointing a
// preset's delay re-times every style on it. Counted from the plan's entries, against what landed; the slot name is
// typed (`delay`), never read from the executor's table.
const delayVarOf = (e: Entry) => byId.get((e.props.delay as { id?: string } | undefined)?.id ?? '')?.name;
const durVarOf = (e: Entry) => byId.get((e.props.duration as { id?: string } | undefined)?.id ?? '')?.name;
const delayOffAll = entries.filter(({ e }) => !durVarOf(e) || delayVarOf(e) !== durVarOf(e)!.replace(/\/duration(-reduced)?$/, '/delay')).map(({ style, e }) => `${style} ${e.styleId}: ${delayVarOf(e) ?? JSON.stringify(e.props.delay)}`);
const planEntries = plan.styles.reduce((n, r) => n + r.entries.length, 0);
ok(entries.length === planEntries && delayOffAll.length === 0,
  `#4707: every entry binds its preset's delay variable (${entries.length - delayOffAll.length} of ${planEntries} plan entries; off: ${delayOffAll.slice(0, 3).join('; ') || 'none'})`);
// Typed, two by hand: an enter on the fade preset, an exit on surface's exit half.
const DELAY_WANT: Record<string, string> = {
  'Toast/enter/default': `${ROOT}/motion/preset/fade/delay`,
  'Dialog/exit/panel/default': `${ROOT}/motion/preset/surface/exit/delay`,
};
const delayTyped = Object.entries(DELAY_WANT).filter(([n, w]) => { const es = host.styles.find((st) => st.name === n)?.animationEntries ?? []; return !es.length || es.some((e) => delayVarOf(e) !== w); }).map(([n]) => n);
ok(delayTyped.length === 0, `#4707: Toast/enter binds fade/delay, Dialog/exit/panel binds surface/exit/delay (off: ${delayTyped.join(', ') || 'none'})`);
ok(!first.misses.some((m) => /delay/.test(m)) && host.styles.every((st) => !stamped(host, st.name).includes('its delay')),
  `#4707: no delay is a miss or a not-carried note any more (${first.misses.filter((m) => /delay/.test(m)).length} delay misses)`);
// A brand that delays the surface preset by delay.show (400ms): every style on surface binds surface/delay, and none
// names a delay it can't carry. On a file without the preset variables, the value is written in seconds: 0.4 on
// surface, 0 elsewhere (typed: delay.show is 400ms, the Mac probe's unit is seconds).
const delayed = brandTheme({ ...input, motionPersonality: { presets: { surface: { delay: 'delay.show' } } } } as BrandInput);
const host3 = shimOf(varsOf(delayed), HOST_KINDS, HOST_PROPS);
const r3 = await apply('a delayed brand', buildAnimationStylesPlan(delayed), host3);
const byId3 = new Map(varsOf(delayed).map((v) => [v.id, v.name] as const));
const onSurface = host3.styles.filter((st) => st.animationEntries.some((e) => /\/motion\/preset\/surface\/duration(-reduced)?$/.test(byId3.get((e.props.duration as { id: string })?.id) ?? ''))).map((st) => st.name);
// A reduced style keeps no delay (Q-MH6 A, #1756): on surface it binds no delay variable and is written 0. Typed by the
// style's `reduced` leaf.
const delayOff = onSurface.filter((n) => host3.styles.find((st) => st.name === n)!.animationEntries.some((e) => (n.endsWith('/reduced') && /\/motion\/preset\/surface\//.test(byId3.get((e.props.duration as { id: string })?.id) ?? '')
  ? e.props.delay !== 0 : byId3.get((e.props.delay as { id?: string })?.id ?? '') !== `${ROOT}/motion/preset/surface/delay`)) || stamped(host3, n).length !== stamped(host, n).length);
ok(onSurface.length >= 10 && delayOff.length === 0 && !r3.misses.some((m) => /delay/.test(m)),
  `#4707: a brand that delays the surface preset binds surface/delay on every default style that plays on surface and writes 0 on the reduced ones, with no delay miss (${onSurface.length} styles; off: ${delayOff.slice(0, 3).join(', ') || 'none'})`);
const host4 = shimOf([], HOST_KINDS, HOST_PROPS);
await apply('a delayed brand, no variables', buildAnimationStylesPlan(delayed), host4);
const delayValues = host4.styles.flatMap((st) => st.animationEntries.filter((e) => typeof e.props.delay === 'number'));
const toastDelay = host4.styles.find((st) => st.name === 'Toast/enter/default')?.animationEntries.map((e) => e.props.delay);
const panelDelay = host4.styles.find((st) => st.name === 'Dialog/enter/panel/default')?.animationEntries.map((e) => e.props.delay);
ok(JSON.stringify(panelDelay) === JSON.stringify([0.4, 0.4]) && JSON.stringify(toastDelay) === JSON.stringify([0, 0]) && delayValues.length === planEntries,
  `#4707: a file without the preset variables gets each delay's value in seconds (Dialog/enter/panel: ${JSON.stringify(panelDelay)}; Toast/enter: ${JSON.stringify(toastDelay)})`);

console.log('\n#4759: a missing delay variable with a non-zero delay is a named miss');
// A file that holds every preset variable but one delay. The names, the styles and the 400ms are TYPED here (delay.show,
// as the #4707 arm above): surface/delay is missing under the delayed brand, so its styles bake 0.4 and each names the
// variable, as a missing duration does; fade/delay is missing under the default brand, where fade's delay is zero, so
// Toast/enter bakes 0 and names nothing.
{
  const SURFACE_DELAY = `${ROOT}/motion/preset/surface/delay`;
  const FADE_DELAY = `${ROOT}/motion/preset/fade/delay`;
  const hs = shimOf(varsOf(delayed).filter((v) => v.name !== SURFACE_DELAY), HOST_KINDS, HOST_PROPS);
  const rs = await apply('a delayed brand without surface/delay', buildAnimationStylesPlan(delayed), hs);
  const panel = 'Dialog/enter/panel/default';
  const panelMisses = rs.misses.filter((m) => m.startsWith(`${panel}:`));
  const panelBaked = hs.styles.find((st) => st.name === panel)?.animationEntries.map((e) => e.props.delay);
  ok(panelMisses.includes(`${panel}: ${SURFACE_DELAY}`) && JSON.stringify(panelBaked) === JSON.stringify([0.4, 0.4]),
    `#4759: delay variable missing and delay non-zero: ${panel} bakes 0.4 and names ${SURFACE_DELAY} (misses: ${JSON.stringify(panelMisses)}; delay: ${JSON.stringify(panelBaked)})`);
  ok(panelMisses.length > 0 && panelMisses.every((m) => m === `${panel}: ${SURFACE_DELAY}`) && !rs.misses.some((m) => /\/(duration|easing)(-reduced)?$/.test(m)),
    `#4759: duration present, delay missing: the miss names the delay only (${panel}: ${JSON.stringify(panelMisses)}; any duration or easing miss: ${rs.misses.some((m) => /\/(duration|easing)(-reduced)?$/.test(m))})`);
  const hz = shimOf(vars.filter((v) => v.name !== FADE_DELAY), HOST_KINDS, HOST_PROPS);
  const rz = await apply('a file without fade/delay', plan, hz);
  const toastBaked = hz.styles.find((st) => st.name === 'Toast/enter/default')?.animationEntries.map((e) => e.props.delay);
  ok(rz.written && vars.some((v) => v.name === FADE_DELAY) && JSON.stringify(toastBaked) === JSON.stringify([0, 0]) && !rz.misses.some((m) => m.includes(FADE_DELAY)),
    `#4759: zero delay with its variable missing: Toast/enter bakes 0 and no miss names ${FADE_DELAY} (delay: ${JSON.stringify(toastBaked)}; misses naming it: ${rz.misses.filter((m) => m.includes(FADE_DELAY)).length})`);
}

console.log('\n#4707: a slide carries the edge it comes from, as Figma\'s direction');
// Which patterns slide from which edge, and the Figma direction each plays as, TYPED (Q-PT16 A's starter set; the
// Position default `left` from the 2026-11-29 Mac check). The end panels enter from and exit to the right, by owner
// decision A on #4768 (2026-12-02, comment 7334551861, moving off Q-4707-1 C).
const DIRECTION_OF: Record<string, string> = { 'dialog/bottom/enter': 'bottom', 'dialog/bottom/exit': 'bottom', 'toast/enter': 'bottom', reveal: 'bottom' };
const END_EDGE: Record<string, string> = { 'dialog/end/enter': 'right', 'dialog/end/exit': 'right' };
// Counted from the plan's slide entries on those patterns, never from `from`, which is what the executor reads.
const slidesIn = (pats: string[]) => plan.styles.filter((st) => pats.includes(patternOf(st.name))).reduce((n, st) => n + st.entries.filter((e) => e.kind === 'slide').length, 0);
const positions = host.styles.flatMap((st) => st.animationEntries.filter((e) => e.styleId === 'Position').map((e) => ({ style: st.name, pattern: patternOf(st.name), direction: e.props.direction })));
const dirWant = slidesIn(Object.keys(DIRECTION_OF));
const dirGot = positions.filter((p) => p.pattern in DIRECTION_OF);
const dirOff = dirGot.filter((p) => p.direction !== DIRECTION_OF[p.pattern]).map((p) => `${p.style}=${String(p.direction)}`);
ok(dirWant > 0 && dirGot.length === dirWant && dirOff.length === 0,
  `#4707: every bottom-sheet, toast and reveal slide writes direction 'bottom' (${dirGot.length - dirOff.length} of ${dirWant} slides in the plan; off: ${dirOff.slice(0, 3).join(', ') || 'none'})`);
const endWant = slidesIn(Object.keys(END_EDGE));
const endGot = positions.filter((p) => p.pattern in END_EDGE);
const endOff = endGot.filter((p) => p.direction !== END_EDGE[p.pattern]).map((p) => `${p.style}=${String(p.direction)}`);
ok(endWant > 0 && endGot.length === endWant && endOff.length === 0 && !first.misses.some((m) => /the edge it slides from/.test(m)),
  `#4768: owner decision A: every end panel slide writes direction 'right', in and out, and its edge is no miss (${endGot.length - endOff.length} of ${endWant} slides in the plan; off: ${endOff.slice(0, 3).join(', ') || 'none'})`);
const strayDir = positions.filter((p) => !(p.pattern in DIRECTION_OF) && !(p.pattern in END_EDGE) && p.direction !== undefined).map((p) => `${p.style}=${String(p.direction)}`);
ok(strayDir.length === 0 && !first.misses.some((m) => /'Position'|refused/.test(m)),
  `#4707: no other slide writes a direction, and the host refuses none (stray: ${strayDir.join(', ') || 'none'})`);

console.log('\n#4755: a slide plays in on an enter and out on an exit, as Figma\'s Position type');
// RESULT 112 (2026-12-01, #4755): `Dialog/bottom/exit/panel` read Position `type: slide_in`, the host's default, so
// the exit slid in. Typed: the bottom panel's two halves, by hand.
const positionTypeOf = (name: string) => host.styles.find((st) => st.name === name)?.animationEntries.find((x) => x.styleId === 'Position')?.props.type;
const SLIDE_TYPE_WANT: Record<string, string> = {
  'Dialog/bottom/enter/panel/default': 'slide_in',
  'Dialog/bottom/exit/panel/default': 'slide_out',
};
const slideTypeOff = Object.entries(SLIDE_TYPE_WANT).filter(([n, w]) => positionTypeOf(n) !== w).map(([n]) => `${n}=${String(positionTypeOf(n))}`);
ok(slideTypeOff.length === 0,
  `#4755: the bottom panel's exit slides out (Position slide_out) and its enter slides in (slide_in) (off: ${slideTypeOff.join('; ') || 'none'})`);
// Every exit's and enter's slides, counted from the plan's slide entries on the patterns TYPED above (EXIT_PATTERNS,
// ENTER_PATTERNS), never from `half`, which is what the executor reads.
const slideTypes = (pats: string[]) => host.styles.filter((st) => pats.includes(patternOf(st.name))).flatMap((st) => st.animationEntries.filter((e) => e.styleId === 'Position').map((e) => `${st.name}=${String(e.props.type)}`));
const exitSlides = slideTypes(EXIT_PATTERNS), enterSlides = slideTypes(ENTER_PATTERNS);
const exitSlideWant = slidesIn(EXIT_PATTERNS), enterSlideWant = slidesIn(ENTER_PATTERNS);
const exitSlideOff = exitSlides.filter((t) => !t.endsWith('=slide_out')), enterSlideOff = enterSlides.filter((t) => !t.endsWith('=slide_in'));
ok(exitSlideWant > 0 && exitSlides.length === exitSlideWant && exitSlideOff.length === 0,
  `#4755: every exit's slide plays out (${exitSlides.length - exitSlideOff.length} slide_out of ${exitSlideWant} exit slides in the plan; off: ${exitSlideOff.slice(0, 3).join(', ') || 'none'})`);
ok(enterSlideWant > 0 && enterSlides.length === enterSlideWant && enterSlideOff.length === 0,
  `#4755: every enter's slide plays in (${enterSlides.length - enterSlideOff.length} slide_in of ${enterSlideWant} enter slides in the plan; off: ${enterSlideOff.slice(0, 3).join(', ') || 'none'})`);
// OWNER DECISION Q-MF3 A (#2857, 2026-12-07), replacing #4765's decision B: a travel wrote a Position entry with no
// `type`, which played the host's default slide in from the left. No style is written for one now, so every Position
// entry in the file says which way it slides. Read off what landed, typed by hand.
const untyped = host.styles.filter((st) => st.animationEntries.some((e) => e.styleId === 'Position') && positionTypeOf(st.name) === undefined).map((st) => st.name);
ok(untyped.length === 0 && !first.misses.some((m) => /'Position'|refused|travel/.test(m)),
  `Q-MF3: every Position entry written says which way it slides, so none plays Figma's default (untyped: ${untyped.join(', ') || 'none'})`);

console.log('\nthe style guide: one row per pattern, its reduced sibling in the same row (Q-PT22 A)');
// The catalog is built from what landed in the shim, as `readCatalog` reads a file: each style's name, description and
// its entries by the name of the Figma animation each was added from.
const catalog = {
  collections: [], variables: [],
  animationStyles: host.styles.map((s) => { const raw = s.getSharedPluginData('prism3', 'animation-not-carried'); return { id: s.id, name: s.name, description: s.description, entries: s.animationEntries.map((e) => e.name), ...(raw ? { notCarried: JSON.parse(raw) as string[] } : {}) }; }),
};
const sg = planStyleGuide(catalog, null, { types: ['animation'] });
const table = sg.tables.find((t) => t.type === 'animation');
const rowOf = (name: string) => table?.rows.find((r) => r.name === name);
const folders = EXPECTED_STYLES.filter((n) => n.endsWith('/default')).map((n) => n.replace(/\/default$/, ''));
const rowNames = table?.rows.map((r) => r.name) ?? [];
const wantRows = [...folders, 'State/hover', 'State/pressed', 'State/pressed/release', 'Tabs/select/underline', 'Switch/toggle/thumb', 'Segmented/select/pill', 'Step', 'Draw/in', 'Draw/out', 'Settle'];
ok(sg.tables.length === 1 && rowNames.length === wantRows.length && wantRows.every((n) => rowNames.includes(n)),
  `one animation table, a row per pattern folder, its default style the specimen, and one per style-guide-only pattern (${rowNames.length} rows, ${wantRows.length} expected; missing: ${wantRows.filter((n) => !rowNames.includes(n)).join(', ') || 'none'})`);
const toastRow = rowOf('Toast/enter');
ok(toastRow?.cells[0]?.value === `${LABEL_OF('Opacity')} · ${LABEL_OF('Position')}` && toastRow?.extra?.[0]?.value === 'The toast fades in quickly, with no slide.' && toastRow?.specimen?.kind === 'animation',
  `a row names what its style plays and carries its reduced sibling's words in the same row (Toast/enter: ${JSON.stringify([toastRow?.cells[0]?.value, ...(toastRow?.extra ?? []).map((x) => x.value)])})`);
const hoverRow = rowOf('State/hover');
ok(hoverRow?.variableId === '' && hoverRow?.cells[0]?.value === 'Style guide only' && hoverRow?.extra?.[1]?.value === 'The control changes color.',
  `a style-guide-only pattern is a row with no style, saying what it does (State/hover: ${JSON.stringify([hoverRow?.cells[0]?.value, hoverRow?.extra?.[1]?.value])})`);
// The owner's decision of 2026-11-26 on #4608: an element reduced motion turns off has no reduced style, and its row
// still says what reduced motion does to it. Typed for the five.
const REDUCED_WORDS: Record<string, string> = {
  'Accordion/expand/indicator': "The indicator doesn't turn.", 'Accordion/collapse/indicator': "The indicator doesn't turn.",
  'Tabs/select/underline': 'The underline takes its new place at once.', 'Switch/toggle/thumb': 'The thumb takes its new place at once.',
  'Segmented/select/pill': 'The pill takes its new place at once.',
};
const reducedWordsOff = Object.entries(REDUCED_WORDS).filter(([f, w]) => rowOf(f)?.extra?.[0]?.value !== w).map(([f]) => `${f}: ${JSON.stringify(rowOf(f)?.extra?.[0]?.value)}`);
ok(reducedWordsOff.length === 0, `a folder with no reduced style says in its row what reduced motion does to its element (off: ${reducedWordsOff.join('; ') || 'none'})`);
const sheetRow = rowOf('Dialog/end/enter/panel');
ok(sheetRow?.cells[0]?.value === `${LABEL_OF('Position')} (not carried: its own-size distance)`,
  `a row says what its style doesn't carry (Dialog/end/enter/panel: ${JSON.stringify(sheetRow?.cells[0]?.value)})`);
// Q-MF3 A (2026-12-07): a travel's row is style guide only, with no style, and says what its element does. Typed whole.
const TRAVEL_WORDS: Record<string, string> = {
  'Tabs/select/underline': 'The underline travels to its new place.', 'Switch/toggle/thumb': 'The thumb travels to its new place.',
  'Segmented/select/pill': 'The pill travels to its new place.',
};
const travelRowOff = Object.entries(TRAVEL_WORDS).filter(([f, w]) => rowOf(f)?.variableId !== '' || rowOf(f)?.cells[0]?.value !== 'Style guide only' || rowOf(f)?.extra?.[1]?.value !== w)
  .map(([f]) => `${f}: ${JSON.stringify([rowOf(f)?.variableId, rowOf(f)?.cells[0]?.value, rowOf(f)?.extra?.[1]?.value])}`);
ok(travelRowOff.length === 0, `Q-MF3: a travel's row is style guide only, saying what its element does (off: ${travelRowOff.join('; ') || 'none'})`);
// A file an earlier build themed still holds the three travel styles, left in place: each row is still style guide only,
// drawn in the old style's place, so the table reads the same in every file (41 rows, 31 with a style, typed).
{
  const OLD = 'motion.preset_name.position';
  const oldCatalog = { ...catalog, animationStyles: [...catalog.animationStyles, ...TRAVEL_STYLES.map((n, i) => ({ id: `old:${i}`, name: n, description: 'old travel', entries: [OLD], notCarried: ['where it travels from and to'] }))] };
  const t = planStyleGuide(oldCatalog, null, { types: ['animation'] }).tables.find((x) => x.type === 'animation');
  const off = Object.keys(TRAVEL_WORDS).filter((f) => { const r = t?.rows.filter((x) => x.name === f) ?? []; return r.length !== 1 || r[0].variableId !== '' || r[0].cells[0]?.value !== 'Style guide only'; });
  ok(off.length === 0 && t?.rows.length === 41 && t?.rows.filter((r) => r.variableId).length === 31,
    `Q-MF3: in a file still holding the travel styles, each travel row is style guide only, once (off: ${off.join(', ') || 'none'}; ${t?.rows.length} rows)`);
}
const bottomRow = rowOf('Dialog/bottom/enter/panel');
ok(bottomRow?.cells[0]?.value === `${LABEL_OF('Position')} (not carried: its own-size distance)`,
  `#4707: a style whose edge is written no longer says it isn't (Dialog/bottom/enter/panel: ${JSON.stringify(bottomRow?.cells[0]?.value)})`);

console.log('\nApply Theme completes when the host throws on one animation entry (#4690 review, should-fix 1)');
// The whole Apply Theme, on the file shim with this suite's animation-style host grafted on: the stage runs after the
// motion stage made the preset variables, the host throws on one entry, and the apply still reaches its last steps
// (the brand input saved and the print stamped), read back with `themeDue` as `main.ts` reads it.
{
  const brand = (exampleBrands as Record<string, BrandInput>).harbor;
  const file = new FileShim();
  const faces = new Map<string, { family: string; style: string }>();
  for (const r of themePlans(brand).textPlan) faces.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
  file.faces = [...faces.values()];
  const anim = shimOf([], HOST_KINDS, {}, refuseOne);
  Object.assign(file, { createCustomAnimationStyle: anim.createCustomAnimationStyle, getLocalCustomAnimationStylesAsync: anim.getLocalCustomAnimationStylesAsync, motion: anim.motion });
  let threw = '';
  let run: Awaited<ReturnType<typeof runApplyTheme>> | null = null;
  try { run = await runApplyTheme(brand, file as any); } catch (e) { threw = e instanceof Error ? e.message : String(e); }
  const as = run?.guarded.ok ? run.guarded.result.as : null;
  const wantEntries = themePlans(brand).animationPlan.styles.reduce((n, r) => n + r.entries.length, 0);
  const saved = !!run && !themeDue(file.root as any, brand, () => emissionOf(themePlans(brand)));
  ok(!threw && !!as && as.written && as.entries === wantEntries - 1 && as.misses.filter((m) => m.includes(REFUSAL)).length === 1 && saved,
    `#4690: Apply Theme completes and saves the brand when the host throws on one animation entry, which is a named miss (threw: ${threw || 'no'}; ${as?.entries ?? 0} of ${wantEntries - 1} entries; refusal misses: ${as?.misses.filter((m) => m.includes(REFUSAL)).length ?? 0}; brand saved: ${saved})`);
  const now = await readValues(file as any), print = markOf(brand);
  const seen = await heldAgrees(file.root as any, print, now);
  const animations = (await anim.getLocalCustomAnimationStylesAsync()).map((s: any) => s.id);
  const other = new Map(now!.vars).set(animations[0], { '': 'theirs' });
  ok(animations.length > 0 && animations.every((id: string) => now!.vars.has(id)) && seen && !(await heldAgrees(file.root as any, print, { ...now!, vars: other })),
    `#6009: Apply Theme's stamp holds its ${animations.length} animation styles as it left them, and tells one changed since (${seen})`);
}

console.log('\n#4764: plain slashes, and a file holding the former spaced names is renamed in place');
// Owner decision B (2026-12-01, #4764): the segments are joined by a plain slash. Typed, two by hand.
ok(written.includes('Toast/enter/default') && written.includes('Dialog/bottom/exit/panel/reduced') && !written.some((n) => / /.test(n)),
  `#4764: names join their segments with a plain slash, "Toast/enter/default" and "Dialog/bottom/exit/panel/reduced", with no space in any (spaced: ${written.filter((n) => / /.test(n)).slice(0, 3).join(', ') || 'none'})`);
/** A name as a file written before #4764 holds it, typed here: the same segments joined by " / ". */
const SPACED = (name: string): string => name.split('/').join(' / ');
ok(SPACED('Toast/enter/default') === 'Toast / enter / default', 'the former spelling, as typed: "Toast / enter / default"');
/** The three travel styles under their former spaced names, typed. */
const SPACED_TRAVELS = ['Tabs / select / underline / default', 'Switch / toggle / thumb / default', 'Segmented / select / pill / default'];
/** A frame plays a style by its id, as a layer holds any style; the shim's frame is that id and nothing else. */
type ShimFrame = { name: string; animationStyleId: string };
/** Seeds `h` with every expected style under its former spaced name, each holding one entry, and a frame playing the
 *  former Toast enter style. */
const seedFormer = async (h: { createCustomAnimationStyle(): ShimAnimationStyle }): Promise<{ frame: ShimFrame; ids: Map<string, string> }> => {
  const ids = new Map<string, string>();
  for (const n of BEFORE_4761) {
    const st = h.createCustomAnimationStyle();
    st.name = SPACED(n);
    st.setSharedPluginData('prism3', 'owned', '1');   // as every style an earlier build wrote carries (#1884), typed here
    await st.addAnimationEntryAsync('Opacity', {});
    // Q-MF3 A: a travel style is left in place, under the name it had.
    ids.set(TRAVEL_STYLES.includes(n) ? SPACED(n) : (AFTER_4761[n] ?? n), st.id);
  }
  return { frame: { name: 'Toast frame', animationStyleId: ids.get('Toast/enter/default')! }, ids };
};
/** What a seeded file reads after an apply: the style count, any name not expected or held twice, any former name left,
 *  any style whose id changed, and the frame's style. */
const migrated = (styles: readonly ShimAnimationStyle[], ids: Map<string, string>, frame: ShimFrame) => {
  const names = styles.map((st) => st.name);
  const dup = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
  const unexpected = names.filter((n) => !EXPECTED_STYLES.includes(n));
  const moved = [...ids.keys()].filter((n) => styles.find((st) => st.name === n)?.id !== ids.get(n));
  const plays = styles.find((st) => st.id === frame.animationStyleId);
  return { count: styles.length, dup, unexpected, moved, plays };
};
{
  const h = shimOf(vars, HOST_KINDS, HOST_PROPS);
  const { frame, ids } = await seedFormer(h);
  const r = await apply('a file holding the former names', plan, h);
  const m = migrated(h.styles, ids, frame);
  // #4761: 58 renamed (the Tabs panel to its incoming side) and 2 created (the outgoing side, default and reduced).
  // Q-MF3 A: the three travel styles are left as they are, under their spaced names, and listed.
  ok(r.written && r.created === 2 && r.renamed === 58 && BEFORE_4761.length === 61 && m.count === 63 && EXPECTED_STYLES.length === 60 && !m.dup.length
    && JSON.stringify(m.unexpected) === JSON.stringify(SPACED_TRAVELS) && !m.moved.length,
    `#4764: a file holding every style under its former spaced name has each renamed in place, only the outgoing cross-fade side created, none duplicated (${m.count} styles; created ${r.created}; renamed ${r.renamed}; duplicated: ${m.dup.join(', ') || 'none'}; not expected: ${m.unexpected.slice(0, 3).join(', ') || 'none'}; id changed: ${m.moved.slice(0, 3).join(', ') || 'none'})`);
  const left = SPACED_TRAVELS.map((n) => h.styles.find((st) => st.name === n)?.animationEntries.map((e) => e.styleId));
  ok(JSON.stringify(left) === '[["Opacity"],["Opacity"],["Opacity"]]' && JSON.stringify(r.noLongerWritten) === JSON.stringify(SPACED_TRAVELS),
    `Q-MF3: the travel styles an earlier build wrote are left as they were, never rewritten, and listed as no longer written (hold ${JSON.stringify(left)}; listed ${JSON.stringify(r.noLongerWritten)})`);
  ok(JSON.stringify(animationStylesLeftNotes(r)) === JSON.stringify(['3 animation styles the brand no longer writes: Tabs / select / underline / default, Switch / toggle / thumb / default, Segmented / select / pill / default.', TRAVEL_LINE, DRAW_LINE]),
    `Q-MF3: the run's summary lists them once, in one line (${JSON.stringify(animationStylesLeftNotes(r))})`);
  ok(m.plays?.name === 'Toast/enter/default' && JSON.stringify(m.plays.animationEntries.map((e) => e.styleId)) === JSON.stringify(['Opacity', 'Position']),
    `#4764: a frame playing "Toast / enter / default" still plays it, now "Toast/enter/default" with the plan's entries (${JSON.stringify([m.plays?.name, m.plays?.animationEntries.map((e) => e.styleId)])})`);
}

console.log('\n#4764: Apply Theme over a file holding the 61 former spaced names');
// The whole Apply Theme, on the file shim with this suite's animation-style host grafted on, as above. The file already
// holds the 59 styles under their former names, and one frame plays one of them.
{
  const brand = (exampleBrands as Record<string, BrandInput>).harbor;
  const file = new FileShim();
  const faces = new Map<string, { family: string; style: string }>();
  for (const r of themePlans(brand).textPlan) faces.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
  file.faces = [...faces.values()];
  const anim = shimOf([], HOST_KINDS, HOST_PROPS);
  const { frame, ids } = await seedFormer(anim);
  Object.assign(file, { createCustomAnimationStyle: anim.createCustomAnimationStyle, getLocalCustomAnimationStylesAsync: anim.getLocalCustomAnimationStylesAsync, motion: anim.motion });
  let threw = '';
  let run: Awaited<ReturnType<typeof runApplyTheme>> | null = null;
  try { run = await runApplyTheme(brand, file as any); } catch (e) { threw = e instanceof Error ? e.message : String(e); }
  const as = run?.guarded.ok ? run.guarded.result.as : null;
  const m = migrated(anim.styles, ids, frame);
  ok(!threw && !!as && as.written && m.count === 63 && EXPECTED_STYLES.length === 60 && !m.dup.length && JSON.stringify(m.unexpected) === JSON.stringify(SPACED_TRAVELS) && !m.moved.length && as.created === 2
    && JSON.stringify(as.noLongerWritten) === JSON.stringify(SPACED_TRAVELS),
    `#4764: Apply Theme over the 61 former spaced names ends with exactly 63 styles, the 60 it writes under their new names, the 2 outgoing cross-fade sides created, none duplicated, and the 3 travel styles left and listed (Q-MF3 A) (threw: ${threw || 'no'}; ${m.count} styles; created ${as?.created}; duplicated: ${m.dup.join(', ') || 'none'}; not expected: ${m.unexpected.slice(0, 3).join(', ') || 'none'}; id changed: ${m.moved.slice(0, 3).join(', ') || 'none'})`);
  ok(m.plays?.name === 'Toast/enter/default' && (m.plays?.animationEntries.length ?? 0) > 0,
    `#4764: after Apply Theme the frame still plays its animation, now named "Toast/enter/default" (${JSON.stringify([m.plays?.name, m.plays?.animationEntries.length])})`);
}

console.log('\n#4777: the style guide reads a file that still holds the former spaced names');
// Building the style guide is not gated on Apply Theme, so a file an earlier build themed is read under its spaced names.
// The counts are typed by hand: 41 rows (31 folders with a style, 6 style-guide only), as the new names give (#4761: the
// Tabs panel is two folders, its outgoing and incoming sides; Q-MF3 A: the three travels are style guide only).
{
  const spacedCatalog = { ...catalog, animationStyles: catalog.animationStyles.map((st) => ({ ...st, name: SPACED(st.name) })) };
  const read = (c: typeof catalog) => {
    const t = planStyleGuide(c, null, { types: ['animation'] }).tables.find((x) => x.type === 'animation');
    return { key: t?.key, rows: t?.rows.length ?? 0, styled: t?.rows.filter((r) => r.variableId !== '').length ?? 0, names: t?.rows.map((r) => r.name) ?? [] };
  };
  const plainRead = read(catalog), spacedRead = read(spacedCatalog);
  ok(plainRead.rows === 41 && plainRead.styled === 31 && spacedRead.rows === 41 && spacedRead.styled === 31 && spacedRead.key === plainRead.key && rowNames.every((n) => spacedRead.names.includes(n)),
    `#4777: the style guide draws every animation row from the former spaced names, under the same table key (new names: ${plainRead.rows} rows, ${plainRead.styled} with a style; spaced: ${spacedRead.rows} rows, ${spacedRead.styled} with a style; 36 and 30 expected; key ${JSON.stringify(spacedRead.key)})`);
  // Both spellings of one name, as a teammate on an older build re-applying can leave: the plain one wins, one row each.
  const bothCatalog = { ...catalog, animationStyles: [...catalog.animationStyles, ...spacedCatalog.animationStyles.map((st) => ({ ...st, id: `old:${st.id}` }))] };
  const bothRead = read(bothCatalog);
  const toastRowBoth = planStyleGuide(bothCatalog, null, { types: ['animation'] }).tables[0]?.rows.find((r) => r.name === 'Toast/enter');
  ok(bothRead.rows === 41 && bothRead.styled === 31 && !!toastRowBoth && !toastRowBoth.variableId.startsWith('old:'),
    `#4777: a file holding both spellings draws one row per folder, from the plain-slash style (${bothRead.rows} rows, ${bothRead.styled} with a style; Toast/enter from ${JSON.stringify(toastRowBoth?.variableId)})`);
}

console.log('\n#4777: a style under a former spaced name that is not Prism3\'s is never renamed');
{
  const h = shimOf(vars, HOST_KINDS, HOST_PROPS);
  const theirs = h.createCustomAnimationStyle();
  theirs.name = 'Toast / enter / default';   // typed; no ownership mark
  theirs.description = 'a team\'s own toast';
  await theirs.addAnimationEntryAsync('Scale', {});
  const r = await apply('a file holding an unmarked spaced style', plan, h);
  const ours = h.styles.find((st) => st.name === 'Toast/enter/default');
  ok(r.written && r.renamed === 0 && theirs.name === 'Toast / enter / default' && theirs.description === "a team's own toast"
    && JSON.stringify(theirs.animationEntries.map((e) => e.styleId)) === '["Scale"]' && theirs.getSharedPluginData('prism3', 'owned') === ''
    && !!ours && ours.id !== theirs.id && r.created === EXPECTED_STYLES.length,
    `#4777: an unmarked style named "Toast / enter / default" keeps its name, entries, description and lack of a mark, and the row gets a new style (renamed ${r.renamed}; created ${r.created}; theirs: ${JSON.stringify([theirs.name, theirs.animationEntries.map((e) => e.styleId), theirs.getSharedPluginData('prism3', 'owned')])}; new style: ${ours ? (ours.id === theirs.id ? 'same id' : 'separate') : 'none'})`);
}

console.log('\n#4761: a file holding the Tabs panel as one plain-slash style');
// A file themed after #4764 and before #4761 holds "Tabs/select/panel/default" (and its reduced): the incoming side takes
// it over in place, keeping its id and every frame that plays it, and only the outgoing side is new. One without the
// ownership mark is someone else's and keeps its name (#4777). Typed by hand.
{
  const h = shimOf(vars, HOST_KINDS, HOST_PROPS);
  const seeded = new Map<string, string>();
  for (const n of ['Tabs/select/panel/default', 'Tabs/select/panel/reduced']) {
    const st = h.createCustomAnimationStyle();
    st.name = n;
    st.setSharedPluginData('prism3', 'owned', '1');
    await st.addAnimationEntryAsync('Opacity', {});
    seeded.set(n, st.id);
  }
  const r = await apply('a file holding the one-style Tabs panel', plan, h);
  const idOf = (n: string) => h.styles.find((st) => st.name === n)?.id;
  const left = h.styles.filter((st) => /^Tabs\/select\/panel\/(default|reduced)$/.test(st.name)).map((st) => st.name);
  ok(r.renamed === 2 && r.created === 58 && h.styles.length === 60 && !left.length
    && idOf('Tabs/select/panel/incoming/default') === seeded.get('Tabs/select/panel/default') && idOf('Tabs/select/panel/incoming/reduced') === seeded.get('Tabs/select/panel/reduced')
    && JSON.stringify(h.styles.find((st) => st.name === 'Tabs/select/panel/incoming/default')?.animationEntries.map((e) => [e.props.type, e.props.startFrame, e.props.endFrame])) === '[["custom",0,100]]',
    `#4761: "Tabs/select/panel/default" and its reduced become the incoming side in place, the outgoing side is new, and none is left behind (renamed ${r.renamed}; created ${r.created}; ${h.styles.length} styles; left: ${left.join(', ') || 'none'})`);
  const h2 = shimOf(vars, HOST_KINDS, HOST_PROPS);
  const theirs = h2.createCustomAnimationStyle();
  theirs.name = 'Tabs/select/panel/default';   // typed; no ownership mark
  const r2 = await apply('a file holding an unmarked one-style Tabs panel', plan, h2);
  ok(r2.renamed === 0 && theirs.name === 'Tabs/select/panel/default' && h2.styles.find((st) => st.name === 'Tabs/select/panel/incoming/default')?.id !== theirs.id && r2.created === 60,
    `#4761: an unmarked "Tabs/select/panel/default" keeps its name, and the incoming side is a new style (renamed ${r2.renamed}; created ${r2.created}; theirs: ${JSON.stringify(theirs.name)})`);
}
// Each side's plain words, the four DRAFT descriptions (#4761), typed.
const CROSS_FADE_WORDS: Record<string, string> = {
  'Tabs/select/panel/outgoing/default': 'The outgoing panel fades out.', 'Tabs/select/panel/outgoing/reduced': 'The outgoing panel fades out quickly.',
  'Tabs/select/panel/incoming/default': 'The incoming panel fades in.', 'Tabs/select/panel/incoming/reduced': 'The incoming panel fades in quickly.',
};
const wordsOff = Object.entries(CROSS_FADE_WORDS).filter(([n, w]) => host.styles.find((st) => st.name === n)?.description !== w).map(([n]) => `${n}: ${JSON.stringify(host.styles.find((st) => st.name === n)?.description)}`);
ok(wordsOff.length === 0, `#4761: each cross-fade side says which panel it fades and which way (off: ${wordsOff.join('; ') || 'none'})`);

console.log('\nQ-MF4 A: a hand-edited style is kept and reported, and a stranger\'s same-named style is never taken over');
// Owner decision Q-MF4 A on #2857 (2026-12-07). Every name, entry and line below is typed by hand.
// FILLING (docs/34, the #5102 review's should-fix 1): every arm here runs on a host that fills one prop in on add, so what
// Figma reads back is NOT what the plan wrote. On the plain shim the two are byte-equal, and a record built from the plan
// would pass every arm while a real host that fills or rounds a value would read every style as hand-edited. Only these
// arms: the exact-props assertions above (#4690, #4761) read the shim's echo on purpose.
const FILLING = { hostFilled: 0 } as const;
const filling = (v: ShimVar[]) => shimOf(v, HOST_KINDS, HOST_PROPS, undefined, FILLING);
{
  const h = filling(vars);
  await apply('the filling host', plan, h);
  const toast = h.styles.find((st) => st.name === 'Toast/enter/default');
  ok(!!toast && toast.animationEntries.length > 0 && toast.animationEntries.every((e) => e.props.hostFilled === 0),
    `Q-MF4: the filling host reads back a prop the write left out, so its read-back differs from the plan (Toast/enter holds ${JSON.stringify(toast?.animationEntries.map((e) => Object.keys(e.props)))})`);
}
{
  // A brand change rewrites a style Prism3 wrote and nobody touched. On a file without the preset variables each delay is
  // written as its value, so delaying the surface preset by delay.show (400ms) moves Dialog/enter/panel's entries from
  // 0s to 0.4s: the plan moved, the style did not, so the record still matches and the style is Prism3's to rewrite.
  const h = filling([]);
  await apply('the brand before its change', plan, h);
  const panel = () => h.styles.find((st) => st.name === 'Dialog/enter/panel/default')?.animationEntries.map((e) => e.props.delay);
  const before = JSON.stringify(panel());
  const r = await apply('the brand after its change', buildAnimationStylesPlan(delayed), h);
  ok(before === '[0,0]' && JSON.stringify(panel()) === '[0.4,0.4]' && JSON.stringify(r.kept) === '[]' && JSON.stringify(r.theirs) === '[]' && r.created === 0,
    `Q-MF4: a style Prism3 wrote and nobody changed is rewritten when the brand changes (Dialog/enter/panel delays ${before} then ${JSON.stringify(panel())}; kept ${JSON.stringify(r.kept)}; theirs ${JSON.stringify(r.theirs)})`);
}
{
  // A designer re-times Toast/enter/default by hand: its fade is replaced by one lasting 0.5s. The next run keeps it.
  const h = filling(vars);
  await apply('the first write', plan, h);
  const toast = h.styles.find((st) => st.name === 'Toast/enter/default')!;
  const fade = toast.animationEntries.find((e) => e.styleId === 'Opacity')!;
  toast.removeAnimationEntry(fade.id);
  await toast.addAnimationEntryAsync('Opacity', { type: 'fadeIn', duration: 0.5 });
  const edited = JSON.stringify(toast.animationEntries.map((e) => [e.id, e.props]));
  const otherBefore = h.styles.find((st) => st.name === 'Toast/exit/default')!.animationEntries.map((e) => e.id);
  const r = await apply('the run after a hand edit', plan, h);
  const otherAfter = h.styles.find((st) => st.name === 'Toast/exit/default')!.animationEntries.map((e) => e.id);
  ok(JSON.stringify(toast.animationEntries.map((e) => [e.id, e.props])) === edited && JSON.stringify(toast.animationEntries.map((e) => e.styleId)) === '["Position","Opacity"]'
    && toast.animationEntries[1]?.props.duration === 0.5 && JSON.stringify(r.kept) === '["Toast/enter/default"]'
    && otherAfter.length === otherBefore.length && otherAfter.length > 0 && !otherAfter.some((id) => otherBefore.includes(id)),
    `Q-MF4: a hand-edited style is kept as the designer left it, and named, while the others are rewritten (kept ${JSON.stringify(r.kept)}; Toast/enter holds ${JSON.stringify(toast.animationEntries.map((e) => [e.styleId, e.props.duration]))}; Toast/exit rewritten: ${!otherAfter.some((id) => otherBefore.includes(id))})`);
  ok(JSON.stringify(animationStylesLeftNotes(r)) === JSON.stringify(["Kept your edits to 1 animation style: Toast/enter/default. Prism3 didn't rewrite it.", TRAVEL_LINE, DRAW_LINE]),
    `Q-MF4: the run's summary reports the kept style (${JSON.stringify(animationStylesLeftNotes(r))})`);
  const again = await apply('a second run after the hand edit', plan, h);
  ok(JSON.stringify(again.kept) === '["Toast/enter/default"]' && toast.animationEntries[1]?.props.duration === 0.5,
    `Q-MF4: the edit stays kept on every later run (kept ${JSON.stringify(again.kept)})`);
}
{
  // A team's own style already holds a row's exact name, with no ownership mark. It is left alone and reported, and no
  // second style is made under that name.
  const h = filling(vars);
  const theirs = h.createCustomAnimationStyle();
  theirs.name = 'Toast/enter/default';
  theirs.description = "a team's own toast";
  await theirs.addAnimationEntryAsync('Scale', {});
  const r = await apply('a file holding an unmarked same-named style', plan, h);
  ok(theirs.name === 'Toast/enter/default' && theirs.description === "a team's own toast" && JSON.stringify(theirs.animationEntries.map((e) => e.styleId)) === '["Scale"]'
    && theirs.getSharedPluginData('prism3', 'owned') === '' && theirs.getSharedPluginData('prism3', 'animation-written') === ''
    && h.styles.filter((st) => st.name === 'Toast/enter/default').length === 1 && r.created === 59 && JSON.stringify(r.theirs) === '["Toast/enter/default"]',
    `Q-MF4: an unmarked style under a row's name keeps its entries, description and lack of a mark, is named, and gets no twin (theirs ${JSON.stringify(r.theirs)}; created ${r.created}; holds ${JSON.stringify(theirs.animationEntries.map((e) => e.styleId))}; mark ${JSON.stringify(theirs.getSharedPluginData('prism3', 'owned'))})`);
  ok(JSON.stringify(animationStylesLeftNotes(r)) === JSON.stringify(['Toast/enter/default: a style of yours already has this name, so Prism3 left it alone.', TRAVEL_LINE, DRAW_LINE]),
    `Q-MF4: the run's summary reports the stranger's style (${JSON.stringify(animationStylesLeftNotes(r))})`);
}
{
  // A style Prism3 wrote before the record existed: the mark, an entry, and no record. It is still Prism3's to rewrite
  // (the posture Q113 A and #2865 take), and leaves recorded.
  const h = filling(vars);
  const old = h.createCustomAnimationStyle();
  old.name = 'Toast/enter/default';
  old.setSharedPluginData('prism3', 'owned', '1');
  await old.addAnimationEntryAsync('Opacity', { duration: 0.5 });
  const r = await apply('a file written before the record', plan, h);
  ok(JSON.stringify(old.animationEntries.map((e) => e.styleId)) === '["Opacity","Position"]' && old.animationEntries[0]?.props.duration !== 0.5
    && JSON.stringify(r.kept) === '[]' && JSON.stringify(r.theirs) === '[]' && r.created === 59 && old.getSharedPluginData('prism3', 'animation-written') !== '',
    `Q-MF4: a marked style with no record is rewritten, and recorded (holds ${JSON.stringify(old.animationEntries.map((e) => e.styleId))}; kept ${JSON.stringify(r.kept)}; recorded: ${old.getSharedPluginData('prism3', 'animation-written') !== ''})`);
}
for (const added of [0, 1]) {
  // #6019: Prism3 is closed while it rewrites Toast/enter/default, after none or one of its two entries went in. The close is
  // an addition that never finishes. Nobody edited the style, so the next run writes it whole and says nothing about an edit.
  // Mutation: the record cleared after the entries are removed and added, as before → `#6019 closed after 0`, `… after 1`.
  const h = filling(vars);
  await apply('the run before the close', plan, h);
  const toast = h.styles.find((st) => st.name === 'Toast/enter/default')!;
  const add = toast.addAnimationEntryAsync.bind(toast);
  let n = 0, closed = false;
  toast.addAnimationEntryAsync = (id, props) => { if (n++ < added) return add(id, props); closed = true; return new Promise(() => { /* never */ }); };
  void applyAnimationStylesPlan(plan, h);
  for (let i = 0; i < 2000 && !closed; i++) await new Promise((r) => setTimeout(r, 0));
  const left = toast.animationEntries.length;
  toast.addAnimationEntryAsync = add;
  const r = await apply('the run after the close', plan, h);
  ok(closed && left === added && JSON.stringify(toast.animationEntries.map((e) => e.styleId)) === '["Opacity","Position"]' && JSON.stringify(r.kept) === '[]' && JSON.stringify(animationStylesLeftNotes(r)) === JSON.stringify([TRAVEL_LINE, DRAW_LINE]),
    `#6019 closed after ${added}: the style left with ${left} of 2 entries is written whole by the next run, and no edit is reported (holds ${JSON.stringify(toast.animationEntries.map((e) => e.styleId))}; kept ${JSON.stringify(r.kept)})`);
}
{
  // Two styles under one name: Prism3's marked Toast/enter/default, then a team's unmarked one made after it under the same
  // name. The marked one is written, and the stranger's is left exactly as it is, as the executor's header says.
  const h = filling(vars);
  await apply('the first write', plan, h);
  const ours = h.styles.find((st) => st.name === 'Toast/enter/default')!;
  const oursBefore = ours.animationEntries.map((e) => e.id);
  const twin = h.createCustomAnimationStyle();
  twin.name = 'Toast/enter/default';
  twin.description = "a team's own toast";
  await twin.addAnimationEntryAsync('Scale', {});
  const twinBefore = JSON.stringify(twin.animationEntries.map((e) => [e.id, e.props]));
  const r = await apply('a file holding a marked and an unmarked style under one name', plan, h);
  const oursAfter = ours.animationEntries.map((e) => e.id);
  ok(oursAfter.length === oursBefore.length && oursAfter.length > 0 && !oursAfter.some((id) => oursBefore.includes(id))
    && JSON.stringify(twin.animationEntries.map((e) => [e.id, e.props])) === twinBefore && twin.description === "a team's own toast"
    && twin.getSharedPluginData('prism3', 'owned') === '' && JSON.stringify(r.theirs) === '[]' && JSON.stringify(r.kept) === '[]' && r.created === 0,
    `Q-MF4: where a marked and an unmarked style share a name, the marked one is written and the unmarked one is untouched (marked rewritten: ${!oursAfter.some((id) => oursBefore.includes(id))}; theirs ${JSON.stringify(r.theirs)}; kept ${JSON.stringify(r.kept)})`);
}
{
  // A designer edits only Toast/enter/default's description. Only the entries are compared, so the style is still
  // Prism3's: it is rewritten, its description goes back to Prism3's, and it is not reported as kept.
  const h = filling(vars);
  await apply('the first write', plan, h);
  const toast = h.styles.find((st) => st.name === 'Toast/enter/default')!;
  const ours = toast.description;
  const entriesBefore = toast.animationEntries.map((e) => e.id);
  toast.description = 'our toast, slower on mobile';
  const r = await apply('the run after a description edit', plan, h);
  const entriesAfter = toast.animationEntries.map((e) => e.id);
  ok(ours !== '' && toast.description === ours && entriesAfter.length > 0 && !entriesAfter.some((id) => entriesBefore.includes(id)) && JSON.stringify(r.kept) === '[]',
    `Q-MF4: a description edit alone is replaced and the style is rewritten, not kept (description ${JSON.stringify(toast.description)}; rewritten: ${!entriesAfter.some((id) => entriesBefore.includes(id))}; kept ${JSON.stringify(r.kept)})`);
}
// The kept line's singular and plural, on a typed result: one style is "it", two or more "them" (owner decision
// 2026-12-07, on #5116).
{
  const one: AnimationStylesResult = { written: true, total: 61, created: 0, entries: 0, bound: 0, misses: [], kept: ['A/default'] };
  ok(JSON.stringify(animationStylesLeftNotes(one)) === JSON.stringify(["Kept your edits to 1 animation style: A/default. Prism3 didn't rewrite it."]),
    `Q-MF4: one kept style reads "rewrite it" (${JSON.stringify(animationStylesLeftNotes(one))})`);
  const two: AnimationStylesResult = { ...one, kept: ['A/default', 'B/default'] };
  ok(JSON.stringify(animationStylesLeftNotes(two)) === JSON.stringify(["Kept your edits to 2 animation styles: A/default, B/default. Prism3 didn't rewrite them."]),
    `Q-MF4: two kept styles read "rewrite them" (${JSON.stringify(animationStylesLeftNotes(two))})`);
}
// The lines' plural and overflow forms, on a typed result.
{
  const many: AnimationStylesResult = { written: true, total: 61, created: 0, entries: 0, bound: 0, misses: [], kept: ['A/default', 'B/default', 'C/default', 'D/default', 'E/default'], theirs: ['P', 'Q', 'R', 'S', 'T'] };
  ok(JSON.stringify(animationStylesLeftNotes(many)) === JSON.stringify([
    "Kept your edits to 5 animation styles: A/default, B/default, C/default and 2 more. Prism3 didn't rewrite them.",
    'P: a style of yours already has this name, so Prism3 left it alone.',
    'Q: a style of yours already has this name, so Prism3 left it alone.',
    'R: a style of yours already has this name, so Prism3 left it alone.',
    "2 more styles of yours already have Prism3's names, so Prism3 left them alone.",
  ]) && JSON.stringify(animationStylesLeftNotes(first)) === JSON.stringify([TRAVEL_LINE, DRAW_LINE]),
    `Q-MF4: five kept and five strangers read three names each and a count, and a clean run says nothing (${JSON.stringify(animationStylesLeftNotes(many))})`);
}
// Q-MF3 A (2026-12-07): the no-longer-written line's singular and overflow forms, on typed results (owner-approved 2026-12-07).
{
  const one: AnimationStylesResult = { written: true, total: 58, created: 0, entries: 0, bound: 0, misses: [], noLongerWritten: ['Tabs/select/underline/default'] };
  const five: AnimationStylesResult = { ...one, noLongerWritten: ['A/default', 'B/default', 'C/default', 'D/default', 'E/default'] };
  ok(JSON.stringify(animationStylesLeftNotes(one)) === JSON.stringify(['1 animation style the brand no longer writes: Tabs/select/underline/default.'])
    && JSON.stringify(animationStylesLeftNotes(five)) === JSON.stringify(['5 animation styles the brand no longer writes: A/default, B/default, C/default and 2 more.']),
    `Q-MF3: one style no longer written reads in the singular, and five name three and a count (${JSON.stringify([...animationStylesLeftNotes(one), ...animationStylesLeftNotes(five)])})`);
}
// Q-MF3 A: only Prism3's own style is listed. A team's unmarked style under a travel's old name is neither touched nor
// named, and a plain-slash travel style Prism3 wrote is left with its entries and listed.
{
  const h = shimOf(vars, HOST_KINDS, HOST_PROPS);
  const theirs = h.createCustomAnimationStyle();
  theirs.name = 'Switch/toggle/thumb/default';   // typed; no ownership mark
  await theirs.addAnimationEntryAsync('Scale', {});
  const ours = h.createCustomAnimationStyle();
  ours.name = 'Tabs/select/underline/default';
  ours.setSharedPluginData('prism3', 'owned', '1');
  await ours.addAnimationEntryAsync('Position', {});
  const r = await apply('a file holding a marked and an unmarked travel style', plan, h);
  ok(JSON.stringify(r.noLongerWritten) === '["Tabs/select/underline/default"]' && JSON.stringify(r.theirs) === '[]'
    && JSON.stringify(theirs.animationEntries.map((e) => e.styleId)) === '["Scale"]' && JSON.stringify(ours.animationEntries.map((e) => e.styleId)) === '["Position"]'
    && r.created === 60 && h.styles.length === 62,
    `Q-MF3: only Prism3's own travel style is listed, and neither is rewritten (listed ${JSON.stringify(r.noLongerWritten)}; theirs holds ${JSON.stringify(theirs.animationEntries.map((e) => e.styleId))}; ours holds ${JSON.stringify(ours.animationEntries.map((e) => e.styleId))}; ${h.styles.length} styles)`);
}

console.log(`\nplugin ANIMATION STYLES write-adapter: ${failed === 0 ? 'ALL PASS' : failed + ' FAILED'} — ${executed} assertions executed`);
if (failed) process.exit(1);
