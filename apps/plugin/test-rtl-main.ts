/**
 * THE RIGHT-TO-LEFT SETS, THROUGH THE REAL `main.ts` (#5510 PR 7): built, placed, headed, recorded, read and kept.
 *
 *   npx tsx apps/plugin/test-rtl-main.ts
 *
 * THE HOST is `test-update-fresh.ts`'s: the strict component shim over one empty page, and the panel's own messages. The
 * file's brand is Prism3 with Arabic and three components on. What is read is what `main.ts` posted and the shim's own
 * nodes, never a build's report. The pages, the header's words (owner decision Q-RC9 A) and the waiting line (Q-RC11 A)
 * are typed here.
 *
 * Mutations, each failing by name: the script mode's check dropped, or `noArabicType` never sent → `A`; `prebuildDependencies` given the registry → `B built`; the page
 * taken from the set's own name → `B pages`; `scriptMode` not passed on → `B Arabic`; the header read from the page's component → `B header`;
 * `panelOfTurned` not called by a build → `F building the right-to-left set`; `seatRtl` never moving → `B left`, `C` and `M`; a set sent under or right of its component → `C Checkbox` and `M`; a right-to-left set left out of what a sheet keeps off (`sheetSpot`) → `I`; `ledgerNow` or `readPresent` reading the
 * registry only → `D`; an unlisted set not named → `E`;
 * the build's own-set check dropped, `readPresent` reading the name alone, the update's check dropped → `G` (`isRtlNode` by name alone →
 * `test-page-header.ts` 7); the update's script mode unread or not passed on → `H`; `settleSheets` not run after an update → `N a set that reaches`; `settleRtl` counting a sheet → `test-usage-place.ts` `right to left`.
 * `formerDefIds` or `currentDefId` reading a right-to-left id as it is, or `readPresent` keeping the name it found → `L`.
 * the build refusing only when no set of the name is Prism3's (`!named.some(prism3Built)`) → `G2` both rows; refusing whenever there is one
 * (`named.length`) → `G2 a rebuild`; the panel not told the brand's sets (`rtlSets`), or told of Arabic type only for a brand that lists some, `waitsForTheme`
 * ignoring the list, `offRowsOf` reading only what the file calls off → `K`; `stood` not passed to `settleRtlAfterUpdate`, or to `headerOver` → `J`.
 */
import { answerSheets } from './sheet-answer';
import { makeShim, type Node } from './component-shim';
import { settleRtl } from './src/rtl-block';
import { componentDefs, planBoundVars, planEffectStyles, planPaintVars, planTextStyles } from '@prism3/engine/components';
import { COMPONENT_RENAMES, DEF_RENAMES, EXAMPLE_BRANDS_JSON as exampleBrands, PERSIST_VERSION, type BrandInput, type ComponentRename, type DefRename } from '@prism3/engine';
import { catalogFor } from './src/catalog';
import { persistInput } from './src/persist-figma';
import { LEDGER_KEY, readLedger, recordSets } from './src/as-built-ledger';
import { isRtlNode } from './src/canvas-furniture';
import { BLOCK_COLORS } from './src/doc-block';
import { themePlans } from './src/apply-theme';
import './src/ui/component-catalog';
import { providedCatalog, withRtl as panelCatalog } from '../studio/src/state/component-catalog';
import { initialHostSession, reduce } from '../studio/src/state/host-session';
import { brandFor, dueSetsOf, offRowsOf, queuedOf, waitsForTheme } from '../studio/src/state/update-file';
import { toHostMessage } from '../studio/src/write-adapter';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

const base = structuredClone((exampleBrands as Record<string, BrandInput>).prism3!);
const withRtl = (rtlComponents: string[]): BrandInput => ({ ...base, typography: { ...base.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, ...(rtlComponents.length ? { rtlComponents } : {}) }) as BrandInput;
const brand = withRtl(['text-field', 'textarea', 'checkbox-group']);

/* ── the host ── */
type Criteria = { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } };
const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
let root: any;
type ShimPage = { readonly parent: unknown; findAllWithCriteria(c: Criteria): Node[]; id: string; name: string; type: 'PAGE'; isPageDivider: boolean; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown };
const pages: ShimPage[] = [];
let pageSeq = 0;
/** Text has no height in this host, so a usage panel has none: section I gives it the one it has in Figma. */
let panelHeight = 0;
const leave = (c: Node): void => { const kids = (c.parent as { children?: Node[] } | null | undefined)?.children; const i = kids ? kids.indexOf(c) : -1; if (kids && i >= 0) kids.splice(i, 1); };
const mkPage = (divider: boolean): ShimPage => {
  const p: ShimPage = {
    id: `PAGE:${++pageSeq}`, name: divider ? '---' : '', type: 'PAGE', isPageDivider: divider, children: [],
    appendChild(c) { if (panelHeight && / usage$/.test(String(c.name))) Object.defineProperty(c, 'height', { configurable: true, enumerable: true, value: panelHeight }); leave(c); this.children.push(c); c.parent = this as unknown as Node; },
    insertChild(at, c) { leave(c); c.parent = this as unknown as Node; this.children.splice(Math.max(0, Math.min(at, this.children.length)), 0, c); },
    findOne(pred) { return this.children.find(pred) ?? null; },
    // A page's own search and its parent, as Figma's (`test-update-renamed-main.ts`): without them an update can't find the set's page.
    findAllWithCriteria(c) {
      if (c.types?.includes('COMPONENT')) shim.root.findAllWithCriteria({ types: ['COMPONENT'] });
      return below(this).filter((n) => (!c.types || c.types.includes(String(n.type)))
        && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as any).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
    },
    get parent() { return typeof root === 'undefined' ? null : root; },
  };
  pages.push(p);
  return p;
};
const first = mkPage(false);
first.name = 'Page 1';
const cat = catalogFor(withRtl([...brand.rtlComponents!, 'number-input', 'choice-tile-group']));
const plans = cat.defs.filter((d) => d.figmaProperties).flatMap((d) => cat.project(d));
const script = { collection: 'script', modes: { latin: {}, arabic: {} } };
const shim = makeShim({
  // The colors and text styles `_Doc-block` takes too, for section F.
  vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), ...Object.values(BLOCK_COLORS)])],
  styles: [...new Set([...plans.flatMap((p) => planTextStyles(p.root)), ...themePlans(brand).textPlan.map((x) => x.name)])],
  effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
  page: first, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, nestedItems: true, liveSets: true, scriptModes: script }) as Record<string, any>;
