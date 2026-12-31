/**
 * A LONG PROGRESS VALUE WRAPS AT HALF THE ROW (#6432, owner decision A, 2026-12-26). On a bar its lines end at the end edge;
 * beside a ring they start beside the ring (owner decision B, 2026-12-27).
 *
 *   npx tsx apps/plugin/test-progress-value.ts
 *
 * The set is built by the real executor and by the pasted script, in the component shim with its layout model on: a
 * character is 6px wide, a hugging text stops at its max width, and a text that fills takes what is left. "Before" is
 * Progress as drawn up to revision 109: the value on one line, with neither field on it. The check and the update are the
 * real ones.
 *
 * INDEPENDENCE (docs/34): the widths and edges are typed here from the decision (360 less the 8px gap, halved, is 176) and
 * read off the shim's nodes, never off the plan. The shim MODELS the wrap; that Figma wraps an auto-width text at its max
 * width, right-aligned, is a live step in the PR.
 *
 * Mutations this fails by name:
 *   · `wrap: 'half'` or `textAlign` off a value part → `new/…`, `long/…`; the gap not subtracted in `halfRowWidth` → `long/half`;
 *   · `textAlign: 'end'` on a ring's value → `new/drawn`, `long/ring`, `rtl/side`;
 *   · the text's side not turned in `mirrorPlan` → `rtl/side`; `set('textAlignHorizontal'` back to `LEFT` → `new/drawn`;
 *   · the two fields left out of the as-built record → `hand/kept`.
 *
 * NOT HERE: words typed over the set's own value. In Figma they change the property's default, which an update of any set
 * keeps (#6417, `test-made-properties.ts`).
 */
import { makeShim, type Node, type Page } from './component-shim';
import { planSetToPluginJs } from '@prism3/engine/paste';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { mirrorPlan } from '@prism3/engine/harness';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
type Plan = AnatomyPlan['root'];
type Kid = Node & { children?: Kid[]; width: number; height: number; x: number };
const nodesOf = (n: Plan): Plan[] => [n, ...n.children.flatMap(nodesOf)];
const progress = componentDefs.find((d) => d.id === 'progress')!;
const NOW = figmaAnatomySet(progress, { swapTarget: SWAP_TARGET });
/** `plans` with every text changed by `f`. */
const texts = (plans: AnatomyPlan[], f: (n: Plan) => void): AnatomyPlan[] => plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; nodesOf(q.root).filter((n) => n.type === 'TEXT').forEach(f); return q; });
const BEFORE = texts(NOW, (n) => { delete n.maxWidth; delete n.textAlignHorizontal; });
/** Right to left: mirrored, and every text that states no side at the right, as `rtlSets` writes it (`#5510(k)` holds it to that).
 *  Progress can't be listed there yet. */
const RTL = texts(NOW.map((p) => mirrorPlan(progress, p) as AnatomyPlan), (n) => { n.textAlignHorizontal ??= 'RIGHT'; });

const VALUES = ['value', 'valueComplete', 'ringValue', 'ringValueComplete'];
const LONG = '45 MB of 100 MB, about 3 minutes left', LABEL = 'Uploading the photos from your trip to the coast last summer';
const within = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : within(c, name))).find(Boolean);
const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (figma: unknown) => Promise<{ misses?: string[] }>;

/** `layout` off for an update: the layout model has no size for the stop dot's drawing, so it would read as changed on every run. */
const world = async (plans: AnatomyPlan[], { paste = false, layout = true }: { paste?: boolean; layout?: boolean } = {}) => {
  const page: Page = { children: [] }, nodes = plans.flatMap((p) => nodesOf(p.root));
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...nodes.flatMap((n) => [n.swapTarget, n.nestTarget])])].filter((c): c is string => !!c),
    compTexts: { 'field-message': { message: 'Message' } }, varPx: { 'space/075': 6, 'space/100': 8, 'icon/size/md': 24, 'icon/size/xl': 40, 'border-width/heavy': 4 },
    page, liveRoot: true, identities: true, ...(layout ? { layoutModel: true } : { scaleConstrained: true }),
  }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  const out = paste ? { misses: (await new AsyncFunction('figma', planSetToPluginJs(plans))(api)).misses ?? [] } : await applyComponentPlan(plans, api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const set = (): Kid => page.children.find((n) => n.type === 'COMPONENT_SET') as Kid;
  const members = (): Kid[] => set().children!;
  const member = (re: RegExp): Kid => members().find((m) => re.test(String(m.name)))!;
  const values = (): Kid[] => members().flatMap((m) => VALUES.map((v) => within(m, v)).filter((v): v is Kid => !!v));
  const update = async (next: AnatomyPlan[], handEdits?: 'overwrite') => {
    const targets = [{ def: 'progress', plans: next }], pre = await previewUpdate(host, targets);
    const res = await applyUpdate(host, api, targets, previewHashOf(pre), handEdits ? { choices: { handEdits } } : {});
    return { pre: pre.sets[0]!, res, said: applyVerdict(res).lines };
  };
  return { api, set, members, member, values, update, misses: out.misses };
};
const side = (v: Kid): string => `${String(v.maxWidth ?? 'none')} ${String(v.textAlignHorizontal)}`;
const sides = (vs: Kid[]): string => [...new Set(vs.map((v) => `${v.name} ${side(v)}`))].join(', ');
const WANT = 'value 176 RIGHT, valueComplete 176 RIGHT, ringValue 156 LEFT, ringValueComplete 156 LEFT';
const sorted = (s: string): string => s.split(', ').sort().join(', ');
const ACTIVE = /shape=linear, type=determinate, status=active/, COMPLETE = /shape=linear, type=determinate, status=complete/, OPEN = /shape=linear, type=indeterminate/;
/** The header's two texts, measured: `label x+width | value x+width`. */
const measured = (m: Kid): string => [within(m, 'label'), within(m, 'value') ?? within(m, 'valueComplete')].filter((t): t is Kid => !!t && t.visible !== false).map((t) => `${t.name} ${t.x}+${t.width}`).join(' | ');

