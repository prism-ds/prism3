/**
 * #3308 (Q3308.4 A) — THE COVER AND ABOUT THIS LIBRARY ON A FIRST RUN, THROUGH THE REAL `main.ts`, UNDER THE STRICT HOST.
 *
 *   npx tsx apps/plugin/test-update-cover.ts
 *
 * The owner's first run never drew the cover or About this library: Set up file, the run's first step, says "the file has
 * no brand yet. Run Update file with Theme ticked, then it draws the cover", and nothing after Theme in the same run drew
 * it. The owner chose A: a run that includes Set up file and Theme ends by drawing both. The panel's run ends with a
 * `cover` step (`stepsOf`), which is the in-place update over no sets: its check (`update-check-request`, no defs), then
 * its apply (`update-sets`, no defs, the check's hash), whose finish draws the cover and About this library.
 *
 *   1. `steps`: on a fresh file the checklist's default ticks (Set up file, Theme, Style guides) run `cover` last; with
 *      Theme unticked, or on a file already set up, there is no `cover` step.
 *   2. `run`: on a fresh file, Set up file then Theme, as the run posts them, then a queued set, then the `cover` step's
 *      two posts. Before it, the Cover page holds neither frame, and Set up file said why. After it, the Cover page
 *      holds the cover and About this library, and the step's verdict is ok.
 *   3. `add` (#5414, #5415): a new file has no cover until one is added in Docs, and Update file says so of none; added, its
 *      row is listed until it is drawn; a held row leaves it; an older file's own cover counts as added.
 *   4. `edited` (#5899): About this library with a link, an annotation or any other hand edit on it is kept aside, whether
 *      this version drew it or an earlier one did.
 *
 * THE HOST is #3323's (`test-update-owner-run.ts`): the shared component shim with its strict default (#3215), a fresh
 * file's pages added as properties the host lacks, and the shim's own `liveRoot` search over every page (`pages`).
 *
 * INDEPENDENCE (docs/34): the frames are read off the shim's Cover page by their names, typed here as literals; the
 * steps are literals.
 *
 * MUTATIONS, each failing by name: `stepsOf` with no `cover` step → `steps/fresh` and the chrome arm; the `cover` step
 * posting nothing (`startStep`) → the chrome arm.
 */
import { makeShim } from './component-shim';
import { envelope } from './agent-snippets';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { defaultTicks, stepsOf } from '../studio/src/state/update-file';
import { catalogOf, CATALOG_SWAP_TARGET } from '../studio/src/state/component-catalog';
import { leafForDef } from './src/file-taxonomy';
import { persistInput } from './src/persist-figma';
import { aboutDue } from './src/about-frame';
import { fingerprintOf } from './src/style-guide';
import { themePlans } from './src/apply-theme';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

/* ── the host: the strict shim, a fresh file's one page, and the UI channel ─────────────────────────────────────── */

type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; parent: unknown; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown };
const pages: ShimPage[] = [];
let pageSeq = 0;
/** Take `c` out of whatever holds it now, as Figma does when a node is appended elsewhere. */
const detach = (c: Node): void => { const p = c.parent as { children?: Node[] } | null | undefined; const i = p?.children?.indexOf(c) ?? -1; if (i >= 0) p!.children!.splice(i, 1); };
const mkPage = (divider: boolean): ShimPage => {
  const p: ShimPage = {
    id: `PAGE:${++pageSeq}`, name: divider ? '---' : '', type: 'PAGE', isPageDivider: divider, parent: null, children: [],
    appendChild(c) { detach(c); this.children.push(c); c.parent = this as unknown as Node; },
    insertChild(at, c) { detach(c); c.parent = this as unknown as Node; this.children.splice(Math.max(0, Math.min(at, this.children.length)), 0, c); },
    findOne(pred) { return this.children.find(pred) ?? null; },
  };
  pages.push(p);
  return p;
};
const first = mkPage(false);
first.name = 'Page 1';
const posted: any[] = [];
// The file after the run's Theme step: every variable and style a set binds under the example brand (the owner's) is in
// it, so a miss is a real one, not a theme the shim never applied.
const brand = Object.values(exampleBrands as Record<string, unknown>)[0] as BrandInput;
const plans = componentDefs.flatMap((d) => [d, materializeForBrand(d, brand)]).flatMap((d) => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }));
// No opt-out: the strict host (#3215). `page` is the current page, where the shim's own `currentPage` appends.
/** The shim's options, which it reads at each call, so a run can refuse the saved version (#6016). */
const opts = {
  vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
  // …and every text style the theme makes, which `_Doc-block` takes (`title/…`, `body/…`, `label/…`).
  styles: [...new Set([...plans.flatMap((p) => planTextStyles(p.root)), ...themePlans(brand).textPlan.map((r) => r.name)])],
  effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
  page: first, pages: () => pages, liveRoot: true, liveComponents: true, identities: true } as Parameters<typeof makeShim>[0] & object;
