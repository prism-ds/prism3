/**
 * #6967 — A SIZE KEPT BECAUSE IT WAS IN USE IS OFFERED ONCE NOTHING USES IT, through the real `main.ts`: Update file's read
 * (`file-sets`), the badge's recount (`file-due`), the check and the ticked removal, each posted as the panel posts it.
 *
 *   npx tsx apps/plugin/test-size-freed.ts
 *
 * THE BUG. The update that keeps a size records its set as built, and only a due set is checked, so the size was never offered
 * again. `test-size-removal.ts` missed it: it asked the check for the set by name, as the panel does only for a set listed due.
 * So every step here goes by what the read lists, and what was removed is counted on the pages.
 *
 * THE RECORD IS THE OLD ONE. The fix writes nothing new, in the ledger or on the set, so a set recorded before it is offered as
 * well. `old record/…` holds that: the entry's fields are typed here, and it is the record a set with nothing turned off has.
 *
 * Mutations this fails by name:
 *   · `freed` not given to the read's `dueOf` → `freed/listed`; to the recount's → `freed/badge`;
 *   · the check's answer passed over (every size `freeSizes` gives listed) → `edited/quiet`; with `freeSizes` letting a used size by
 *     as well → `in use/quiet`;
 *   · the removal trusting that answer (`here.some(…uses)` out of `removeSizes`) → `late/kept`;
 *   · a use inside another size that goes too read as a use (`gone` never) → `nested/both listed`;
 *   · `viewEpoch` out of the badge's memo → `badge/follows a change`; `freeSizes` run for one pass → `settles/nested in a used one`;
 *   · single components not looked for (`single` false) → `spinner/listed`.
 */
import { componentDefs } from '@prism3/engine/components';
import { NS } from './src/persist-figma';
import { LEDGER_KEY, readLedger, recordSets } from './src/as-built-ledger';
import { dropViews } from './src/member-views';
import { freeSizes } from './src/size-removal';
import { UPDATES_OFF_KEY } from './src/updates-off';
import { DEFS, below, check, count, drop, finish, j, keep, make, offer, ofSize, ok, retained, row, send, set, states, update, w } from './size-removal-world';

const T = ['tag', 'tag-group'], C = ['checkbox-control', 'checkbox-row'];
/** Checkbox's whole family, so no parent asks for a size back. */
const FAMILY = [...C, 'checkbox-group', 'choice-tile-group'];
const due = async (): Promise<string[]> => { const s = await states(); return DEFS.filter((d) => s[d] === 'due'); };
/** Every size on and built again, then large off for `defs`, with whatever `put` places first; the update keeps what is used. */
const start = async (defs: string[], put: () => void): Promise<void> => {
  keep();
  await update(await check(), null);
  put();
  keep(['small', 'medium'], defs);
  await update(await check(), DEFS);
};
/** What Update file does: the check over the sets the read lists due, and no other. */
const run = async (tick: string[] | null): Promise<any> => { const l = await due(); return l.length ? update(await check(l), tick, l) : null; };