console.log("Progress's value wraps at half the row (#6432)");

/* ── a new file, by the plugin and by the pasted script ─────────────────────────────────────────────────── */
for (const paste of [false, true]) {
  const w = await world(NOW, { paste }), by = paste ? 'paste' : 'new', own = w.misses.filter((m) => /[vV]alue/.test(m));
  ok(w.values().length === 9 && sorted(sides(w.values())) === sorted(WANT) && !own.length, `#6432 ${by}/drawn: all 9 values stop at half their row, "100%" included; a bar's end at the end edge and a ring's start beside the ring (${sides(w.values())}; ${own[0] ?? 'no miss'})`);
  const label = w.members().map((m) => within(m, 'label')).filter((l): l is Kid => !!l);
  ok(label.length === 4 && label.every((l) => l.textAlignHorizontal === 'LEFT' && l.maxWidth === undefined || l.maxWidth === null), `${by}/label: the 4 labels still start at the start edge, with no width to stop at (${[...new Set(label.map(side))].join()})`);
}

/* ── how it lays out ────────────────────────────────────────────────────────────────────────────────────── */
{
  const w = await world(NOW), bar = w.member(ACTIVE), value = within(bar, 'value')!, label = within(bar, 'label')!;
  ok(measured(bar) === 'label 0+334 | value 342+18', `short/one line: "50%" is as wide as its words at the end of the row, and the label has the rest (${measured(bar)})`);
  ok(measured(w.member(COMPLETE)) === 'label 0+328 | valueComplete 336+24', `short/complete: "100%" the same (${measured(w.member(COMPLETE))})`);
  const small = w.member(/shape=circular, type=determinate, status=active, size=small/), was = within(small, 'ringValue')!;
  ok(was.x === 32 && was.width === 18, `short/ring: "50%" sits 8px after the 24px ring, as wide as its words (${was.x}+${was.width})`);
  value.characters = LONG; label.characters = LABEL;
  ok(measured(bar) === 'label 0+176 | value 184+176', `#6432 long/half: a long value and a long label each take 176 of 360, and the value ends at 360 (${measured(bar)})`);
  value.visible = false;
  ok(measured(bar) === 'label 0+360', `no value: with the value off the label takes the whole row (${measured(bar)})`);
  value.visible = true; label.characters = '';
  ok(measured(bar) === 'label 0+176 | value 184+176', `no label words: the value stays at the end and still stops at half (${measured(bar)})`);
  ok(measured(w.member(OPEN)) === 'label 0+360', `indeterminate: no value, so the label has the row (${measured(w.member(OPEN))})`);
  label.characters = LABEL;
  for (const [width, want] of [[280, 'label 0+96 | value 104+176'], [200, 'label 0+16 | value 24+176']] as const) {
    (bar as unknown as { resize(w: number, h: number): void }).resize(width, bar.height);
    ok(measured(bar) === want, `narrower/${width}: the value still ends at the edge, and the label has what is left (${measured(bar)})`);
  }
  const ring = w.member(/shape=circular, type=determinate, status=active, size=medium/), beside = within(ring, 'ringValue')!;
  beside.characters = LONG;
  ok(beside.x === 48 && beside.width === 156 && beside.textAlignHorizontal === 'LEFT', `#6432 long/ring: a long ring value stops at 156, half of 320 less the gap, and its lines start beside the 40px ring (${beside.x}+${beside.width}, ${String(beside.textAlignHorizontal)})`);
}