const shim = makeShim(opts) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>();
const sharedData = new Map<string, string>();
// What a document has and the shim's root does not: its pages and its data. Each is a property the root lacks.
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'fresh file', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(index, pages.length)), 0, child); child.parent = root; },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); child.parent = root; },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { sharedData.set(`${ns}:${k}`, v); },
  getPluginData: (k: string) => pluginData.get(k) ?? '',
  setPluginData: (k: string, v: string) => { pluginData.set(k, v); },
});
for (const p of pages) p.parent = root;
const empty = async () => [];
// What the host has and the shim does not. Each is a property the host lacks, so none is a patch.
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  createPage: () => { const p = mkPage(false); p.parent = root; return p; },
  createPageDivider: () => { const p = mkPage(true); p.parent = root; return p; },
  // Figma's `createComponent`, as the shim makes a component: Set up file builds the file's templates.
  createComponent: () => shim.createComponentFromNode(shim.createFrame()),
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty,
  getLocalPaintStylesAsync: empty,
  getLocalGridStylesAsync: empty,
});
// No collections, as a file with no theme: the style-guide tables are read from them (#6134).
(shim.variables as unknown as Record<string, unknown>).getLocalVariableCollectionsAsync = empty;
const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_DEV = false; g.PRISM3_BUILD = '2026-11-02T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

const mainModule = await import('./src/main');

const realTimeout = globalThis.setTimeout;
/** Post `msg` ONCE, as the panel does, and return its first answer: a message of one of `kinds`, or `refused`. */
const send = async (msg: unknown, kinds: readonly string[], ms = 120_000): Promise<any> => {
  posted.length = 0;
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage(msg);
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) return r;
    await new Promise((res) => realTimeout(res, 2));
  }
  return null;
};
const said = (r: any): string => (r ? JSON.stringify({ type: r.type, ok: r.ok, completed: r.completed, headline: r.headline ?? r.message }) : 'no answer in 120 s');


const placeOf = (id: string) => { const at = leafForDef(id); return at ? { page: at.leaf.page, section: at.section.header } : null; };
const catalog = catalogOf(componentDefs, (d) => figmaAnatomySet(d, { swapTarget: CATALOG_SWAP_TARGET }), placeOf);
const coverPage = () => pages.find((p) => p.name === 'Cover');
const frameOn = (name: string): boolean => !!coverPage()?.children.some((n) => n.name === name);

console.log('The cover and About this library on a first run (#3308 Q3308.4 A)');

const fixedOn = (o: object, k: string): boolean => { const d = Object.getOwnPropertyDescriptor(o, k); return !!d && typeof d.value === 'function' && d.writable === false && d.configurable === false; };
ok(fixedOn(shim, 'getNodeByIdAsync') && fixedOn(root, 'findAllWithCriteria'), 'fixture: the strict host: the host\'s and the root\'s methods are fixed');

/* ── 1. the steps ─────────────────────────────────────────────────────────────────────────────────────────────── */
{
  const fresh = { present: [], setUp: false, error: null, due: {} };
  const t = defaultTicks(catalog, fresh);
  // #4762 (owner decision B): Style guides are never ticked by default, a fresh file's included.
  ok(JSON.stringify(stepsOf(t, fresh, ['badge'])) === JSON.stringify(['setup', 'theme', 'sets', 'cover']),
    `steps/fresh: a fresh file's run ends with the cover (${stepsOf(t, fresh, ['badge']).join(', ')})`);
  ok(JSON.stringify(stepsOf({ ...t, theme: false }, fresh, ['badge'])) === JSON.stringify(['setup', 'sets']),
    `steps/no theme: with Theme unticked there is no cover step (${stepsOf({ ...t, theme: false }, fresh, ['badge']).join(', ')})`);
  const setUp = { ...fresh, setUp: true };
  // #3422 Q44 A: a set-up file whose variables differ from the brand, so Theme opens ticked.
  const tu = defaultTicks(catalog, setUp, null, { present: [], theme: true, error: null, due: {} });
  ok(JSON.stringify(stepsOf(tu, setUp, [])) === JSON.stringify(['theme']),
    `steps/set up: on a file already set up there is no cover step (${stepsOf(tu, setUp, []).join(', ')})`);
}

