/**
 * #5198 slice 4 — CLEAN UP REMOVES ONLY WHAT IS CHECKED, THROUGH THE REAL `main.ts`. Clean up's checkbox list holds a row
 * (a style, a collection, a mode of a collection, one set's canvas labels and backdrops), and its delete carries those
 * holds (`prune`'s `hold`). The host removes everything the preview listed except what is held, and read back off the file
 * model, the held items are still there and every other item is gone.
 *
 *   npx tsx apps/plugin/test-prune-hold.ts
 *
 * THE HOST is the shared file model (`file-shim.ts`) with what `main.ts` needs to boot, as `test-prune-main.ts` builds it.
 * The file takes prism3 with five breakpoints and then with three, so `layout`'s xl and 2xl modes and their grid styles
 * are stale (what a brand that drops breakpoints leaves). Planted on top: stale variables in two collections the plan
 * writes, two stranded collections in the brand's namespace, and the canvas labels of two sets that are gone.
 *
 * INDEPENDENCE (docs/34): what is held and what must go are typed here, and every survivor and every removal is read off
 * the file model after the run, never off the plugin's count. The premise asserts the preview lists two of every kind,
 * so a hold that could only ever hold everything, or nothing, cannot pass.
 *
 * Mutations this fails by name:
 *   · `holdPrunePlan` returning the plan untouched (the host ignores holds) → `#5198 s4 hold/held survive`;
 *   · the held furniture not filtered from the nodes `pruneFurniture` is offered → `#5198 s4 hold/held survive`;
 *   · `main.ts` dropping the message's `hold` (`ACTIONS.prune(…)` without it) → `#5198 s4 hold/held survive`;
 *   · `holdPrunePlan` holding everything → `#5198 s4 hold/the rest goes`;
 *   · an empty hold no longer removing everything → `#5198 s4 hold/no hold removes all`;
 *   · `panelsClean` dropping its hold (`removeUneditedPanels(api, new Set())`), or `main.ts`'s `panels-clean` route not
 *     passing `msg.hold` → `#5198 s4 hold/held panel survives` (the #5395 review's should-fix 1).
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { themePlans } from './src/apply-theme';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

console.log('Clean up removes only what is checked, through the real main.ts (#5198 slice 4)');

const ex = EXAMPLE_BRANDS_JSON as Record<string, BrandInput>;
const FIVE = structuredClone(ex.prism3) as BrandInput;
const THREE = { ...FIVE, layout: { ...(FIVE.layout ?? {}), breakpoints: [0, 640, 1024] } } as BrandInput;

const file = new FileShim();
const faces = new Map<string, { family: string; style: string }>();
for (const b of [FIVE, THREE]) for (const r of themePlans(b).textPlan) faces.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
file.faces = [...faces.values()];

/** The tagged canvas furniture `findAllWithCriteria` returns. */
let furniture: unknown[] = [];
const posted: any[] = [];
const shared = file.root;
const root = {
  ...shared, name: 'hold file', type: 'DOCUMENT', children: [] as unknown[],
  findAllWithCriteria: () => furniture, findAll: () => [], getPluginData: () => '', setPluginData: () => undefined,
};
Object.defineProperty(file, 'root', { value: root });
Object.assign(file, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  getNodeByIdAsync: async () => null,
  loadAllPagesAsync: async () => undefined,
  saveVersionHistoryAsync: async () => ({ id: 'v' }),
});

const g = globalThis as Record<string, unknown>;
g.figma = file; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-14T00:00:00Z tree-test0000'; g.PRISM3_DEV = false;
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

await import('./src/main');

const realTimeout = globalThis.setTimeout;
/** #6140: a person who ticks every row Clean up asks about, which is what the removals below are about: the preview's `why`
 *  keys, sent back as `also`. A message that sends its own `also` ticks only those. */
let asks: string[] = [];
const send = async (raw: any, kinds: readonly string[], ms = 120_000): Promise<any> => {
  const msg = raw?.type === 'prune' && raw.confirm && !raw.hold?.also ? { ...raw, hold: { ...raw.hold, also: asks } } : raw;
  posted.length = 0;
  (file as unknown as { ui: { onmessage: (m: unknown) => void } }).ui.onmessage(msg);
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) { if (raw?.type === 'prune' && !raw.confirm) asks = Object.keys(r.groups?.why ?? {}); return r; }
    await new Promise((res) => realTimeout(res, 2));
  }
  return null;
};

