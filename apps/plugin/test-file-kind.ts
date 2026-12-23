/**
 * FILE KIND test (#2879; the owner's Q485 C and Q613 A): which file the plugin opened in, a brand file, a library file or
 * a new one, read from the document by `src/file-kind.ts`.
 *
 *   npx tsx apps/plugin/test-file-kind.ts
 *
 * ONE CASE PER ROW of the wireframe's decision table, each built as a FILE (never as a signals object), run through the
 * real probe and the real classifier. The local collections come from `file-shim.ts`, the host every offline suite
 * shares, stamped by the plugin's own `stampOwnedModes`, which is how a real apply marks them. The shim models no pages
 * or remote nodes, so the current page and the library side (remote mains, remote variables and their collections) are
 * built here, as small objects with the fields the plugin typings give those nodes.
 *
 * INDEPENDENCE (docs/34): EXPECTED is a literal per case, the kind a designer would name for that file. Nothing is read
 * from the classifier or the probe to decide what a case should say. The stamps a library carries are written as
 * literals too (`0.237.0|…|…`), never minted by `memberStamp`, so the probe's reading of a stamp is checked against what a
 * stamp looks like, not against the function that writes one.
 *
 * BY-NAME MUTATIONS (each proven red, then restored):
 *   - drop "local beats remote" in `classifyFile` (move the `localPrism3` row below the library rows) →
 *     "file-kind: local collections + library instances → brand (got library)" fails;
 *   - drop the styles from `classifyFile`'s library row → "file-kind: Prism3 library styles only → library" fails;
 *   - drop the key read off a Prism3 instance's own bindings → "file-kind: a page of instances alone still names the library";
 *   - await the name lookup with no `after` race → "file-kind: a library list that never answers opens the library home unnamed";
 *   - drop the 100 ms taken off the name lookup's clock → the same row, as `timeout`;
 *   - take the first matching library's name → "file-kind: instances of two Prism3 libraries … give no name";
 *   - in `main.ts`, answer `getStyleByIdAsync` with null → "file-kind/main: a library file through main.ts …" fails;
 *   - count an unstamped remote instance as Prism3's → "file-kind: another library's instances only → undecided" fails.
 */