/* ── 2. the run ───────────────────────────────────────────────────────────────────────────────────────────────── */
// #5414, #5415. Words and states typed here. Mutations, each failing by name: a record with nothing in it reading as added
// (`storedDocSettingsOf`) → `#5414 new file`; `coverRowNow` ignoring the add → `#5415 no row`; `holdCover` not read by the
// apply → `#5415 held`; `holdsCover` always false → `#5414 older file`; `settleCover` writing nothing → `#5414 deleted later`.
const rowOf = async (): Promise<unknown> => (await send({ type: 'file-sets-request' }, ['file-sets']))?.cover ?? null;
const coverRun = async (extra: object = {}): Promise<any> => {
  const check = await send({ type: 'update-check-request', defs: [], input: brand }, ['update-check']);
  return send({ type: 'update-sets', defs: [], previewHash: check?.previewHash, handEdits: 'keep', input: brand, ...extra }, ['component-update-result']);
};
{
  const fresh = await send({ type: 'file-setup' }, ['file-setup-result']);
  ok(fresh?.ok === true && String(fresh?.summary ?? '').includes('Cover: not drawn, no cover is added in Docs') && !frameOn('Cover'),
    `#5414 new file: Set up file draws no cover, and says none is added (${JSON.stringify(String(fresh?.summary ?? '').split('\n').find((l) => l.startsWith('Cover')))})`);
  ok(await rowOf() === null, '#5415 no row: with no cover added, Update file is told of none');
  await send({ type: 'doc-settings-save', settings: { panels: false, cover: true, styleGuide: null }, add: 'new' }, ['doc-settings']);
  const row = await rowOf();
  ok(row === 'missing', `#5415 row: once added, Update file is told there is a cover to draw (${JSON.stringify(row)})`);
}
{
  const setup = await send({ type: 'file-setup' }, ['file-setup-result']);
  ok(setup?.ok === true && String(setup?.summary ?? '').includes('Cover: the file has no brand yet. Run Update file with Theme ticked, then it draws the cover.'),
    `run: Set up file, first, has no brand to draw the cover with, and says so (${said(setup)})`);
  // Theme: the shim holds the variables and styles the sets bind already (above), but cannot take Apply Theme's own
  // writes, so the brand is stored as Apply Theme stores it (`persistInput`, the record `drawCover` reads).
  persistInput(root as unknown as Parameters<typeof persistInput>[0], brand);
  const set = await send({ type: 'build-components', def: 'badge' }, ['component-result']);
  ok(set?.type === 'component-result' && set.completed === true, `run: the queued set is built (${said(set)})`);
  ok(!!coverPage() && !frameOn('Cover') && !frameOn('About this library'), `run: before the cover step, the Cover page holds neither the cover nor About this library (${(coverPage()?.children ?? []).map((n) => n.name).join(', ') || 'empty'})`);
  // #5415: with its row held, the run's last step draws About this library and leaves the cover.
  // #6819: 11 PM on December 27 where the person is, already December 28 in UTC.
  const Real = Date, zone = process.env.TZ;
  process.env.TZ = 'America/Los_Angeles';
  globalThis.Date = class extends Real { constructor(...a: unknown[]) { super(...((a.length ? a : ['2026-12-28T07:00:00Z']) as [string])); } } as DateConstructor;
  const heldRun = await coverRun({ holdCover: true });
  globalThis.Date = Real;
  if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
  const words = (n: any): string => `${typeof n?.characters === 'string' ? n.characters : ''} ${(n?.children ?? []).map(words).join(' ')}`;
  // The value after the "Updated" label: the frame holds release dates too.
  const dated = /Updated\s+(\d{4}-\d{2}-\d{2})/.exec(words(coverPage()?.children.find((n) => n.name === 'About this library')).replace(/\s+/g, ' '))?.[1];
  ok(dated === '2026-12-27', `run/date: About this library is dated where the person is, not in UTC (${dated})`);
  ok(heldRun?.ok === true && !frameOn('Cover') && frameOn('About this library') && await rowOf() === 'missing',
    `#5415 held: with the Cover row held, the run draws no cover, and the row is still listed (${said(heldRun)})`);
  // The file says the same of Set up file with the row held, in its own words, now that it holds a brand to draw with.
  // (mutation: `|| held` dropped, or its words the "none added" ones → `#5415 held: Set up file`)
  const heldSetup = await send({ type: 'file-setup', holdCover: true }, ['file-setup-result']);
  ok(heldSetup?.ok === true && !frameOn('Cover') && String(heldSetup?.summary ?? '').includes('Cover: not drawn, held for a later update.'),
    `#5415 held: Set up file draws no cover, and says it is held (${JSON.stringify(String(heldSetup?.summary ?? '').split('\n').find((l) => l.startsWith('Cover')))})`);
  // #5799 review: a save of anything else says nothing of the cover (null), and leaves the file's answer, on or off. An agent's
  // too. (mutations: null saved as off → `#5414 other saves`; `panelsAdd` sending the cover it last read → `… an agent's add`)
  const cov = (): unknown => JSON.parse(sharedData.get('prism3:prism3:docSettings')!).coverAdded;
  const answers: unknown[] = [];
  for (const on of [false, true]) {
    await send({ type: 'doc-settings-save', settings: { panels: false, cover: on, styleGuide: null } }, ['doc-settings']);
    const r = await send({ type: 'doc-settings-save', settings: { panels: false, cover: null, styleGuide: { tables: null } } }, ['doc-settings']);
    answers.push(cov(), r?.settings?.cover);
  }
  ok(JSON.stringify(answers) === '[false,false,true,true]', `#5414 other saves: a save with no answer for the cover keeps the file's, off then on (${JSON.stringify(answers)})`);
  // The cover step, as the panel posts it: the check over no sets, then the apply with its hash.
  const check = await send({ type: 'update-check-request', defs: [], input: brand }, ['update-check']);
  ok(check?.type === 'update-check' && typeof check.previewHash === 'string' && check.previewHash !== '' && !check.error,
    `run: the cover step's check answers with a hash (${JSON.stringify({ hash: check?.previewHash, error: check?.error })})`);
  // #6692: Cover as an earlier version left it, in a color of the person's own: no mark. Mutation: `setPageCanvas` dropped from the About-only path.
  let mark = '';
  Object.assign(coverPage()!, { getSharedPluginData: (_: string, k: string) => (k === 'pageCanvas' ? mark : ''), setSharedPluginData: (_: string, k: string, v: string) => { if (k === 'pageCanvas') mark = v; } });
  const apply = await send({ type: 'update-sets', defs: [], previewHash: check?.previewHash, handEdits: 'keep', input: brand }, ['component-update-result']);
  // #6714: the apply over the cover alone reads no Stop once it draws, and says so, so the panel's Stop can rest.
  // MUTATION: the cover-only path's `finish` reading dropped → `#6714 cover`.
  const readings = posted.filter((m) => m?.type === 'run-progress' && m.run === 'update').map((m) => `${m.phase} ${m.done}/${m.total}`);
  ok(readings.at(-1) === 'finish 0/0', `#6714 cover: the cover step's apply ends its readings with finishing (${readings.join(', ')})`);
  ok(apply?.type === 'component-update-result' && apply.ok === true, `run: the cover step's apply answers ok (${said(apply)}; ${JSON.stringify(apply?.lines)})`);
  ok(frameOn('Cover') && frameOn('About this library'),
    `run: the run ends with the cover and About this library on the Cover page (${(coverPage()?.children ?? []).map((n) => n.name).join(', ') || 'empty'})`);
  ok(await rowOf() === null, '#5415 drawn: once the cover is drawn, its row goes');
  ok(mark !== '', '#6692 canvas: a run that only draws the cover marks the page, so a white set on it later stays');
  // #6883: the same step with Cover still on the earlier white. Mutation: `painted` left off `applyVerdict` → by name.
  mark = '';
  Object.assign(coverPage()!, { backgrounds: [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 1, b: 1 } }] });
  const white = await send({ type: 'update-check-request', defs: [], input: brand }, ['update-check']);
  const ran = await send({ type: 'update-sets', defs: [], previewHash: white?.previewHash, handEdits: 'keep', input: brand }, ['component-update-result']);
  ok(ran?.canvas === 1 && ran.ok === true && String(ran.headline).includes('1 page recolored') && apply.canvas === undefined, `#6883 canvas: a run of the cover step alone that sets a page's canvas color posts how many, and one that sets none doesn't (${ran?.canvas}; ${said(ran)})`);
}

