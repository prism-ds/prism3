/**
 * #6013 — AN OLDER PRISM3 DOES NOT WRITE TO A FILE A NEWER ONE WROTE, THROUGH THE REAL `main.ts`.
 *
 *   npx tsx apps/plugin/test-newer-build.ts
 *
 * THE BUG: an older build read a newer build's file as out of date, listed Theme as due and put its older values back.
 *
 * THE WORLD: one `main.ts`, over the file shim, whose `PRISM3_BUILD_AT` the test moves between a newer build's time and an
 * older one's. The newer build applies a theme; then the older one is asked for every write the panel can send, and for
 * an agent's.
 *
 * INDEPENDENCE (docs/34): "nothing was written" is counted at the host, every plugin-data write and every variable's
 * values, never read off the stamp module. The requests are typed here from `messages.ts`, and the times are literals.
 *
 * Mutations this fails by name:
 *   · `newerBuild` answering null → `older/<write>` and `#6013 older/said` (the fault itself);
 *   · `guarded` not asking `newerRefusal` → `#6013 older/apply-theme` and the other panel writes;
 *   · `refusedWhileHeld` not asking → `#6013 older/doc-settings-save`, `older/add-queue`;
 *   · the dispatcher's `refuse` not asking → `#6013 agent/code`;
 *   · `asNewer` returning the read as it is → `#6013 older/not due`;
 *   · `stampBuild` dropped from Apply Theme → `#6013 newer/stamped`; from `recordSets` → `record/sets`;
 *   · `panelsAddedNow` saving in a newer file → `#6013 check/writes nothing`;
 *   · `stampBuild` lowering a stamp → `#6013 record/never lowered`; both together → `#6013 check/still held` (the review's case);
 *   · `isStamp` letting anything through, or a future date → `#6013 open/malformed`;
 *   · `unknownFields` dropped → `#6013 docs/unknown kept`.
 */
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON } from '@prism3/engine';
import { FileShim } from './file-shim';
import { themePlans } from './src/apply-theme';
import { BUILT_BY_KEY, newerFileMessage, readStamps } from './src/build-stamp';
import { readLedger, recordSets } from './src/as-built-ledger';
import { DOC_SETTINGS_KEY, saveDocSettings } from './src/doc-settings';
import { toHostMessage } from '../studio/src/write-adapter';
import { initialHostSession, reduce } from '../studio/src/state/host-session';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const j = (v: unknown): string => (JSON.stringify(v) ?? 'undefined').slice(0, 260);

const ex = EXAMPLE_BRANDS_JSON as Record<string, BrandInput>;
const A = structuredClone(ex.harbor) as BrandInput, B = structuredClone(ex.aurora ?? ex.prism3) as BrandInput;
const file = new FileShim();
const faces = new Map<string, { family: string; style: string }>();
for (const b of [A, B]) for (const r of themePlans(b).textPlan) faces.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
file.faces = [...faces.values()];

