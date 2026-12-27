/**
 * CHOICE TILE GROUP'S DESCRIPTION, 4px UNDER THE QUESTION (#6509, owner decision B on 2026-12-26), in the files that already
 * hold the group. Against the shim.
 *
 *   npx tsx apps/plugin/test-choice-group-description.ts
 *
 * THE FILES. `plain` is the group as it was first built (#5905), with no description. `eight` is the group as #6659 built it,
 * with the description 8px under the question. Each is today's definition with what came later taken out and its own spacing
 * TYPED here. `rtl` is `eight` as a brand's right-to-left list builds it (#6658). Each is updated through `previewUpdate` and `applyUpdate`, as `main.ts` runs them.
 *
 * WHAT IS MEASURED. Where each layer sits, in px, by a walk over the shim's own nodes: a bound space at its px, a written one
 * as it is. The question is 20px high, a tile 48, the message and the description 18, so a space shows as a difference.
 * EXPECTED is typed: 4 above the description, 16 below it, 8 with it off. ACTUAL is the nodes.
 *
 * A PLACED COPY IS MODELLED HERE, because the shim's copies hold no edit inside them: its variant's layers, with the values a
 * person set on the copy over them, by layer id. That is what Figma stores. Whether Figma lays the overlap out so is the live
 * check on the PR.
 *
 * Mutations, each failing by name:
 *   · the group's own gap halved and the tiles' slot padded to make it up (the other way to build this) → `unmoved`,
 *     `copies by hand`;
 *   · the overlap dropped from the definition → `on`, `overwrite`;
 *   · the executor zeroing the overlap again → `verdict`, `on`, `overwrite`.
 */
import { componentDefs, figmaAnatomySet, rtlSets, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import type { ComponentDef } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost, type UpdateChoices } from './src/update-apply';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

const ID = 'choice-tile-group';
const def = componentDefs.find((d) => d.id === ID)!;
const plansOf = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
const { descriptionCell: cell, description: text, descriptionLift: _lift, ...rest } = def.anatomy!.parts as Record<string, any>;
const { booleans: _b, texts: _t, ...figma } = def.figmaProperties!;
const { padding: _p, ...slot } = rest.items;
const without = Object.fromEntries(Object.entries(def.tokens).filter(([k]) => !/description|indicator/.test(k)));
const plain = ({
  ...def, paintKeys: undefined, tokens: { ...without, gap: 'space.100' }, figmaProperties: figma,
  anatomy: { ...def.anatomy!, parts: { ...rest, items: slot, container: { ...rest.container, children: ['label', 'items', 'message'] } } },
}) as unknown as ComponentDef;
const { overlap: _o, ...cellWas } = cell;
const eight = ({
  ...def, tokens: { ...Object.fromEntries(Object.entries(def.tokens).filter(([k]) => !/^description-/.test(k))), gap: 'space.100', 'description-end': 'space.100' },
  anatomy: { ...def.anatomy!, parts: { ...rest, items: slot, description: text, descriptionCell: { ...cellWas, padding: { block: 'pad-y', blockEnd: 'description-end', inlineLabel: 'pad-x' }, children: ['description'] }, container: { ...rest.container, children: ['label', 'descriptionCell', 'items', 'message'] } } },
}) as unknown as ComponentDef;
/** The same group in a brand's right-to-left list (#6658), first built with the description 8px down. */
const rtl = (d: ComponentDef): AnatomyPlan[] => rtlSets([ID], componentDefs.map((x) => (x.id === ID ? d : x)), { swapTarget: SWAP_TARGET }).find((x) => x.name === `rtl/${ID}`)!.plans as AnatomyPlan[];
const FILES: [string, AnatomyPlan[], AnatomyPlan[]][] = [['plain', plansOf(plain), plansOf(def)], ['eight', plansOf(eight), plansOf(def)], ['rtl', rtl(eight), rtl(def)]];

