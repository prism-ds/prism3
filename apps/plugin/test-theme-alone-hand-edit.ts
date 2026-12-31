/**
 * #7042 — A THEME RUN BY ITSELF DOESN'T HIDE A HAND EDIT AN OLDER RECORD HOLDS AS BUILT. Such an edit is told only by a value that isn't what its variable
 * comes to, so a theme that gives the variable that same value took it off the list, and the next update bound the variable again.
 *
 *   npx tsx apps/plugin/test-theme-alone-hand-edit.ts
 *
 * THE WORLD is the whole plugin on `empty-file.ts`'s host, its real Theme step writing the file's variables: Acme's default density, then its compact one,
 * which makes Radio control's medium dot smaller and leaves the plan as it is. A variable resolves here to the value the file holds, through its aliases.
 * The edits are accepted, and their mark taken off, which is the record a build before #6969 wrote.
 *
 * INDEPENDENCE (docs/34): counts, layers and what a hand sets are typed or read off the file's variables; what is read is the layers and what `main.ts` posted.
 *
 * Mutations this fails by name:
 *   · Theme writing nothing down (`noteEdits` not called) → `size/…`, `color/…`, `up to date/…`, `layer added/…`;
 *   · a hand-set color not looked for (`holdsPlain`, its paints) → `color/…`; a size (its bindings) → `size/…`;
 *   · a variant with a layer added by hand passed over (`unnotedEdits`) → `layer added/…`;
 *   · every set read, not only one holding such a value (`holdsPlain` always true) → `untouched/reads`;
 *   · what is written down left in the set's hash (`recorded`) → `in one run/…`.
 */
import { emptyFile } from './empty-file';
import { BASELINE_KEY, UNPROVEN_KEY } from './src/member-baseline';
import { STAMP_KEY } from './src/write-components';
import { NS } from './src/persist-figma';
import { seenOf } from '../studio/src/state/update-file';

/* eslint-disable @typescript-eslint/no-explicit-any */
let failed = 0, executed = 0;
const log = console.log, said: string[] = [];
const ok = (cond: boolean, label: string): void => { executed++; if (cond) log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) { said.push(a[0]); return; } log(...a); };

const { figma: host, pages, file, ui } = await emptyFile({ liveSets: true });
Object.assign(globalThis, { __html__: '', PRISM3_BUILD: '2026-12-31T00:00:00Z tree-test0000', PRISM3_DEV: false,
  figma: new Proxy(host, { get: (t: any, k) => (k === 'saveVersionHistoryAsync' ? async () => ({ id: 'v' }) : t[k]), has: (t: any, k) => k === 'saveVersionHistoryAsync' || k in t }) });
type Msg = { type: string; [k: string]: any };
const posted: Msg[] = [];
ui.postMessage = (m: Msg) => { posted.push(m); if (m.type === 'restore-input' && m.sent) ui.onmessage({ type: 'brand-taken', sent: m.sent }, {}); };
await import('./src/main');
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const answer = async (m: Msg, type: string): Promise<Msg> => {
  posted.length = 0;
  ui.onmessage(m, {});
  for (const t = Date.now(); ; await wait(1)) {
    const r = posted.find((x) => x.type === type || x.type === 'refused');
    if (r) { await wait(20); return r; }
    if (Date.now() - t > 60_000) throw new Error(`premise: no ${type}`);
  }
};

