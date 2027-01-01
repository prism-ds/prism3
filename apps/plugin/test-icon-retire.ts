/**
 * #4100 (owner decisions #3076 Q4 A, #5052 Q6 A) — THE OPT-IN ICON DELETE, THROUGH THE REAL `main.ts`: Update file's read,
 * its check, and `update-sets` with and without the icons ticked, each posted as the panel posts it.
 *
 *   npx tsx apps/plugin/test-icon-retire.ts
 *
 * THE WORLD. A brand whose icon map replaces `plus`, `minus`, `check`, `close` and four more. The file holds the
 * accordion indicator, built before the map, so its members draw `icon/plus` and `icon/minus`; the brand's own `icon/add`
 * and `icon/subtract`; and one Prism3 icon for each refusal. `icon/plus-filled` is one of the six #5123 retired. The host
 * is the shared component shim over real pages, as `test-update-kept-main.ts` builds it, plus `getInstancesAsync`, which
 * searches the pages for instances of the component each time it is asked, as Figma's does.
 *
 * INDEPENDENCE (docs/34): the expected names and reasons are typed here. What was removed is read off the pages, never off
 * the plugin's answer alone.
 *
 * Mutations this fails by name:
 *   · `retireIcons` not asking `keepReason` → `apply/edited stays`, `apply/published stays`, `apply/no record stays`;
 *   · `retireIcons` removing with an instance left (`uses.length` dropped) → `apply/gained an instance`;
 *   · the count taken before `keepReason`, so something is awaited after it → `apply/gained while reading`;
 *   · a failed count read as none (`?? []`) → `apply/count failed`, `check/count failed`;
 *   · `stamped` dropped from `isRetired` → `check/unstamped never listed`, `apply/unstamped never removed`;
 *   · `placedByHand` always false → `check/in use kept`;
 *   · `retiring` dropped from the apply's early return → `icons alone`, `apply/gained an instance`;
 *   · the delete run before the sets are written → `apply/after the re-point`, `apply/stopped`;
 *   · the publish answer ignored → `check/published kept`, `apply/published stays`; the description ignored → `check/edited kept`;
 *   · `main.ts` retiring what the check offered without the tick → `untouched unless ticked`;
 *   · the retired six read from a ledger that gained a seventh → `names/the six`;
 *   · only hand-placed instances counted at the delete (`uses.filter(placedByHand)`) → `apply/nested instance`, `apply/instance in ours`;
 *   · the artwork test dropped from `keepReason` → `record/no artwork`; the reactions half → `record/no links`;
 *   · the unrecorded description ignored → `record/no description`; `writtenByPrism3` answering nothing → `record/our words`;
 *   · `namedBy` not asked → `property/default`, `property/preferred`; `holdersIn` kept from before the count → `property/late`;
 *   · `ownSwap` always true → `property/preferred`, `property/added to ours`, `property/copy of ours`, `property/updates off`;
 *     always false → `lists/no use`; an unreadable set skipped → `property/unread`;
 *   · a Prism3 swap's default ignored at the delete → `property/ours starts on it`;
 *   · `unlist` not run → `lists/key dropped`; its refusal swallowed → `lists/refused`;
 *   · the per-icon guard dropped from `retireIcons` → `partial/deleted meanwhile`; `out` not the caller's → `partial/run fails`;
 *   · the component-set test dropped from `isRetired` → `guard/in a set`; its rename map → `guard/old name`;
 *   · `UPDATING_KEY` ignored → `guard/part-way`;
 *   · `unproven` not read, or not written for a new artwork hash → `record/after an update`; not carried → `record/after two updates`; not
 *     written for a moved whole hash → `record/opacity after an update`; the whole-hash test dropped → `record/opacity`.
 *   · `markUnproven` dropped from `captureSet` → `launder/capture`, `launder/capture untouched`; `holdUnproven` not called →
 *     `launder/no record`, `launder/link`, `launder/accepted`; its `rewrites` ignored → `launder/kept edit` (always true) or
 *     `launder/accepted` (always false);
 *   · `unrecorded` answering null → every `unrecorded/` arm but the untouched ones; `asDrawn` true → `unrecorded/glyph nudged`,
 *     `glyph resized`, `icon resized`; the transform not read → `glyph flipped`; a box in `RETIRED_INK` wrong → `untouched …`;
 *     not asked again after the count → `unrecorded/while counting`;
 *   · `opts.stop` not passed → `stop/last set`, `stop/as counted`; not read after the count → `stop/as counted`;
 *   · the `faceOf` comparison dropped → `apply/edited while counting`; `res.halted` dropped from the skip → `apply/stop pressed`.
 */
import { iconOptions, OPTIONS_KEY, optionsMade, optionsWas } from './src/swap-options';
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, componentDescription, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { NS, persistInput } from './src/persist-figma';
import { BASELINE_KEY, UPDATING_KEY } from './src/member-baseline';
import { UPDATES_OFF_KEY } from './src/updates-off';
import { DEPRECATED_PREFIX } from './src/update-plan';
import { RETIRED_ICONS, retireNames } from './src/icon-retire';
import { parseCommand } from './src/agent-protocol';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
const j = JSON.stringify;

/* ── the names ─────────────────────────────────────────────────────────────────────────────────────────────── */
const SIX = ['eye-filled', 'eye-off-filled', 'minus-filled', 'plus-circle', 'plus-circle-filled', 'plus-filled'];
ok(j([...RETIRED_ICONS].sort()) === j(SIX), `names/the six: the retired icons are exactly the six the owner named (${[...RETIRED_ICONS].sort().join(', ')})`);
ok(j([...retireNames(undefined)].sort()) === j(SIX), 'names/no map: a brand with no icon map retires those six and nothing else');

const ART = { path: 'M4 4H20V20H4Z' };
const MAP: Record<string, string> = { plus: 'add', minus: 'subtract', check: 'checkmark', close: 'cross', search: 'find', menu: 'burger', edit: 'pencil', delete: 'bin', placeholder: 'blank' };
const brand = { ...(Object.values(exampleBrands)[0] as unknown as BrandInput), icons: { map: MAP, glyphs: Object.fromEntries(Object.values(MAP).map((g, i) => [g, { path: `M4 4H${10 + i}V20H4Z` }])) } } as BrandInput;
const names = retireNames(brand.icons);
ok(Object.keys(MAP).every((k) => names.has(k)) && !names.has('add') && !names.has('chevron-down'), `names/map: every mapped icon is one to retire, and no icon the brand still builds is (${names.size})`);
ok(!retireNames({ glyphs: { 'plus-filled': ART } }).has('plus'), 'names/redrawn: an icon the brand redraws under its Prism3 name is still built, so never retired');

/* ── the file ──────────────────────────────────────────────────────────────────────────────────────────────── */
type Criteria = { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } };
const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
const IND = '_accordion-indicator';
const planOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const iconPlans = planOf('icon');
const indPlans = planOf(IND);

/* ── where Figma's importer puts a glyph (#5709) ── the box of the drawn path, read here from the SVG alone, curves sampled.
 * The six retired drawings are typed from the engine as it was before #5123, which is the last to hold them. */