const PX: Record<string, number> = { 'space/0': 0, 'space/025': 2, 'space/050': 4, 'space/075': 6, 'space/100': 8, 'space/150': 12, 'space/200': 16, 'space/300': 24 };
type PN = AnatomyPlan['root'];
const nested = (n: PN): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value), ...n.children.flatMap(nested)];
const world = async (from: AnatomyPlan[], to: AnatomyPlan[]) => {
  const all = [...from, ...to], page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), ...Object.keys(PX)])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => nested(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const built = await applyComponentPlan(from, api);
  if (built.misses.length) throw new Error(`premise: ${built.misses[0]}`);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const vars: { id: string; name: string }[] = await api.variables.getLocalVariablesAsync();
  const nameOf = new Map(vars.map((v) => [v.id, v.name.replace(/^.*\/(?=space\/)/, '')]));
  const targets = [{ def: to[0].component, plans: to }];
  return {
    frame: (): Node => { const f = api.createFrame(); f.name = 'mine'; f.resize(100, 48); return f; },
    varId: (name: string): string => vars.find((v) => nameOf.get(v.id) === name)!.id,
    pxOf: (id: string): number => PX[nameOf.get(id)!] ?? NaN,
    set: () => page.children.find((n) => n.type === 'COMPONENT_SET') as Node,
    members: () => page.children.find((n) => n.type === 'COMPONENT_SET')!.children as Node[],
    check: async () => (await previewUpdate(host, targets)).sets[0],
    /** `closeAt`: Figma refuses every new layer from that one on, as when it closes there. */
    update: async (opts: Record<string, unknown> = {}, choices?: UpdateChoices, closeAt = Infinity) => {
      const pre = await previewUpdate(host, targets);
      let made = 0;
      const live = closeAt === Infinity ? api : Object.create(api, { createFrame: { value: () => { if (++made >= closeAt) throw new Error('closed'); return api.createFrame(); } } });
      return { set: pre.sets[0], res: await applyUpdate(host, live, targets, previewHashOf(pre), { ...opts, ...(choices ? { choices } : {}) } as never) };
    },
  };
};
type World = Awaited<ReturnType<typeof world>>;

const kid = (n: Node, name: string): Node => (n.children as Node[]).find((c) => c.name === name)!;
const has = (n: Node, name: string): boolean => (n.children as Node[]).some((c) => c.name === name);
/** What a person set on a placed copy: by layer id, the field and its px, or a layer hidden. */
type ByHand = Record<string, Record<string, number | boolean>>;
type Spots = Record<string, number>;
const HIGH: Record<string, number> = { label: 20, description: 18, message: 18 };
/** The top of each layer shown, in px, and the group's height. */
const spots = (w: World, m: Node, on = false, hand: ByHand = {}): Spots => {
  const out: Spots = {};
  const num = (n: Node, f: string): number => {
    const own = hand[String(n.id)]?.[f], bound = (n.boundVariables as Record<string, { id: string }> | undefined)?.[f];
    return typeof own === 'number' ? own : bound ? w.pxOf(bound.id) : typeof n[f] === 'number' ? (n[f] as number) : 0;
  };
  const shown = (n: Node): boolean => (hand[String(n.id)]?.visible as boolean | undefined) ?? (n.name === 'descriptionCell' ? on : n.visible !== false);
  const put = (n: Node, y: number, path: string): number => {
    const name = String(n.name);
    out[path] = y;
    if (name in HIGH) return HIGH[name];
    if (/[tT]ile\d/.test(name)) return 48;
    const kids = ((n.children as Node[] | undefined) ?? []).filter(shown);
    if (!n.layoutMode || n.layoutMode === 'NONE') return num(n, 'height');
    let at = y + num(n, 'paddingTop'), tallest = 0;
    kids.forEach((c, i) => {
      const h = put(c, at, `${path === '.' ? '' : `${path}/`}${c.name}#${i}`.replace(/^(label|items|message|descriptionCell)#\d+/, '$1'));
      if (n.layoutMode === 'HORIZONTAL') tallest = Math.max(tallest, h);
      else at += h + (i < kids.length - 1 ? num(n, 'itemSpacing') : 0);
    });
    // Tiles a person added to a copy's slot, or took out of it (`tiles`).
    at += num(n, 'tiles') * (48 + num(n, 'itemSpacing'));
    return at + tallest + num(n, 'paddingBottom') - y;
  };
  out.height = put(m, 0, '.');
  return out;
};
const same = (a: Spots, b: Spots): string => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]).map((k) => `${k} ${a[k]} → ${b[k]}`).join(', ');
const idsOf = (n: Node): string[] => [String(n.id), ...(n.type === 'INSTANCE' ? [] : ((n.children as Node[] | undefined) ?? []).flatMap(idsOf))];
/** Every layout, size and paint field of every layer but the description's own, by id. */
const LOOK = ['type', 'visible', 'layoutMode', 'layoutAlign', 'layoutGrow', 'primaryAxisAlignItems', 'counterAxisAlignItems', 'primaryAxisSizingMode', 'counterAxisSizingMode', 'minWidth', 'itemSpacing', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'boundVariables', 'fills', 'strokes', 'clipsContent'];
const looks = (m: Node, out = new Map<string, string>()): Map<string, string> => {
  if (/^description/.test(String(m.name))) return out;
  out.set(String(m.id), JSON.stringify(LOOK.map((k) => (k === 'visible' ? m[k] !== false : m[k]))));
  if (m.type !== 'INSTANCE') for (const c of (m.children as Node[] | undefined) ?? []) looks(c, out);
  return out;
};