/* ── 2b. part of it refused (#6016) ───────────────────────────────────────────────────────────────────────────── */
{
  // The Cover page refuses every new frame, so neither the cover nor About this library is drawn. Then it refuses the version a set
  // on a former page is moved under. Expected headlines are DRAFT words typed here. Mutations, each failing by name:
  // `refused` left off the cover's catch in `finishAbout` → `#6016 cover`; `framesClause` dropped → `#6016 cover`; `partly`
  // always false → `#6016 setup, sets` and `#6016 setup, cover`; `completed` dropped → both.
  const off = (name: string): void => { const p = coverPage()!; const i = p.children.findIndex((n) => n.name === name); if (i >= 0) p.children.splice(i, 1); };
  off('Cover');
  const cp = coverPage()!, put = cp.appendChild, seat = cp.insertChild;
  let refuseFrames = false;
  const no = (): never => { throw new Error('in appendChild: refused'); };
  cp.appendChild = (c) => (refuseFrames ? no() : put.call(cp, c));
  cp.insertChild = (i, c) => (refuseFrames ? no() : seat.call(cp, i, c));
  await rowOf();
  refuseFrames = true;
  const run = await coverRun();
  refuseFrames = false;
  ok(run?.ok === false && run.completed === true && run.headline === '⚠ Cover not drawn' && (run.causes ?? []).some((c: any) => c.kind === 'warn' && /Cover: not updated, Figma refused the write/.test(c.reasons.join())) && !frameOn('Cover'),
    `#6016 cover: a refused cover is a warning with its cause, never "already up to date" (${said(run)}, ${JSON.stringify(run?.causes)})`);
  ok(await rowOf() === 'missing', '#6016 cover, still due: its row is listed again');
  refuseFrames = true;
  const sc = await send({ type: 'file-setup' }, ['file-setup-result']);
  refuseFrames = false;
  ok(sc?.ok === false && sc.completed === true && sc.headline === '⚠ file partly set up' && /Figma refused the write/.test(sc.summary), `#6016 setup, cover: so is one Set up file couldn't draw, and the setup still completes (${said(sc)})`);
  const again = await coverRun();
  ok(again?.ok === true && frameOn('Cover'), `#6016 cover, repaired: the next run draws it (${said(again)})`);
  // About this library alone (mutation: `refused` left off its catch in `finishAbout` → `#6016 about`).
  off('About this library');
  refuseFrames = true;
  const ab = await coverRun();
  refuseFrames = false;
  ok(ab?.ok === false && ab.completed === true && ab.headline === '⚠ About this library not drawn' && (ab.causes ?? []).some((c: any) => c.kind === 'warn' && /Figma refused the write/.test(c.reasons.join())) && !frameOn('About this library'),
    `#6016 about: a refused About this library is a warning with its cause too (${said(ab)}, ${JSON.stringify(ab?.causes)})`);
  const ab2 = await coverRun();
  ok(ab2?.ok === true && frameOn('About this library'), `#6016 about, repaired: the next run draws it (${said(ab2)})`);
  // A set on a former page, Image under its old page (#4113).
  const old = mkPage(false) as ShimPage; old.name = '↳ Image Placeholder'; old.parent = root; (root.children as unknown[]).push(old);
  const built = await send({ type: 'build-components', def: 'image' }, ['component-result']);
  const set = pages.flatMap((p) => p.children).find((n) => n.type === 'COMPONENT_SET' && n.name === 'image') as Node;
  if (!set) throw new Error(`premise: Image is built (${said(built)})`);
  detach(set); (set as { parent?: unknown }).parent = old; old.children.push(set);
  opts.refuseVersion = true;
  const s1 = await send({ type: 'file-setup' }, ['file-setup-result']);
  opts.refuseVersion = false;
  ok(s1?.ok === false && s1.completed === true && s1.headline === '⚠ file partly set up' && /Sets not moved to their pages/.test(s1.summary) && set.parent === old,
    `#6016 setup, sets: a version Figma refused leaves the set where it was, and the setup is a warning (${said(s1)})`);
  const s2 = await send({ type: 'file-setup' }, ['file-setup-result']);
  ok(s2?.ok === true && s2.headline === '✓ file set up' && set.parent !== old, `#6016 setup, repaired: with the version saved, the set moves and the setup is ✓ (${said(s2)})`);
}