/* ── right to left ──────────────────────────────────────────────────────────────────────────────────────── */
{
  const w = await world(RTL), bar = w.member(ACTIVE), value = within(bar, 'value')!;
  ok(sorted(sides(w.values())) === sorted('value 176 LEFT, valueComplete 176 LEFT, ringValue 156 RIGHT, ringValueComplete 156 RIGHT'), `#6432 rtl/side: right to left, a bar's values end at the left, and a ring's start at the right, beside the ring (${sides(w.values())})`);
  const row = within(w.member(/shape=circular, type=determinate, status=active, size=medium/), 'ringRow')!;
  ok(row.children!.map((c) => c.name).join() === 'ringValue,ring', `#6432 rtl/ring: the value is to the left of its ring (${row.children!.map((c) => c.name).join()})`);
  value.characters = LONG; within(bar, 'label')!.characters = LABEL;
  const got = [within(bar, 'value')!, within(bar, 'label')!].map((t) => `${t.name} ${t.x}+${t.width}`).join(' | ');
  ok(got === 'value 0+176 | label 184+176' && value.characters === LONG, `#6432 rtl/half: the value is at the left and the label has the right half, with the same words (${got})`);
}

/* ── a file built before it ─────────────────────────────────────────────────────────────────────────────── */
{
  const w = await world(BEFORE, { layout: false }), ids = (): string => JSON.stringify([w.set().id, w.set().key, ...w.members().flatMap((m) => [m.id, m.key, ...VALUES.map((v) => within(m, v)?.id)])]), was = ids();
  const props = (): Record<string, { type: string; defaultValue: unknown }> => w.set().componentPropertyDefinitions as Record<string, { type: string; defaultValue: unknown }>;
  const key = (n: string): string => Object.keys(props()).find((k) => k.split('#')[0] === n)!;
  ok(w.values().every((v) => side(v) === 'none LEFT'), `older/premise: up to revision 109 a value is on one line, at the left (${sides(w.values())})`);
  // Words on a placed bar, and words typed as the set's own.
  const comp = (w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as { name: string; createInstance(): Kid }[]).find((c) => ACTIVE.test(c.name))!;
  const placed = comp.createInstance();
  (placed.setProperties as (p: object) => void)({ [key('↳ value text')]: LONG, [key('label text')]: LABEL });
  const words = (): string => Object.entries(placed.componentProperties as Record<string, { value: unknown }>).filter(([k]) => /text#/.test(k)).map(([, p]) => p.value).join(' / ');
  const typed = words();
  ok(typed.includes(LONG) && typed.includes(LABEL), `placed/premise: the placed bar holds the typed words (${typed})`);
  const r = await w.update(NOW);
  ok(applyVerdict(r.res).ok && r.pre.counts.handEdited === 0 && sorted(sides(w.values())) === sorted(WANT) && ids() === was, `#6432 older/updated in place: every value takes both, and the set, its variants and its layers keep their ids (${sides(w.values())}; ${r.said.join(' | ').slice(0, 200)})`);
  ok(words() === typed, `#6432 placed/words: what was typed on a placed bar is still there (${words()})`);
  const again = await w.update(NOW);
  ok(again.pre.counts.update === 0 && again.pre.handEdits.length === 0, `older/second run: nothing is left to change (${JSON.stringify(again.pre.counts)})`);
}

/* ── changes made by hand on the set's own value ────────────────────────────────────────────────────────── */
for (const [what, hand, reads] of [
  ['centered', (v: Kid) => { v.textAlignHorizontal = 'CENTER'; }, (v: Kid) => v.textAlignHorizontal === 'CENTER'],
  ['given a max width of 120', (v: Kid) => { v.maxWidth = 120; }, (v: Kid) => v.maxWidth === 120],
] as const) {
  const w = await world(BEFORE, { layout: false }), m = w.member(ACTIVE), v = within(m, 'value')!;
  hand(v);
  const r = await w.update(NOW);
  ok(reads(v) && r.pre.handEdits.some((h) => h.member === m.name && /value$/.test(h.path)), `#6432 hand/kept: a value ${what} in the set stays so, and the check names it (${side(v)}; ${JSON.stringify(r.pre.handEdits.map((h) => h.path))})`);
  const rest = w.values().filter((x) => x !== v);
  ok(rest.length === 8 && rest.every((x) => typeof x.maxWidth === 'number' && x.textAlignHorizontal === (/^ring/.test(String(x.name)) ? 'LEFT' : 'RIGHT')), `hand/rest, ${what}: the other 8 values are updated (${sides(rest)})`);
  await w.update(NOW, 'overwrite');
  ok(side(v) === '176 RIGHT', `hand/overwrite, ${what}: Overwrite takes it to Prism3's (${side(v)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