/* ── kept, then freed ──────────────────────────────────────────────────────────────────────────────────────── */
let a: any, b: any;
await start(T, () => { a = w.card(ofSize('tag', 'large')[0], 'One'); b = w.card(ofSize('tag', 'large')[3], 'Two'); });
ok(count().tag[2] === 15 && j(await due()) === '[]', `in use/quiet: a size two instances use is kept, and its set is not listed (${count().tag}; ${j(await due())})`);
{
  const e = readLedger(w.root as never).tag;
  ok(j(Object.keys(e).sort()) === j(Object.keys(readLedger(w.root as never)['checkbox-control']).sort()) && !w.data.get(`${NS}:${LEDGER_KEY}`)!.includes('size'), `old record/no mark: the set is recorded as any other, so one recorded before the fix reads the same (${Object.keys(e)})`);
}
a.swapComponent(ofSize('tag', 'medium')[0]);
ok(j(await due()) === '[]', `in use/one left: with one of the two moved it is still not listed (${j(await due())})`);
b.swapComponent(ofSize('tag', 'medium')[3]);
{
  const before = w.every().length, data = w.data.get(`${NS}:${LEDGER_KEY}`);
  ok(j(await due()) === '["tag"]', `freed/listed: once both have moved to medium, the set is listed (${j(await due())})`);
  const r = await send({ type: 'due-request', seq: 7 }, 'file-due');
  ok(r?.due?.tag?.state === 'due' && r.due['tag-group'].state === 'current', `freed/badge: the badge counts it too, and only it (${j([r?.due?.tag, r?.due?.['tag-group']])})`);
  ok(w.every().length === before && w.data.get(`${NS}:${LEDGER_KEY}`) === data, 'freed/reads only: listing it writes nothing');
  const c = await check(await due());
  ok(offer(c) === '[{"def":"tag","sizes":["large"],"variants":15}]' && row(c, 'tag').handEdited === 0, `freed/offered: the check offers its 15 variants (${offer(c)})`);
}
{
  // As the rehearsal file was: recorded by an earlier version and another build of the plugin.
  const was = readLedger(w.root as never).tag;
  recordSets(w.root as never, { tag: { ...was, engine: '0.240.0', build: 'another' } });
  const old = await due();
  ok(j(old) === '["tag"]' && offer(await check(old)).includes('"variants":15'), `old record/earlier version: a set an earlier version recorded with the size in use is listed and offered (${j(old)})`);
  recordSets(w.root as never, { tag: was });
}
{
  // The badge keeps its answer only until Figma reports a change, which drops the kept reads (`dropViews`).
  const badge = async (): Promise<string> => (await send({ type: 'due-request', seq: 8 }, 'file-due')).due.tag.state;
  const was = await badge(), back = w.card(ofSize('tag', 'large')[1], 'Back');
  dropViews();
  const used = await badge();
  drop(back);
  dropViews();
  ok(was === 'due' && used === 'current' && await badge() === 'due', `badge/follows a change: placed again it is not counted, and taken out it is (${was}, ${used})`);
}
{
  // `freeSizes` alone: B is used only inside A, and A by a page, so neither is free, whichever is asked first.
  const page = { id: 'p', type: 'PAGE', name: 'Page' }, A = { id: 'a', type: 'COMPONENT', parent: page }, B = { id: 'b', type: 'COMPONENT', parent: page };
  const inst = (id: string, parent: unknown) => ({ id, type: 'INSTANCE', name: id, parent });
  const nodeA = { ...A, getInstancesAsync: async () => [inst('i1', page)] }, nodeB = { ...B, getInstancesAsync: async () => [inst('i2', A)] };
  const one = (def: string, n: { id: string }) => ({ def, off: [{ id: n.id, member: 'size=large' }], nodes: new Map([[n.id, n]]) });
  const none = { findAllWithCriteria: () => [] };
  const both = [await freeSizes([one('B', nodeB), one('A', nodeA)], none), await freeSizes([one('A', nodeA), one('B', nodeB)], none)];
  const alone = await freeSizes([one('B', nodeB), one('A', { ...A, getInstancesAsync: async () => [] } as never)], none);
  ok(both.every((m) => m.size === 0) && alone.size === 2, `settles/nested in a used one: a size inside one still used is not free, and both are once it isn't (${both.map((m) => m.size)}; ${alone.size})`);
}
await run(null);
ok(count().tag[2] === 15 && j(await due()) === '["tag"]', `unticked/still listed: left unticked it stays, and stays listed (${count().tag}; ${j(await due())})`);