for (const [b, label] of [[FIVE, 'five breakpoints'], [THREE, 'three breakpoints']] as const) {
  const a = await send({ type: 'apply-theme', input: b }, ['apply-result']);
  if (a?.type !== 'apply-result' || !a.ok) throw new Error(`premise: Apply Theme with ${label} did not run clean (${JSON.stringify(a)?.slice(0, 300)})`);
}

/** Plants the file's stale items, so each arm starts from the same file: returns every item's live check, by key. */
const plant = (tag: string): Record<string, () => boolean> => {
  const anchor = file.vars.find((v: any) => v.resolvedType === 'COLOR' && String(v.name).includes('/'));
  const rootName = String(anchor.name).split('/')[0];
  const colorCol = file.collections.find((c: any) => c.id === anchor.variableCollectionId);
  const otherCol = file.collections.find((c: any) => c !== colorCol && file.vars.some((v: any) => v.variableCollectionId === c.id && String(v.name).startsWith(`${rootName}/`)));
  if (!colorCol || !otherCol) throw new Error('premise: Apply Theme wrote no two collections in the brand\'s namespace');
  const v = (name: string, col: any, type = 'COLOR'): any => file.createVariable(name, col, type);
  const inColor = [v(`${rootName}/color/zz-${tag}-1`, colorCol), v(`${rootName}/color/zz-${tag}-2`, colorCol)];
  const inOther = [v(`${rootName}/zz-${tag}/1`, otherCol, 'FLOAT')];
  const strA = file.createVariableCollection(`zz-${tag}-stranded-a`);
  const strB = file.createVariableCollection(`zz-${tag}-stranded-b`);
  v(`${rootName}/zz/${tag}/a`, strA, 'FLOAT'); v(`${rootName}/zz/${tag}/b`, strB, 'FLOAT');
  const furn = (id: string, def: string) => {
    const n = { id, type: 'INSTANCE', parent: { id: 'page' }, removed: false,
      getSharedPluginData: () => JSON.stringify({ v: 1, def, set: `gone-${def}`, kind: 'label' }), remove: () => { n.removed = true; } };
    return n;
  };
  const fa = furn(`${tag}-f1`, 'button');
  const fb = furn(`${tag}-f2`, 'tag');
  furniture = [fa, fb];
  const alive = (x: any) => () => !x.removed && (x.variableCollectionId === undefined || file.collections.some((c: any) => c.id === x.variableCollectionId));
  const layout = file.collections.find((c: any) => c.name === 'layout');
  const mode = (name: string) => () => !!layout?.modes.some((m: any) => m.name === name);
  const style = (name: string) => () => file.styles.grid.some((s: any) => s.name === name && !s.removed);
  return {
    colorVars: () => inColor.every((x) => alive(x)()), otherVars: alive(inOther[0]),
    strandedA: () => file.collections.includes(strA), strandedB: () => file.collections.includes(strB),
    furnButton: () => !fa.removed, furnTag: () => !fb.removed,
    modeXl: mode('xl'), mode2xl: mode('2xl'), styleXl: style('xl'), style2xl: style('2xl'),
    colorName: () => colorCol.name, otherName: () => otherCol.name, strandedAName: () => strA.name,
  } as unknown as Record<string, () => boolean>;
};

// ── One row of each kind held: the held items survive, and every other item is gone. ──
{
  const at = plant('h');
  const pv = await send({ type: 'prune', input: THREE, confirm: false }, ['prune-result']);
  const grp = pv?.groups ?? {};
  const gridNames = (grp.styles ?? []).filter((s: any) => s.kind === 'grid').flatMap((s: any) => s.names);
  const layoutModes = (grp.modes ?? []).find((m: any) => m.collection === 'layout')?.names ?? [];
  ok(pv?.applied === false && JSON.stringify(gridNames.slice().sort()) === '["2xl","xl"]' && JSON.stringify(layoutModes.slice().sort()) === '["2xl","xl"]'
    && (grp.variables ?? []).length >= 2 && (grp.collections ?? []).length === 2 && JSON.stringify(grp.furniture) === '["button","tag"]',
    `#5198 s4 hold/premise: the preview lists two of every kind: grid styles, layout modes, collections with stale variables, stranded collections, sets' labels (${JSON.stringify({ gridNames, layoutModes, variables: grp.variables?.map((x: any) => x.collection), collections: grp.collections, furniture: grp.furniture })})`);
  const colorName = (at.colorName as unknown as () => string)();
  const hold = { styles: [{ kind: 'grid', name: 'xl' }], collections: [colorName, (at.strandedAName as unknown as () => string)()], modes: [{ collection: 'layout', mode: 'xl' }], furniture: ['tag'] };
  const r = await send({ type: 'prune', input: THREE, confirm: true, previewHash: pv?.previewHash, hold }, ['prune-result']);
  const kept = { styleXl: at.styleXl(), colorVars: at.colorVars(), strandedA: at.strandedA(), modeXl: at.modeXl(), furnTag: at.furnTag() };
  const gone = { style2xl: !at.style2xl(), otherVars: !at.otherVars(), strandedB: !at.strandedB(), mode2xl: !at.mode2xl(), furnButton: !at.furnButton() };
  ok(r?.applied === true && Object.values(kept).every(Boolean),
    `#5198 s4 hold/held survive: the held grid style, collection's stale variables, stranded collection, mode and set's labels are all still in the file (${JSON.stringify({ applied: r?.applied, ok: r?.ok, kept })})`);
  ok(r?.applied === true && Object.values(gone).every(Boolean),
    `#5198 s4 hold/the rest goes: the grid style, the other collection's stale variables, the stranded collection, the mode and the set's labels not held are removed (${JSON.stringify({ gone, summary: String(r?.summary ?? '').slice(0, 200) })})`);
}