root = shim.root as Record<string, any>;
const pluginData = new Map<string, string>(), sharedData = new Map<string, string>(), posted: any[] = [];
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'right-to-left file', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(index, pages.length)), 0, child); },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { sharedData.set(`${ns}:${k}`, v); },
  // The add queue is read by its keys (`add-queue.ts`), which section K needs.
  getSharedPluginDataKeys: (ns: string) => [...sharedData].filter(([k, v]) => v && k.startsWith(`${ns}:`)).map(([k]) => k.slice(ns.length + 1)),
  getPluginData: (k: string) => pluginData.get(k) ?? '',
  setPluginData: (k: string, v: string) => { pluginData.set(k, v); },
});
const empty = async () => [];
/** What Figma sends a plugin of an edit made since its last message. The edits here land on the nodes themselves, so it goes ahead of each check. */
const edited: ((e: unknown) => void)[] = [];
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: (ev: string, fn: (e: unknown) => void) => { if (ev === 'documentchange') edited.push(fn); },
  createPage: () => mkPage(false), createPageDivider: () => mkPage(true),
  createComponent: () => shim.createComponentFromNode(shim.createFrame()),
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty,
});
const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-24T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };
persistInput(root as never, brand);
await import('./src/main');

const realTimeout = globalThis.setTimeout;
const send = async (msg: unknown, kinds: readonly string[], ms = 60_000): Promise<any> => {
  posted.length = 0;
  if ((msg as { type?: string }).type === 'update-check-request') for (const fn of edited) fn({ documentChanges: [{ type: 'PROPERTY_CHANGE', node: { type: 'FRAME' }, properties: ['fills'] }] });
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage(msg);
  for (const t0 = Date.now(); Date.now() - t0 < ms;) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) return r;
    await new Promise((res) => realTimeout(res, 2));
  }
  return null;
};
const build = (def: string): Promise<any> => send({ type: 'build-components', def }, ['component-result']);
const clean = (r: any): boolean => r?.type === 'component-result' && r.ok === true && r.completed === true;
const said = (r: any): string => JSON.stringify([r?.headline, r?.lines?.slice(0, 6)]);
const pageNamed = (name: string): ShimPage => pages.find((p) => p.name === `↳ ${name}`) ?? ({ children: [] } as unknown as ShimPage);
const RTL = /^_?rtl\//;
const rtlOn = (): Record<string, string[]> => Object.fromEntries(pages.map((p) => [p.name, p.children.filter((n) => RTL.test(String(n.name))).map((n) => String(n.name))] as const).filter(([, ns]) => ns.length));
const setOf = (name: string): Node | undefined => pages.flatMap((p) => p.children).find((n) => n.name === name);
const data = (n: Node, k: string): string => (n as any).getSharedPluginData?.('prism3', k) ?? '';
/** What belongs to the right-to-left block: its sets, the labels tagged for one, and the header tagged `rtl`. */
const inBlock = (n: Node): boolean => RTL.test(String(n.name)) || /"def":"_?rtl\//.test(data(n, 'furniture')) || data(n, 'headerFor') === 'rtl';
const edge = (ns: Node[], side: 'top' | 'bottom'): number => (side === 'top' ? Math.min(...ns.map((n) => Number(n.y))) : Math.max(...ns.map((n) => Number(n.y) + Number(n.height))));

console.log('The right-to-left sets, through main.ts (#5510)');
await send({ type: 'file-setup' }, ['file-setup-result']);

console.log('\nA. a file Theme has written no Arabic type to');
{
  const at = (await shim.variables.getLocalVariableCollectionsAsync()).find((c: any) => c.name === 'script'), modes = at.modes;
  at.modes = modes.filter((m: any) => m.name !== 'arabic');
  const nodes = pages.reduce((n, p) => n + p.children.length, 0);
  const r = await build('rtl/text-field');
  ok(r?.ok === false && r.completed === false && r.summary.startsWith('Waits for Theme: this file has no Arabic type yet.'), `A the set waits and says why (${said(r)})`);
  ok(pages.reduce((n, p) => n + p.children.length, 0) === nodes, 'A nothing was written');
  const asked = async (): Promise<unknown> => (await send({ type: 'file-sets-request' }, ['file-sets']))?.noArabicType;
  const without = await asked();
  at.modes = modes;
  const withIt = await asked();
  ok(without === true && withIt === undefined, `A the panel is told while the file has none, and not once it has (${without}, ${withIt})`);
  // #7144: somebody renamed the mode. With the name Theme wrote it under on the collection it is still the one; with none nobody can say. Section B builds under it.
  // Mutations: `hasScriptMode` asking by the name in Figma → `A renamed`; `scriptModeOf` the same → `B built`, `B Arabic`.
  const arabic = at.modes.find((m: any) => m.name === 'arabic');
  arabic.name = 'Gulf';
  const unrecorded = await asked();
  at.getSharedPluginData = (_: string, k: string) => (k === 'modes:names' ? JSON.stringify([arabic.modeId, 'arabic']) : '');
  const recorded = await asked();
  ok(unrecorded === true && recorded === undefined, `A renamed: it is still the Arabic type where Theme left the name it wrote (${unrecorded}, ${recorded})`);
}

console.log('\nB. a right-to-left set first, on pages with nothing else');
{
  const r = await build('rtl/textarea');
  ok(clean(r), `B built: clean, with what it nests (${said(r)})`);
  ok(JSON.stringify(rtlOn()) === JSON.stringify({ '↳ Icons & assets': ['_rtl/icon/resize-grip'], '↳ Textarea': ['rtl/textarea'], '↳ Field Label': ['_rtl/field-label'], '↳ Field Message': ['_rtl/field-message'] })
    || Object.values(rtlOn()).flat().sort().join() === '_rtl/field-label,_rtl/field-message,_rtl/icon/resize-grip,rtl/textarea' && pageNamed('Textarea').children.some((n) => n.name === 'rtl/textarea'), `B pages: each on its component's page (${JSON.stringify(rtlOn())})`);
  const set = setOf('rtl/textarea') as any;
  ok(set?.explicitVariableModes?.['VC:script'] === 'MODE:arabic', `B Arabic: the set is left in it (${JSON.stringify(set?.explicitVariableModes)})`);
  const heads = pageNamed('Textarea').children.filter((n) => data(n, 'headerFor') === 'rtl');
  ok(heads.length === 1, `B header: one, tagged as theirs (${heads.length}); test-page-header.ts reads its words`);
  const page = pageNamed('Icons & assets').children, block = page.filter(inBlock), rest = page.filter((n) => !inBlock(n));
  const left = (ns: Node[]): number => Math.min(...ns.map((n) => Number(n.x)));
  const right = Math.max(...block.map((n) => Number(n.x) + Number(n.width)));
  ok(block.length === 2 && right + 160 <= left(rest), `B left: the mirrored grip and its header sit left of the icons (${right}, icons from ${left(rest)})`);
  ok(!!setOf('rtl/textarea') && pageNamed('Textarea').children.some((n) => /"def":"rtl\/textarea"/.test(data(n, 'furniture'))), 'B labels: the set has its canvas labels');
  const at = (await shim.variables.getLocalVariableCollectionsAsync()).find((c: any) => c.name === 'script');
  ok(at.modes.some((m: any) => m.name === 'Gulf'), 'B renamed: all of that was under the name somebody gave the mode');
  at.modes.find((m: any) => m.name === 'Gulf').name = 'arabic'; delete at.getSharedPluginData;
}