const OLD_ART: Record<string, string> = {
  'minus-filled': 'M19 11H5V13H19V11Z',
  'plus-filled': 'M11 11V5H13V11H19V13H13V19H11V13H5V11H11Z',
  'plus-circle-filled': 'M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM11 11H7V13H11V17H13V13H17V11H13V7H11V11Z',
  'eye-filled': 'M1.18164 12C2.12215 6.87976 6.60812 3 12.0003 3C17.3924 3 21.8784 6.87976 22.8189 12C21.8784 17.1202 17.3924 21 12.0003 21C6.60812 21 2.12215 17.1202 1.18164 12Z',
  'eye-off-filled': 'M4.52047 5.93457L1.39366 2.80777L2.80788 1.39355L22.6069 21.1925L21.1927 22.6068L17.8827 19.2968C16.1814 20.3755 14.1638 21.0002 12.0003 21.0002C6.60812 21.0002 2.12215 17.1204 1.18164 12.0002C1.61832 9.62283 2.81932 7.5129 4.52047 5.93457ZM7.97446 3.76015C9.22127 3.26959 10.5793 3.00016 12.0003 3.00016C17.3924 3.00016 21.8784 6.87993 22.8189 12.0002C22.5067 13.6998 21.8038 15.2628 20.8068 16.5925L16.947 12.7327L7.97446 3.76015Z',
};
const OLD_NAME: Record<string, string> = { 'FPO-default-icon': 'placeholder' };
const pathOf = (svg: string): string => / d="([^"]*)"/.exec(svg)?.[1] ?? '';
const artOf = (v: string): string => OLD_ART[v] ?? pathOf(String((iconPlans.find((p) => p.coord.name === (OLD_NAME[v] ?? v))!.root as any).glyphSvg));
const boxOf = (d: string): [number, number, number, number] => {
  const xs: number[] = [], ys: number[] = [];
  let x = 0, y = 0;
  const to = (a: number, b: number): void => { x = a; y = b; xs.push(a); ys.push(b); };
  for (const [, cmd, rest] of d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)) {
    const n = (rest.match(/-?[0-9]*\.?[0-9]+/g) ?? []).map(Number);
    if (cmd === 'H') to(n[0], y); else if (cmd === 'V') to(x, n[0]);
    else if (cmd === 'C') {
      const [ax, ay] = [x, y], at = (t: number, a: number, b: number, c: number, e: number): number => (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * e;
      for (let k = 1; k <= 200; k++) to(at(k / 200, ax, n[0], n[2], n[4]), at(k / 200, ay, n[1], n[3], n[5]));
    } else if (cmd !== 'Z') to(n[0], n[1]);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
};
const flatOf = (n: any): any[] => [n, ...below(n)];
const glyphOf = (c: any): any => below(c).find((n) => n.type === 'VECTOR');
/** The icon as its name's own drawing sits: an arm that builds one icon and names it another moves its glyph too. */
const place = (vec: any, d: string): void => { const [x, y, width, height] = boxOf(d); for (const [k, v] of Object.entries({ x, y, width, height })) Object.defineProperty(vec, k, { configurable: true, enumerable: true, writable: true, value: v }); };
const named = (c: any, v: string): any => { c.name = `icon/${v}`; place(glyphOf(c), artOf(v)); return c; };

const TAB = 'tab-item';
const tabPlans = planOf(TAB);
const world = async () => {
  const pages: any[] = [];
  const detach = (c: any): void => { const kids = c.parent?.children as Node[] | undefined; const i = kids?.indexOf(c) ?? -1; if (i >= 0) kids!.splice(i, 1); };
  const mkPage = (name: string): any => {
    const p = {
      id: `PAGE:${pages.length + 1}`, name, type: 'PAGE', isPageDivider: false, parent: null as unknown, children: [] as Node[],
      appendChild(c: any) { detach(c); this.children.push(c); c.parent = this; },
      insertChild(at: number, c: any) { detach(c); c.parent = this; this.children.splice(at, 0, c); },
      findOne(pred: (n: unknown) => boolean) { return this.children.find(pred) ?? null; },
      findAllWithCriteria(c: Criteria) {
        return below(this).filter((n) => (!c.types || c.types.includes(String(n.type)))
          && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as any).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
      },
    };
    pages.push(p);
    return p;
  };
  const page = mkPage('Components');
  const all = [...iconPlans, ...indPlans, ...tabPlans];
  const opts: Record<string, any> = {
    liveVars: new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0']),
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    page, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, scaleConstrained: true, svgBox: boxOf,
  };
  const shim = makeShim(opts) as Record<string, any>;
  // The shim fixes its root's methods, so the world's root stands over it with a search of its own (`search.now`).
  const search = { now: shim.root.findAllWithCriteria.bind(shim.root) as (q: Criteria) => Node[] };
  const root = Object.create(shim.root, { findAllWithCriteria: { value: (q: Criteria) => search.now(q) } }) as Record<string, any>;
  shim.root = root;
  const data = new Map<string, string>();
  Object.defineProperty(root, 'children', { get: () => pages });
  Object.assign(root, {
    name: 'scratch', type: 'DOCUMENT',
    insertChild: (i: number, c: any) => { pages.splice(pages.indexOf(c), 1); pages.splice(i, 0, c); }, appendChild: (c: any) => { pages.push(c); },
    getSharedPluginData: (ns: string, k: string) => data.get(`${ns}:${k}`) ?? '', setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}:${k}`, v); },
    getPluginData: (k: string) => data.get(k) ?? '', setPluginData: (k: string, v: string) => { data.set(k, v); },
  });
  const posted: any[] = [];
  const empty = async () => [];
  Object.assign(shim, {
    showUI: () => undefined, ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null, resize: () => undefined },
    clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined }, on: () => undefined,
    createPage: () => { const p = mkPage(''); p.parent = root; return p; }, setCurrentPageAsync: async () => undefined,
    listAvailableFontsAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty,
  });
  const cards = mkPage('Cards');
  for (const p of pages) p.parent = root;
  persistInput(root as never, brand);

  // Prism3's own icons, stamped and recorded by the executor; then the brand's, with no stamp.
  const want = [...Object.keys(MAP), 'chevron-down', 'chevron-up', 'arrow-up', 'arrow-left', 'arrow-down'];
  const made = await applyComponentPlan(iconPlans.filter((p) => want.includes(String(p.coord.name))), shim as never, { emitAsComponents: true });
  if (made.misses.length) throw new Error(`premise: icons: ${made.misses[0]}`);
  const icon = (name: string): any => pages.flatMap((p) => below(p)).find((n) => n.type === 'COMPONENT' && n.name === `icon/${name}`);
  const own = (name: string): any => { const c = shim.createComponentFromNode(shim.createFrame()); c.name = name; page.appendChild(c); return c; };
  for (const g of Object.values(MAP)) own(`icon/${g}`);
  own('icon/plus-circle');
  const ind = await applyComponentPlan(indPlans, shim as never);
  if (ind.misses.length) throw new Error(`premise: indicator: ${ind.misses[0]}`);
  // `getInstancesAsync`, searched afresh each time it is asked.
  const mainId = (n: any): string => { try { return String(n.mainComponent?.id ?? ''); } catch { return ''; } };
  const uses = (c: any): Node[] => pages.flatMap((p) => below(p)).filter((n: any) => n.type === 'INSTANCE' && (mainId(n) ? mainId(n) === c.id : n.mainComponent?.name === c.name));
  for (const c of pages.flatMap((p) => below(p)).filter((n) => n.type === 'COMPONENT' && String(n.name).startsWith('icon/')) as any[]) c.getInstancesAsync = async () => uses(c);
  const card = (c: any, name = 'Card'): any => {
    const f = shim.createFrame(); f.name = name; cards.appendChild(f);
    const i = c.createInstance(); f.appendChild(i); if (!i.parent) i.parent = f;
    return i;
  };
  return { shim, opts, root, pages, posted, page, cards, icon, uses, card, data, search };
};

const g = globalThis as Record<string, any>;
g.__html__ = ''; g.PRISM3_DEV = false; g.PRISM3_BUILD = '2026-12-21T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

const w = await world();
g.figma = w.shim;
await import('./src/main');
const send = async (msg: unknown, kind: string): Promise<any> => {
  w.posted.length = 0;
  w.shim.ui.onmessage(msg);
  for (let i = 0; i < 20_000; i++) {
    const r = w.posted.find((m) => m?.type === 'refused' || m?.type === kind);
    if (r) return r;
    await new Promise((res) => setTimeout(res, 2));
  }
  return null;
};
/* ── one Prism3 icon for each rule ─────────────────────────────────────────────────────────────────────────── */
const nameNow = (): string[] => w.pages.flatMap((p) => below(p)).filter((n) => n.type === 'COMPONENT' && String(n.name).startsWith('icon/')).map((n) => String(n.name)).sort();
const holds = (n: any): boolean => w.pages.some((p) => below(p).includes(n));
const at = Object.fromEntries([...Object.keys(MAP), 'chevron-down', 'plus-circle'].map((k) => [k, w.icon(k)])) as Record<string, any>;
// Three of the six #5123 retired, drawn and recorded by the executor under other names, then named as an older file has them.
for (const [from, to] of [['arrow-up', 'plus-filled'], ['arrow-left', 'plus-circle-filled'], ['arrow-down', 'eye-filled']] as const) at[to] = named(w.icon(from), to);
at['plus-circle-filled'].description = `${DEPRECATED_PREFIX}${at['plus-circle-filled'].description ?? ''}`;
at['eye-filled'].setSharedPluginData(NS, 'description', 'What Prism3 wrote.');
at['eye-filled'].description = `${DEPRECATED_PREFIX}The team's own note.`;
at.edit.opacity = 0.5;
w.shim.publish(at.menu, 'CURRENT');
w.shim.publish(at.placeholder, 'NOT_AN_ANSWER');
at.delete.setSharedPluginData(NS, BASELINE_KEY, '');
at.close.setSharedPluginData(NS, BASELINE_KEY, at.close.getSharedPluginData(NS, BASELINE_KEY).replace(`"id":"${at.close.id}"`, '"id":"N:gone"'));
at.search.getInstancesAsync = async () => { throw new Error('in getInstancesAsync: no answer'); };
const checkCard = w.card(at.check);
ok(!at['plus-circle'].getSharedPluginData?.(NS, STAMP_KEY) && !!at.plus.getSharedPluginData(NS, STAMP_KEY) && w.uses(at.plus).length === 3 && w.uses(at.minus).length === 3 && w.uses(at.check).length === 1,
  `premise: icon/plus-circle carries no stamp, icon/plus does, and the indicator draws icon/plus and icon/minus (${w.uses(at.plus).length}, ${w.uses(at.minus).length})`);

/* ── the check ─────────────────────────────────────────────────────────────────────────────────────────────── */
const check = (defs: string[] = []): Promise<any> => send({ type: 'update-check-request', defs }, 'update-check');
const update = (c: any, defs: string[], retire?: string[]): Promise<any> => send({ type: 'update-sets', defs, previewHash: c.previewHash, handEdits: 'keep', ...(retire ? { retire } : {}) }, 'component-update-result');
const read = await send({ type: 'file-sets-request' }, 'file-sets');
ok(read.retired === 12, `read/count: the file's read says how many Prism3 icons nothing builds any more, the unstamped one left out (${read.retired})`);
const wasNames = j(nameNow());
const c0 = await check([IND]);
const why = (n: string, list: any[] = c0.retire.kept): string | undefined => list.find((x) => x.name === `icon/${n}`)?.why;
ok(j(c0.retire.offer.map((x: any) => x.name).sort()) === j(['icon/minus', 'icon/plus', 'icon/plus-circle-filled', 'icon/plus-filled']),
  `check/offered: the two the indicator still draws and the two unused retired ones, one of them already marked deprecated (${c0.retire.offer.map((x: any) => x.name).join(', ')})`);
ok(why('check') === '1 instance still uses it (Card on Cards)', `check/in use kept: an icon a designer placed is listed as kept, with where (${why('check')})`);
ok(why('edit') === 'edited by hand' && why('eye-filled') === 'edited by hand', `check/edited kept: a changed drawing, and a description someone rewrote (${why('edit')}; ${why('eye-filled')})`);
ok(why('menu') === 'published, so other files may use it' && why('placeholder') === 'Figma didn’t say whether it is published', `check/published kept: published, or no answer (${why('menu')}; ${why('placeholder')})`);
ok(why('delete') === 'Prism3 has no record of how it was built' && why('close') === 'a copy of another icon', `check/record kept: no record, or another icon's (${why('delete')}; ${why('close')})`);
ok(why('search') === 'its instances couldn’t be counted', `check/count failed: a failed count keeps the icon (${why('search')})`);
ok(!j(c0.retire).includes('"icon/plus-circle"') && !j(c0.retire).includes('chevron'), 'check/unstamped never listed: neither the unstamped icon/plus-circle nor an icon the brand still builds is listed');
ok(j(nameNow()) === wasNames && w.shim._versions.length === 0, 'check/writes nothing: every icon is there, and no version was saved');

/* ── off unless ticked ─────────────────────────────────────────────────────────────────────────────────────── */
const c1 = await check();
const u1 = await update(c1, []);
ok(j(nameNow()) === wasNames && w.shim._removed.length === 0 && !j(u1).includes('icon/'), `untouched unless ticked: an update with nothing ticked removes no icon and says nothing of them (${u1.headline})`);

/* ── what changes between the check and the write ──────────────────────────────────────────────────────────── */
const pcf = at['plus-circle-filled'];
{
  const c = await check();
  const inst = w.card(pcf);
  const u = await update(c, [], [pcf.id]);
  ok(holds(pcf) && u.ok && u.headline === '✓ no icons removed' && u.lines.includes('Kept icon/plus-circle-filled: 1 instance still uses it (Card on Cards).'),
    `apply/gained an instance: one placed after the check keeps the icon, named with where (${u.headline}; ${u.lines[0]})`);
  inst.parent.children.splice(inst.parent.children.indexOf(inst), 1);
}
{
  const c = await check();
  const real = pcf.getSharedPluginData.bind(pcf);
  let inst: any = null;
  pcf.getSharedPluginData = (ns: string, k: string) => { if (k === BASELINE_KEY && !inst) inst = w.card(pcf, 'Late card'); return real(ns, k); };
  const u = await update(c, [], [pcf.id]);
  ok(!!inst && holds(pcf) && u.lines.some((l: string) => l.includes('Late card on Cards')), `apply/gained while reading: an instance placed while the delete reads the icon still keeps it, because the count comes last (${u.lines[0]})`);
  pcf.getSharedPluginData = real;
  if (inst) inst.parent.children.splice(inst.parent.children.indexOf(inst), 1);
}
{
  const c = await check();
  const real = pcf.getInstancesAsync;
  pcf.getInstancesAsync = async () => { throw new Error('in getInstancesAsync: no answer'); };
  const u = await update(c, [], [pcf.id]);
  ok(holds(pcf) && u.lines.includes('Kept icon/plus-circle-filled: its instances couldn’t be counted.'), `apply/count failed: a count that throws keeps the icon (${u.lines[0]})`);
  pcf.getInstancesAsync = async () => undefined;
  const v = await update(await check(), [], [pcf.id]);
  ok(holds(pcf) && v.lines.includes('Kept icon/plus-circle-filled: its instances couldn’t be counted.'), `apply/count failed: an answer that is no list keeps it too (${v.lines[0]})`);
  pcf.getInstancesAsync = real;
}
{
  const c = await check();
  const real = pcf.remove;
  pcf.remove = () => { throw new Error('in remove: the host refused'); };
  const u = await update(c, [], [pcf.id]);
  ok(holds(pcf) && !u.ok && u.headline === '⚠ no icons removed' && u.causes.length === 1 && u.lines.some((l: string) => l.startsWith('icon/plus-circle-filled could not be removed (')),
    `apply/refused removal: a host that refuses the delete is a warning with its reason (${u.headline}; ${u.lines[0]})`);
  pcf.remove = real;
}
{
  w.opts.refuseVersion = true;
  const u = await update(await check(), [], [pcf.id]);
  ok(holds(pcf) && !u.ok && u.headline === '✗ update refused', `apply/no version: with no named version saved, no icon goes (${u.headline})`);
  w.opts.refuseVersion = false;
}

/* ── the icons alone, then with the sets ───────────────────────────────────────────────────────────────────── */
{
  const c = await check();
  const saved = w.shim._versions.length;
  let versionsAtRemove = -1;
  const real = at['plus-filled'].remove.bind(at['plus-filled']);
  at['plus-filled'].remove = () => { versionsAtRemove = w.shim._versions.length; real(); };
  const u = await update(c, [], [at['plus-filled'].id]);
  ok(u.ok && u.headline === '✓ removed 1 unused icon' && !nameNow().includes('icon/plus-filled') && nameNow().length === JSON.parse(wasNames).length - 1,
    `icons alone: with no set due, the ticked icon goes and nothing else does (${u.headline}; ${u.lines[0]})`);
  ok(versionsAtRemove === saved + 1, `icons alone/version first: a named version was saved before the removal (${saved} → ${versionsAtRemove})`);
}
{
  // The update stops inside the indicator, so no icon is tried.
  const c = await check([IND]);
  const nodes = below(w.page).filter((n) => String(n.name) === IND).flatMap((n) => below(n)) as any[];
  const reals = nodes.map((n) => n.unlockAspectRatio);
  let calls = 0;
  for (const n of nodes) if (n.unlockAspectRatio) { const r = n.unlockAspectRatio; n.constrainProportions = true; n.unlockAspectRatio = () => { if (++calls === 2) throw new Error('the host stopped'); r.call(n); }; }
  const u = await update(c, [IND], [pcf.id]);
  nodes.forEach((n, i) => { if (reals[i]) { n.unlockAspectRatio = reals[i]; delete n.constrainProportions; } });
  ok(holds(pcf) && !u.ok && u.lines.includes('No icons were removed, because the update stopped first.'), `apply/stopped: an update that stops part-way removes no icon (${u.headline})`);
}
{
  const c = await check([IND]);
  const ids = Object.values(at).filter(holds).map((n) => n.id);
  const before = nameNow();
  const u = await update(c, [IND], ids);
  const gone = before.filter((n) => !nameNow().includes(n));
  ok(j(gone) === j(['icon/minus', 'icon/plus', 'icon/plus-circle-filled']) && u.ok && u.headline.endsWith(' · removed 3 unused icons'),
    `apply/after the re-point: the icons the indicator drew go in the run that re-points it, and only those (${gone.join(', ')}; ${u.headline})`);
  ok(w.uses(w.icon('add')).length === 3 && w.uses(w.icon('subtract')).length === 3, `apply/after the re-point: the indicator draws the brand's own icons (${w.uses(w.icon('add')).length}, ${w.uses(w.icon('subtract')).length})`);
  const says = (n: string, reason: string): boolean => u.lines.some((l: string) => l.startsWith('Kept ') && l.includes(`icon/${n}`) && l.endsWith(`: ${reason}.`));
  ok(holds(at.edit) && holds(at['eye-filled']) && says('edit', 'edited by hand') && says('eye-filled', 'edited by hand'), 'apply/edited stays: ticked or not, an icon edited by hand is kept and named');
  ok(holds(at.menu) && holds(at.placeholder) && says('menu', 'published, so other files may use it') && says('placeholder', 'Figma didn’t say whether it is published'), 'apply/published stays: so is a published one, and one Figma would not answer for');
  ok(holds(at.delete) && holds(at.close) && says('delete', 'Prism3 has no record of how it was built') && says('close', 'a copy of another icon'), 'apply/no record stays: and one whose record is missing or another icon’s');
  ok(holds(at.check) && holds(checkCard) && holds(at.search) && says('check', '1 instance still uses it (Card on Cards)') && says('search', 'its instances couldn’t be counted'), 'apply/in use stays: and one in use, or not counted');
  ok(holds(at['plus-circle']) && holds(at['chevron-down']) && says('plus-circle', 'it changed since the check') && says('chevron-down', 'it changed since the check'),
    'apply/unstamped never removed: an id for an unstamped icon, or for one the brand still builds, removes nothing');
}

/* ── what the record can't show, and what else names an icon (review of #5667) ──────────────────────────────── */
// A fresh Prism3 icon under a name to retire, built and recorded by the executor; the last one is taken out first.
const drop = (n: any): void => { const k = n?.parent?.children; const i = k?.indexOf(n) ?? -1; if (i >= 0) k.splice(i, 1); };
const spare = iconPlans.map((p) => String(p.coord.name)).filter((v) => !names.has(v) && !w.icon(v));
// The shim's file-wide search answers a set with a stand-in the executor instantiates from; Figma answers the live node, and
// so does this, except while a premise is being built.
const builderSearch = w.search.now;
const liveSearch = (q: Criteria): Node[] => w.pages.flatMap((p) => p.findAllWithCriteria(q));
w.search.now = liveSearch;
const build = async (plans: AnatomyPlan[], opts?: { emitAsComponents: true }): Promise<{ misses: readonly string[] }> => {
  w.search.now = builderSearch;
  const made = await applyComponentPlan(plans, w.shim as never, opts);
  builderSearch({ types: ['COMPONENT'] }); // gives each new component its `createInstance`
  w.search.now = liveSearch;
  return made;
};
let last: any = null;
const subject = async (name = 'minus-filled'): Promise<any> => {
  drop(last);
  // Given back at the end: the icon takes another name, so a later arm can build it again.
  const v = spare.splice(spare.findIndex((x) => !w.icon(x)), 1)[0];
  spare.push(v);
  const made = await build(iconPlans.filter((p) => p.coord.name === v), { emitAsComponents: true });
  if (made.misses.length) throw new Error(`premise: ${v}: ${made.misses[0]}`);
  const c = w.icon(v);
  named(c, name);
  c.getInstancesAsync = async () => w.uses(c);
  return last = c;
};
const reasonFor = (c: any, chk: any): string => (chk.retire?.offer.some((x: any) => x.id === c.id) ? 'offered' : chk.retire?.kept.find((x: any) => x.name === c.name)?.why ?? 'not listed');
/** The check's answer for `c`, then an update with `c` ticked whatever the check said: what a stale panel would send. */
const both = async (c: any): Promise<{ check: string; u: any; kept: string | undefined }> => {
  const chk = await check();
  const u = await update(chk, [], [c.id]);
  return { check: reasonFor(c, chk), u, kept: u.lines.find((l: string) => l.startsWith(`Kept ${c.name}: `))?.slice(`Kept ${c.name}: `.length, -1) };
};
const says2 = (b: { check: string; kept: string | undefined }): string => `check: ${b.check}; update: ${b.kept}`;
const record = (c: any, edit: (b: any) => void): void => { const b = JSON.parse(c.getSharedPluginData(NS, BASELINE_KEY)); edit(b); c.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify(b)); };
{
  const c = await subject();
  const b = await both(c);
  ok(b.check === 'offered' && !holds(c) && b.u.lines.includes('Removed 1 unused icon: icon/minus-filled.'), `premise: an untouched icon of this kind is offered and removed, so each arm below keeps it for its own reason (${b.check}; ${b.u.headline})`);
}
{
  const c = await subject();
  const vec = below(c).find((n) => n.type === 'VECTOR') as any;
  record(c, (b) => { for (const k of Object.keys(b)) if (!['v', 'id', 'nodes'].includes(k)) delete b[k]; });
  if (!vec) throw new Error('premise: the icon holds no vector');
  vec.vectorPaths = [{ windingRule: 'NONZERO', data: 'M 0 0 L 9 9 Z' }];
  const why = 'its record can’t show whether it was edited';
  const b = await both(c);
  ok(holds(c) && b.check === why && b.kept === why, `record/no artwork: a redrawn icon whose record holds no artwork hash is kept (${says2(b)})`);
}
{
  const c = await subject();
  record(c, (b) => { delete b.reactions; });
  Object.defineProperty(c, 'reactions', { configurable: true, get: () => [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }] });
  const b = await both(c);
  ok(holds(c) && b.kept === 'its record can’t show whether it was edited', `record/no links: so is one given a prototype link its record can't speak to (${says2(b)})`);
}
{
  const c = await subject();
  c.setSharedPluginData(NS, 'description', '');
  c.description = `${DEPRECATED_PREFIX}The team's own note.`;
  const why = 'Prism3 has no record of writing its description';
  const b = await both(c);
  ok(holds(c) && b.check === why && b.kept === why, `record/no description: a description Prism3 has no record of writing keeps the icon (${says2(b)})`);
  const d = await subject();
  d.setSharedPluginData(NS, 'description', '');
  d.description = `${DEPRECATED_PREFIX}${componentDescription(componentDefs.find((x) => x.id === 'icon')!)}`;
  const e = await both(d);
  ok(e.check === 'offered' && !holds(d), `record/our words: an unrecorded one in Prism3's own words doesn't (${e.check}; ${e.u.headline})`);
}

// #5709: what no record holds. Each is one change on an icon nobody else touched, asked of the check and of the delete.
{
  const set1 = (n: any, k: string, value: unknown): void => { Object.defineProperty(n, k, { configurable: true, enumerable: true, writable: true, value }); };
  const EDITED = 'edited by hand', EARLY = 'its record can’t show whether it was edited';
  const CHANGES: [string, string, (c: any, g: any) => void][] = [
    ['glyph nudged one pixel', EARLY, (_c, g) => set1(g, 'x', g.x + 1)], ['glyph resized', EARLY, (_c, g) => set1(g, 'width', g.width * 0.9)],
    ['icon resized', EARLY, (c) => { set1(c, 'width', 32); set1(c, 'height', 32); }],
    ['glyph rotated', EDITED, (_c, g) => set1(g, 'rotation', 45)],
    ['glyph flipped, which reads as no rotation', EDITED, (_c, g) => { set1(g, 'rotation', 0); set1(g, 'relativeTransform', [[-1, 0, 19], [0, 1, 11]]); }],
    ['blend mode', EDITED, (_c, g) => set1(g, 'blendMode', 'MULTIPLY')], ['dashes', EDITED, (_c, g) => set1(g, 'dashPattern', [2, 2])],
    ['stroke caps', EDITED, (_c, g) => set1(g, 'strokeCap', 'ROUND')], ['locked', EDITED, (_c, g) => set1(g, 'locked', true)],
    ['variable mode', EDITED, (c) => set1(c, 'explicitVariableModes', { 'C:1': '1:1' })], ['export setting', EDITED, (c) => set1(c, 'exportSettings', [{ format: 'SVG' }])],
    ['component property', EDITED, (c) => set1(c, 'componentPropertyDefinitions', { 'mine#1:1': { type: 'BOOLEAN', defaultValue: true } })],
    ['documentation link', EDITED, (c) => set1(c, 'documentationLinks', [{ uri: 'https://example.com' }])],
    ['a field Figma won’t read', EDITED, (_c, g) => Object.defineProperty(g, 'annotations', { configurable: true, get: () => { throw new Error('in get_annotations: no answer'); } })],
  ];
  for (const [label, why, change] of CHANGES) {
    const c = await subject();
    change(c, glyphOf(c));
    const b = await both(c);
    ok(holds(c) && b.check === why && b.kept === why, `unrecorded/${label}: the icon is kept and named (${says2(b)})`);
  }
  for (const v of Object.keys(OLD_ART).filter((k) => names.has(k))) {
    const c = await subject(v), b = await both(c);
    ok(b.check === 'offered' && !holds(c), `unrecorded/untouched ${v}: one drawn as Prism3 drew it, before it was retired, still goes (${b.check}; ${b.u.headline})`);
  }
  // #6823: a uniform width profile is a stroke of one width, so it is nobody's edit.
  {
    const c = await subject();
    set1(glyphOf(c), 'variableWidthStrokeProperties', { widthProfile: 'UNIFORM' });
    const b = await both(c);
    ok(b.check === 'offered' && !holds(c), `unrecorded/uniform stroke: an icon whose stroke reads a uniform width still goes (${says2(b)})`);
  }
  {
    const c = await subject();
    set1(glyphOf(c), 'variableWidthStrokeProperties', { widthProfile: 'TAPER' });
    const said: string[] = [], was = console.log;
    console.log = (...a: unknown[]) => { said.push(a.join(' ')); was(...a); };
    const b = await both(c);
    console.log = was;
    ok(holds(c) && b.kept === EDITED && said.some((l) => l.includes('icon/') && l.includes('reads as edited by hand') && l.includes('variableWidthStrokeProperties')), `unrecorded/tapered stroke: kept, and the run log names the field (${said.find((l) => l.includes('reads as edited'))})`);
  }
  const c = await subject(), chk = await check();
  c.getInstancesAsync = async () => { set1(glyphOf(c), 'locked', true); return []; };
  const u = await update(chk, [], [c.id]);
  ok(holds(c) && u.lines.includes('Kept icon/minus-filled: it changed since the check.'), `unrecorded/while counting: one locked while its instances are counted is kept (${u.lines[0]})`);
}

/* ── Stop in the last set, and between two icons (#5884) ───────────────────────────────────────────────────── */
{
  const stop = (): void => { w.shim.ui.onmessage({ type: 'update-stop' }); };
  const c = await subject();
  const st = w.pages.flatMap((p) => below(p)).find((n) => n.type === 'COMPONENT_SET' && n.name === IND) as any;
  for (const m of st.children) m.setSharedPluginData(NS, STAMP_KEY, String(m.getSharedPluginData(NS, STAMP_KEY)).replace(/\|[0-9a-f]{16}/, '|0123456789abcdef'));
  const chk = await check([IND]), nodes = flatOf(st).filter((n) => n.unlockAspectRatio), reals = nodes.map((n) => n.unlockAspectRatio);
  let pressed = 0;
  nodes.forEach((n, i) => { n.constrainProportions = true; n.unlockAspectRatio = () => { if (!pressed++) stop(); reals[i].call(n); }; });
  const u = await update(chk, [IND], [c.id]);
  nodes.forEach((n, i) => { n.unlockAspectRatio = reals[i]; delete n.constrainProportions; });
  ok(pressed > 0 && reasonFor(c, chk) === 'offered' && holds(c) && u.lines.includes('No icons were removed, because the update stopped first.'), `stop/last set: Stop pressed while the last set is written removes no icon, and says so (${u.headline}; ${u.lines[0]})`);
  const v = await update(await check(), [], [c.id]);
  ok(!holds(c), `stop/run again: the next run removes it (${v.headline})`);
}
{
  const a = await subject('minus-filled'); last = null;
  const b = await subject('plus-filled'); last = null;
  const chk = await check();
  b.getInstancesAsync = async () => { w.shim.ui.onmessage({ type: 'update-stop' }); return []; };
  const u = await update(chk, [], [a.id, b.id]);
  ok(!holds(a) && holds(b) && u.lines.includes('Removed 1 unused icon: icon/minus-filled.') && u.lines.includes('1 more icon stayed because the update was stopped first.'), `stop/as counted: Stop pressed while the second icon is counted keeps it, and says so (${j(u.lines.slice(0, 3))})`);
  drop(b);
}

// Review S1: at the delete, every instance counts, not only a hand-placed one.
{
  const c = await subject();
  const i = w.card(c, 'Row');
  i.parent.type = 'INSTANCE';
  const b = await both(c);
  ok(b.check === 'offered' && holds(c) && b.kept === '1 instance still uses it (Row on Cards)', `apply/nested instance: an icon still drawn inside another instance is kept (${says2(b)})`);
  drop(i.parent);
}
/** A component of the file's own, on Cards, holding these properties. */
const holder = (name: string, props: Record<string, any>): any => {
  const c = w.shim.createComponentFromNode(w.shim.createFrame());
  c.name = name; w.cards.appendChild(c);
  Object.defineProperty(c, 'componentPropertyDefinitions', { configurable: true, get: () => props });
  return c;
};
{
  const c = await subject();
  const ours = holder('Prism3 part', {});
  ours.setSharedPluginData(NS, STAMP_KEY, at.edit.getSharedPluginData(NS, STAMP_KEY));
  const i = c.createInstance(); ours.appendChild(i); if (!i.parent) i.parent = ours;
  const b = await both(c);
  ok(b.check === 'offered' && holds(c) && b.kept === '1 instance still uses it (Prism3 part on Cards)', `apply/instance in ours: so is one still drawn in a Prism3 component this run didn't re-point (${says2(b)})`);
  drop(ours);
}

// Review B3 (Q1 A): a property that names the icon, with no instance of it.
const keyed = (c: any): any => { if (!c.key) throw new Error('premise: the icon has no key'); return { type: 'COMPONENT', key: c.key }; };
for (const [arm, props, what] of [
  ['property/default', (c: any) => ({ 'icon#1:1': { type: 'INSTANCE_SWAP', defaultValue: c.id, preferredValues: [] } }), 'starts on it'],
  ['property/preferred', (c: any) => ({ 'icon#1:1': { type: 'INSTANCE_SWAP', defaultValue: 'N:other', preferredValues: [keyed(c)] } }), 'lists it as a preferred value'],
  ['property/slot', (c: any) => ({ 'content#1:1': { type: 'SLOT', preferredValues: [keyed(c)] } }), 'offers it in a slot'],
] as const) {
  const c = await subject();
  const h = holder('Team Card', props(c));
  const b = await both(c);
  const why = 'a component property names it (Team Card)';
  ok(holds(c) && b.check === why && b.kept === why, `${arm}: a team's component that ${what} keeps the icon (${says2(b)})`);
  drop(h);
}
{
  const c = await subject();
  const chk = await check();
  let h: any = null;
  c.getInstancesAsync = async () => { h = holder('Late Card', { 'icon#1:1': { type: 'INSTANCE_SWAP', defaultValue: c.id } }); return []; };
  const u = await update(chk, [], [c.id]);
  ok(!!h && holds(c) && u.lines.includes('Kept icon/minus-filled: a component property names it (Late Card).'), `property/late: a component made while the instances were counted still keeps it (${u.lines[0]})`);
  drop(h);
}
{
  const c = await subject();
  const h = holder('Broken Card', {});
  Object.defineProperty(h, 'componentPropertyDefinitions', { get: () => { throw new Error('in get_componentPropertyDefinitions: Component set has existing errors'); } });
  const b = await both(c);
  const why = 'component properties that may name it couldn’t be read (Broken Card)';
  ok(holds(c) && b.check === why && b.kept === why, `property/unread: properties nobody can read keep it (${says2(b)})`);
  drop(h);
}

// Prism3's own set, whose swap lists every icon in the file (#4164).
const c1st = await subject();
const tab = await build(tabPlans);
const tabSet = w.pages.flatMap((p) => below(p)).find((n) => n.type === 'COMPONENT_SET' && n.name === TAB) as any;
if (!tabSet) throw new Error(`premise: no ${TAB}: ${tab.misses[0]}`);
const SWAP = '↳ swap leading icon';
const swapKey = Object.keys(tabSet.componentPropertyDefinitions).find((k) => k.startsWith(`${SWAP}#`))!;
const listed = (): string[] => (tabSet.componentPropertyDefinitions[swapKey].preferredValues ?? []).map((v: any) => v.key);
const relist = (c: any): void => tabSet.editComponentProperty(swapKey, { preferredValues: [...listed().filter((k) => k !== c.key).map((key) => ({ type: 'COMPONENT', key })), keyed(c)] });
{
  const before = listed();
  ok(before.includes(c1st.key) && before.length > 5, `premise: the build lists the icon in ${TAB}'s swap (${before.length} keys)`);
  const b = await both(c1st);
  ok(b.check === 'offered' && !holds(c1st) && b.u.ok, `lists/no use: Prism3's own list doesn't keep it (${b.check}; ${b.u.headline})`);
  ok(j(listed()) === j(before.filter((k) => k !== c1st.key)), `lists/key dropped: and the removed icon leaves the list, every other one in place (${before.length} → ${listed().length})`);
  ok(!optionsWas(swapKey, tabSet.componentPropertyDefinitions[swapKey].preferredValues, optionsMade(tabSet), () => []), `lists/record follows #5929: what is left still reads as Prism3's list, not as one somebody set`);
}
{
  // A file from before the record: the run notes the list as Prism3's before it changes any icon, then follows it.
  const c = await subject(); relist(c);
  const all = w.shim.root.findAllWithCriteria({ types: ['COMPONENT'] });
  tabSet.editComponentProperty(swapKey, { preferredValues: iconOptions(all, 'icon/placeholder').options });
  tabSet.setSharedPluginData('prism3', OPTIONS_KEY, '');
  const premise = listed().includes(c.key), u = await update(await check(), [], [c.id]);
  ok(premise && u.ok && !listed().includes(c.key) && swapKey.slice(swapKey.lastIndexOf('#')) in optionsMade(tabSet), `lists/noted #5929: with nothing recorded, a run notes the list Prism3 wrote before it changes the icons (${u.headline}; ${j(optionsMade(tabSet))})`);
}
{
  const c = await subject(); relist(c);
  const real = tabSet.editComponentProperty;
  tabSet.editComponentProperty = () => { throw new Error('in editComponentProperty: refused'); };
  const u = await update(await check(), [], [c.id]);
  tabSet.editComponentProperty = real;
  ok(!holds(c) && !u.ok && u.headline === '⚠ removed 1 unused icon' && u.lines.some((l: string) => l.startsWith(`${TAB} still lists a removed icon in its swap menu (`)), `lists/refused: a list the host won't change is a warning, beside what was removed (${u.headline}; ${u.lines[1]})`);
  tabSet.editComponentProperty(swapKey, { preferredValues: listed().filter((k) => k !== c.key).map((key) => ({ type: 'COMPONENT', key })) });
}
{
  const c = await subject();
  const was = tabSet.componentPropertyDefinitions[swapKey].defaultValue;
  tabSet.editComponentProperty(swapKey, { defaultValue: c.id });
  const b = await both(c);
  ok(b.check === 'offered' && holds(c) && b.kept === `a component property names it (${TAB})`, `property/ours starts on it: a Prism3 swap still starting on it after the update keeps it (${says2(b)})`);
  tabSet.editComponentProperty(swapKey, { defaultValue: was });
}
const namesTab = `a component property names it (${TAB})`;
{
  const c = await subject();
  const mine = tabSet.addComponentProperty('team icon', 'INSTANCE_SWAP', 'N:other');
  tabSet.editComponentProperty(mine, { preferredValues: [keyed(c)] });
  const b = await both(c);
  ok(holds(c) && b.check === namesTab && b.kept === namesTab, `property/added to ours: a swap a designer added to a Prism3 set is theirs (${says2(b)})`);
  tabSet.deleteComponentProperty(mine);
}
{
  const c = await subject(); relist(c);
  tabSet.setSharedPluginData(NS, UPDATES_OFF_KEY, 'designer');
  const b = await both(c);
  ok(holds(c) && b.check === namesTab && b.kept === namesTab && listed().includes(c.key), `property/updates off: a set handed to the designer counts as theirs, and its list isn't touched (${says2(b)})`);
  tabSet.setSharedPluginData(NS, UPDATES_OFF_KEY, '');
  // A Duplicate's members carry the records of the ones they were copied from.
  const members = tabSet.children as any[];
  const recs = members.map((m) => m.getSharedPluginData(NS, BASELINE_KEY));
  members.forEach((m, i) => m.setSharedPluginData(NS, BASELINE_KEY, recs[i].replace(`"id":"${m.id}"`, `"id":"${m.id}-original"`)));
  const d = await both(c);
  ok(holds(c) && d.check === namesTab && d.kept === namesTab, `property/copy of ours: so does a duplicate of a Prism3 set (${says2(d)})`);
  members.forEach((m, i) => m.setSharedPluginData(NS, BASELINE_KEY, recs[i]));
}

// Review S3: what was removed is said, whatever happens to the next icon.
{
  const a = await subject('eye-off-filled'); last = null;
  const c = await subject(), z = c.name;
  const chk = await check();
  const real = c.getSharedPluginData.bind(c);
  c.getSharedPluginData = (ns: string, k: string) => {
    if (k === BASELINE_KEY && !c.removed) { drop(c); c.removed = true; Object.defineProperty(c, 'name', { configurable: true, get: () => { throw new Error(`in get_name: The node with id "${c.id}" does not exist`); } }); }
    return real(ns, k);
  };
  const u = await update(chk, [], [c.id, a.id]);
  ok(!holds(a) && u.headline === '✓ removed 1 unused icon' && u.lines.includes('Removed 1 unused icon: icon/eye-off-filled.') && u.lines.includes(`${z} was already deleted.`),
    `partial/deleted meanwhile: an icon someone else deletes mid-run is named, and the next is still handled (${u.headline}; ${u.lines.slice(0, 2).join(' ')})`);
  last = null;
}
{
  const a = await subject();
  const chk = await check();
  // The search after the delete, for the swap lists, is the one that fails.
  w.search.now = (q: Criteria) => { if (a.removed) throw new Error('in findAllWithCriteria: the host stopped'); return liveSearch(q); };
  const u = await update(chk, [], [a.id]);
  w.search.now = liveSearch;
  ok(!holds(a) && !u.ok && u.headline === '✗ update failed' && u.lines.includes('Removed 1 unused icon: icon/minus-filled.'), `partial/run fails: a run that fails after a removal still names it (${u.headline}; ${u.lines.slice(0, 2).join(' ')})`);
}

// Review nits: three guards no arm held.
{
  const c = await subject();
  const real = c.parent;
  c.parent = { type: 'COMPONENT_SET', name: 'Team icons', parent: w.page };
  const b = await both(c);
  ok(holds(c) && b.check === 'not listed' && b.kept === 'it changed since the check', `guard/in a set: a variant of someone's set is never listed or removed (${says2(b)})`);
  c.parent = real;
}
{
  const c = await subject();
  c.setSharedPluginData(NS, UPDATING_KEY, '[]');
  const b = await both(c);
  ok(holds(c) && b.check === 'edited by hand' && b.kept === 'edited by hand', `guard/part-way: an icon an update stopped inside is kept (${says2(b)})`);
}
{
  // `FPO-default-icon` is what `placeholder` was called before #5123, and this brand's map replaces `placeholder`.
  const c = await subject('FPO-default-icon');
  const b = await both(c);
  ok(b.check === 'offered' && !holds(c), `guard/old name: an icon still under a name from before a rename counts as the one it became (${b.check}; ${b.u.headline})`);
}

// Second review, B1 and S1: an ordinary update of the icon set upgrades old records, and must not turn an edit into
// Prism3's. Last, because that update adds every icon the brand is missing, so `subject` can build no more after it.
{
  const rec = (c: any): any => JSON.parse(c.getSharedPluginData(NS, BASELINE_KEY));
  const updateIcons = async (): Promise<any> => update(await check(['icon']), ['icon']);
  /** The opacity of the icon's bound fill, as a person can set it. */
  const fade = (c: any): void => {
    const v = below(c).find((n: any) => n.type === 'VECTOR' && n.fills?.[0]?.boundVariables?.color) as any;
    if (!v) throw new Error('premise: the icon has no bound fill');
    v.fills = v.fills.map((f: any) => ({ ...f, opacity: 0.4 }));
  };
  const old = 'its record can’t show whether it was edited';
  const redrawn = await subject('minus-filled'); last = null;
  const faded = await subject('plus-filled'); last = null;
  const fadedOld = await subject('eye-off-filled'); last = null;
  record(redrawn, (b) => { for (const k of Object.keys(b)) if (!['v', 'id', 'nodes'].includes(k)) delete b[k]; });
  (below(redrawn).find((n) => n.type === 'VECTOR') as any).vectorPaths = [{ windingRule: 'NONZERO', data: 'M 0 0 L 9 9 Z' }];
  fade(faded);
  // A record from after the artwork hash and before the opacity-free one: only its whole hash shows the fade.
  record(fadedOld, (b) => { for (const k of ['tint', 'fields', 'fv']) delete b[k]; });
  fade(fadedOld);
  const why = 'a color’s opacity changed since Prism3 drew it';
  const f = await both(faded);
  ok(holds(faded) && f.check === why && f.kept === why, `record/opacity: an icon whose bound fill was faded is kept (${says2(f)})`);
  const first = reasonFor(redrawn, await check());
  const u = await updateIcons();
  ok(first === old && holds(redrawn) && !!rec(redrawn).art && !!rec(fadedOld).tint, `premise: an ordinary update of the icon set leaves the redrawn icon, and stores both old records upgraded (${first}; ${u.headline})`);
  const b = await both(redrawn);
  ok(holds(redrawn) && b.check === old && b.kept === old, `record/after an update: the redrawn icon is still kept on the next check, and when ticked (${says2(b)})`);
  const o = await both(fadedOld);
  ok(holds(fadedOld) && o.check === old && o.kept === old, `record/opacity after an update: so is the faded one, whose edit the upgrade took as the theme's (${says2(o)})`);
  // One path back in the earlier format, so the second update upgrades the record again and has to carry what the first said.
  record(redrawn, (x) => { delete x.fields['.']; });
  const again = await updateIcons();
  const d = await both(redrawn);
  ok(holds(redrawn) && !!rec(redrawn).fields['.'] && d.check === old && d.kept === old, `record/after two updates: and on every check after that (${again.headline}; ${says2(d)})`);
}

// Third review, S1, and what a search for more like it found: a record Prism3 took of an icon as it stood, a person's
// edit included, must not read as unedited once the brand stops building that icon. Each icon here is one the brand
// builds until `brandNow` maps it away. After the arms above, whose updates left every icon in the file.
{
  const old = 'its record can’t show whether it was edited';
  const redraw = (c: any): void => { (below(c).find((n) => n.type === 'VECTOR') as any).vectorPaths = [{ windingRule: 'NONZERO', data: 'M 0 0 L 9 9 Z' }]; };
  const drawing = (c: any): string => j(below(c).filter((n) => n.type === 'VECTOR').map((n: any) => n.vectorPaths));
  /** The member as an earlier plan built it, so an update writes it again. */
  const behind = (c: any): void => c.setSharedPluginData(NS, STAMP_KEY, String(c.getSharedPluginData(NS, STAMP_KEY)).replace(/\|[0-9a-f]{16}/, '|0123456789abcdef'));
  const bare = (c: any): void => c.setSharedPluginData(NS, BASELINE_KEY, '');
  const recOf = (c: any): any => JSON.parse(c.getSharedPluginData(NS, BASELINE_KEY) || 'null');
  const brandNow = (retired: readonly any[]): void => persistInput(w.root as never, { ...brand, icons: { ...brand.icons, map: { ...MAP, ...Object.fromEntries(retired.map((c) => [String(c.name).slice(5), 'add'])) } } } as BrandInput);
  const updateIcons = async (handEdits: string): Promise<any> => send({ type: 'update-sets', defs: ['icon'], previewHash: (await check(['icon'])).previewHash, handEdits }, 'component-update-result');
  const pool = iconPlans.map((p) => String(p.coord.name)).filter((v) => !names.has(v) && w.icon(v)?.getSharedPluginData?.(NS, BASELINE_KEY));
  const take = (): any => { const c = w.icon(pool.shift()!); if (!c) throw new Error('premise: no icon left to take'); c.getInstancesAsync = async () => w.uses(c); return c; };

  const control = take(), rebuilt = take(), captured = take(), clean = take(), noRecord = take(), linked = take(), accepted = take();
  const mine = [control, rebuilt, captured, clean, noRecord, linked, accepted];

  // Capture baseline, asked as an agent asks it, on two icons with no record, one of them redrawn.
  bare(captured); bare(clean); redraw(captured);
  const drawn = drawing(captured);
  w.shim.ui.onmessage({ type: 'agent-link', on: true });
  const cap = await send({ type: 'agent-command', command: { v: 1, id: 'cap', issuedAt: new Date().toISOString(), cmd: 'capture-baseline', args: { def: 'icon' } } }, 'agent-result');
  ok(!!recOf(captured)?.art && !!recOf(clean)?.art, `premise: the agent's capture records both, the redrawn one as it stands (${cap?.result?.ok})`);

  // Then an update that writes the rest again, and records each as it then stands.
  bare(noRecord);
  const outlined = below(noRecord).find((n) => n.type === 'VECTOR') as any;
  outlined.strokes = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
  record(linked, (b) => { delete b.reactions; });
  Object.defineProperty(linked, 'reactions', { configurable: true, get: () => [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }] });
  accepted.opacity = 0.5;
  for (const c of [rebuilt, noRecord, linked, accepted]) behind(c);
  const u = await updateIcons('accept');
  ok(!!recOf(noRecord) && recOf(linked).reactions !== undefined && accepted.opacity === 0.5 && holds(outlined) && outlined.strokes.length === 1,
    `premise: the update records each as it stands, the edit still on it (${u.headline}; ${!!recOf(noRecord)}, ${recOf(linked).reactions}, ${accepted.opacity}, ${outlined.strokes.length})`);

  brandNow(mine);
  const c = await check();
  const r = await update(c, [], mine.map((x) => x.id));
  const keptWhy = (x: any): string | undefined => r.lines.find((l: string) => l.startsWith('Kept ') && l.slice(5, l.indexOf(':')).split(', ').includes(x.name))?.replace(/^[^:]*: |\.$/g, '');
  const said = (x: any): string => `check: ${reasonFor(x, c)}; update: ${keptWhy(x)}`;
  const stays = (x: any): boolean => holds(x) && reasonFor(x, c) === old && keptWhy(x) === old;
  ok(reasonFor(control, c) === 'offered' && !holds(control), `premise: an untouched icon the brand has just stopped building is offered and removed (${said(control)})`);
  ok(reasonFor(rebuilt, c) === 'offered' && !holds(rebuilt), `premise: so is one an update wrote again with nothing on it edited (${said(rebuilt)})`);
  ok(stays(captured) && drawing(captured) === drawn, `launder/capture: an icon redrawn by hand, then recorded by Capture baseline, is kept as drawn (${said(captured)})`);
  ok(stays(clean), `launder/capture untouched: so is any icon it recorded, since it can't tell which were redrawn (${said(clean)})`);
  ok(stays(noRecord), `launder/no record: one with no record, whose hand-added outline an update then recorded (${said(noRecord)})`);
  ok(stays(linked), `launder/link: one whose prototype link an update recorded over a record too old to hold it (${said(linked)})`);
  ok(stays(accepted), `launder/accepted: one whose hand edit was accepted as the baseline (${said(accepted)})`);

  // An edit an update keeps stays in the record as one, so taking it back leaves the icon removable.
  const undone = take();
  undone.opacity = 0.5; behind(undone);
  brandNow([]);
  await updateIcons('keep');
  brandNow([undone]);
  const e1 = reasonFor(undone, await check());
  undone.opacity = 1;
  const e2 = reasonFor(undone, await check());
  ok(e1 === 'edited by hand' && e2 === 'offered', `launder/kept edit: an edit an update kept still reads as one, and once undone the icon is offered (${e1}; ${e2})`);

  // Someone else redraws it while the delete is counting its instances, after its record was read.
  const chk = await check();
  undone.getInstancesAsync = async () => { redraw(undone); return []; };
  const z = await update(chk, [], [undone.id]);
  ok(holds(undone) && z.lines.includes(`Kept ${undone.name}: it changed since the check.`), `apply/edited while counting: an icon redrawn while its instances are counted is kept (${z.lines[0]})`);

  // A person presses Stop while the first of two sets is written: the run halts between them, and no icon is tried.
  const spared = take();
  brandNow([spared]);
  const indSet = w.pages.flatMap((p) => below(p)).find((n) => n.type === 'COMPONENT_SET' && n.name === IND) as any;
  for (const m of [...indSet.children, take()]) behind(m);
  const chs = await check([IND, 'icon']);
  const post = w.shim.ui.postMessage;
  let stopped = false;
  w.shim.ui.postMessage = (m: any) => { post(m); if (!stopped && m?.type === 'run-progress' && m.phase === 'work') { stopped = true; w.shim.ui.onmessage({ type: 'update-stop' }); } };
  const h = await update(chs, [IND, 'icon'], [spared.id]);
  w.shim.ui.postMessage = post;
  ok(stopped && reasonFor(spared, chs) === 'offered' && holds(spared) && h.lines.includes('No icons were removed, because the update stopped first.'), `apply/stop pressed: a run a person stops between two sets removes no icon (${h.headline})`);
}

/* ── the panel alone can ask ───────────────────────────────────────────────────────────────────────────────── */
{
  const raw = { v: 1, id: 'a', issuedAt: '2026-12-21T00:00:00Z', cmd: 'update-components', args: { def: IND, confirm: true, previewHash: 'x' } };
  const good = parseCommand(raw) as any, bad = parseCommand({ ...raw, args: { ...raw.args, choices: { retire: [pcf.id] } } }) as any;
  ok(good.ok === true && bad.ok === false && bad.error?.code === 'bad-args', `agent/refused: a command that asks for the icon delete is refused, not run without it (${j(bad.error?.code)})`);
}

console.log(failed ? `✗ ${failed} of ${executed} failed` : `✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