const ACME = { id: 'Acme', primary: '#5b3df5', neutral: { hue: 'cool', chroma: 'subtle' } };
/** What a variable comes to in the file, through its aliases. */
const valueOf = (v: any, seen = 0): any => { const x = Object.values(v.valuesByMode)[0] as any; return x?.type === 'VARIABLE_ALIAS' && seen < 9 ? valueOf(file.vars.find((y: any) => y.id === x.id), seen + 1) : x; };
const variable = (tail: string): any => file.vars.find((v: any) => v.name.endsWith(tail));
const theme = async (more: object): Promise<void> => {
  const r = await answer({ type: 'apply-theme', input: { ...ACME, ...more } }, 'apply-result');
  if (!r.ok) throw new Error(`premise: the theme wasn't written (${r.headline}; ${r.summary?.slice(0, 200)})`);
  for (const v of file.vars) v.resolveForConsumer = () => ({ value: valueOf(v) });
};
const COMPACT = { density: 'compact' };
const DEF = 'radio-control', HIT = /selection=checked.*size=medium, state=(rest|hover|pressed)$/;
const all = (): any[] => pages.flatMap((p) => p.children);
const set = (def = DEF): any => all().find((n) => n.type === 'COMPONENT_SET' && n.name === def);
const hit = (): any[] => set().children.filter((m: any) => HIT.test(m.name));
const dot = (m: any): any => m.children.find((c: any) => c.name === 'dot');
const get = (m: any, k: string): string => m.getSharedPluginData(NS, k);
const put = (m: any, k: string, v: string): void => m.setSharedPluginData(NS, k, v);
/** Drawn by an older Prism3 from the same plan, so an update redraws it. */
const outdate = (m: any): void => { const [v, p] = get(m, STAMP_KEY).split('|'); put(m, STAMP_KEY, `${v}|${p}|1`); };
const check = (def = DEF): Promise<Msg> => answer({ type: 'update-check-request', defs: [def] }, 'update-check');
const update = (c: Msg, handEdits: string, seen?: unknown): Promise<Msg> => answer({ type: 'update-sets', defs: [DEF], previewHash: c.previewHash, handEdits, ...(seen ? { seen } : {}) }, 'component-update-result');
const edited = (c: Msg): number => c.sets[0].handEdited;
const line = (r: Msg): string => (r.lines ?? []).filter((l: string) => l.includes(DEF)).join(' / ');
/** Radio control built under the default density, `edit` made on each medium checked one and accepted, with the record a build before #6969 left. */
const world = async (edit: (m: any) => void, old: (m: any) => boolean = () => true): Promise<void> => {
  await theme({});
  set()?.remove();
  await answer({ type: 'build-components', def: DEF }, 'component-result');
  hit().forEach(edit);
  await update(await check(), 'accept');
  for (const m of set().children) {
    const { accepted: _a, ...b } = JSON.parse(get(m, BASELINE_KEY));
    put(m, BASELINE_KEY, JSON.stringify(b)); put(m, UNPROVEN_KEY, '');
    if (old(m)) outdate(m);
  }
};
const MD = 'control/size/md/dot', SMALL = 8;
const small = (m: any): void => { for (const k of ['width', 'height']) dot(m).setBoundVariable(k, null); dot(m).resize(SMALL, SMALL); };
const isSmall = (m: any): boolean => dot(m).width === SMALL && !dot(m).boundVariables?.width && !dot(m).boundVariables?.height;

