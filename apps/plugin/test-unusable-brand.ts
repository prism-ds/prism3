/**
 * #6076: NOTHING IS BUILT FROM A SAVED BRAND PRISM3 CAN'T USE, through the real `main.ts` over the shared file model.
 *
 *   npx tsx apps/plugin/test-unusable-brand.ts
 *
 * Before, such a brand fell back to the default weights, outline, sizes and density without a word, while the control shape
 * and the rest still came from it. Each run that writes components now refuses first: a build, Update file's check and its
 * write, an agent's Capture baseline, and Draw specs. A file with no brand, and one with a brand that works, go on.
 *
 * INDEPENDENCE (docs/34): the brands are the three #5985 named, typed here, and one from a form this build doesn't know. What
 * was written is counted on the host.
 *
 * Mutations that fail here by name: `brandToBuild` answering null for a fault → `build/…`, `check/…`;
 * the unread brand taken for none → `build/unread`; `drawSpecs` or
 * `updateTargets` reading the brand itself → `specs/…`, `check/…`, `update/…`.
 */
import { EXAMPLE_BRANDS_JSON, serializeBrandInput, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { KEY, NS } from './src/persist-figma';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

const file = new FileShim();
const posted: any[] = [];
let versions = 0, writes = 0;
const shared = file.root;
const page: any = { id: 'PAGE:1', name: 'Page 1', type: 'PAGE', children: [], loadAsync: async () => undefined, findAllWithCriteria: () => [], findAll: () => [], findOne: () => null, getSharedPluginData: () => '', appendChild: () => { writes++; }, insertChild: () => { writes++; } };
Object.defineProperty(file, 'root', { value: { ...shared, name: 'a file', type: 'DOCUMENT', children: [page], findAllWithCriteria: () => [], findAll: () => [], getPluginData: () => '', setPluginData: () => undefined, appendChild: () => { writes++; }, insertChild: () => { writes++; } } });
const made = (): never => { writes++; throw new Error('the host has no canvas here'); };
Object.assign(file, {
  showUI: () => undefined, currentPage: page, setCurrentPageAsync: async () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null, resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined, getNodeByIdAsync: async () => null, loadAllPagesAsync: async () => undefined,
  saveVersionHistoryAsync: async () => { versions++; return { id: 'v' }; },
  createComponent: made, createFrame: made, createText: made, createPage: made, createPageDivider: made,
});
const g = globalThis as Record<string, unknown>;
g.figma = file; g.__html__ = ''; g.PRISM3_DEV = false; g.PRISM3_BUILD = '2026-12-24T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };
const { ACTIONS } = await import('./src/main');
const A = ACTIONS as unknown as Record<string, (...a: any[]) => Promise<void> | void>;

/** What the run said, and whether it wrote or saved anything. */
const run = async (act: (sink: unknown) => Promise<void> | void): Promise<{ said: any; touched: boolean }> => {
  const got: any[] = [], was = [versions, writes, file.vars.length];
  await act({ post: (m: any) => { got.push(m); }, data: () => undefined });
  for (let i = 0; i < 500 && !got.some((m) => m?.summary !== undefined); i++) await new Promise((r) => setTimeout(r, 2));
  return { said: got.findLast((m) => m?.summary !== undefined), touched: versions !== was[0] || writes !== was[1] || file.vars.length !== was[2] };
};
const RUNS: [string, (sink: unknown) => Promise<void> | void][] = [
  ['build', (s) => A.buildComponents('badge', s)],
  ['check', (s) => A.updateComponents(undefined, null, undefined, undefined, s)],
  ['update', (s) => A.updateComponents(['badge'], 'a-hash', undefined, undefined, s)],
  ['capture', (s) => A.captureBaseline(undefined, s)],
  ['specs', (s) => A.drawSpecs(undefined, 'file', s)],
];
const save = (raw: string): void => shared.setSharedPluginData(NS, KEY, raw);
const good = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).aurora!;
const bad: [string, any, string][] = [
  ['one breakpoint', { ...good, layout: { breakpoints: [0] } }, 'at least two breakpoints'],
  ['an empty weight list', { ...good, typography: { ...good.typography, weights: { title: [] } } }, 'typography.weights.title'],
  ['a blank font', { ...good, typography: { ...good.typography, families: { ...good.typography?.families, display: '' } } }, 'typography.families.display'],
  ['a size that can’t go', { ...good, componentSizes: { tag: ['small'] } }, 'componentSizes.tag'],
];
const LINE = "Nothing was changed, because Prism3 can't use the brand saved in this file. Open Start, choose a brand and run Update file with Theme checked, then try again.";
for (const [label, brand, why] of bad) {
  save(serializeBrandInput(brand as BrandInput));
  for (const [name, act] of label === 'one breakpoint' ? RUNS : RUNS.slice(0, 2)) {
    const { said, touched } = await run(act), reasons = (said?.causes ?? []).flatMap((c: any) => c.reasons).join(' ');
    ok(said?.ok === false && String(said.summary).startsWith(LINE) && reasons.includes(why) && !touched, `${name}/${label}: refused, with the reason in its cause, and nothing written or saved (${said?.headline}; ${said?.summary}; ${reasons})`);
    ok(!String(said?.summary).includes(why) && !(said?.lines ?? []).join().includes(why), `${name}/${label}: the line a problem report keeps doesn't hold the brand's own words`);
  }
}
{
  save('{"v":999,"input":{}}');
  for (const [name, act] of RUNS.slice(0, 2)) {
    const { said, touched } = await run(act);
    ok(said?.ok === false && String(said.summary).startsWith("Nothing was changed, because this file's brand was saved by a Prism3 build this plugin can't read") && !touched, `${name}/unread: a brand in a form this plugin doesn't know is refused too (${said?.summary})`);
  }
}
for (const [label, raw] of [['no brand', ''], ['a brand that works', serializeBrandInput(good)]] as const) {
  save(raw);
  for (const [name, act] of RUNS.slice(0, 2)) {
    const { said } = await run(act);
    ok(!!said && !String(said.summary).includes('Nothing was changed, because'), `${name}/${label}: goes on (${said?.headline})`);
  }
}

console.log(failed ? `✗ ${failed} of ${executed} failed` : `✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