/* ── nothing in use or edited goes ─────────────────────────────────────────────────────────────────────────── */
{
  const c = await check(await due());
  const late = w.card(ofSize('tag', 'large')[5], 'Late');
  const u = await update(c, ['tag'], ['tag']);
  ok(count().tag[2] === 15 && late.mainComponent.id === ofSize('tag', 'large')[5].id, `late/kept: one placed after the check keeps the size whole (${count().tag}; ${u.headline})`);
  ok(j(await due()) === '[]', `late/quiet: and the set is not listed while it is used (${j(await due())})`);
  drop(late);
}
{
  const m = ofSize('tag', 'large')[2], was = m.opacity;
  m.opacity = 0.5;
  ok(j(await due()) === '[]', `edited/quiet: a size nothing uses with a variant edited by hand is not listed (${j(await due())})`);
  const u = await update(await check(['tag']), ['tag'], ['tag']);
  ok(count().tag[2] === 15 && m.opacity === 0.5, `edited/kept: and asked for by name and ticked, it stays whole, edit and all (${count().tag}; ${u.headline})`);
  m.opacity = was;
  ok(j(await due()) === '["tag"]', `edited/undone: with the edit undone it is listed (${j(await due())})`);
}
{
  set('tag').setSharedPluginData(NS, UPDATES_OFF_KEY, 'designer');
  const s = (await states()).tag;
  set('tag').setSharedPluginData(NS, UPDATES_OFF_KEY, '');
  ok(s === 'off', `updates off/left: a set whose updates are off is not listed for it (${s})`);
}
{
  const u = await run(['tag']);
  ok(j(count().tag) === '[15,15,0]' && u.headline === '✓ 15 removed by the Sizes setting' && w.every().includes(a) && below(w.cards).includes(b), `ticked/removed: the freed size goes, and the moved instances stay (${count().tag}; ${u.headline})`);
  ok(j(await due()) === '[]', `ticked/done: nothing is listed (${j(await due())})`);
}

/* ── a size nested in another that goes with it ────────────────────────────────────────────────────────────── */
{
  let i: any;
  await start(FAMILY, () => { i = w.card(ofSize('checkbox-row', 'large')[0], 'Row'); });
  ok(j(C.map((d) => retained(d).length)) === '[30,2]' && j(await due()) === '[]', `nested/in use: a placed row keeps its size and the control inside it, and neither is listed (${j(count())}; ${j(await due())})`);
  drop(i);
  ok(j(await due()) === j(C), `nested/both listed: with the row gone, both are (${j(await due())})`);
  await run(C);
  ok(count()['checkbox-control'][2] === 0 && count()['checkbox-row'][2] === 0 && j(await due()) === '[]', `nested/both go: in one update (${j(count())}; ${j(await due())})`);
}

/* ── turned on again ───────────────────────────────────────────────────────────────────────────────────────── */
{
  let i: any;
  await start(T, () => { i = w.card(ofSize('tag', 'large')[0], 'Again'); });
  drop(i);
  keep();
  await update(await check(), null);
  ok(j(count().tag) === '[15,15,15]' && j(await due()) === '[]', `on again/quiet: a size turned back on is not offered (${count().tag}; ${j(await due())})`);
}

/* ── a component with no set ───────────────────────────────────────────────────────────────────────────────── */
{
  const B = ['button', 'button-destructive', 'button-neutral', 'icon-button', 'icon-button-destructive', 'icon-button-neutral'], S = ['spinner'];
  await make(componentDefs.find((d) => d.id === 'spinner')!);
  w.arm();
  const names = (): string[] => w.every().filter((n) => n.type === 'COMPONENT' && String(n.name).startsWith('spinner/')).map((n) => String(n.name));
  const spins = async (): Promise<string> => (await send({ type: 'file-sets-request' }, 'file-sets')).due.spinner?.state;
  await update(await check(S), null, S);
  const i = w.card(w.every().find((n) => n.name === 'spinner/large'), 'Busy');
  keep(['small', 'medium'], B);
  await update(await check(S), S, S);
  const used = await spins();
  drop(i);
  const free = await spins();
  ok(used === 'current' && free === 'due', `spinner/listed: Spinner, single components, is listed once its large one is free (${used}, ${free})`);
  await update(await check(S), S, S);
  ok(!names().includes('spinner/large') && names().length > 0 && await spins() === 'current', `spinner/goes: and it goes (${names()})`);
}
finish();