const posted: any[] = [], notices: string[] = [], dataWrites: string[] = [];
const data = new Map<string, string>();
const root = {
  name: 'two builds', type: 'DOCUMENT', children: [] as unknown[], findAllWithCriteria: () => [], findAll: () => [],
  getPluginData: () => '', setPluginData: (k: string) => { dataWrites.push(k); },
  getSharedPluginData: (ns: string, k: string) => data.get(`${ns}/${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { dataWrites.push(`${ns}/${k}`); data.set(`${ns}/${k}`, v); },
};
Object.defineProperty(file, 'root', { value: root });
Object.assign(file, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined, deleteAsync: async () => undefined },
  on: () => undefined, notify: (m: string) => { notices.push(m); return { cancel: () => undefined }; },
  getNodeByIdAsync: async () => null, loadAllPagesAsync: async () => undefined, saveVersionHistoryAsync: async () => ({ id: 'v' }),
});
const g = globalThis as Record<string, unknown>;
g.figma = file; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-23T00:00:00Z tree-test0000'; g.PRISM3_DEV = false; g.PRISM3_NETWORK = true;
// 2026-12-01 and 2026-12-04, in seconds.
const OLDER = 1_796_083_200, NEWER = 1_796_342_400;
/** Become the build whose source is from `at`: a release, or (`folder`) a build from a folder. */
const as = (at: number | null | undefined, folder = false): void => { g.PRISM3_BUILD_AT = at; g.PRISM3_RELEASE = !folder; };
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };
as(NEWER);
await import('./src/main');

const ask = async (msg: unknown, kinds: readonly string[], ms = 60_000): Promise<any> => {
  posted.length = 0;
  (file as unknown as { ui: { onmessage: (m: unknown) => void } }).ui.onmessage(msg);
  for (const t0 = Date.now(); Date.now() - t0 < ms;) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) return r;
    await new Promise((res) => setTimeout(res, 2));
  }
  return null;
};
const values = (): string => JSON.stringify([file.vars.map((v: any) => [v.name, v.valuesByMode]), Object.values(file.styles as Record<string, any[]>).map((l) => l.map((s) => s.name)), file.collections.map((c: any) => [c.name, c.modes])]);
const stamps = (): Record<string, { at: number }> => readStamps(root as never);

console.log('\nopen — a file with no stamp, or none that reads, works as before (#6013)');
as(undefined);
let r = await ask({ type: 'apply-theme', input: A }, ['apply-result']);
ok(r?.ok === true && !data.has(`prism3/${BUILT_BY_KEY}`), `#6013 open/no build time: a build that can't say when its source is from writes, and stamps nothing (${j(r?.headline)})`);
as(OLDER);
r = await ask({ type: 'apply-theme', input: B }, ['apply-result']);
ok(r?.ok === true && stamps().theme?.at === OLDER, `#6013 open/no stamp: a file from before stamps takes the older build's write, which stamps it (${j(stamps())})`);
for (const bad of ['not json', '[]', 'null', '{"theme":{"at":"9999999999"}}', '{"theme":null}', '{"theme":{"engine":"9","rev":1,"at":null}}', '{"theme":{"engine":"9","rev":1,"at":99999999999}}']) {
  data.set(`prism3/${BUILT_BY_KEY}`, bad);
  if (newerFileMessage(root as never) !== null) { ok(false, `#6013 open/malformed: ${bad} locks the file`); break; }
}
r = await ask({ type: 'apply-theme', input: A }, ['apply-result']);
ok(r?.ok === true && stamps().theme?.at === OLDER, `#6013 open/malformed: a stamp that doesn't read, or is dated in the future, never locks the file, and the next write replaces it (${j(stamps())})`);

console.log('\nnewer — the newer build writes, and says so');
as(NEWER);
r = await ask({ type: 'apply-theme', input: B }, ['apply-result']);
ok(r?.ok === true && stamps().theme?.at === NEWER, `#6013 newer/stamped: a newer build writes an older build's file, and the theme's stamp is its own (${j(stamps())})`);

console.log('\nolder — every write the panel can send is refused, and nothing is written');
as(OLDER);
const WORDS = /^A newer release of Prism3 \(engine \S+, 2026-12-04 00:00 UTC\) wrote this file, so this one \(engine \S+, 2026-12-01 00:00 UTC\) won't change it\. Update Prism3: close it and open it again\. If you added it from a folder, import a newer version\. You can still look through the file here\.$/;
const before = values();
const WRITES: [string, unknown, string[]][] = [
  ['apply-theme', { type: 'apply-theme', input: A }, ['apply-result']],
  ['build-components', { type: 'build-components', def: 'divider', input: A }, ['component-result']],
  ['file-setup', { type: 'file-setup' }, ['file-setup-result']],
  ['style-guide', { type: 'style-guide' }, ['style-guide-result']],
  ['style-guide-cleanup', { type: 'style-guide-cleanup', ids: ['1:2'], untouched: [] }, ['style-guide-cleanup-result']],
  ['prune', { type: 'prune', input: A, confirm: true, previewHash: 'x' }, ['prune-result']],
  ['update-sets', { type: 'update-sets', defs: ['divider'], previewHash: 'x', handEdits: 'keep', input: A }, ['component-update-result']],
  ['draw-specs', { type: 'draw-specs' }, ['component-result', 'specs-result']],
  ['panels-clean', { type: 'panels-clean', confirm: true }, ['panels-clean-result']],
  ['updates-off', { type: 'updates-off', def: 'divider', off: true }, ['updates-off']],
];
for (const [name, msg, kinds] of WRITES) {
  dataWrites.length = 0;
  const x = await ask(msg, kinds);
  ok(x?.type === 'refused' && x.code === 'newer-file' && x.agent === false && WORDS.test(x.message) && dataWrites.length === 0 && values() === before,
    `#6013 older/${name}: refused with the reason, and the host saw no write (${j(x)}; ${dataWrites.join() || 'none'})`);
}
// #6015 (mutation: `newerFileMessage` dropped from the `updates-off` case → this arm): the Queue waits for the answer as well.
{
  const x = await ask({ type: 'updates-off', def: 'divider', off: true }, ['updates-off']);
  const own = posted.find((m: any) => m?.type === 'updates-off') as any;
  ok(x?.type === 'refused' && own?.ok === false && own.def === 'divider' && /won't change it/.test(own.error), `#6015 updates off, newer file: refused, and answered with why (${j(own)})`);
}
for (const [name, msg, kind] of [
  ['doc-settings-save', { type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, 'doc-settings'],
  ['add-queue', { type: 'add-queue', ids: ['divider'], on: true, add: true }, 'add-queue'],
] as const) {
  dataWrites.length = 0; notices.length = 0;
  const x = await ask(msg, [kind]);
  ok(x?.type === kind && WORDS.test(notices[0] ?? '') && dataWrites.length === 0, `#6013 older/${name}: not saved, and a notice says why (${j(notices)}; ${dataWrites.join() || 'no write'})`);
}

console.log('\nolder — the file still reads, and nothing in it is due');
notices.length = 0;
const sets = await ask({ type: 'file-sets-request', input: A }, ['file-sets']);
const due = await ask({ type: 'due-request', input: A, seq: 7 }, ['file-due']);
// #5083: the answer carries its request's number, on the path that replaces it for a newer file too; none asked, none said.
const tagged = await ask({ type: 'file-sets-request', input: A, seq: 41 }, ['file-sets']);
ok(tagged?.seq === 41 && tagged.newer === true && sets !== null && !('seq' in sets), `#5083 the file's read answers with the number it was asked with (${j([tagged?.seq, sets?.seq ?? null])})`);
ok(sets?.newer === true && WORDS.test(sets.error) && j(sets.due) === '{}' && due?.theme === false && j(due.due) === '{}' && WORDS.test(due.error),
  `#6013 older/not due: a brand that differs offers no Theme and no set, and both reads carry the reason (${j({ theme: due?.theme, due: due?.due, newer: sets?.newer })})`);
await ask({ type: 'file-sets-request', input: A }, ['file-sets']);
ok(notices.length === 1 && WORDS.test(notices[0]), `#6013 older/said: the canvas says so once, not at every read (${notices.length})`);
const saved = await ask({ type: 'saved-input-request' }, ['saved-input']);
const preview = await ask({ type: 'prune', input: B, confirm: false }, ['prune-result']);
ok(saved?.input?.id === B.id && !saved.error && preview?.type === 'prune-result' && preview.applied === false, `#6013 older/reads: the brand and Clean up's preview still read (${j(saved?.input?.id)}, ${j(preview?.headline)})`);

console.log('\npanel — the refusal ends the request, in its own words');
{
  const heard = (cmd: string) => toHostMessage({ pluginMessage: { type: 'refused', code: 'newer-file', cmd, agent: false, message: 'why', held: cmd } })!;
  const parsed = heard('apply-theme');
  const s = reduce({ ...initialHostSession(), applyState: 'pending' } as never, parsed as never) as unknown as { applyState: unknown; refused: { newer?: true; message: string } };
  const { refusedLine } = await import('../studio/src/shell/activity');
  ok(s.applyState !== 'pending' && s.refused.newer === true && refusedLine(s.refused as never) === 'why',
    `#6013 panel/settles: Theme stops waiting, and the line is the reason, not "already running" (${j({ apply: s.applyState, line: refusedLine(s.refused as never) })})`);
  const c = reduce({ ...initialHostSession(), panelsClean: { busy: 'remove', count: null, verdict: null } } as never, heard('prune') as never);
  ok(c.panelsClean.busy === false, `#6013 panel/clean up: a refused removal stops saying Removing (${j(c.panelsClean)})`);
  const f = reduce(initialHostSession(), toHostMessage({ pluginMessage: sets })! as never);
  ok(f.fileSets?.newer === true && WORDS.test(f.fileSets.error ?? ''), '#6013 panel/queue: the Updates drawer is handed the reason to show in place of the Queue');
}

console.log('\nagent — a write is refused by code; a read and a layer edit are not');
{
  await ask({ type: 'agent-link', on: true }, ['agent-link-state']);
  let n = 0;
  const run = async (cmd: string, args: unknown): Promise<any> => (await ask({ type: 'agent-command', command: { v: 1, id: `n${++n}`, cmd, args, issuedAt: '2026-12-23T00:00:00Z' } }, ['agent-result']).then(async (x) => (x?.type === 'agent-result' ? x : posted.find((m) => m?.type === 'agent-result') ?? new Promise((res) => setTimeout(() => res(posted.find((m) => m?.type === 'agent-result')), 200))))).result;
  dataWrites.length = 0;
  const w = [await run('apply-theme', { input: A }), await run('build-components', { def: 'divider' }), await run('prune', { input: A, confirm: true, previewHash: 'x' })];
  ok(w.every((x) => x?.ok === false && x.error?.code === 'newer-file' && WORDS.test(x.error.message)) && values() === before && !dataWrites.some((k) => !k.startsWith('prism3agent')),
    `#6013 agent/code: three writes are answered newer-file and write nothing (${j(w.map((x) => x?.error?.code))}; ${dataWrites.join() || 'none'})`);
  const d = await run('docs-select', { output: 'specs', choice: 'all' });
  ok(d?.ok === false && WORDS.test(d.result?.verdict?.error ?? ''), `#6013 agent/docs: a Docs choice fails with the reason (${j(d?.result?.verdict)})`);
  const q = await run('activity', {}), e = await run('set-properties', { version: 'v', edits: [{ id: '9:9', props: { Label: 'x' } }] });
  ok(q?.ok === true && e?.error?.code !== 'newer-file', `#6013 agent/reads: a read answers, and a layer edit isn't Prism3's own drawing, so it isn't refused here (${j([q?.ok, e?.error?.code ?? 'ran'])})`);
  await ask({ type: 'agent-link', on: false }, ['agent-link-state']);
}

console.log('\nupdated — the way out: the same person on the newer build, or a later one');
as(NEWER);
r = await ask({ type: 'apply-theme', input: A }, ['apply-result']);
ok(r?.ok === true, `#6013 updated/same: the build that wrote the file writes to it (${j(r?.headline)})`);
as(NEWER + 1);
r = await ask({ type: 'apply-theme', input: B }, ['apply-result']);
ok(r?.ok === true && stamps().theme?.at === NEWER + 1, `#6013 updated/later: so does a later one, a rollback included, and its stamp takes over (${j(stamps().theme)})`);

console.log('\ncheck — an older build\'s update check writes nothing, so the lock holds');
{
  // The review's four steps: only Docs holds the newer stamp, on a record that never said whether usage panels are added.
  for (const k of [BUILT_BY_KEY, DOC_SETTINGS_KEY]) data.delete(`prism3/${k}`);
  as(OLDER);
  await ask({ type: 'apply-theme', input: A }, ['apply-result']);
  as(NEWER);
  await ask({ type: 'doc-settings-save', settings: { panels: false, cover: true, styleGuide: null } }, ['doc-settings']);
  as(OLDER);
  const first = await ask({ type: 'apply-theme', input: B }, ['apply-result']);
  dataWrites.length = 0;
  const check = await ask({ type: 'update-check-request', defs: ['divider'], input: B }, ['update-check']);
  const wrote = dataWrites.join();
  const again = await ask({ type: 'apply-theme', input: B }, ['apply-result']);
  ok(first?.code === 'newer-file' && check !== null && wrote === '' && stamps().docs?.at === NEWER,
    `#6013 check/writes nothing: the check answers and leaves the Docs record and its stamp alone (${j(check?.type)}; ${wrote || 'no write'}; ${j(stamps().docs)})`);
  ok(again?.code === 'newer-file', `#6013 check/still held: Theme is refused after the check as before it (${j(again?.code ?? again?.headline)})`);
}

console.log('\nfolder — a build from a folder never locks anyone out, and a newer release holds it off too');
{
  // Owner decision 2026-12-23. MUTATION: `stampBuild` not asking `PRISM3_RELEASE` → `folder/release still writes` and
  // `folder/stamp kept`.
  const apply = (input: BrandInput) => ask({ type: 'apply-theme', input }, ['apply-result']);
  for (const k of [BUILT_BY_KEY, DOC_SETTINGS_KEY]) data.delete(`prism3/${k}`);
  as(OLDER); await apply(A);
  as(NEWER, true);
  const f = await apply(B);
  await ask({ type: 'doc-settings-save', settings: { panels: false, cover: true, styleGuide: null } }, ['doc-settings']);
  ok(f?.ok === true && j(Object.entries(stamps()).map(([k, v]) => [k, v.at])) === j([['theme', OLDER]]), `#6013 folder/stamp kept: a newer folder build writes, and leaves the release's stamp as it was (${j(stamps())})`);
  as(OLDER);
  const back = await apply(A);
  ok(back?.ok === true, `#6013 folder/release still writes: the older release writes the file after it (${j(back?.code ?? back?.headline)})`);
  as(NEWER); await apply(B);
  as(OLDER); const rel = await apply(A);
  as(OLDER, true); const fold = await apply(A);
  ok(rel?.code === 'newer-file' && fold?.code === 'newer-file', `#6013 folder/newer release: it holds off an older release and an older folder build (${j([rel?.code, fold?.code])})`);
  as(NEWER + 1, true); const ahead = await apply(A);
  ok(ahead?.ok === true && stamps().theme?.at === NEWER, `#6013 folder/not lowered or raised: a folder build newer than the release writes, and the stamp stays the release's (${j(stamps().theme)})`);
  as(NEWER);
  ok((await apply(B))?.ok === true, '#6013 folder/release after it: and that release goes on writing');
}

console.log('\nrecord — sets and Docs are stamped, each by name; fields nobody here knows are kept');
{
  const d2 = new Map<string, string>();
  const node = { getSharedPluginData: (ns: string, k: string) => d2.get(`${ns}/${k}`) ?? '', setSharedPluginData: (ns: string, k: string, v: string) => { d2.set(`${ns}/${k}`, v); }, getPluginData: () => '', setPluginData: () => undefined };
  const entry = { def: 'a', rev: 1, engine: '0' };
  as(OLDER); recordSets(node as never, { tag: entry, button: entry });
  as(NEWER); recordSets(node as never, { tag: entry });
  const s = readStamps(node as never);
  ok(s['set:tag']?.at === NEWER && s['set:button']?.at === OLDER && Object.keys(readLedger(node as never)).length === 2, `#6013 record/sets: each set names the build that last recorded it (${j(s)})`);
  as(OLDER);
  ok(newerFileMessage(node as never) !== null, '#6013 record/any: one newer record is enough to hold the file');
  // A run already going when a newer build writes ends by recording what it wrote: it never takes the newer name off.
  recordSets(node as never, { tag: entry });
  ok(readStamps(node as never)['set:tag']?.at === NEWER, `#6013 record/never lowered: an older build's write leaves a newer stamp (${j(readStamps(node as never)['set:tag'])})`);
  as(NEWER);
  d2.set(`prism3/${DOC_SETTINGS_KEY}`, JSON.stringify({ panels: true, panelsAdded: true, cover: true, coverAdded: true, styleGuide: null, later: { keep: ['me'] } }));
  saveDocSettings(node as never, { panels: true, cover: true, styleGuide: { view: null } });
  const kept = JSON.parse(d2.get(`prism3/${DOC_SETTINGS_KEY}`)!);
  ok(j(kept.later) === '{"keep":["me"]}' && kept.panelsAdded === true && kept.styleGuide?.view === null, `#6013 docs/unknown kept: a save writes a field it doesn't know back as found (${j(kept)})`);
  ok(readStamps(node as never).docs?.at === NEWER, '#6013 record/docs: a Docs save stamps its own record');
  const full = { ...node, setSharedPluginData: () => { throw new Error('too large'); } };
  let threw = false; try { (await import('./src/build-stamp')).stampBuild(full as never, ['theme']); } catch { threw = true; }
  ok(!threw, '#6013 record/refused: a stamp the host refuses never fails the write it describes');
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
