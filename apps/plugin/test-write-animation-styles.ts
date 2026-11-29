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
 *     `name` found none, and 59 styles were written empty). The real labels were never recorded, so the shim's are
 *     stand-ins (`LABEL_OF`) chosen only to differ from the id; an unknown id throws the host's own words.
 * Its variables are the motion collection the plugin writes (`buildMotionVarPlan`), each with the published or hidden
 * flag the plan gives it, so "no primitive is bound" is read off the same flags Figma gets.
 *
 * INDEPENDENCE (docs/34): the expected style names, the patterns and which are style-guide only are TYPED here, never
 * read from `figma-animation-styles.ts` or `MOTION_PATTERNS`. What is read back is what landed in the shim.
 */
import { buildAnimationStylesPlan, buildMotionVarPlan } from '@prism3/engine/figma';
import { brandTheme, type BrandInput } from '@prism3/engine';
import { applyAnimationStylesPlan, animationStylesNote } from './src/write-animation-styles';
import { planStyleGuide } from './src/style-guide';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

// ---- the shim ----------------------------------------------------------------------------------------------------
type Entry = { id: string; name: string; styleId: string; props: Readonly<Record<string, unknown>> };
/** A stand-in label per id, different from it, as a real host's is (#4690). Never the id, never derived by the executor. */
const LABEL_OF = (styleId: string): string => `Figma ${styleId.toLowerCase()} animation`;
let nextId = 0;
class ShimAnimationStyle {
  readonly id = `S:${++nextId}`;
  readonly key = `key-${this.id}`;
  name = '';
  description = '';
  #entries: Entry[] = [];
  #plugin = new Map<string, string>();
  constructor(private readonly kinds: ReadonlyMap<string, string>) {}
  get animationEntries(): readonly Entry[] { return [...this.#entries]; }
  async addAnimationEntryAsync(styleId: string, props: Record<string, unknown> = {}): Promise<Entry> {
    const name = this.kinds.get(styleId);
    if (!name) throw new Error(`No available animation found with presetId ${styleId}`);
    const e: Entry = Object.freeze({ id: `E:${++nextId}`, name, styleId, props: Object.freeze({ ...props }) });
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
const shimOf = (vars: ShimVar[], kindIds: readonly string[], propsOf: Record<string, string[]> = {}) => {
  const kinds = new Map(kindIds.map((id) => [id, LABEL_OF(id)] as const));
  const styles: ShimAnimationStyle[] = [];
  return {
    styles,
    getLocalCustomAnimationStylesAsync: async () => [...styles],
    createCustomAnimationStyle: () => { const s = new ShimAnimationStyle(kinds); styles.push(s); return s; },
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
const pair = (folder: string) => [`${folder} / default`, `${folder} / reduced`];
const EXPECTED_STYLES = [
  ...['Dialog / enter', 'Dialog / exit', 'Dialog / bottom / enter', 'Dialog / bottom / exit'].flatMap((p) => ['scrim', 'panel', 'content'].flatMap((e) => pair(`${p} / ${e}`))),
  ...['Dialog / end / enter', 'Dialog / end / exit'].flatMap((p) => ['scrim', 'panel'].flatMap((e) => pair(`${p} / ${e}`))),
  ...['Toast / enter', 'Toast / exit', 'Tooltip / show', 'Tooltip / hide', 'Popover / open', 'Popover / close', 'Fade / in', 'Fade / out'].flatMap(pair),
  ...pair('Accordion / expand / panel'), 'Accordion / expand / indicator / default',
  ...pair('Accordion / collapse / panel'), 'Accordion / collapse / indicator / default',
  'Tabs / select / underline / default', ...pair('Tabs / select / panel'),
  'Switch / toggle / thumb / default', 'Segmented / select / pill / default',
];
/** The seven animations Figma offers an entry, by `styleId` (the 2026-11-26 check on #2857; #4690), typed: the shim's host. */
const HOST_KINDS = ['Position', 'Scale', 'Rotation', 'Size', 'Opacity', 'Path', 'TextStagger'];
/** The 22 starter patterns (Q-PT16 A). */
const PATTERNS = ['dialog/enter', 'dialog/exit', 'dialog/bottom/enter', 'dialog/bottom/exit', 'dialog/end/enter', 'dialog/end/exit', 'toast/enter', 'toast/exit',
  'tooltip/show', 'tooltip/hide', 'popover/open', 'popover/close', 'accordion/expand', 'accordion/collapse', 'fade/in', 'fade/out', 'hover', 'pressed',
  'pressed/release', 'tabs/select', 'switch/toggle', 'segmented/select'];
/** Style-guide only, since no animation entry carries a fill color (the 2026-11-26 check, Q-PT18 A): hover and press
 *  entirely, and the switch's and the segmented control's reduced cue, which is their color change. */
const GUIDE_ONLY = ['hover', 'pressed', 'pressed/release'];
const REDUCED_GUIDE_ONLY = ['switch/toggle', 'segmented/select'];
const PRESET_VAR = new RegExp(`^${ROOT}/motion/preset/[a-z]+(/exit)?/(duration|easing|delay|duration-reduced)$`);

// ---- run ----------------------------------------------------------------------------------------------------------
const theme = brandTheme(input);
const plan = buildAnimationStylesPlan(theme);
const vars = varsOf(theme);
const byId = new Map(vars.map((v) => [v.id, v] as const));
const host = shimOf(vars, HOST_KINDS);
const first = await applyAnimationStylesPlan(plan, host);
const written = host.styles.map((s) => s.name);

console.log('\nanimation styles: one per pattern (or moving element), and its reduced sibling');
const missing = EXPECTED_STYLES.filter((n) => !written.includes(n));
const extra = written.filter((n) => !EXPECTED_STYLES.includes(n));
ok(first.written && missing.length === 0 && extra.length === 0 && written.length === EXPECTED_STYLES.length,
  `every expected animation style is written, and nothing else (${written.length} written, ${EXPECTED_STYLES.length} expected; missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'})`);
// A written name's pattern, read back from its folder: "Dialog / bottom / enter / panel / default" → dialog/bottom/enter.
const pathOf = (name: string) => name.split(' / ').map((seg) => seg.toLowerCase()).join('/');
const patternOf = (name: string) => PATTERNS.filter((p) => pathOf(name).startsWith(`${p}/`) || pathOf(name).startsWith(`state/${p}/`)).sort((a, b) => b.length - a.length)[0];
const noStyle = PATTERNS.filter((p) => !GUIDE_ONLY.includes(p) && !written.some((n) => patternOf(n) === p && n.endsWith(' / default')));
const noReduced = PATTERNS.filter((p) => !GUIDE_ONLY.includes(p) && !REDUCED_GUIDE_ONLY.includes(p) && !written.some((n) => patternOf(n) === p && n.endsWith(' / reduced')));
ok(written.every((n) => / \/ (default|reduced)$/.test(n)), `every style sits in its pattern's folder as default or reduced, with nothing loose beside it (loose: ${written.filter((n) => !/ \/ (default|reduced)$/.test(n)).join(', ') || 'none'})`);
ok(noStyle.length === 0 && noReduced.length === 0,
  `every pattern has a style and a reduced style, but the style-guide-only ones (no style: ${noStyle.join(', ') || 'none'}; no reduced style: ${noReduced.join(', ') || 'none'})`);
const guide = new Set(plan.guideOnly.map((g) => `${g.pattern}${g.reduced ? ' (reduced)' : ''}`));
const wantGuide = [...GUIDE_ONLY.flatMap((p) => [p, `${p} (reduced)`]), ...REDUCED_GUIDE_ONLY.map((p) => `${p} (reduced)`)];
ok(wantGuide.every((g) => guide.has(g)) && guide.size === wantGuide.length,
  `the style-guide-only rows are hover and press, and the switch's and segmented control's reduced cue, each with its reason (${[...guide].join(', ')})`);

console.log('\nevery entry binds a published preset variable, never a primitive');
const entries = host.styles.flatMap((s) => s.animationEntries.map((e) => ({ style: s.name, e })));
const aliasesOf = (props: Readonly<Record<string, unknown>>) => Object.entries(props).filter(([, v]) => (v as { type?: string })?.type === 'VARIABLE_ALIAS').map(([k, v]) => [k, byId.get((v as { id: string }).id)] as const);
const unbound = entries.filter(({ e }) => { const a = Object.fromEntries(aliasesOf(e.props)); return !a.duration || !a.easing; }).map(({ style }) => style);
ok(entries.length > 0 && unbound.length === 0,
  `every entry binds a duration and an easing variable (${entries.length} entries; unbound: ${[...new Set(unbound)].join(', ') || 'none'})`);
const offPreset = entries.flatMap(({ style, e }) => aliasesOf(e.props).filter(([, v]) => !v || !PRESET_VAR.test(v.name)).map(([k, v]) => `${style} ${k} → ${v?.name ?? 'an unknown variable'}`));
ok(offPreset.length === 0, `every bound variable is a preset slot, motion/preset/<name>[/exit]/<slot> (off: ${offPreset.slice(0, 4).join('; ') || 'none'})`);
const primitives = entries.flatMap(({ style, e }) => aliasesOf(e.props).filter(([, v]) => v?.hidden).map(([k, v]) => `${style} ${k} → ${v!.name}`));
ok(primitives.length === 0, `no entry binds a hidden primitive (bound: ${primitives.slice(0, 4).join('; ') || 'none'})`);
const reducedOff = host.styles.filter((s) => s.name.endsWith(' / reduced')).flatMap((s) => s.animationEntries.filter((e) => !String(byId.get((e.props.duration as { id: string })?.id)?.name).endsWith('/duration-reduced')).map(() => s.name));
const fullOff = host.styles.filter((s) => s.name.endsWith(' / default')).flatMap((s) => s.animationEntries.filter((e) => !String(byId.get((e.props.duration as { id: string })?.id)?.name).endsWith('/duration')).map(() => s.name));
ok(reducedOff.length === 0 && fullOff.length === 0,
  `a reduced style plays on each preset's duration-reduced, and a full one on its duration (wrong: ${[...new Set([...reducedOff, ...fullOff])].join(', ') || 'none'})`);
const panel = host.styles.find((s) => s.name === 'Dialog / enter / panel / default');
ok(JSON.stringify(panel?.animationEntries.map((e) => [e.styleId, byId.get((e.props.duration as { id: string }).id)?.name, e.props.scale ?? null])) === JSON.stringify([
  ['Opacity', `${ROOT}/motion/preset/surface/duration`, null], ['Scale', `${ROOT}/motion/preset/surface/duration`, 0.96]]),
`Dialog / enter / panel / default fades (Opacity) and scales up from 0.96, both on the surface preset (got ${JSON.stringify(panel?.animationEntries.map((e) => e.styleId))})`);
const toast = host.styles.find((s) => s.name === 'Toast / enter / default');
ok(toast?.animationEntries.find((e) => e.styleId === 'Position')?.props.distance === 8,
  `Toast / enter / default slides (Position) by distance.nudge's 8px (got ${JSON.stringify(toast?.animationEntries.map((e) => e.props.distance ?? null))})`);
const exitPanel = host.styles.find((s) => s.name === 'Dialog / exit / panel / default');
ok(byId.get((exitPanel?.animationEntries[0]?.props.easing as { id: string })?.id)?.name === `${ROOT}/motion/preset/surface/exit/easing`,
  'an exit pattern binds its preset\'s exit half (Dialog / exit / panel on surface/exit/easing)');
ok(host.styles.every((s) => s.description.length > 0 && !/motion\.|preset/.test(s.description)),
  'every style has a plain-words description that names no token (Q-PT21 A)');

console.log('\nan update replaces the entries and keeps each style');
const idsBefore = new Map(host.styles.map((s) => [s.name, { id: s.id, key: s.key, entries: s.animationEntries.map((e) => e.id) }]));
const second = await applyAnimationStylesPlan(plan, host);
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
const host2 = shimOf(varsOf(slower), HOST_KINDS);
await applyAnimationStylesPlan(buildAnimationStylesPlan(slower), host2);
const bindings = (h: typeof host, vs: ShimVar[]) => { const m = new Map(vs.map((v) => [v.id, v.name])); return JSON.stringify(h.styles.map((s) => [s.name, s.animationEntries.map((e) => [e.name, ...aliasesOf(e.props).map(([k, v]) => `${k}=${v && m.get(v.id)}`)])])); };
ok(bindings(host, vars) === bindings(host2, varsOf(slower)),
  'a brand that re-points the surface preset writes the same styles, bound to the same preset variables');

console.log('\nwhat is reported');
const noKinds = await applyAnimationStylesPlan(plan, shimOf(vars, ['Opacity']));
ok(noKinds.misses.some((m) => /this Figma has no 'Scale' animation for its scale entry/.test(m)) && noKinds.misses.every((m) => !/'Opacity'/.test(m)),
  `an entry kind this Figma does not list is a miss, named, and the rest are written (${noKinds.misses.length} misses, e.g. ${JSON.stringify(noKinds.misses[0])})`);
const noVars = await applyAnimationStylesPlan(plan, shimOf([], HOST_KINDS));
ok(noVars.bound === 0 && noVars.misses.some((m) => m.endsWith(`${ROOT}/motion/preset/surface/duration`)),
  `a file without the preset variables reports each binding it could not make (${noVars.misses.length} misses)`);
// An animation that lists the properties it takes is held to them: Scale without a `scale` property is a named miss.
const noScaleProp = await applyAnimationStylesPlan(plan, shimOf(vars, HOST_KINDS, { Scale: ['duration', 'easing'] }));
ok(noScaleProp.misses.some((m) => m === "Dialog / enter / panel / default: the 'Scale' animation has no 'scale' property"),
  `a property an animation does not list is a miss, named, not written blind (${JSON.stringify(noScaleProp.misses[0])})`);
// #4690: a host with the API that lists none of the animations the entries are added from says so once, and creates
// nothing: no empty style per row, no miss per entry.
const unlistedHost = shimOf(vars, []);
const unlisted = await applyAnimationStylesPlan(plan, unlistedHost);
ok(!unlisted.written && unlisted.created === 0 && unlistedHost.styles.length === 0 && unlisted.misses.length === 0
  && unlisted.listed === 0 && /lists none of the animations/.test(unlisted.skipped ?? '') && animationStylesNote(unlisted).includes(unlisted.skipped ?? '\u0000'),
`#4690: a Figma that lists none of the animations creates no empty style and says so once (${unlistedHost.styles.length} styles, ${unlisted.misses.length} misses, note ${JSON.stringify(animationStylesNote(unlisted))})`);
// #4690: an entry is found by the animation's styleId, never its label, and every one of the 65 is written on a host whose
// labels are not its ids.
ok(first.written && first.entries === plan.styles.reduce((n, r) => n + r.entries.length, 0) && host.styles.every((s) => s.animationEntries.length > 0)
  && !first.misses.some((m) => /has no '.*' animation/.test(m)),
`#4690: every entry is added by the animation's styleId, not its label, so no style is empty (${first.entries} entries; empty: ${host.styles.filter((s) => !s.animationEntries.length).length})`);
const skipped = await applyAnimationStylesPlan(plan, { variables: host.variables });
ok(!skipped.written && /no animation styles/.test(skipped.skipped ?? ''),
  `a Figma with no animation styles skips them and says so (${JSON.stringify(skipped.skipped)})`);

console.log('\nAS-1 (owner, 2026-11-26): an element level only where a pattern moves more than one element');
/** The patterns that move several elements, typed from the starter set (Q-PT16 A). */
const MULTI = ['dialog/enter', 'dialog/exit', 'dialog/bottom/enter', 'dialog/bottom/exit', 'dialog/end/enter', 'dialog/end/exit', 'accordion/expand', 'accordion/collapse', 'tabs/select', 'switch/toggle', 'segmented/select'];
const depthOff = written.filter((n) => {
  const p = patternOf(n);
  const levels = n.split(' / ').length - 1;   // the folder's segments, less the default or reduced leaf
  const want = p.split('/').length + (MULTI.includes(p) ? 1 : 0);
  return levels !== want;
});
ok(depthOff.length === 0, `a single-element pattern is <Pattern> / <half> / default|reduced, and a multi-element one adds its element (off: ${depthOff.join(', ') || 'none'})`);

console.log('\nnothing the plan carries is dropped silently (#4608 review, finding 3)');
// What the host has no property for yet (#2857): a slide's edge, a self-sized slide's distance, a non-zero delay. Each one
// the executor drops must be a named miss, and must ride on the style. Typed for the default brand: the four self-sized
// panel slides carry an edge and their own-size distance; the toast's slide carries its edge.
const NOT_CARRIED_WANT: Record<string, string[]> = {
  'Dialog / bottom / enter / panel / default': ['the edge it slides from', 'its own-size distance'],
  'Dialog / bottom / exit / panel / default': ['the edge it slides from', 'its own-size distance'],
  'Dialog / end / enter / panel / default': ['the edge it slides from', 'its own-size distance'],
  'Dialog / end / exit / panel / default': ['the edge it slides from', 'its own-size distance'],
  'Toast / enter / default': ['the edge it slides from'],
};
const stamped = (h: typeof host, name: string): string[] => { const raw = h.styles.find((s) => s.name === name)?.getSharedPluginData('prism3', 'animation-not-carried'); return raw ? JSON.parse(raw) : []; };
const stampOff = host.styles.filter((s) => JSON.stringify(stamped(host, s.name).sort()) !== JSON.stringify([...(NOT_CARRIED_WANT[s.name] ?? [])].sort())).map((s) => `${s.name}: ${JSON.stringify(stamped(host, s.name))}`);
ok(stampOff.length === 0, `each style carries the list of what it doesn't carry yet, and only those five do (off: ${stampOff.slice(0, 3).join('; ') || 'none'})`);
const missFor = (r: { misses: string[] }, style: string, what: RegExp) => r.misses.some((m) => m.startsWith(`${style}: `) && what.test(m) && /not written yet, because Figma's property for it is not named \(#2857\)/.test(m));
const missOff = Object.entries(NOT_CARRIED_WANT).flatMap(([style, whats]) => whats.filter((w) => !missFor(first, style, w.startsWith('the edge') ? /the edge it slides from \((bottom|end|below)\)/ : /its own-size distance/)).map((w) => `${style}: ${w}`));
ok(missOff.length === 0 && first.misses.length === 9, `every edge and own-size distance the executor can't write is a named miss in its report, 9 in all (missing: ${missOff.join('; ') || 'none'}; ${first.misses.length} misses)`);
// No silent drop, read off the plan the executor was given: every entry with an edge, a self-sized distance or a non-zero
// delay has a miss naming its style.
const silent = plan.styles.flatMap((st) => st.entries.filter((e) => e.from || (e.distance && 'self' in e.distance) || e.delayMs > 0)
  .filter(() => !first.misses.some((m) => m.startsWith(`${st.name}: `))).map(() => st.name));
ok(silent.length === 0, `no entry's edge, own-size distance or delay is dropped without a miss (silent: ${[...new Set(silent)].join(', ') || 'none'})`);
// A brand that re-points a preset's delay: every style playing on that preset names the delay it can't carry.
const delayed = brandTheme({ ...input, motionPersonality: { presets: { surface: { delay: 'delay.show' } } } } as BrandInput);
const host3 = shimOf(varsOf(delayed), HOST_KINDS);
const r3 = await applyAnimationStylesPlan(buildAnimationStylesPlan(delayed), host3);
const byId3 = new Map(varsOf(delayed).map((v) => [v.id, v.name] as const));
const onSurface = host3.styles.filter((st) => st.animationEntries.some((e) => /\/motion\/preset\/surface\/duration(-reduced)?$/.test(byId3.get((e.props.duration as { id: string })?.id) ?? ''))).map((st) => st.name);
const delayOff = onSurface.filter((n) => !missFor(r3, n, /its 400ms delay \(prism\/motion\/preset\/surface\/delay\)/) || !stamped(host3, n).includes('its delay'));
ok(onSurface.length >= 10 && delayOff.length === 0,
  `a brand that delays the surface preset by delay.show gets a named delay miss on every style that plays on surface, and each says so (${onSurface.length} styles; off: ${delayOff.slice(0, 3).join(', ') || 'none'})`);
ok(stamped(host3, 'Toast / exit / default').length === 0, 'a style on a preset with no delay carries no delay note');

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
const folders = EXPECTED_STYLES.filter((n) => n.endsWith(' / default')).map((n) => n.replace(/ \/ default$/, ''));
const rowNames = table?.rows.map((r) => r.name) ?? [];
const wantRows = [...folders, 'State / hover', 'State / pressed', 'State / pressed / release'];
ok(sg.tables.length === 1 && rowNames.length === wantRows.length && wantRows.every((n) => rowNames.includes(n)),
  `one animation table, a row per pattern folder, its default style the specimen, and one per style-guide-only pattern (${rowNames.length} rows, ${wantRows.length} expected; missing: ${wantRows.filter((n) => !rowNames.includes(n)).join(', ') || 'none'})`);
const toastRow = rowOf('Toast / enter');
ok(toastRow?.extra?.[0]?.value === `${LABEL_OF('Opacity')} · ${LABEL_OF('Position')} (not carried yet: the edge it slides from)` && toastRow?.extra?.[1]?.value === 'The toast fades in quickly, with no slide.' && toastRow?.specimen?.kind === 'animation',
  `a row names what its style plays and carries its reduced sibling's words in the same row (Toast / enter: ${JSON.stringify(toastRow?.extra?.map((x) => x.value))})`);
const hoverRow = rowOf('State / hover');
ok(hoverRow?.variableId === '' && hoverRow?.extra?.[0]?.value === 'Style guide only' && hoverRow?.description === 'The control changes color.',
  `a style-guide-only pattern is a row with no style, saying what it does (State / hover: ${JSON.stringify([hoverRow?.extra?.[0]?.value, hoverRow?.description])})`);
// The owner's decision of 2026-11-26 on #4608: an element reduced motion turns off has no reduced style, and its row
// still says what reduced motion does to it. Typed for the five.
const REDUCED_WORDS: Record<string, string> = {
  'Accordion / expand / indicator': "The indicator doesn't turn.", 'Accordion / collapse / indicator': "The indicator doesn't turn.",
  'Tabs / select / underline': 'The underline takes its new place at once.', 'Switch / toggle / thumb': 'The thumb takes its new place at once.',
  'Segmented / select / pill': 'The pill takes its new place at once.',
};
const reducedWordsOff = Object.entries(REDUCED_WORDS).filter(([f, w]) => rowOf(f)?.extra?.[1]?.value !== w).map(([f]) => `${f}: ${JSON.stringify(rowOf(f)?.extra?.[1]?.value)}`);
ok(reducedWordsOff.length === 0, `a folder with no reduced style says in its row what reduced motion does to its element (off: ${reducedWordsOff.join('; ') || 'none'})`);
const sheetRow = rowOf('Dialog / bottom / enter / panel');
ok(sheetRow?.extra?.[0]?.value === `${LABEL_OF('Position')} (not carried yet: the edge it slides from and its own-size distance)`,
  `a row says what its style doesn't carry yet (Dialog / bottom / enter / panel: ${JSON.stringify(sheetRow?.extra?.[0]?.value)})`);

console.log(`\nplugin ANIMATION STYLES write-adapter: ${failed === 0 ? 'ALL PASS' : failed + ' FAILED'} — ${executed} assertions executed`);
if (failed) process.exit(1);