// ── #6140, the second review of #6479: WHAT AN AGENT IS TOLD, over its own link. Its check lists items, and a confirm that keeps
// them all says only that: never that the file held nothing stale. Each is named with its kind, since a style and a mode share
// `xl` here, and nobody renamed the style. EXPECTED is typed. Mutations: `quiet` without `keptNow` → `#6140 agent/confirm`; the
// kinds left off `holdWith`'s names → `#6140 agent/kinds`; `a renamed style` put back → `#6140 agent/check`.
{
  const at = plant('g');
  furniture = [];
  const other = (at.otherName as unknown as () => string)();
  await send({ type: 'agent-link', on: true }, ['agent-link-state']);
  const run = async (id: string, args: unknown): Promise<any> => (await send({ type: 'agent-command', command: { v: 1, id, cmd: 'prune', args, issuedAt: '2026-12-24T00:00:00Z' } }, ['agent-result']))?.result;
  const check = await run('g1', { input: THREE, confirm: false });
  const said = JSON.stringify(check?.result ?? check);
  ok(check?.ok === true && /grid → xl is outside/.test(said) && !/renamed/.test(said.replace(/"renamed":/g, '')), `#6140 agent/check: the check names the dropped grid style, and never says somebody renamed it (${said.slice(0, 700)})`);
  const done = await run('g2', { input: THREE, confirm: true, previewHash: check?.result?.data?.prunePlan ? check.result.data.previewHash : '' });
  const summary = String(done?.result?.verdict?.summary ?? '');
  ok(done?.ok === true && /^Kept, as Prism3 can't be sure of these: /.test(summary) && !/no stale items|Nothing removed/.test(summary) && at.styleXl() && at.modeXl() && at.otherVars(), `#6140 agent/confirm: a confirm that kept everything says only that it was kept ("${summary}")`);
  ok(['grid style xl', 'layout mode xl', `variables in ${other}`, `collection ${(at.strandedAName as unknown as () => string)()}`].every((x) => summary.includes(x)), `#6140 agent/kinds: each kept item is named with its kind ("${summary}")`);
  await send({ type: 'agent-link', on: false }, ['agent-link-state']);
}

// ── #6140, #6415 (Q-HE7 A): NOBODY TICKED ANYTHING, which is what an agent's confirm says. Whatever may be somebody's stays:
// here every style, variable and mode, since the host can't say whether they're published and nothing marks a variable as
// Prism3's. The labels go: Prism3 tags each one it draws. EXPECTED is typed; ACTUAL is the file. Mutations: `holdWith` returning
// the hold it was given → `#6140 asks/kept`; `why` left out of the preview → `#6140 asks/said`.
{
  const at = plant('a');
  const pv = await send({ type: 'prune', input: THREE, confirm: false }, ['prune-result']);
  const why = pv?.groups?.why ?? {};
  const name = (k: string): string => (at[k] as unknown as () => string)();
  ok(['style=grid/xl', `col=${name('colorName')}`, `col=${name('strandedAName')}`, 'mode=layout/xl'].every((k) => why[k]?.w === 'unchecked'), `#6140 asks/said: the preview says each is not checked, a dropped grid style too, never that somebody renamed it (${JSON.stringify(why).slice(0, 300)})`);
  const r = await send({ type: 'prune', input: THREE, confirm: true, previewHash: pv?.previewHash, hold: { also: [] } }, ['prune-result']);
  const alive2 = { styleXl: at.styleXl(), colorVars: at.colorVars(), otherVars: at.otherVars(), strandedA: at.strandedA(), strandedB: at.strandedB(), modeXl: at.modeXl() };
  ok(r?.applied === true && Object.values(alive2).every(Boolean) && !at.furnButton() && !at.furnTag(), `#6140 asks/kept: a confirm that ticks none removes only what is Prism3's for sure (${JSON.stringify({ alive2, furn: [at.furnButton(), at.furnTag()], summary: r?.summary })})`);
  const pv2 = await send({ type: 'prune', input: THREE, confirm: false }, ['prune-result']);
  await send({ type: 'prune', input: THREE, confirm: true, previewHash: pv2?.previewHash, hold: { also: ['style=grid/xl'] } }, ['prune-result']);
  ok(!at.styleXl() && at.modeXl() && at.colorVars(), '#6140 asks/ticked: ticking one removes that one, and nothing else that may be somebody\'s');
}

// ── The review of #6479, finding 1: A MODE SOMEBODY RENAMED. Theme makes `dark` again beside `Night`, and Clean up offers `Night`,
// whose recorded id is Prism3's. An agent's confirm deleted it, with every value in it. And an item published after the check is
// one nobody saw as published, so that confirm is refused. Mutations: a recorded mode given no reason → `#6140 renamed mode`;
// the reasons left out of the hash → `#6140 published since`.
{
  const color = file.collections.find((c: any) => c.name === 'color');
  const dark = color.modes.find((m: any) => m.name === 'dark');
  // In a file last themed before the record of its modes' names, where that still happens (#7104). With the record `Night` is updated, and no mode is stale.
  color.setSharedPluginData('prism3', 'modes:names', '');
  color.renameMode(dark.modeId, 'Night');
  await send({ type: 'apply-theme', input: THREE }, ['apply-result']);
  const pv = await send({ type: 'prune', input: THREE, confirm: false }, ['prune-result']);
  const offered = (pv?.groups?.modes ?? []).some((g: any) => g.collection === 'color' && g.names.includes('Night'));
  await send({ type: 'prune', input: THREE, confirm: true, previewHash: pv?.previewHash, hold: { also: [] } }, ['prune-result']);
  const names2 = color.modes.map((m: any) => m.name);
  ok(offered && pv.groups.why['mode=color/Night']?.w === 'unchecked' && names2.includes('Night') && names2.includes('dark'), `#6140 renamed mode: it's listed as not checked, and a confirm that ticks nothing leaves it (${JSON.stringify({ offered, why: pv?.groups?.why?.['mode=color/Night'], names2 })})`);
  const p2 = await send({ type: 'prune', input: THREE, confirm: false }, ['prune-result']);
  color.getPublishStatusAsync = async () => 'CURRENT';
  const r2 = await send({ type: 'prune', input: THREE, confirm: true, previewHash: p2?.previewHash, hold: { also: ['mode=color/Night'] } }, ['prune-result']);
  ok(r2?.ok === false && r2.applied === false && color.modes.some((m: any) => m.name === 'Night') && String(r2.summary).includes('the file changed after the check'), `#6140 published since: a library published after the check is refused, not removed (${JSON.stringify(r2?.summary)})`);
  delete color.getPublishStatusAsync;
  const p3 = await send({ type: 'prune', input: THREE, confirm: false }, ['prune-result']);
  await send({ type: 'prune', input: THREE, confirm: true, previewHash: p3?.previewHash, hold: { also: ['mode=color/Night'] } }, ['prune-result']);
  ok(!color.modes.some((m: any) => m.name === 'Night'), '#6140 ticked mode: a person who ticks it removes it');
}

// ── Nothing held and everything ticked: a delete removes everything the preview listed. ──
{
  const at = plant('n');
  const pv = await send({ type: 'prune', input: THREE, confirm: false }, ['prune-result']);
  const r = await send({ type: 'prune', input: THREE, confirm: true, previewHash: pv?.previewHash }, ['prune-result']);
  const left = Object.entries({ styleXl: at.styleXl(), colorVars: at.colorVars(), otherVars: at.otherVars(), strandedA: at.strandedA(), strandedB: at.strandedB(),
    modeXl: at.modeXl(), furnButton: at.furnButton(), furnTag: at.furnTag() }).filter(([, v]) => v).map(([k]) => k);
  ok(r?.applied === true && left.length === 0, `#5198 s4 hold/no hold removes all: a delete without a hold leaves nothing the preview listed (left ${JSON.stringify(left)})`);
}

// ── #6421: CLEAN UP'S STYLE-GUIDE TABLES SAVE A VERSION FIRST, and remove nothing where Figma won't save one. Mutation:
// `saveVersion` dropped from `styleGuideCleanup` → both arms.
{
  const f = file as any, was = f.saveVersionHistoryAsync;
  const titles: string[] = [];
  f.saveVersionHistoryAsync = async (t: string) => { titles.push(t); return { id: 'v' }; };
  await send({ type: 'style-guide-cleanup', ids: ['9:9'], untouched: [] }, ['style-guide-cleanup-result']);
  ok(JSON.stringify(titles) === '["Saved before Prism3 removed style guides"]', `#6421 tables/version: one is saved, named for what goes (${JSON.stringify(titles)})`);
  f.saveVersionHistoryAsync = async () => { throw new Error('no history'); };
  const no = await send({ type: 'style-guide-cleanup', ids: ['9:9'], untouched: [] }, ['style-guide-cleanup-result']);
  ok(no?.ok === false && no.removed.length === 0 && String(no.summary).includes('no history'), `#6421 tables/refused: with no version, nothing goes and the reason is said (${JSON.stringify(no)})`);
  f.saveVersionHistoryAsync = was;
}

// ── A held Usage panels row: Clean up's `panels-clean` carries the held set, and that set's panel stays (#5198 slice 4). ──
// Three panels, each still as drawn (its print recorded, so `panelUnedited` reads it as removable), on one page the
// census searches. One set is held: read off the nodes after the run, its panel is still there and the other two are gone.
{
  const { panelPrint } = await import('./src/doc-panel');
  type Panel = { id: string; type: string; name: string; parent: unknown; children: unknown[]; removed: boolean; data: Map<string, string>;
    getSharedPluginData(ns: string, k: string): string; setSharedPluginData(ns: string, k: string, v: string): void; remove(): void };
  const page = { id: 'panels-page', type: 'PAGE', name: 'Panels', children: [] as Panel[], loadAsync: async () => undefined,
    findAllWithCriteria: () => page.children.filter((n) => n.type === 'FRAME' && n.data.has('prism3:docPanel')) };
  const panel = (set: string, def: string): Panel => {
    const n: Panel = { id: `P:${set}`, type: 'FRAME', name: `${def} usage`, parent: page, children: [], removed: false, data: new Map(),
      getSharedPluginData: (ns, k) => n.data.get(`${ns}:${k}`) ?? '', setSharedPluginData: (ns, k, v) => { n.data.set(`${ns}:${k}`, v); },
      remove: () => { n.removed = true; } };
    n.setSharedPluginData('prism3', 'docPanel', JSON.stringify({ v: 1, def, set, state: 'live', id: n.id }));
    page.children.push(n);
    return n;
  };
  const panels = { button: panel('SET:button', 'button'), tag: panel('SET:tag', 'tag'), badge: panel('SET:badge', 'badge') };
  for (const p of Object.values(panels)) p.setSharedPluginData('prism3', 'docPanelPrint', await panelPrint(p as never));
  root.children.push(page);
  const pv = await send({ type: 'panels-clean', confirm: false }, ['panels-clean-result']);
  ok(pv?.ok === true && pv.removable === 3 && JSON.stringify((pv.sets ?? []).map((s: any) => s.set).sort()) === '["SET:badge","SET:button","SET:tag"]',
    `#5198 s4 hold/panels premise: the count finds all three panels as drawn, one row per set (${JSON.stringify({ removable: pv?.removable, sets: pv?.sets, error: pv?.error })})`);
  const r = await send({ type: 'panels-clean', confirm: true, hold: ['SET:tag'] }, ['panels-clean-result']);
  const state = Object.fromEntries(Object.entries(panels).map(([k, p]) => [k, p.removed ? 'removed' : 'kept']));
  ok(r?.applied === true && panels.tag.removed === false,
    `#5198 s4 hold/held panel survives: the held set's usage panel is still in the file (${JSON.stringify({ applied: r?.applied, ok: r?.ok, state })})`);
  ok(r?.applied === true && panels.button.removed === true && panels.badge.removed === true,
    `#5198 s4 hold/other panels go: the panels of the sets not held are removed (${JSON.stringify({ state, removed: r?.removed })})`);
  root.children.splice(root.children.indexOf(page), 1);
}

console.log = log;
if (failed) { console.error(`\n${failed} check(s) failed`); process.exit(1); }
console.log(`\nClean up's holds through main.ts: all checks pass — ${executed} assertions executed`);