import { pathToFileURL, fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { FileShim } from './file-shim';
import { stampOwnedModes } from './src/write-figma';
import { classifyFile, outcomeOf, probeFile, type FileKind, type FileKindApi, type PageNode, type LibraryCollection } from './src/file-kind';

let failures = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${label}`);
  if (!cond) failures++;
};

/** A Prism3 build stamp as a published Prism3 component carries it: `ENGINE_VERSION|plan|revision`. */
const STAMP = (v: string): string => `${v}|0123456789abcdef|7`;
const shared = (data: Record<string, string>) => ({ getSharedPluginData: (ns: string, k: string) => (ns === 'prism3' ? data[k] ?? '' : '') });

/** The library side of a file: remote mains, remote variables and their collections. */
const prism3Main = (v: string) => ({ remote: true, ...shared({ memberStamp: STAMP(v) }) });
const otherMain = () => ({ remote: true, ...shared({}) });
const localMain = () => ({ remote: false, ...shared({}) });
const instance = (main: unknown): PageNode => ({ type: 'INSTANCE', getMainComponentAsync: async () => main as never });
const frame = (children: PageNode[], boundVariables?: Record<string, unknown>): PageNode => ({ type: 'FRAME', children, boundVariables });
const alias = (id: string) => ({ type: 'VARIABLE_ALIAS', id });

/** Remote styles, each by its id: a Prism3 library's (marked `owned`), another library's, and one of the file's own. */
const STYLES: Record<string, { remote: boolean; getSharedPluginData: (ns: string, k: string) => string }> = {
  'S:p3-body': { remote: true, ...shared({ owned: '1' }) },
  'S:p3-raised': { remote: true, ...shared({ owned: '1' }) },
  'S:other': { remote: true, ...shared({}) },
  'S:local': { remote: false, ...shared({ owned: '1' }) },
};
const text = (styles: Partial<PageNode>): PageNode => ({ type: 'TEXT', ...styles });

type Remote = { vars: Record<string, { remote: boolean; variableCollectionId: string }>; collections: Record<string, { remote: boolean; key: string; getSharedPluginData: (ns: string, k: string) => string }> };
/** A library with one Prism3 collection (stamped) and one other library's collection (not). */
const REMOTE: Remote = {
  vars: {
    'VariableID:p3': { remote: true, variableCollectionId: 'C:p3' },
    'VariableID:other': { remote: true, variableCollectionId: 'C:other' },
    'VariableID:p3-type': { remote: true, variableCollectionId: 'C:p3-type' },
    'VariableID:p3b': { remote: true, variableCollectionId: 'C:p3b' },
  },
  collections: {
    'C:p3': { remote: true, key: 'key-p3', ...shared({ 'modes:owned': JSON.stringify(['1:0', '1:1']) }) },
    'C:other': { remote: true, key: 'key-other', ...shared({}) },
    'C:p3-type': { remote: true, key: 'key-p3-type', ...shared({ 'modes:owned': JSON.stringify(['2:0']) }) },
    'C:p3b': { remote: true, key: 'key-p3b', ...shared({ 'modes:owned': JSON.stringify(['3:0']) }) },
  },
};
const LIBRARIES: LibraryCollection[] = [{ key: 'key-p3', libraryName: 'Product Library' }, { key: 'key-other', libraryName: 'Old Kit' }, { key: 'key-p3-type', libraryName: 'Product Library' }, { key: 'key-p3b', libraryName: 'Second Library' }];

/** A file: its local collections (a FileShim, `stamped` running `stampOwnedModes` on one of them) and its current page. */
const file = (o: { local?: 'none' | 'plain' | 'stamped'; page: PageNode[]; clock?: () => number; throws?: boolean; libraries?: LibraryCollection[] | 'refused' }): FileKindApi => {
  const shim = new FileShim();
  if (o.local && o.local !== 'none') {
    const c = shim.createVariableCollection('color');
    if (o.local === 'stamped') stampOwnedModes(c, [c.modes[0].modeId]);
  }
  return {
    getLocalVariableCollectionsAsync: () => shim.getLocalVariableCollectionsAsync(),
    page: { children: o.page },
    getVariableByIdAsync: async (id) => { if (o.throws) throw new Error('read failed'); return REMOTE.vars[id] ?? null; },
    getVariableCollectionByIdAsync: async (id) => REMOTE.collections[id] ?? null,
    getStyleByIdAsync: async (id) => STYLES[id] ?? null,
    libraryCollections: async () => { if (o.libraries === 'refused') throw new Error('permission'); return o.libraries ?? LIBRARIES; },
    now: o.clock ?? (() => 0),
  };
};

const kindOf = async (api: FileKindApi): Promise<FileKind> => classifyFile(await probeFile(api));
const cases: [string, FileKindApi, FileKind][] = [
  // Row 3: local Prism3 collections. Library use is ignored: the file has tokens of its own.
  ['local collections + library instances → brand', file({ local: 'stamped', page: [instance(prism3Main('0.237.0'))] }), 'brand'],
  ['local collections, nothing on the page → brand', file({ local: 'stamped', page: [] }), 'brand'],
  // Row 4: confirmed Prism3 use, by instances or by bindings.
  ['Prism3 library instances → library', file({ page: [frame([instance(prism3Main('0.237.0')), instance(prism3Main('0.237.0'))])] }), 'library'],
  ['Prism3 library bindings → library', file({ page: [frame([], { fills: [alias('VariableID:p3')] })] }), 'library'],
  ['Prism3 library styles only → library', file({ page: [text({ textStyleId: 'S:p3-body' })] }), 'library'],
  ['another library\'s styles only → undecided', file({ page: [text({ textStyleId: 'S:other' })] }), 'undecided'],
  ['the file\'s own styles only → new', file({ page: [text({ textStyleId: 'S:local' })] }), 'new'],
  ['a style id nothing answers to, none, and mixed → new', file({ page: [text({ textStyleId: 'S:gone', fillStyleId: '', strokeStyleId: Symbol('mixed') })] }), 'new'],
  // A local collection without Prism3's stamp is a designer's own, not a brand file.
  ['an unstamped local collection + Prism3 instances → library', file({ local: 'plain', page: [instance(prism3Main('0.237.0'))] }), 'library'],
  // Row 5: another library in use too.
  ['Prism3 instances + another library\'s bindings → library', file({ page: [instance(prism3Main('0.236.0')), frame([], { fills: [alias('VariableID:other')] })] }), 'library'],
  // Row 7: remote use whose identity no stamp confirms.
  ['another library\'s instances only → undecided', file({ page: [instance(otherMain()), instance(otherMain())] }), 'undecided'],
  // Rows 8 and 9.
  ['local instances only → new', file({ page: [instance(localMain())] }), 'new'],
  ['an empty page → new', file({ page: [] }), 'new'],
  ['plain frames, no bindings → new', file({ page: [frame([frame([])])] }), 'new'],
  // Row 10: failed, or past the budget.
  ['a read that throws → undecided', file({ page: [frame([], { fills: [alias('VariableID:p3')] })], throws: true }), 'undecided'],
];
for (const [name, api, want] of cases) {
  const got = await kindOf(api);
  ok(got === want, `file-kind: ${name}${got === want ? '' : ` (got ${got})`}`);
}

// Row 10, the budget: a clock that passes 1.5 s between two reads stops the walk, and the answer is undecided, never a
// guess from what was read so far.
{
  let t = 0;
  const api = file({ page: [instance(prism3Main('0.237.0')), instance(prism3Main('0.237.0'))], clock: () => (t += 1000) });
  const s = await probeFile(api);
  ok(s.stopped === 'timeout' && classifyFile(s) === 'undecided', `file-kind: a check past 1.5 s → undecided (stopped ${s.stopped}, kind ${classifyFile(s)})`);
}
// Row 10 above the library row (the review of #2974): a check that runs out of budget AFTER Prism3 evidence was read is
// still undecided. A clock moving 600 ms per read counts stamped instances before the third read passes 1.5 s.
{
  let t = 0;
  const api = file({ page: [instance(prism3Main('0.237.0')), instance(prism3Main('0.237.0')), instance(prism3Main('0.237.0')), instance(prism3Main('0.237.0'))], clock: () => (t += 600) });
  const s = await probeFile(api);
  ok(s.stopped === 'timeout' && s.prism3Instances > 0 && classifyFile(s) === 'undecided',
    `file-kind: a check past 1.5 s after Prism3 instances were counted → undecided (stopped ${s.stopped}, ${s.prism3Instances} counted, kind ${classifyFile(s)})`);
}
// The hard stop: a read that never returns cannot hold the start moment past the budget.
{
  const api = file({ page: [{ type: 'INSTANCE', getMainComponentAsync: () => new Promise(() => {}) }] });
  const s = await probeFile({ ...api, after: () => Promise.resolve() }, 1500);
  ok(s.stopped === 'timeout' && classifyFile(s) === 'undecided', `file-kind: a read that never returns stops at the budget → undecided (stopped ${s.stopped})`);
}

// What the library home states: counts of THIS page, the versions in order, and the library's name from the enabled list.
{
  const s = await probeFile(file({ page: [
    instance(prism3Main('0.237.0')), instance(prism3Main('0.231.0')), instance(prism3Main('0.237.0')), instance(otherMain()),
    frame([frame([], { fills: [alias('VariableID:p3'), alias('VariableID:p3')], itemSpacing: alias('VariableID:p3') })], { fills: [alias('VariableID:other')] }),
  ] }));
  ok(s.prism3Instances === 3, `file-kind: counts the 3 Prism3 instances on the page (got ${s.prism3Instances})`);
  ok(s.prism3Bindings === 3, `file-kind: counts 3 Prism3 bindings, one per alias, list fields included (got ${s.prism3Bindings})`);
  ok(s.otherRemote === 2, `file-kind: counts 2 remote uses no Prism3 stamp confirms (got ${s.otherRemote})`);
  ok(JSON.stringify(s.versions) === '["0.231.0","0.237.0"]', `file-kind: the build versions, ascending and unique (got ${JSON.stringify(s.versions)})`);
  ok(s.libraryName === 'Product Library', `file-kind: the name is the enabled library whose collection carries the stamp (got ${JSON.stringify(s.libraryName)})`);
}
// An instance's own layers are the library's: a binding inside one is not counted as this file's.
{
  const inner: PageNode = { type: 'INSTANCE', getMainComponentAsync: async () => prism3Main('0.237.0') as never, children: [frame([], { fills: [alias('VariableID:p3')] })] };
  const s = await probeFile(file({ page: [inner] }));
  ok(s.prism3Instances === 1 && s.prism3Bindings === 0, `file-kind: a remote instance counts once and its layers are not walked (instances ${s.prism3Instances}, bindings ${s.prism3Bindings})`);
}
// Styles are counted once each, however many layers take one, across every field a layer can take a style in.
{
  const s = await probeFile(file({ page: [text({ textStyleId: 'S:p3-body' }), text({ textStyleId: 'S:p3-body', fillStyleId: 'S:other' }), frame([text({ effectStyleId: 'S:p3-raised' })])] }));
  ok(s.prism3Styles === 2 && s.otherRemote === 1, `file-kind: counts 2 different Prism3 styles and 1 other (got ${s.prism3Styles} and ${s.otherRemote})`);
}
// The common library file: instances alone. The instance's own binding gives the key the name is found by, and is not counted.
{
  const bound: PageNode = { ...instance(prism3Main('0.237.0')), boundVariables: { fills: [alias('VariableID:p3')] } };
  const s = await probeFile(file({ page: [bound] }));
  ok(s.libraryName === 'Product Library' && s.prism3Bindings === 0,
    `file-kind: a page of instances alone still names the library, and counts no binding (name ${JSON.stringify(s.libraryName)}, bindings ${s.prism3Bindings})`);
  // Another library's collection under a Prism3 instance never lends its name.
  const other = await probeFile(file({ page: [{ ...instance(prism3Main('0.237.0')), boundVariables: { fills: [alias('VariableID:other')] } }] }));
  ok(other.libraryName === null && other.otherRemote === 0, `file-kind: an unstamped collection under a Prism3 instance gives no name and no count (name ${JSON.stringify(other.libraryName)}, other ${other.otherRemote})`);
}
// No name without the permission, and the decision does not move.
{
  const s = await probeFile(file({ page: [frame([], { fills: [alias('VariableID:p3')] })], libraries: 'refused' }));
  ok(s.libraryName === null && classifyFile(s) === 'library', `file-kind: a refused team-library read costs the name, not the decision (name ${JSON.stringify(s.libraryName)}, kind ${classifyFile(s)})`);
}
// The name lookup never costs the library home (the review of #5931). Each row is a page of Prism3 instances whose name
// cannot be had. The clock and the timers are real, on a 400 ms budget, so the lookup has to give up before the hard stop.
{
  const bound = (id: string): PageNode => ({ ...instance(prism3Main('0.237.0')), boundVariables: { fills: [alias(id)] } });
  const never = (): Promise<never> => new Promise<never>(() => {});
  const timed = (api: FileKindApi): FileKindApi => ({ ...api, now: () => Date.now(), after: (ms) => new Promise((r) => setTimeout(r, ms)) });
  const page = [bound('VariableID:p3')];
  const rows: [string, FileKindApi][] = [
    ['a library list that never answers', { ...file({ page }), libraryCollections: never }],
    ['a library list that answers after the budget', { ...file({ page }), libraryCollections: () => new Promise((r) => setTimeout(() => r(LIBRARIES), 800)) }],
    ['an instance\'s variable that cannot be read', file({ page, throws: true })],
    ['an instance\'s variable that never reads', { ...file({ page }), getVariableByIdAsync: never }],
    ['an instance whose bindings throw', file({ page: [{ ...instance(prism3Main('0.237.0')), get boundVariables(): never { throw new Error('read failed'); } }] })],
  ];
  for (const [name, api] of rows) {
    const s = await probeFile(timed(api), 400);
    ok(classifyFile(s) === 'library' && s.libraryName === null && s.stopped === null,
      `file-kind: ${name} opens the library home unnamed (kind ${classifyFile(s)}, name ${JSON.stringify(s.libraryName)}, stopped ${s.stopped})`);
  }
  const inTime = await probeFile(timed(file({ page })), 400);
  ok(inTime.libraryName === 'Product Library', `file-kind: a list that answers in time still names the library, with the timers on (got ${JSON.stringify(inTime.libraryName)})`);
}
// Two Prism3 libraries: the counts are of both, so neither one's name goes on them, in either layer order.
{
  const bound = (id: string): PageNode => ({ ...instance(prism3Main('0.237.0')), boundVariables: { fills: [alias(id)] } });
  const a = bound('VariableID:p3'), b = bound('VariableID:p3b');
  for (const [order, page] of [['the second library last', [a, a, a, b]], ['the second library first', [b, a, a, a]]] as const) {
    const s = await probeFile(file({ page: [...page] }));
    ok(s.libraryName === null && s.prism3Instances === 4 && classifyFile(s) === 'library',
      `file-kind: instances of two Prism3 libraries, ${order}, give no name (got ${JSON.stringify(s.libraryName)}, ${s.prism3Instances} instances)`);
  }
  const mixed = await probeFile(file({ page: [b, frame([], { fills: [alias('VariableID:p3')] })] }));
  ok(mixed.libraryName === null, `file-kind: an instance of one Prism3 library and a binding to another give no name (got ${JSON.stringify(mixed.libraryName)})`);
  const two = await probeFile(file({ page: [a, bound('VariableID:p3-type')] }));
  ok(two.libraryName === 'Product Library', `file-kind: two collections of one library still name it (got ${JSON.stringify(two.libraryName)})`);
}
// A stamp that is not a build stamp (another plugin wrote the key) confirms nothing.
{
  const forged = { remote: true, ...shared({ memberStamp: 'hello' }) };
  const s = await probeFile(file({ page: [instance(forged)] }));
  ok(classifyFile(s) === 'undecided', `file-kind: a memberStamp that is not ENGINE_VERSION|plan|revision confirms nothing → undecided (got ${classifyFile(s)})`);
}

// The outcome each kind posts: only a library file opens the library home; every other kind opens the start window.
for (const [k, want] of [['library', 'restore-input-library'], ['brand', 'restore-input-empty'], ['new', 'restore-input-empty'], ['undecided', 'restore-input-empty']] as const) {
  ok(outcomeOf(k) === want, `file-kind: ${k === 'undecided' ? 'an' : 'a'} ${k} file posts ${want} (got ${outcomeOf(k)})`);
}

// ── through the real `main.ts`: what the panel is told as the plugin opens ──────────────────────────────────────────
// The rows above hand `probeFile` a port built here; this holds the port `main.ts` builds over `figma`, and the messages it
// posts. The expected messages are literals.
{
  const g = globalThis as Record<string, unknown>;
  const settle = () => new Promise<void>((r) => setImmediate(r));
  g.__html__ = ''; g.PRISM3_BUILD = '2026-12-23T00:00:00Z tree-test0000'; g.PRISM3_DEV = false; g.PRISM3_NETWORK = false;
  // Zero-delay timers run; the rest (the budget, the polls) are held, so no clock decides a case.
  g.setTimeout = ((fn: () => void, ms?: number) => { if (!ms) setImmediate(fn); return 1; }) as unknown as typeof setTimeout;
  g.clearTimeout = (() => undefined) as unknown as typeof clearTimeout;
  const MAIN = pathToFileURL(resolve(dirname(fileURLToPath(import.meta.url)), 'src/main.ts')).href;
  const none = async () => [];
  let n = 0;
  const opened = async (page: PageNode[]): Promise<Record<string, unknown>[]> => {
    const posted: Record<string, unknown>[] = [];
    const host = {
      showUI: () => undefined, on: () => undefined, notify: () => ({ cancel: () => undefined }), loadAllPagesAsync: async () => undefined,
      ui: { postMessage: (m: Record<string, unknown>) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
      clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined, deleteAsync: async () => undefined },
      root: { name: 'product file', type: 'DOCUMENT', children: [], findAllWithCriteria: () => [], getSharedPluginData: () => '', getSharedPluginDataKeys: () => [], setSharedPluginData: () => undefined, getPluginData: () => '', setPluginData: () => undefined },
      currentPage: { name: 'Page 1', children: page },
      variables: { getLocalVariableCollectionsAsync: none, getLocalVariablesAsync: none,
        getVariableByIdAsync: async (id: string) => REMOTE.vars[id] ?? null, getVariableCollectionByIdAsync: async (id: string) => REMOTE.collections[id] ?? null },
      getStyleByIdAsync: async (id: string) => STYLES[id] ?? null,
      teamLibrary: { getAvailableLibraryVariableCollectionsAsync: async () => LIBRARIES },
      getLocalTextStylesAsync: none, getLocalEffectStylesAsync: none, getLocalPaintStylesAsync: none, getLocalGridStylesAsync: none, listAvailableFontsAsync: none,
    };
    g.figma = host;
    await import(`${MAIN}?open=${++n}`);
    host.ui.onmessage!({ type: 'ui-ready' });
    for (let i = 0; i < 60; i++) await settle();
    return posted.filter((m) => String(m.type).startsWith('restore-input'));
  };
  const lib = await opened([{ ...instance(prism3Main('0.237.0')), boundVariables: { fills: [alias('VariableID:p3')] } }, frame([], { fills: [alias('VariableID:p3')] }), text({ textStyleId: 'S:p3-body' })]);
  ok(JSON.stringify(lib) === JSON.stringify([{ type: 'restore-input-reading' }, { type: 'restore-input-library', library: { name: 'Product Library', versions: ['0.237.0'], instances: 1, bindings: 1, styles: 1 } }]),
    `file-kind/main: a library file through main.ts posts the reading, then the library and what the page uses (got ${JSON.stringify(lib)})`);
  const unstamped = await opened([instance(otherMain())]);
  ok(JSON.stringify(unstamped) === '[{"type":"restore-input-reading"},{"type":"restore-input-empty"}]', `file-kind/main: remote use with no Prism3 stamp opens Start (got ${JSON.stringify(unstamped)})`);
  const blank = await opened([]);
  ok(JSON.stringify(blank) === '[{"type":"restore-input-reading"},{"type":"restore-input-empty"}]', `file-kind/main: an empty file opens Start (got ${JSON.stringify(blank)})`);
}

console.log(`${failures ? `\n${failures} failure(s)` : '\nfile-kind: all checks pass'} — ${executed} assertions executed`);
if (failures > 0) process.exit(1);
process.exit(0);   // the held timers and the plugin's listeners would keep the process up