/* ── 3. a file an older version set up, and an agent ──────────────────────────────────────────────────────────── */
{
  const DOCS = 'prism3:docSettings';
  const older = (value: object | null): void => { sharedData.delete(`prism3:${DOCS}`); pluginData.delete(DOCS); if (value) sharedData.set(`prism3:${DOCS}`, JSON.stringify(value)); };
  const removeCover = (): void => { const p = coverPage()!; p.children.splice(p.children.findIndex((n) => n.name === 'Cover'), 1); };
  // Its record is an older plugin's: a switch, on, which never meant someone chose a cover.
  // Usage panels are decided in it, so only the cover's own rule can keep the cover's answer.
  older({ panels: false, panelsAdded: false, cover: true, styleGuide: null });
  await rowOf();
  const told = posted.filter((m) => m?.type === 'doc-settings').at(-1)?.settings;
  ok(told?.cover === true && !JSON.parse(sharedData.get(`prism3:${DOCS}`)!).coverAdded, `#5414 older file: its cover counts as added, and reading it writes nothing (${JSON.stringify(told)})`);
  await coverRun();
  removeCover();
  ok(await rowOf() === 'missing', '#5414 deleted later: after its next run, a cover deleted by hand is listed to be drawn again');
  // An agent's update-file says the same, and its confirm draws it.
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'agent-link', on: true });
  const agent = async (args: object): Promise<any> => {
    const id = `cover-${Math.random()}`;
    return (await send({ type: 'agent-command', command: envelope('update-file', args, id) }, ['agent-result']))?.result;
  };
  const dry = (await agent({}))?.result?.data?.updateFile;
  const run = await agent({ confirm: true, previewHash: dry?.previewHash });
  ok(dry?.groups?.cover === 'missing' && run?.ok === true && frameOn('Cover') && (await agent({}))?.result?.data?.updateFile?.groups?.cover === null,
    `#5415 agent: update-file lists the cover as the panel does, and its confirm draws it (${JSON.stringify({ groups: dry?.groups, ok: run?.ok, error: run?.error })})`);
  // An older file whose cover was gone when the file was last read, then brought back: an agent's add of usage panels keeps
  // the record undecided, so the next read finds the cover.
  const cover = coverPage()!.children.find((n) => n.name === 'Cover')!;
  removeCover();
  older({ panels: false, panelsAdded: false, cover: true, styleGuide: null });
  await rowOf();
  coverPage()!.appendChild(cover);
  await mainModule.ACTIONS.panelsAdd({ post: () => undefined, data: () => undefined } as never);
  const undecided = JSON.parse(sharedData.get(`prism3:${DOCS}`)!);
  await rowOf();
  const back = posted.filter((m) => m?.type === 'doc-settings').at(-1)?.settings;
  ok(undecided.panelsAdded === true && !('coverAdded' in undecided) && back?.cover === true, `#5414 other saves: an agent's add of usage panels never decides an older file's cover (${JSON.stringify(undecided)}, then ${JSON.stringify(back?.cover)})`);
  // An older file whose cover was turned off, or that never had one, gets none.
  older({ panels: true, cover: false, styleGuide: null });
  const off = await rowOf();
  removeCover();
  older({ panels: true, cover: true, styleGuide: null });
  ok(off === null && await rowOf() === null, `#5414 older file, no cover: one with the cover off, or with none drawn, is offered none (${JSON.stringify(off)})`);
}