console.log('\nC. the left-to-right set after it, and a second right-to-left set');
/** No node of the block is over, or within 160 of, anything else on the page (#6802). */
const layout = (name: string, ltr: string): void => {
  const page = pageNamed(name).children, block = page.filter(inBlock), rest = page.filter((n) => !inBlock(n)), set = setOf(ltr)!;
  const box = (n: Node) => [Number(n.x), Number(n.y), Number(n.x) + Number(n.width), Number(n.y) + Number(n.height)] as const;
  const near = block.flatMap((b) => rest.filter((r) => { const [a, c] = [box(b), box(r)]; return b.type === 'COMPONENT_SET' && r.type === 'COMPONENT_SET' && a[0] < c[2] + 160 && a[2] + 160 > c[0] && a[1] < c[3] + 160 && a[3] + 160 > c[1]; }).map((r) => `${b.name}/${r.name}`));
  ok(rest.includes(set) && block.length > 1 && near.length === 0, `C ${name}: the right-to-left sets are clear of the others (${near.join() || 'clear'})`);
  ok(page.filter((n) => data(n, 'headerFor') === 'rtl').length === 1, `C ${name}: still one header over them`);
};
{
  const r = await build('textarea');
  ok(clean(r), `C textarea built clean (${said(r)})`);
  layout('Textarea', 'textarea');
  ok(clean(await build('checkbox-group')) && clean(await build('rtl/checkbox-group')) && clean(await build('rtl/text-field')), 'C the rest build clean');
  layout('Checkbox', 'checkbox-group');
  const row = setOf('rtl/checkbox-row')!, group = setOf('rtl/checkbox-group')!, ltrRow = setOf('checkbox-row')!;
  const sets = pageNamed('Checkbox').children.filter((n) => !inBlock(n) && n.type === 'COMPONENT_SET');
  ok(Math.max(Number(row.x) + Number(row.width), Number(group.x) + Number(group.width)) + 160 <= Math.min(...sets.map((n) => Number(n.x))) && row.y === ltrRow.y, `C Checkbox: and go left of the page's sets, level with their component, not under the tallest (${row.x},${row.y})`);
  ok(Number(group.y) >= Number(row.y) + Number(row.height) + 160, `C Checkbox: the two right-to-left sets sit in a column, clear of each other (${row.y}+${row.height}, ${group.y})`);
}

console.log('\nD. what the file reads as after');
const LISTED = ['rtl/text-field', 'rtl/textarea', 'rtl/checkbox-row', 'rtl/checkbox-group', '_rtl/field-label', '_rtl/field-message', '_rtl/icon'];
{
  const f = await send({ type: 'file-sets-request' }, ['file-sets']);
  const states = LISTED.map((id) => `${id} ${f?.due?.[id]?.state}`);
  ok(LISTED.every((id) => f?.present?.includes(id)) && states.every((s) => s.endsWith(' current')), `D every right-to-left set is present and current (${states.join(', ')})`);
  const c = await send({ type: 'update-check-request', defs: LISTED }, ['update-check']);
  // Not `upToDate`: this host's labels hold no text, so every set's labels read as due, left-to-right ones too.
  const left = (c?.sets ?? []).filter((x: any) => x.update || x.add || x.drop || x.handEdited || x.noBaseline || x.blocked).map((x: any) => [x.def, x.update, x.add, x.drop, x.blocked]);
  ok(c?.sets?.length === LISTED.length && !left.length, `D the check finds nothing to update (${c?.sets?.length} sets, ${JSON.stringify(left)}, ${c?.error ?? ''})`);
}

console.log('\nE. taken off the list');
{
  const before = JSON.stringify(readLedger(root as never)), ltr = componentDefs.filter((d) => (readLedger(root as never) as any)[d.id]).map((d) => d.id);
  const kept = Object.values(rtlOn()).flat().length;
  persistInput(root as never, withRtl(['text-field', 'checkbox-group']));
  const f = await send({ type: 'file-sets-request' }, ['file-sets']);
  ok(JSON.stringify(f?.due?.['rtl/textarea']) === '{"state":"off","by":"list"}' && f.due['rtl/text-field'].state === 'current', `E one off the list is named, and the others are as they were (${JSON.stringify([f?.due?.['rtl/textarea'], f?.due?.['rtl/text-field']])})`);
  persistInput(root as never, withRtl([]));
  const n = await send({ type: 'file-sets-request' }, ['file-sets']);
  ok(LISTED.every((id) => n?.due?.[id]?.by === 'list') && ltr.length > 5 && ltr.every((id) => n.due[id]?.state === 'current'), `E with none listed, all are named and every left-to-right set is still current (${ltr.length})`);
  ok(Object.values(rtlOn()).flat().length === kept && JSON.stringify(readLedger(root as never)) === before, 'E nothing was deleted, and no record moved');
  const r = await build('rtl/textarea');
  ok(r?.ok === false && r.completed === false, `E one it doesn't list isn't built (${r?.headline})`);
  const c = await send({ type: 'update-check-request', defs: ['rtl/textarea'] }, ['update-check']);
  ok(c?.sets?.length === 0, `E nor updated, even when asked for by name (${JSON.stringify([c?.sets?.length, c?.error])})`);
}