log('a theme run by itself, then an update (#7042)');
await theme({});
for (const def of ['checkbox-control', 'tag']) await answer({ type: 'build-components', def }, 'component-result');
{
  const records = (def: string): string => JSON.stringify(set(def).children.map((m: any) => get(m, BASELINE_KEY)));
  await world(small);
  const was = valueOf(variable(MD)), first = await check(), plain = ['checkbox-control', 'tag'].map(records);
  let reads = 0;
  const watched = ['checkbox-control', 'tag'].flatMap((d) => set(d).children as any[]);
  for (const m of watched) { const real = m.getSharedPluginData; Object.defineProperty(m, 'getSharedPluginData', { configurable: true, enumerable: false, writable: true, value: (ns: string, k: string) => { if (k === BASELINE_KEY) reads++; return real.call(m, ns, k); } }); }
  await theme(COMPACT);
  const readThen = reads, again = await check();
  ok(was === 10 && valueOf(variable(MD)) === SMALL && edited(first) === 6, `premise: six dots sized by hand are listed, and the theme gives their variable that size (${was} → ${valueOf(variable(MD))}; ${edited(first)})`);
  ok(edited(again) === 6, `size/named: the next check still lists the six (${edited(again)})`);
  ok(watched.length > 50 && readThen === 0 && JSON.stringify(['checkbox-control', 'tag'].map(records)) === JSON.stringify(plain), `untouched/reads: two sets nobody touched aren't read before the theme, and their records stay as they were (${readThen} of ${watched.length})`);
  ok(edited(await check('checkbox-control')) === 0 && edited(await check('tag')) === 0, 'untouched/named: and neither lists an edit');
  const others = set().children.filter((m: any) => !HIT.test(m.name)).every((m: any) => !JSON.parse(get(m, BASELINE_KEY)).accepted);
  const r = await update(again, 'keep');
  ok(others && line(r).includes('60 updated in place, 6 hand edits kept (dot size)') && hit().every(isSmall), `size/kept: an update with Keep writes the set and leaves the six, naming them, and no other variant is marked (${line(r).slice(0, 140)}; ${hit().filter(isSmall).length} left)`);
  set().children.forEach(outdate);
  await update(await check(), 'overwrite');
  ok(hit().every((m) => !!dot(m).boundVariables?.width), 'size/overwritten: and Overwrite still gives each its variable back');
}
{
  // The dot's own color, set to what the next brand's variable comes to.
  const RED = { primary: '#c02020' }, name = (): string => file.vars.find((v: any) => v.id === dot(hit()[0]).fills[0].boundVariables.color.id).name;
  await world(() => undefined);
  const at = name();
  await theme(RED);
  const { r, g, b } = valueOf(variable(at)), paint = { type: 'SOLID', color: { r, g, b }, opacity: 1, visible: true };
  await world((m) => { dot(m).fills = [paint]; });
  const first = edited(await check());
  await theme(RED);
  const again = await check(), res = await update(again, 'keep');
  ok(first === 6 && edited(again) === 6 && hit().every((m) => !dot(m).fills[0].boundVariables?.color) && line(res).includes('6 hand edits kept'), `color/kept: so does a color set by hand that the next brand's variable comes to (${first}, ${edited(again)}; ${line(res).slice(0, 120)})`);
}
{
  // Nothing to update on the six when Theme runs. The version after changes them all.
  await world(small, (m) => !HIT.test(m.name));
  await theme(COMPACT);
  set().children.forEach(outdate);
  const c = await check();
  ok(edited(c) === 6, `up to date/named: an edit on a variant with nothing to update is still listed once a version changes it (${edited(c)})`);
}
{
  await world(small);
  const note = host.createFrame();
  note.name = 'my note';
  hit()[0].appendChild(note);
  await theme(COMPACT);
  note.remove();
  const c = await check();
  ok(edited(c) === 6, `layer added/named: and one on a variant that held a layer added by hand when Theme ran, once that layer is gone (${edited(c)})`);
}
{
  // Update file with Theme ticked: three of the six up to date. What Theme writes down isn't somebody's change.
  await world(small, (m) => !/state=(hover|pressed)$/.test(m.name) || !HIT.test(m.name));
  const first = await check();
  ui.onmessage({ type: 'update-run', n: 1, on: true, steps: ['theme', 'update'] }, {});
  await theme(COMPACT);
  const again = await check(), r = await update(again, 'keep', seenOf([DEF], first.sets, again.sets) as unknown);
  ui.onmessage({ type: 'update-run', n: 1, on: false }, {});
  ok(first.sets[0].hash === again.sets[0].hash && line(r).includes('updated in place') && !line(r).includes('It changed in the file') && hit().every(isSmall), `in one run/updated: with Theme and the set in one run, the set updates and the six stay (${line(r).slice(0, 160)})`);
}
log(`${failed ? `\n✗ ${failed} of ${executed} failed` : '\n✓ all passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