/* ── 4. "About this library" edited by hand (#5899) ───────────────────────────────────────────────────────────── */
// Each edit is made to a frame Prism3 drew, twice: once recorded as this version records it, and once as a version before
// #5899 did. Then the frame is due (drawn for an earlier engine) and the panel's run redraws it. An edited frame is kept,
// with its edit, and named. The fields and their values are typed here, never read from `about-frame.ts`.
// Mutations, each failing by name: `editedBy` comparing `fingerprintOf` alone → every `#5899 …` edit; `asDrawn` always true
// → `#5899 …, older record`; `ABOUT_FIELDS` without a field → that field's arm; `locked` not carried → `#5899 locked`.
{
  const KEPT = 'About this library (edited)';
  const frames = (name: string): Node[] => coverPage()!.children.filter((n) => n.name === name);
  const walk = (n: Node): Node[] => [n, ...((n.children as Node[] | undefined) ?? []).flatMap(walk)];
  const about = (): any => frames('About this library')[0];
  const rec = (n: any): any => JSON.parse(n.getSharedPluginData('prism3', 'about'));
  const age = async (older: boolean): Promise<any> => {
    for (const k of frames(KEPT)) (k as any).remove();
    const f = about(), r = rec(f);
    // A version before #5899 drew every text in no style, its line height 1.4 times its size, in px (#6684).
    if (older) for (const n of walk(f) as any[]) if (n.type === 'TEXT') Object.assign(n, { textStyleId: '', letterSpacing: { unit: 'PIXELS', value: 0 }, lineHeight: { unit: 'PIXELS', value: Math.round(n.fontSize * 1.4) } });
    f.setSharedPluginData('prism3', 'about', JSON.stringify({ ...r, engine: '0.1.0', ...(older ? { print: await fingerprintOf(f) } : {}) }));
    return f;
  };
  /** The run over a frame `edit` changed: whether it was kept, as it was, and what the check and the result say. */
  const redraw = async (older: boolean, edit: (f: any) => unknown): Promise<{ kept: boolean; there: boolean; lines: string; f: any }> => {
    const f = await age(older);
    await edit(f);
    const lines = ((await coverRun())?.lines ?? []).filter((l: string) => l.startsWith('About this library')).join(' ');
    return { kept: f.name === KEPT && !f.removed && coverPage()!.children.includes(f) && lines.includes(`named "${KEPT}"`), there: !!about() && about() !== f, lines, f };
  };
  const text = (f: any): any => walk(f).find((n) => n.type === 'TEXT');
  // Setting one of these takes the text's style off, as Figma was measured to (#1567, `component-shim.ts`).
  const typed = (f: any, by: object): void => { Object.assign(text(f), by, { textStyleId: '' }); };
  const row = (f: any): any => walk(f).find((n) => n.name === 'Engine');
  // Figma's own answers for a layer nobody has touched, which the stand-in leaves out.
  const real = (f: any): void => {
    for (const n of walk(f) as any[]) {
      Object.assign(n, { rotation: 0, dashPattern: [], boundVariables: n.boundVariables ?? {}, isMask: false, locked: false, exportSettings: [], annotations: [], layoutPositioning: 'AUTO' });
      if (n.type === 'TEXT') Object.assign(n, { hyperlink: null, textDecoration: 'NONE', textCase: 'ORIGINAL', textAlignHorizontal: 'LEFT', textAlignVertical: 'TOP', textTruncation: 'DISABLED', paragraphIndent: 0, listSpacing: 0 });
      else Object.assign(n, { primaryAxisAlignItems: 'MIN', counterAxisAlignItems: 'MIN', layoutGrids: [] });
    }
  };
  for (const older of [false, true]) {
    const how = older ? ', older record' : '';
    // The control: nothing is edited. The older record is read against Figma's own answers for an untouched layer.
    const un = await redraw(older, older ? real : () => undefined);
    ok(!un.kept && un.f.removed === true && un.there && !frames(KEPT).length, `#5899 untouched${how}: a frame nobody edited is replaced, and no copy is left (${un.lines})`);
    const EDITS: [string, (f: any) => unknown][] = [
      ['a link', (f) => { text(f).hyperlink = { type: 'URL', value: 'https://example.com' }; }],
      ['a link on some of the words', (f) => { text(f).hyperlink = Symbol('mixed'); }],
      ['strikethrough', (f) => { text(f).textDecoration = 'STRIKETHROUGH'; }],
      ['underline', (f) => { text(f).textDecoration = 'UNDERLINE'; }],
      ['uppercase', (f) => typed(f, { textCase: 'UPPER' })],
      ['centered text', (f) => { text(f).textAlignHorizontal = 'CENTER'; }],
      ['wider tracking', (f) => typed(f, { letterSpacing: { unit: 'PIXELS', value: 2 } })],
      ['line height', (f) => typed(f, { lineHeight: { unit: 'PIXELS', value: 60 } })],
      ['a paragraph gap', (f) => { text(f).paragraphSpacing = 12; }],
      ['a bulleted list', (f) => { text(f).getStyledTextSegments = () => [{ listOptions: { type: 'UNORDERED' }, indentation: 1 }]; }],
      ['a Dev Mode annotation', (f) => { row(f).annotations = [{ label: 'Ask before publishing' }]; }],
      ['a prototype link', (f) => row(f).setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }])],
      ['a rotated layer', (f) => { row(f).rotation = 4; }],
      ['a layer out of auto layout', (f) => { row(f).layoutPositioning = 'ABSOLUTE'; }],
      ['centered layers', (f) => { row(f).counterAxisAlignItems = 'CENTER'; }],
      ['a dashed line', (f) => { f.dashPattern = [4, 4]; }],
      ['clipping off', (f) => { f.clipsContent = false; }],
      ['a layout guide', (f) => { f.layoutGrids = [{ pattern: 'GRID', sectionSize: 8 }]; }],
      ['an export setting', (f) => { f.exportSettings = [{ format: 'PNG' }]; }],
      ['a bound variable', (f) => { row(f).boundVariables = { itemSpacing: { type: 'VARIABLE_ALIAS', id: 'V:1' } }; }],
      ['a locked layer', (f) => { row(f).locked = true; }],
    ];
    const lost: string[] = [];
    for (const [name, edit] of EDITS) {
      const r = await redraw(older, edit);
      if (!r.kept || !r.there) lost.push(name);
    }
    ok(EDITS.length === 21 && !lost.length, `#5899 kept${how}: each of ${EDITS.length} edits keeps the frame, named "${KEPT}" in the result (lost: ${lost.join(', ') || 'none'})`);
  }
  const l = await redraw(false, (f) => { f.locked = true; });
  ok(!l.kept && about()?.locked === true, `#5899 locked: a locked frame is no edit, and the new one is locked too (${l.lines})`);
  about().locked = false;
  // The check says so before anyone confirms.
  const f = await age(false); text(f).textDecoration = 'STRIKETHROUGH';
  await send({ type: 'update-check-request', defs: [], input: brand }, ['component-update-result', 'update-check']);
  const due = await aboutDue(root as never);
  ok(due?.state === 'stale' && due.edited === true, `#5899 check: the check reads it as edited (${JSON.stringify(due)})`);
}