console.log('\nF. the usage panel that names a set');
{
  persistInput(root as never, brand);
  // The run before may still hold the file, and a save is refused while one does.
  for (let i = 0; i < 50 && (await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']))?.settings?.panels !== true; i++) await new Promise((res) => realTimeout(res, 20));
  const id = String((setOf('textarea') as any).id);
ok(pages.some((p) => p.name === '\u21b3 File Components'), 'F fixture: the file has the page the sheets\' shared parts go on');
  const hash = async (): Promise<string> => (await send({ type: 'update-check-request', defs: ['textarea'] }, ['update-check']))?.previewHash;
  const run = async (): Promise<any> => send({ type: 'update-sets', defs: ['textarea'], previewHash: await hash(), handEdits: 'keep' }, ['component-update-result']);
  const u = await run();
  const due = async (): Promise<unknown> => (await send({ type: 'file-sets-request' }, ['file-sets']))?.due?.textarea;
  const drawn = pages.flatMap((p) => p.children).some((n) => { try { return JSON.parse(data(n, 'docPanel') || '{}').set === id; } catch { return false; } });
  const settled = await due();
  ok(drawn && (settled as any)?.state === 'current', `F the update draws the panel, and the set reads current after (${drawn}, ${JSON.stringify(settled)}, ${said(u)})`);
  persistInput(root as never, withRtl(['text-field', 'checkbox-group']));
  const moved = await due();
  ok(JSON.stringify(moved) === '{"state":"due","reason":"panel"}', `F with Textarea off the list its panel is due, since it would no longer name the set (${JSON.stringify(moved)})`);
  await run();
  const after = await due();
  ok((after as any)?.state === 'current', `F and current once updated (${JSON.stringify(after)})`);
  // #7135: the sheets show the right-to-left set, so the build of that set draws them again.
  persistInput(root as never, brand);
  const real = setOf('rtl/textarea')!, home = real.parent as unknown as ShimPage, spot = home.children.indexOf(real);
  leave(real);
  await run();
  const sheets = (): any => pages.flatMap((p) => p.children).find((n) => { try { const t = JSON.parse(data(n, 'docPanel') || '{}'); return t.set === id && t.state === 'live'; } catch { return false; } });
  const section = (): boolean => below(sheets()).some((n) => n.name === 'Right to left' && n.type === 'FRAME'), was = sheets()?.id, bare = section();
  const b = await build('rtl/textarea');
  ok(!!was && !bare && section() && sheets().id !== was, `F building the right-to-left set puts it on its component's Variants sheet (${bare}, ${section()}, ${said(b)})`);
  // Its updates are off: nothing is drawn, and nothing is listed.
  for (const n of [...home.children]) if (n.name === 'rtl/textarea') leave(n);
  await run();
  await send({ type: 'updates-off', def: 'textarea', off: true }, ['updates-off']);
  const kept = sheets().id; await build('rtl/textarea');
  ok(sheets().id === kept && !section(), `F with Textarea's updates off, building its right-to-left set leaves its sheets alone (${sheets().id === kept}, ${section()})`);
  await send({ type: 'updates-off', def: 'textarea', off: false }, ['updates-off']);
  // Somebody has written on them: left as they are, and Textarea is due, so its update sets them aside and draws new ones.
  const e = await (async () => { for (const n of [...home.children]) if (n.name === 'rtl/textarea') leave(n); await run(); const s = sheets(); below(s).find((n) => n.type === 'TEXT' && (n as any).characters === 'hover')!.name = 'ours'; await build('rtl/textarea'); return { same: sheets().id === s.id, due: await due(), s }; })();
  ok(e.same && (e.due as any)?.state === 'due', `F with its sheets edited, they stay, and Textarea is due (${e.same}, ${JSON.stringify(e.due)})`);
  await run();
  ok(sheets().id !== e.s.id && section() && JSON.parse(data(e.s, 'docPanel')).state === 'kept' && ((await due()) as any)?.state === 'current', `F its update sets them aside, draws the section, and it is current after (${JSON.parse(data(e.s, 'docPanel')).state}, ${section()}, ${JSON.stringify(await due())})`);
  for (const n of [...home.children]) if (n.name === 'rtl/textarea') leave(n);
  home.insertChild(spot, real);
}

/* ── what a person has under these names, and what an update waits for ── */
const drop = (n: Node | undefined): void => { if (n) leave(n); };
const check = (defs: readonly string[]): Promise<any> => send({ type: 'update-check-request', defs }, ['update-check']);
const update = async (defs: readonly string[]): Promise<any> => send({ type: 'update-sets', defs, previewHash: (await check(defs))?.previewHash, handEdits: 'keep' }, ['component-update-result']);

/** Theirs: one variant of the real set's shape and name, none of Prism3's marks, where they put it. */
const ownSet = (real: any, page: ShimPage): any => {
  const one = shim.createComponent();
  one.name = real.children[0].name;
  const theirs = shim.combineAsVariants([one], page) as any;
  theirs.name = 'rtl/textarea'; theirs.x = 40; theirs.y = 300; theirs.description = 'Ours';
  return theirs;
};
const lookOf = (s: any): string => JSON.stringify([s.children.map((c: any) => c.name), s.x, s.y, s.description, s.explicitVariableModes ?? {}, Object.keys(s.componentPropertyDefinitions ?? {})]);

console.log('\nG. a person\'s own set, with a right-to-left name and the same properties');
{
  persistInput(root as never, brand);
  const real = setOf('rtl/textarea')! as any, page = pageNamed('Textarea'), theirs = ownSet(real, page);
  drop(real);
  for (const n of [...page.children]) if (inBlock(n) && n !== theirs) drop(n);
  const look = (): string => lookOf(theirs);
  const was = look(), sets = page.children.length;
  const r = await build('rtl/textarea');
  ok(r?.ok === false && r.completed === false && /isn't one Prism3 built/.test(String(r.summary)), `G a build leaves it alone and says why (${said(r)})`);
  ok(look() === was && page.children.length === sets, `G it gains no variant and isn't switched to Arabic (${look()})`);
  const f = await send({ type: 'file-sets-request' }, ['file-sets']);
  ok(!f?.present?.includes('rtl/textarea') && !f?.due?.['rtl/textarea'] && f?.present?.includes('rtl/text-field'), `G no update offers it, and Prism3's own are still read (${JSON.stringify(f?.due?.['rtl/textarea'])})`);
  const c = await check(['rtl/textarea']);
  ok(c?.sets?.length === 0 && c?.refused?.[0]?.def === 'rtl/textarea', `G an update asked for by name refuses it (${JSON.stringify(c?.refused)})`);
  await update(['rtl/textarea']);
  drop(setOf('textarea'));
  ok(clean(await build('textarea')) && look() === was, `G a component built on its page neither moves it nor writes to it (${look()})`);
  drop(theirs);
}

console.log('\nG2. a person\'s own set in a file that holds Prism3\'s set of that name too (review of #6534)');
{
  ok(clean(await build('rtl/textarea')), 'G2 fixture: the set is Prism3\'s again');
  const page = pageNamed('Textarea'), real = setOf('rtl/textarea') as any, kept = lookOf(real);
  const again = await build('rtl/textarea');
  ok(clean(again) && /already built/.test(String(again.headline)) && setOf('rtl/textarea') === real && lookOf(real) === kept && page.children.filter((n) => n.name === 'rtl/textarea').length === 1, `G2 a rebuild of Prism3's own set reads "already built" and changes nothing (${said(again)})`);
  const row = async (what: string, at: (theirs: any) => void): Promise<void> => {
    const theirs = ownSet(real, page);
    at(theirs);
    const was = lookOf(theirs), nodes = pages.reduce((n, p) => n + p.children.length, 0);
    const r = await build('rtl/textarea');
    ok(r?.ok === false && r.completed === false && /isn't one Prism3 built.*Rename it/.test(String(r.summary)), `G2 ${what}: a build is refused, and says what to do (${said(r)})`);
    ok(lookOf(theirs) === was && lookOf(real) === kept && pages.reduce((n, p) => n + p.children.length, 0) === nodes, `G2 ${what}: neither set is written to (${lookOf(theirs)})`);
    drop(theirs);
    page.appendChild(real);
  };
  await row('theirs on the page, Prism3\'s moved to another', () => first.appendChild(real));
  await row('both on the page, theirs behind', (theirs) => page.insertChild(0, theirs));
  await row('both on the page, theirs in front', () => undefined);
  ok(clean(await build('rtl/textarea')) && lookOf(real) === kept, 'G2 with theirs gone, the build goes ahead again');
}

console.log('\nH. an update in a file with no Arabic type');
{
  ok(clean(await build('rtl/textarea')), 'H fixture: the set is Prism3\'s again');
  const at = (await shim.variables.getLocalVariableCollectionsAsync()).find((c: any) => c.name === 'script'), modes = at.modes, set = setOf('rtl/textarea') as any;
  // Both sets are due: a variant of each is gone.
  for (const id of ['rtl/textarea', 'textarea']) (setOf(id) as any).children.pop();
  const [n, l] = [set.children.length, (setOf('textarea') as any).children.length];
  at.modes = modes.filter((m: any) => m.name !== 'arabic');
  const c = await check(['rtl/textarea', 'textarea']), of = (id: string): any => c?.sets?.find((x: any) => x.def === id);
  ok(of('rtl/textarea')?.blocked === true && of('rtl/textarea').themeBlocked === true && JSON.stringify(of('rtl/textarea').reasons) === '["Waits for Theme: this file has no Arabic type yet"]' && of('textarea')?.blocked === false,
    `H the set waits for Theme, and the other doesn't (${JSON.stringify([of('rtl/textarea')?.reasons, of('textarea')?.reasons])})`);
  await update(['rtl/textarea', 'textarea']);
  ok(set.children.length === n && (setOf('textarea') as any).children.length === l + 1, `H the rest of the update runs (${set.children.length} of ${n + 1}, ${(setOf('textarea') as any).children.length} of ${l + 1})`);
  at.modes = modes;
  set.clearExplicitVariableModeForCollection(at);
  await update(['rtl/textarea']);
  ok(set.children.length === n + 1 && set.explicitVariableModes?.['VC:script'] === 'MODE:arabic', `H and the set is updated once the type is there, in Arabic (${set.children.length}, ${JSON.stringify(set.explicitVariableModes)})`);
}

console.log('\nI. usage sheets as tall as they are in Figma, and the right-to-left sets');
{
  panelHeight = 2000;
  const page = pageNamed('Checkbox'), panelOf = (): Node | undefined => page.children.find((n) => /"state":"live"/.test(data(n, 'docPanel')));
  drop(panelOf());
  // Where a file built before #6802 has its block: under everything on the page.
  const under = edge(page.children.filter((n) => !inBlock(n)), 'bottom') + 160 - edge(page.children.filter(inBlock), 'top');
  const toward = Number(setOf('checkbox-row')!.x) - Math.min(...page.children.filter(inBlock).map((n) => Number(n.x)));
  for (const n of page.children.filter(inBlock)) { n.x = Number(n.x) + toward; n.y = Number(n.y) + under; }
  const top = (): number => edge(page.children.filter(inBlock), 'top');
  const was = top();
  const blockEnd = (): number => edge(page.children.filter(inBlock), 'bottom');
  const u = await update(['checkbox-row']);
  ok(!!panelOf() && top() === was && Number(panelOf()!.y) >= blockEnd() + 160 && !(u?.lines ?? []).some((l: string) => l.startsWith('rtl/')), `I an update draws the sheets below the block, which stays next to its component (${panelOf()?.y} under ${blockEnd()}, ${was} to ${top()})`);
  // The same with the block's updates off, and with the sheets left where the block now is: they make way, and it stays.
  (setOf('rtl/checkbox-row') as any).setSharedPluginData('prism3', 'updatesOff', 'designer');
  (panelOf() as any).y = was;
  await update(['checkbox-row']);
  ok(!!panelOf() && top() === was && Number(panelOf()!.y) >= blockEnd() + 160, `I sheets a right-to-left set reaches make way for it, its updates off or on (${panelOf()?.y} under ${blockEnd()})`);
  (setOf('rtl/checkbox-row') as any).setSharedPluginData('prism3', 'updatesOff', '');
  // A build, on the page that has only its right-to-left set so far: that set stays, and the new one and its sheets keep off it (#6802).
  const field = pageNamed('Text field'), only = field.children.every((n) => n.type !== 'COMPONENT_SET' || RTL.test(String(n.name)));
  const stayed = JSON.stringify(field.children.filter(inBlock).map((n) => [n.name, n.x, n.y]));
  const b = await build('text-field'), at = field.children.filter(inBlock), over = field.children.filter((n) => !inBlock(n));
  ok(only && over.some((n) => data(n, 'docPanel') && n.height === 2000) && !/No usage sheet/.test(String(b?.lines?.join()))
    && JSON.stringify(at.map((n) => [n.name, n.x, n.y])) === stayed && over.filter((n) => n.type === 'COMPONENT_SET' || data(n, 'docPanel')).every((n) => Number(n.x) >= Math.max(...at.map((r) => Number(r.x) + Number(r.width)))), `I a build beside a right-to-left set in the file leaves it where it is, and draws its sheets clear of it (${only})`);
}

console.log('\nI2. Choice tile and its group (#6546)');
{
  persistInput(root as never, withRtl(['text-field', 'textarea', 'checkbox-group', 'choice-tile-group']));
  const r = await build('rtl/choice-tile-group'), at = pageNamed('Choice tile').children, set = at.find((n) => n.name === 'rtl/choice-tile-group'), tiles = at.find((n) => n.name === 'rtl/choice-tile');
  ok(clean(r) && (set?.children as Node[])?.length === 48 && (tiles?.children as Node[])?.length === 48, `I2 the group builds clean with its tile first, both on Choice tile's page, 48 variants each (${said(r)})`);
  const three = (set?.children as Node[]).find((m) => /columns=3/.test(String(m.name)))!;
  ok(below(three).filter((n) => /^tile\d$/.test(String(n.name))).map((n) => n.name).join() === 'tile3,tile2,tile1', 'I2 the first tile is at the right of its line');
  const c = await check(['rtl/choice-tile', 'rtl/choice-tile-group']);
  ok(c?.sets?.length === 2 && c.sets.every((x: any) => !x.update && !x.add && !x.drop && !x.handEdited && !x.blocked), `I2 and an update finds nothing to do (${JSON.stringify(c?.sets?.map((x: any) => [x.def, x.update, x.add, x.drop, x.reasons]))})`);
  (tiles!.children as Node[]).pop();
  await update(['rtl/choice-tile']);
  ok((tiles!.children as Node[]).length === 48, `I2 one variant short, an update adds it back (${(tiles!.children as Node[]).length})`);
  persistInput(root as never, brand);
}

console.log('\nJ. a person\'s backdrop behind the right-to-left row');
{
  const page = pageNamed('Text field'), row = page.children.filter(inBlock), back = shim.createFrame() as any;
  const x = Math.min(...row.map((n) => Number(n.x))), y = edge(row, 'top');
  back.name = 'Our backdrop';
  page.insertChild(0, back);
  back.x = x - 80; back.y = y - 80;
  back.resize(4000, edge(row, 'bottom') - y + 160);
  const at = (): string => JSON.stringify([edge(page.children.filter(inBlock), 'top'), back.x, back.y]), was = at();
  const b = await build('text-field');
  ok(clean(b) && at() === was, `J a build leaves the row on it (${was}, ${at()})`);
  const set = setOf('text-field') as any, n = set.children.length;
  set.children.pop();
  const u = await update(['text-field']);
  ok(set.children.length === n && at() === was, `J an update that writes the set above does too (${was}, ${at()}, ${said(u)})`);
}

console.log('\nJ2. Number input, whose buttons are used as they are (#6544)');
{
  persistInput(root as never, withRtl(['text-field', 'textarea', 'checkbox-group', 'number-input']));
  const r = await build('rtl/number-input'), at = pageNamed('Number input').children, set = at.find((n) => n.name === 'rtl/number-input');
  ok(clean(r) && (set?.children as Node[])?.length === 36 && set!.children.every((m: Node) => below(m).flatMap((n) => (n.name === 'increment' || n.name === 'decrement' ? [n.name] : [])).join() === 'increment,decrement'), `J2 it builds clean on its component's page, 36 variants, plus at the left and minus next (${said(r)})`);
  ok(!!setOf('flush-icon-button') && !setOf('rtl/flush-icon-button') && !setOf('_rtl/flush-icon-button'), 'J2 with Flush icon button built first, and no right-to-left copy of it');
  const c = (await check(['rtl/number-input']))?.sets?.[0];
  ok(!!c && !c.update && !c.add && !c.drop && !c.handEdited && !c.blocked, `J2 and an update finds nothing to do (${JSON.stringify([c?.update, c?.add, c?.drop, c?.reasons])})`);
  persistInput(root as never, brand);
}

console.log('\nK. every case a set can be in, from the file to the panel (review of #6604)');
{
  /* The panel's half is its own code: the message read, the session, and the rules its rows are drawn from. Nothing here
   * types the file's answer. Typed: what each row shows, and that a build does what the row says. */
  const TYPE = 'Waits for Theme: this file has no Arabic type yet.', LIST = 'Waits for Theme: this file’s brand doesn’t list it yet.';
  const GONE = 'Updates off: Not in this brand’s right-to-left list any more, so it isn’t updated.';
  const ADD = 'added', NONE = 'not listed', OK = 'up to date';
  // saved brand lists it, loaded brand lists it, Arabic type in the file → [Theme out, Theme in] with the set not in the file, then in it.
  const CASES: [saved: boolean, loaded: boolean, arabic: boolean, shows: [string, string, string, string]][] = [
    [false, false, false, [NONE, NONE, GONE, GONE]],
    [false, false, true, [NONE, NONE, GONE, GONE]],
    [false, true, false, [TYPE, ADD, `Updates off: ${TYPE}`, OK]],
    [false, true, true, [LIST, ADD, `Updates off: ${LIST}`, OK]],
    [true, false, false, [NONE, NONE, GONE, GONE]],
    [true, false, true, [NONE, NONE, GONE, GONE]],
    [true, true, false, [TYPE, ADD, OK, OK]],
    [true, true, true, [ADD, ADD, OK, OK]],
  ];
  const id = 'rtl/textarea', at = (await shim.variables.getLocalVariableCollectionsAsync()).find((c: any) => c.name === 'script'), modes = at.modes;
  const bare = { ...base, rtlComponents: undefined } as BrandInput, lists = withRtl(['textarea']), without = withRtl([]);
  const file = (saved: boolean, arabic: boolean): void => {
    persistInput(root as never, saved ? lists : arabic ? without : bare);
    at.modes = arabic ? modes : modes.filter((m: any) => m.name !== 'arabic');
  };
  // Every right-to-left set goes, so what is queued is the file's only sign of one.
  const clear = async (): Promise<boolean> => {
    for (const p of pages) for (const n of p.children.filter(inBlock)) leave(n);
    await send({ type: 'file-sets-request' }, ['file-sets']);   // the queue is held against the last read's sets
    for (let i = 0; i < 50; i++) {
      if ((await send({ type: 'add-queue', ids: [id], on: true }, ['add-queue']))?.queued?.includes(id)) return true;
      await new Promise((res) => realTimeout(res, 20));
    }
    return false;
  };
  const shown = async (loaded: BrandInput, theme: boolean): Promise<string> => {
    const input = brandFor(theme, loaded);
    const m = await send({ type: 'file-sets-request', ...(input ? { input } : {}) }, ['file-sets']);
    const s = reduce(initialHostSession(), toHostMessage({ pluginMessage: m })!), f = s.fileSets!, cat = panelCatalog(providedCatalog()!, loaded.rtlComponents ?? []);
    const rows = [
      ...queuedOf(cat, f, s.addQueue).filter((x) => x === id).map((x) => waitsForTheme(f, x, theme) ?? ADD),
      ...offRowsOf(cat, f).filter((x) => x.id === id).map((x) => `Updates off: ${x.line}`),
      ...dueSetsOf(cat, f).filter((x) => x === id).map(() => 'due'),
      ...(f.present.includes(id) && cat.some((e) => e.id === id) && f.due[id]?.state === 'current' ? [OK] : []),
    ];
    return rows.join(' + ') || NONE;
  };
  for (const [saved, loaded, arabic, [out, inn, outHeld, inHeld]] of CASES) {
    const brandOn = loaded ? lists : without;
    const name = `K saved brand ${saved ? 'lists' : 'doesn\'t list'} it, loaded brand ${loaded ? 'does' : 'doesn\'t'}, ${arabic ? '' : 'no '}Arabic type`;
    const queued = await clear();
    file(saved, arabic);
    const a = await shown(brandOn, false), b = await shown(brandOn, true);
    ok(queued && a === out && b === inn, `${name}, queued and not in the file: Theme out "${a}", Theme in "${b}"`);
    if (loaded) {
      const r = await build(id);
      ok(clean(r) === (out === ADD) && (out === ADD) === !!setOf(id), `${name}: with Theme out, a build ${out === ADD ? 'adds it' : 'would fail, so the row holds it'} (${r?.headline})`);
      await clear();
    }
    // Theme's own step stores the loaded brand and writes its type before the sets are built.
    file(true, true);
    const r = await build(id);
    ok(clean(r) && !!setOf(id), `${name}: ${loaded ? 'once Theme has run, a build adds it' : 'fixture, the set is in the file'} (${r?.headline})`);
    file(saved, arabic);
    const c = await shown(brandOn, false), d = await shown(brandOn, true);
    ok(c === outHeld && d === inHeld, `${name}, in the file: Theme out "${c}", Theme in "${d}"`);
  }
  file(true, true);
}

console.log('\nL. a component renamed since the file was built (#6529)');
{
  /* `main.ts` reads the engine's own ledger, so this file's rename is put there while it runs. Both sets and their records are
   * under the old name, as an older build left them. */
  const [now, was] = ['textarea', 'old-area'];
  ok(clean(await build(now)) && clean(await build(`rtl/${now}`)), 'L fixture: the file holds both sets');
  const ledger = COMPONENT_RENAMES as ComponentRename[], ids: Record<string, unknown> = {};
  ledger.push({ def: was, kind: 'def', to: now, issue: 6529 });
  for (const at of ['', 'rtl/']) {
    const set = setOf(`${at}${now}`) as any;
    ids[at] = set.id;
    set.name = `${at}${was}`;
  }
  const records = Object.fromEntries(Object.entries(readLedger(root as never)).map(([id, e]) => [/^(rtl\/)?textarea$/.test(id) ? id.replace(now, was) : id, e]));
  for (const k of [...sharedData.keys(), ...pluginData.keys()]) if (k.includes(LEDGER_KEY)) { sharedData.delete(k); pluginData.delete(k); }
  recordSets(root as never, records);
  ok(!!(readLedger(root as never) as any)[`rtl/${was}`] && !(readLedger(root as never) as any)[`rtl/${now}`], 'L fixture: and records both under the old name');
  const count = (): number => pages.flatMap((p) => p.children).filter((n) => n.type === 'COMPONENT_SET').length, before = count();
  const f = await send({ type: 'file-sets-request' }, ['file-sets']);
  for (const at of ['', 'rtl/']) ok(f?.present?.includes(`${at}${now}`) && !f.present.includes(`${at}${was}`) && f.due?.[`${at}${now}`]?.state !== 'off', `L ${at}${now}: read as present, under its name today (${JSON.stringify(f?.due?.[`${at}${now}`])})`);
  const own = pages.find((p) => p.children.some((n) => n.name === `rtl/${was}`))!;
  ok(isRtlNode(setOf(`rtl/${was}`) as never) && own.children.filter((n) => data(n, 'headerFor') === 'rtl').length === 1, 'L its right-to-left set still belongs to the block under the header');
  const u = await update([now, `rtl/${now}`]);
  for (const at of ['', 'rtl/']) ok((setOf(`${at}${now}`) as any)?.id === ids[at] && !setOf(`${at}${was}`), `L ${at}${now}: the update renames the set it found (${said(u)})`);
  ok(count() === before, `L and none is built beside it (${count()} sets, ${before} before)`);
  const again = await build(`rtl/${now}`);
  ok(/already built/.test(String(again?.headline)) && count() === before, `L nor by a build after (${again?.headline})`);
  // Off the list, one under the old name is named as any other is.
  (setOf(`rtl/${now}`) as any).name = `rtl/${was}`;
  persistInput(root as never, withRtl(['text-field']));
  const off = await send({ type: 'file-sets-request' }, ['file-sets']);
  ok(JSON.stringify(off?.due?.[`rtl/${now}`]) === '{"state":"off","by":"list"}', `L one the brand doesn't list is named, not lost (${JSON.stringify(off?.due?.[`rtl/${now}`])})`);
  // #6653: and a brand saved before the rename, which lists the component by its old id, still lists it. Written as an older build left it.
  const rows = DEF_RENAMES as DefRename[];
  rows.push({ def: was, kind: 'def', to: now, issue: 6653 });
  root.setSharedPluginData('prism3', 'brandInput', JSON.stringify({ v: PERSIST_VERSION, input: withRtl(['text-field', was]) }));
  const old = await send({ type: 'file-sets-request' }, ['file-sets']);
  ok(!!old?.present && old.due?.[`rtl/${now}`]?.state !== 'off', `L one the brand lists by its old id is still its own (${JSON.stringify(old?.due?.[`rtl/${now}`] ?? old?.headline)})`);
  rows.pop();
  ledger.pop();
}

console.log('\nM. usage sheets and specs after a right-to-left set has landed (#6802)');
{
  persistInput(root as never, brand);
  const page = pageNamed('Text field');
  for (const n of [...page.children]) leave(n);
  const panels = (): Node[] => page.children.filter((n) => /"state":"live"/.test(data(n, 'docPanel')));
  const box = (n: Node) => [Number(n.x), Number(n.y), Number(n.x) + Number(n.width), Number(n.y) + Number(n.height)] as const;
  const over = (): string => page.children.filter(inBlock).flatMap((b) => panels().filter((r) => { const [a, c] = [box(b), box(r)]; return a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1]; }).map(() => b.name)).join();
  const places = (): string => JSON.stringify(page.children.filter(inBlock).map((n) => [n.name, n.x, n.y]));
  await build('text-field');
  const set = setOf('text-field') as any, tall = shim.createFrame() as any;
  tall.name = 'Our tall sheet';
  page.appendChild(tall);
  tall.x = set.x; tall.y = set.y + set.height + 160;
  tall.resize(900, 5000);
  // Something on the left too, so that the nearest spot with no regard to sheets would be right of the set.
  const left = shim.createFrame() as any;
  left.name = 'Our notes';
  page.appendChild(left);
  left.x = Number(set.x) - 3600; left.y = Number(set.y) - 1000;
  left.resize(3400, 7000);
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null, specs: { choice: 'all', list: [] } } }, ['doc-settings']);
  ok(clean(await build('rtl/text-field')), 'M the right-to-left set builds');
  // Its sheets go under the set, running right, and its specs to the right of those (#4488).
  const rightmost = Math.max(...page.children.filter(inBlock).map((n) => box(n)[2]));
  ok(rightmost <= Number(set.x) - 160, `M it lands left of its component, where no sheet row reaches (${rightmost}, component at ${set.x})`);
  const was = places();
  for (const n of panels()) leave(n);
  const b = await build('text-field');
  ok(panels().length === 1 && over() === '' && places() === was, `M the usage sheet drawn next lies over none of it, and nothing moves (${panels().length}, ${over() || 'clear'}, ${said(b)})`);
  answerSheets(shim.ui);
  const specs = await send({ type: 'draw-specs' }, ['component-update-result', 'component-result', 'panels-result', 'spec-result']).catch((e) => ({ error: String(e) }));
  const sheet = page.children.find((n) => data(n, 'specPanel') !== '');
  ok(!!sheet && !/sits where the sheet goes/.test(JSON.stringify(specs)) && places() === was, `M and Draw specs has its place too (${JSON.stringify(specs).slice(0, 200)})`);

  // One somebody has put under the component, where the sheets go: it stays, and they go below it.
  for (const n of [...panels(), tall]) leave(n);
  const block = page.children.filter(inBlock), mirrored = setOf('rtl/text-field') as any;
  const [dx, dy] = [Number(set.x) - Number(mirrored.x), Number(set.y) + Number(set.height) + 300 - Number(mirrored.y)];
  for (const n of block) { n.x = Number(n.x) + dx; n.y = Number(n.y) + dy; }
  const put = places();
  const h = await build('text-field'), low = Math.max(...page.children.filter(inBlock).map((n) => box(n)[3]));
  ok(panels().length === 1 && over() === '' && places() === put && Number(panels()[0]!.y) >= low + 160, `M a set put where the sheets go keeps its place, and they are drawn below it (${panels()[0]?.y} under ${low}, ${over() || 'clear'}, ${said(h)})`);
}