const bind = (n: Node, f: string, id: string): void => (n.setBoundVariable as (f: string, v: { id: string }) => void)(f, { id });
/** One change a person makes, to a variant, and to a copy of it. */
type Edit = { name: string; variant: (m: Node, w: World) => void; copy?: (m: Node) => ByHand };
const gapAt = (layer: string | null, f: string, name: string): Pick<Edit, 'variant' | 'copy'> => ({
  variant: (m, w) => bind(layer ? kid(m, layer) : m, f, w.varId(name)),
  copy: (m) => ({ [String((layer ? kid(m, layer) : m).id)]: { [f]: PX[name] } }),
});
const EDITS: Edit[] = [
  { name: 'the group’s gap at 24', ...gapAt(null, 'itemSpacing', 'space/300') },
  { name: 'the group’s gap at 4', ...gapAt(null, 'itemSpacing', 'space/050') },
  { name: 'the group’s padding at 16', ...gapAt(null, 'paddingTop', 'space/200') },
  { name: 'a gap typed as a number', variant: (m) => { (m.setBoundVariable as (f: string, v: null) => void)('itemSpacing', null); m.itemSpacing = 13; }, copy: (m) => ({ [String(m.id)]: { itemSpacing: 13 } }) },
  { name: 'the tiles’ padding at 12', ...gapAt('items', 'paddingTop', 'space/150') },
  { name: 'the tiles’ gap at 24', ...gapAt('items', 'itemSpacing', 'space/300') },
  { name: 'the question hidden', variant: (m) => { kid(m, 'label').visible = false; }, copy: (m) => ({ [String(kid(m, 'label').id)]: { visible: false } }) },
  { name: 'two tiles added', variant: (m, w) => { const row = kid(kid(m, 'items'), 'line'); (row.appendChild as (c: Node) => void)(w.frame()); (row.appendChild as (c: Node) => void)(w.frame()); }, copy: (m) => ({ [String(kid(m, 'items').id)]: { tiles: 2 } }) },
  { name: 'the tiles above the question', variant: (m) => { (m.insertChild as (i: number, c: Node) => void)(0, kid(m, 'items')); } },
  { name: 'a line taken out', variant: (m) => { ((kid(m, 'items').children as Node[])[0].remove as () => void)(); } },
];
for (const [FILE, from, NOW] of FILES) {
  /* ── nothing changed by hand ─────────────────────────────────────────────────────────────────────────── */
  const w = await world(from, NOW);
  const before = new Map(w.members().map((m) => [String(m.name), { ids: idsOf(m), at: spots(w, m), looks: looks(m), hand: EDITS.filter((e) => e.copy).map((e) => { const h = e.copy!(m); return { e, h, at: spots(w, m, false, h) }; }) }]));
  ok(w.members().length === 48 && new Set([...before.values()].map((b) => b.at.items - 20)).size === 1 && [...before.values()].every((b) => b.at.items === 28),
    `#6509 ${FILE}/premise: the file holds 48 variants, one to four columns, with the tiles 8px under the question`);
  const run = await w.update();
  ok(run.set.counts.update === 48 && run.set.handEdits.length === 0 && applyVerdict(run.res).ok, `#6509 ${FILE}/verdict: ${applyVerdict(run.res).headline}`);
  const lost = w.members().flatMap((m) => { const now = new Set(idsOf(m)); return before.get(String(m.name))!.ids.filter((id) => !now.has(id)); });
  ok(lost.length === 0, `#6509 ${FILE}/kept: every layer keeps its id (${lost.length} lost)`);
  const moved = w.members().flatMap((m) => { const b = before.get(String(m.name))!, d = same(b.at, spots(w, m)), now = looks(m); const l = [...b.looks].filter(([id, x]) => now.get(id) !== x).length; return d || l ? [`${m.name}: ${d || `${l} layers changed ${[...b.looks].filter(([id, x]) => now.get(id) !== x).map(([id, x]) => `${x} → ${now.get(id)}`)[0]}`}`] : []; });
  ok(moved.length === 0, `#6509 ${FILE}/unmoved: with the description off, nothing in the 48 variants changes its place or a layout, size or paint field (${moved[0] ?? 'none'})`);
  const byHand = w.members().flatMap((m) => before.get(String(m.name))!.hand.flatMap(({ e, h, at }) => { const d = same(at, spots(w, m, false, h)); return d ? [`${e.name}: ${d}`] : []; }));
  ok([...before.values()][0].hand.length === 8 && byHand.length === 0, `#6509 ${FILE}/copies by hand: a placed copy of each variant, changed 8 ways (tiles added among them), looks as it did (${byHand.length} moved: ${byHand[0] ?? 'none'})`);
  const off = w.members().flatMap((m) => { const s = spots(w, m, true); const text = s['descriptionCell/description#1'] ?? s['descriptionCell/description#0']; const got = [text - 20, s.items - (text + 18)]; return got.join() === '4,16' ? [] : [`${m.name}: ${got.join(' above, ')} below`]; });
  ok(off.length === 0, `#6509 ${FILE}/on: turned on, the description sits 4px under the question and 16px above the tiles in all 48 (${off[0] ?? 'all'})`);
  const again = await w.check();
  ok(again.counts.current === 48 && again.counts.update === 0 && again.handEdits.length === 0, `#6509 ${FILE}/current: a second run finds all 48 up to date (${JSON.stringify(again.counts)})`);

  /* ── a variant changed by hand, kept and overwritten ─────────────────────────────────────────────────── */
  for (const handEdits of ['keep', 'overwrite'] as const) {
    const x = await world(from, NOW);
    // Every edit on a variant of its own, three across at error, so the message is measured too, then the others.
    const at = [...x.members()].sort((a, b) => Number(/status=error/.test(String(b.name))) - Number(/status=error/.test(String(a.name)))).filter((m) => has(kid(m, 'items'), 'line')).slice(0, EDITS.length);
    EDITS.forEach((e, i) => e.variant(at[i], x));
    const names = at.map((m) => String(m.name)), was = at.map((m) => ({ at: spots(x, m), looks: looks(m) }));
    const r = await x.update({}, { handEdits });
    const now = names.map((n) => x.members().find((m) => m.name === n)!);
    if (handEdits === 'keep') {
      const off2 = now.flatMap((m, i) => { const d = same(was[i].at, spots(x, m)), l = looks(m); return d || [...was[i].looks].some(([id, v]) => l.get(id) !== v) ? [`${EDITS[i].name}: ${d || 'a field'}`] : []; });
      ok(off2.length === 0, `#6509 ${FILE}/keep/look: each of ${EDITS.length} variants changed by hand is as the person left it (${off2.join('; ') || 'none moved'})`);
      const named = new Set([...r.res.outcomes[0].skipped.map((s) => s.member), ...r.set.handEdits.map((h) => h.member)]), said = names.filter((n) => !named.has(n));
      ok(said.length === 0, `#6509 ${FILE}/keep/named: the result names every one (${said.length} not named)`);
      const others = x.members().filter((m) => !names.includes(String(m.name)));
      ok(others.length === 48 - EDITS.length && others.every((m) => has(kid(m, 'descriptionCell') ?? m, 'descriptionLift')), `#6509 ${FILE}/keep/others: the other ${others.length} take the update`);
    } else {
      // A layer moved or taken out by hand is left whole under every choice (`HandEditChoice`); a value is written over.
      const values = now.slice(0, 7).flatMap((m, i) => { const d = spots(x, m, true); return d['descriptionCell/description#1'] === 24 && d.items === 58 ? [] : [`${EDITS[i].name}: ${JSON.stringify(d)}`]; });
      ok(values.length === 0, `#6509 ${FILE}/overwrite: chosen, the 7 variants with a value changed by hand draw as the rest do (${values[0] ?? 'all'})`);
      const out = now[9], s = r.res.outcomes[0].skipped.map((k) => k.member);
      ok(!has(kid(out, 'items'), 'line') && s.includes(names[9]) && s.includes(names[7]), `#6509 ${FILE}/overwrite/layers: a line taken out stays out and tiles added stay in, and the result names both variants`);
    }
  }

  /* ── stopped at each pause, then run again ───────────────────────────────────────────────────────────── */
  const few = (l: AnatomyPlan[]): AnatomyPlan[] => l.filter((p) => { const c = p.coord as Record<string, string>; return c.selectionMode === 'single' && (p.size ?? c.size) === 'medium' && (c.columns === '1' || c.columns === '3'); });
  // Prism3 pauses once 50ms of work has run (`pace.ts`), so a clock that jumps makes it take every pause it has.
  const clock = Date.now;
  let tick = clock();
  Date.now = () => (tick += 60);
  const bad: string[] = [], part = new Set<number>();
  let stops = 0;
  for (let stop = 1; stop <= 80; stop++) {
    const y = await world(few(from), few(NOW));
    const was = y.members().map((m) => spots(y, m));
    const steady = (): boolean => y.members().every((m, i) => !same(was[i], spots(y, m)));
    let n = 0;
    const pause = async (): Promise<void> => { if (++n >= stop) throw new Error('stopped'); };
    // A pause before the first write ends the run there, as the panel's Stop does.
    await y.update({ yieldTo: pause, breathe: pause }).catch((e: Error) => { if (e.message !== 'stopped') throw e; });
    if (n < stop) break;
    stops++;
    part.add(y.members().filter((m) => has(m, 'descriptionCell') && has(kid(m, 'descriptionCell'), 'descriptionLift')).length);
    const mid = steady();
    await y.update();
    const done = await y.check();
    if (!mid || !steady() || done.counts.current !== 4) bad.push(`stop ${stop}: ${mid}, ${steady()}, ${JSON.stringify(done.counts)}`);
  }
  Date.now = clock;
  // And closed part-way through the set, at each new layer.
  const partial: number[] = [], bad4: string[] = [];
  for (let stop = 1; stop <= (FILE === 'plain' ? 8 : 4); stop++) {
    const y = await world(few(from), few(NOW));
    const was = y.members().map((m) => spots(y, m));
    const steady = (): boolean => y.members().every((m, i) => !same(was[i], spots(y, m)));
    await y.update({}, undefined, stop).catch(() => {});
    partial.push(y.members().filter((m) => has(m, 'descriptionCell') && has(kid(m, 'descriptionCell'), 'descriptionLift')).length);
    const mid = steady();
    const fin = await y.update();
    const done = await y.check();
    if (!mid || !steady() || done.counts.current !== 4) bad4.push(`${stop}: ${mid}, ${steady()}, ${JSON.stringify(done.counts)} ${applyVerdict(fin.res).lines.join(' ')}`);
  }
  ok(new Set(partial).size >= 3 && bad4.length === 0, `#6509 ${FILE}/closed: closed with ${partial.join(', ')} of 4 variants written, nothing moved, and the next run finishes (${bad4[0] ?? 'every one'})`);
  ok(stops >= 4 && part.size >= 2 && bad.length === 0, `#6509 ${FILE}/stopped: stopped at each of its ${stops} pauses (${[...part].join(', ')} of 4 variants written by then), nothing moved, and the next run finishes (${bad[0] ?? 'every one'})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