/* ── 5. Clean up and the cover (#4882, Q-DX9 A) ───────────────────────────────────────────────────────────────── */
// Docs › Cover on None leaves the drawn cover; Clean up offers it while nobody has changed it, and removes it on a confirm.
// Every expectation is typed here: what is offered, what stays, and that nothing goes without the confirm.
// Mutations, each failing by name: `removableCover` not reading the logo slot → `Q-DX9 logo`; `coverClean` not asking
// whether the cover is None → `Q-DX9 kept`; `removableCover` taking the first of two → `Q-DX9 copy`; without its
// `removableCover` not reading the
// layers' fields → `Q-DX9 styled` and `Q-DX9 hand`.
{
  const covers = (): Node[] => (coverPage()?.children ?? []).filter((n) => !!(n as any).getSharedPluginData?.('prism3', 'cover'));
  for (const c of covers()) (c as any).remove();
  // Figma finds a text style by id and holds these on it; the shim has no lookup, and its styles hold a font and a size.
  shim.getStyleByIdAsync = async (id: string) => (await shim.getLocalTextStylesAsync()).find((s: { id: string }) => s.id === id) ?? null;
  for (const st of await shim.getLocalTextStylesAsync()) Object.assign(st, { lineHeight: { unit: 'PERCENT', value: 150 }, letterSpacing: { unit: 'PERCENT', value: 0 }, textCase: 'ORIGINAL' });
  await send({ type: 'doc-settings-save', settings: { panels: false, cover: true, styleGuide: null } }, ['doc-settings']);
  await coverRun();
  const cover = covers()[0] as any;
  if (!cover) throw new Error('premise: a cover is drawn');
  const clean = async (confirm: boolean): Promise<any> => send({ type: 'panels-clean', of: 'cover', confirm }, ['panels-clean-result']);
  const offered = async (): Promise<unknown> => { const r = await clean(false); return { of: r?.of, ok: r?.ok, removable: r?.removable, names: (r?.sets ?? []).map((s: any) => s.name) }; };
  const docsRow = async (): Promise<any> => (await send({ type: 'docs-state-request', seq: 1 }, ['docs-state']))?.state?.cover;
  const NONE = JSON.stringify({ of: 'cover', ok: true, removable: 0, names: [] }), ONE = JSON.stringify({ of: 'cover', ok: true, removable: 1, names: ['Cover'] });

  const keptOn = await clean(true);
  ok(keptOn?.ok === false && covers().length === 1 && JSON.stringify(await offered()) === NONE,
    `Q-DX9 kept: while Docs › Cover is Cover, nothing is offered and a confirm removes nothing (${keptOn?.error})`);
  await send({ type: 'doc-settings-save', settings: { panels: false, cover: false, styleGuide: null } }, ['doc-settings']);
  ok(covers().length === 1, 'Q-DX9 none: choosing None removes nothing');
  ok(JSON.stringify(await offered()) === ONE, `Q-DX9 offered: on None the drawn cover is offered (${JSON.stringify(await offered())})`);
  const row = await docsRow();
  ok(row?.choice === 'none' && JSON.stringify(row?.drawn) === '["cover"]' && row?.stays === undefined, `Q-DX9 row: Docs says it is drawn, and Clean up can take it (${JSON.stringify(row)})`);

  // A logo pasted into its slot is nothing to a redraw, and would be lost with the frame.
  const slot = (cover.children as any[]).find((n) => n.getSharedPluginData('prism3', 'cover-part') === 'logo');
  const logo = shim.createFrame();
  slot.appendChild(logo);
  ok(JSON.stringify(await offered()) === NONE && (await clean(true))?.removed === 0 && covers().length === 1,
    `Q-DX9 logo: a cover with a logo in its slot is not offered and a confirm leaves it (${JSON.stringify(await offered())})`);
  ok((await docsRow())?.stays === true, `Q-DX9 logo row: and Docs says Clean up leaves it (${JSON.stringify(await docsRow())})`);
  logo.remove();

  const words = (cover.children as any[]).find((n) => n.getSharedPluginData('prism3', 'cover-part') === 'brand');
  const was = words.characters;
  words.characters = 'Somebody’s own words';
  ok(JSON.stringify(await offered()) === NONE && (await clean(true))?.removed === 0 && covers().length === 1,
    `Q-DX9 edited: a cover edited by hand is not offered and a confirm keeps it (${JSON.stringify(await offered())})`);
  words.characters = was;
  ok(JSON.stringify(await offered()) === ONE, `Q-DX9 edit undone: with the edit undone it is offered again (${JSON.stringify(await offered())})`);

  const styled: string[] = [];
  for (const [name, on, set, unset] of [['a shadow', cover, { effects: [{ type: 'DROP_SHADOW' }] }, { effects: [] }], ['a fade', cover, { opacity: 0.5 }, { opacity: 1 }], ['rounded corners', cover, { cornerRadius: 24 }, { cornerRadius: 0 }], ['a turned name', words, { rotation: 4 }, { rotation: 0 }]] as const) {
    Object.assign(on, set);
    if (JSON.stringify(await offered()) !== NONE) styled.push(name);
    Object.assign(on, unset);
  }
  ok(!styled.length && JSON.stringify(await offered()) === ONE, `Q-DX9 styled: a shadow, a fade, rounded corners or a turned layer keeps the cover (offered with: ${styled.join(', ') || 'none'})`);

  // #6812's review: hand edits that are not in the fingerprint. Each alone keeps the cover, and undone it is offered again.
  const [name, subtitle, version] = ['brand', 'subtitle', 'version'].map((part) => (cover.children as any[]).find((n) => n.getSharedPluginData('prism3', 'cover-part') === part));
  const handEdits: [string, any, string, unknown][] = [
    ['the version line rewritten', version, 'characters', 'Signed off by us'], ['the version line retyped', version, 'characters', 'v9.9.9'],
    ['the name underlined', name, 'textDecoration', 'UNDERLINE'], ['the name upper-cased', name, 'textCase', 'UPPER'],
    ['the name letter-spaced', name, 'letterSpacing', { unit: 'PIXELS', value: 4 }], ['the name line-spaced', name, 'lineHeight', { unit: 'PIXELS', value: 200 }],
    ['the name re-aligned', name, 'textAlignHorizontal', 'LEFT'], ['the subtitle set at the bottom', subtitle, 'textAlignVertical', 'BOTTOM'],
    ['the cover turned', cover, 'rotation', 7], ['the cover locked', cover, 'locked', true], ['a blend mode', cover, 'blendMode', 'MULTIPLY'],
    ['an export setting', cover, 'exportSettings', [{ format: 'PNG' }]], ['a layout grid', cover, 'layoutGrids', [{ pattern: 'GRID' }]],
    ['a prototype link', name, 'reactions', [{ trigger: { type: 'ON_CLICK' }, actions: [] }]], ['a link on the words', subtitle, 'hyperlink', { type: 'URL', value: 'https://example.com' }],
    ['a locked text', subtitle, 'locked', true], ['mixed underline', name, 'textDecoration', Symbol('figma.mixed')],
    ['a variable mode set on it', cover, 'explicitVariableModes', { 'C:1': 'dark' }], ['a bound width', subtitle, 'boundVariables', { width: { type: 'VARIABLE_ALIAS', id: 'V:1' } }],
    ['the logo slot moved', (cover.children as any[]).find((n) => n.getSharedPluginData('prism3', 'cover-part') === 'logo'), 'x', 4],
  ];
  const lost: string[] = [];
  for (const [what, node, key, value] of handEdits) {
    const had = Object.getOwnPropertyDescriptor(node, key);
    const old = node[key];
    if (had?.configurable) Object.defineProperty(node, key, { configurable: true, enumerable: true, writable: true, value });
    else node[key] = value;
    if (JSON.stringify(await offered()) !== NONE || (await clean(true))?.removed !== 0) lost.push(what);
    if (had?.configurable) Object.defineProperty(node, key, had.get || had.set ? had : { ...had, value: old });
    else if (had) node[key] = old; else delete node[key];
    if (!covers().length) throw new Error(`premise: ${what} removed the cover`);
  }
  ok(!lost.length, `Q-DX9 hand: each of ${handEdits.length} hand edits keeps the cover (offered with: ${lost.join(', ') || 'none'})`);
  ok(JSON.stringify(await offered()) === ONE, `Q-DX9 hand undone: with each undone it is offered again (${JSON.stringify(await offered())})`);

  // An agent has no way to the cover (mutation: `agent-protocol.ts` taking `of: 'cover'` → `Q-DX9 agent`).
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'agent-link', on: true });
  const tried = (await send({ type: 'agent-command', command: envelope('panels-clean', { of: 'cover' }, 'cover-agent') }, ['agent-result']))?.result;
  ok(tried?.ok === false && /args\.of: specs or tables/.test(JSON.stringify(tried)) && covers().length === 1, `Q-DX9 agent: an agent's panels-clean refuses the cover (${JSON.stringify(tried)?.slice(0, 200)})`);

  const copy = shim.createFrame();
  copy.setSharedPluginData('prism3', 'cover', cover.getSharedPluginData('prism3', 'cover'));
  coverPage()!.appendChild(copy);
  ok(JSON.stringify(await offered()) === NONE && (await clean(true))?.removed === 0 && covers().length === 2,
    `Q-DX9 copy: with two covers on the page one is somebody’s, so neither is offered (${JSON.stringify(await offered())})`);
  copy.remove();

  opts.refuseVersion = true;
  const unsaved = await clean(true);
  opts.refuseVersion = false;
  ok(unsaved?.ok === false && unsaved.removed === 0 && covers().length === 1, `Q-DX9 version: a version Figma refuses to save leaves the cover (${unsaved?.error})`);
  const gone = await clean(true);
  ok(gone?.ok === true && gone.removed === 1 && gone.removable === 0 && covers().length === 0 && !!frameOn('About this library'),
    `Q-DX9 removed: a confirm removes the cover and leaves About this library (${JSON.stringify({ ok: gone?.ok, removed: gone?.removed, covers: covers().length })})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