console.log('\nN. three places a right-to-left set can be caught (#6815)');
{
  persistInput(root as never, brand);
  const panel = (page: ShimPage): Node | undefined => page.children.find((n) => /"state":"live"/.test(data(n, 'docPanel')));
  const places = (ns: Node[]): string => JSON.stringify(ns.map((n) => [n.name, n.x, n.y]));
  const unit = (page: ShimPage, name: string): Node[] => { const set = page.children.find((n) => n.name === name)!; return page.children.filter((n) => n === set || data(n, 'furniture').includes(`"set":"${(set as any).id}"`)); };
  const shift = (ns: Node[], x: number, y: number): void => { const [dx, dy] = [x - Math.min(...ns.map((n) => Number(n.x))), y - Math.min(...ns.map((n) => Number(n.y)))]; for (const n of ns) { n.x = Number(n.x) + dx; n.y = Number(n.y) + dy; } };
  const field = pageNamed('Text field'), clear = (page: ShimPage): void => { for (const n of [...page.children]) leave(n); };

  // 1. One somebody has put below the component, where its sheets go.
  clear(field);
  await build('text-field');
  await build('rtl/text-field');
  const set = setOf('text-field') as any, lowest = (page: ShimPage): number => Math.max(...page.children.filter(inBlock).map((n) => Number(n.y) + Number(n.height)));
  // #7009: a right-to-left set is seated with its labels, whose records then hold where it is. Mutation: `seatRtl` moving them
  // without their records → this.
  const stoodAt = (n: Node): { on: string; x: number; y: number } | undefined => JSON.parse(data(n, 'furniture') || 'null')?.as?.at;
  const mirror = setOf('rtl/text-field') as any, marks = unit(field, 'rtl/text-field').map(stoodAt).filter((a) => !!a);
  ok(marks.length > 0 && marks.every((a) => a!.x === mirror.x && a!.y === mirror.y), `N each of the ${marks.length} labels of a seated right-to-left set records where the set is (${mirror.x},${mirror.y}; ${JSON.stringify(marks[0])})`);
  shift(field.children.filter(inBlock), set.x + 40, set.y + set.height + 160);
  leave(panel(field)!);
  const put = places(field.children.filter(inBlock));
  for (const [how, run] of [['a build', () => build('text-field')], ['an update', () => update(['text-field'])]] as const) {
    const r = await run();
    ok(places(field.children.filter(inBlock)) === put && Number(panel(field)?.y) >= lowest(field) + 160, `N ${how} moves no right-to-left set below its component, and draws the sheets under it (${panel(field)?.y} under ${lowest(field)}, ${said(r)})`);
    leave(panel(field)!);
  }

  // 2. A person's own small component, far to the left and far below, and in nobody's row.
  clear(field);
  await build('text-field');
  const left = setOf('text-field') as any, theirs = shim.createComponent() as any;
  theirs.name = 'Our chip';
  field.appendChild(theirs);
  theirs.resize(80, 40); theirs.x = left.x - 20000; theirs.y = left.y + 9000;
  await build('rtl/text-field');
  const at = Math.min(...field.children.filter(inBlock).map((n) => Number(n.x)));
  ok(at > Number(left.x) - 4000 && at < Number(left.x), `N a component of theirs far off doesn't send the new set out to it (${at}, component at ${left.x}, theirs at ${theirs.x})`);

  // 3. A set the component now lies over, and another it doesn't.
  const boxes = pageNamed('Checkbox');
  clear(boxes);
  await build('checkbox-row');
  await build('checkbox-group');
  await build('rtl/checkbox-group');
  const row = setOf('checkbox-row') as any, old = unit(boxes, 'rtl/checkbox-row');
  shift(old, row.x + 40, row.y + row.height - 20);
  const was = old.map(stoodAt);
  const [wasOld, wasNew] = [places(old), places(unit(boxes, 'rtl/checkbox-group'))], far = settleRtl(boxes);
  ok(far > 0 && places(old) !== wasOld && places(unit(boxes, 'rtl/checkbox-group')) === wasNew, `N a component that grew over one right-to-left set moves that one, and not the other (${far}, ${places(unit(boxes, 'rtl/checkbox-group')) === wasNew ? 'the other stayed' : 'both moved'})`);

  // #7009: and its labels' records move as far. Mutation: `settleRtl` moving them without → this.
  ok(old.some((n) => stoodAt(n)) && old.every((n, i) => !was[i] || (stoodAt(n)!.y === was[i]!.y + far && stoodAt(n)!.x === was[i]!.x)), `N the labels of the set that moved record a place ${far} lower (${JSON.stringify([was.find((a) => a), old.map(stoodAt).find((a) => a)])})`);

  // 4. Update file moves a component's sheets out of the way of a set beside it, though that component isn't in the run (#4488).
  for (const n of boxes.children.filter(inBlock)) leave(n);
  const sheets = panel(boxes) as any, group = setOf('checkbox-group') as any;
  shift(unit(boxes, 'checkbox-group'), row.x, sheets.y + 200);
  leave(unit(boxes, 'checkbox-group').find((n) => n !== group)!);
  const low = Number(group.y) + Number(group.height), r = await update(['checkbox-group']);
  ok(panel(boxes) === sheets && Number(sheets.y) >= low + 160, `N a set that reaches another component's sheets in an update moves them (${sheets.y} under ${low}, ${said(r)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
