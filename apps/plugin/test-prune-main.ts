/**
 * #3697 R6 (H2, owner decision 2026-11-12) — A CONFIRMED PRUNE THROUGH THE REAL `main.ts`: a named version first, a
 * confirm refused unless the file holds its input, a `previewHash` echo, and each removal tried on its own.
 *
 *   npx tsx apps/plugin/test-prune-main.ts
 *
 * THE HOST is the shared file model (`file-shim.ts`), the one Apply Theme writes into for `test-readback-parity.ts`,
 * plus what `main.ts` needs to boot (a UI channel, a root with no pages) and a `saveVersionHistoryAsync` that logs.
 * The brand is applied through `main.ts`'s own `apply-theme`, then three stale variables in the brand's namespace are
 * planted in one of its collections, so the detector has something to offer. Every removal and every version save
 * goes into one ordered log, so "a version before the first removal" is read off the host, not off `main.ts`'s word.
 *
 * INDEPENDENCE (docs/34): the expected refusals are the literal copy the owner reviews, typed here, and every count is
 * read off the file model after the run, never off the plugin's result alone.
 *
 * Mutations this fails by name:
 *   · `main.ts`'s `saveVersion(figma, { run: 'prune' })` dropped → `main/version first`;
 *   · `pruneConfirmRefusal` ignoring the hash → `main/missing hash refused`, `main/wrong hash refused`;
 *   · `applyPrunePlan`'s per-removal try dropped (a bare `remove()`) → `main/throw at removal 2`;
 *   · `main.ts` calling `applyPrunePlan` without its running `counts` → `main/throw after removals` (#3709 S1);
 *   · the `return;` after `PRUNE_COPY.noVersion(…)` dropped (a failed save still removes) → `main/no version, nothing removed` (#3709 S2);
 *   · the hand-edit pass's `stale()` back to its four named writes (prune left out) → `main/hand pass stale under prune` (#3737).
 *   · a pass a write made stale not asked for again when the write ends → `main/hand pass after the write` (#3804).
 *   · Apply Theme's orphan-style note dropped from its summary → `main/apply reports orphan styles` (#1737).
 *   · `...exec.text` dropped from Apply Theme's planned style names (a Rename reads as an orphan) → `main/apply renamed style, no orphan` (#1737).
 *   · prune's furniture rule back to "set alive" only (the parent not compared) → `main/moved set's furniture` (#2485).
 *   · the `core/other` entry dropped from Apply Theme's `allOrphans` → `main/apply reports core/other` (#1109).
 *   · `unlessRenamedPlanned` dropped from `orphanStyles` → `main/prune spares renamed style` (#3860).
 *   · `unlessRenamedPlanned` dropped from `computePrunePlan`'s variables arm → `main/prune spares renamed variable` (#3869).
 *   · `unlessRenamedPlanned` dropped from Apply Theme's `allOrphans` → `main/apply note spares renamed variable` (#3869).
 *   · `prune` planning the posted `input` again, not the file's brand (`brandTheme(input)`) → `#5262 main/prune judges the file's brand`
 *     and `#5262 main/prune lists what the file's brand no longer writes`;
 *   · the held-brand read's `noBrand` post dropped, so a file with no brand is judged against nothing → `#5262 main/no brand`.
 *   · Apply Theme removing the old per-collection brand modes itself → `#5356 main/apply offers, removes nothing`;
 *   · the pin check dropped from `computePrunePlan`'s mode arm → `#5356 main/prune keeps a pinned brand mode` (#5356).
 *   · the pin check back to old brand modes only (in `computePrunePlan`, or the pins read only for them in `main.ts`) →
 *     `#5360 main/prune keeps a pinned breakpoint` (#5360).
 *   · Apply Theme's leftover `core` line dropped, or naming only modes that match a brand → `#5642 main/apply names a leftover
 *     matching no brand`; the old brand modes no longer left out of it → `#5642 main/apply names a brand's leftover once`; `cutPlan.plans`
 *     dropped from `corePlanned` in `apply-theme.ts` → `#5642 main/apply names no mode the theme still writes` (#5642).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { brandFamilyFaces } from './src/preload-fonts';
import { FileShim } from './file-shim';
import { themePlans } from './src/apply-theme';
import { leftoverCoreModesItem, oldModeNamesOf } from './src/prune-figma';
import { writeOld } from './plain-modes';
import { brandFromDesignMd } from './mcp-paste';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

console.log('A confirmed prune through the real main.ts: version first, input held, hash echoed, each removal tried (#3697 R6)');

const REPO = join(import.meta.dirname, '..', '..');
const input: BrandInput = brandFromDesignMd(readFileSync(join(REPO, 'packages/engine/examples/aurora.design.md'), 'utf8'));

// The owner's copy, typed here (`prune-figma.ts`'s `PRUNE_COPY`, approved as D3709.1).
// #5262 (owner decision (b)): DRAFT, the owner's to approve.
const NO_BRAND = 'Nothing removed — this file holds no Prism3 brand to check against. Run Update file with Theme ticked first.';
const UNREADABLE = "Nothing removed — this file’s brand was saved by a Prism3 build this plugin can’t read. Update the plugin, then try again.";
const MOVED = 'Nothing removed — the file changed after the check. Check again.';

const file = new FileShim();
const faces = new Map<string, { family: string; style: string }>();
for (const r of themePlans(input).textPlan) faces.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
file.faces = [...faces.values()];

/** Tagged canvas furniture `findAllWithCriteria` returns: empty until the throw-after-removals arm plants one. */
let furniture: unknown[] = [];

/** The #3709 S2 arm: the host's version save throws. */
let saveThrows = false;

/** One ordered log of what changes the file: `version:<title>` and `remove:<name>`. */
const events: string[] = [];
const posted: any[] = [];
const shared = file.root;
const root = {
  ...shared, name: 'prune file', type: 'DOCUMENT', children: [] as unknown[],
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
  saveVersionHistoryAsync: async (title: string) => {
    if (saveThrows) throw new Error('version history unavailable');
    events.push(`version:${title}`); return { id: 'v' };
  },
});

const g = globalThis as Record<string, unknown>;
g.figma = file; g.__html__ = ''; g.PRISM3_BUILD = '2026-11-12T00:00:00Z tree-test0000';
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

/** A Theme write where the file is not as main.ts last read it, or holds what it can't vouch for: it asks, and Replace goes on (#6009). */
const themeOver = async (b: unknown): Promise<any> => {
  const asked = await send({ type: 'apply-theme', input: b }, ['apply-result']);
  if (!asked?.brandMoved) throw new Error(`premise: a file main.ts can’t vouch for is asked about (${asked?.headline})`);
  return send({ type: 'apply-theme', input: b, replace: true }, ['apply-result']);
};
// The brand, applied by main.ts itself.
const applied = await send({ type: 'apply-theme', input }, ['apply-result']);
if (applied?.type !== 'apply-result' || !applied.ok) throw new Error(`premise: Apply Theme did not run clean (${JSON.stringify(applied)?.slice(0, 400)})`);

// A file that already holds a brand with a value of the wrong type recovers: opening it hands the brand to the panel as
// stored, the panel says which field is wrong (`test:verdict`), a write of that brand is refused and stores nothing, and a
// good Theme write replaces it. Mutation: `assertBrandTypes` not called → `brand types/refused`.
{
  const at = ['prism3', 'brandInput'] as const;
  const good = shared.getSharedPluginData(...at);
  const blob = JSON.parse(good) as { input: object };
  const wrong = { ...blob.input, name: 2026, primaryPins: 7, customModes: [7] };
  const held = JSON.stringify({ ...blob, input: wrong });
  shared.setSharedPluginData(...at, held);
  const opened = await send({ type: 'ui-ready' }, ['restore-input', 'restore-input-error', 'restore-input-empty']);
  ok(opened?.type === 'restore-input' && opened.input?.name === 2026, `brand types/open: the stored brand reaches the panel as stored (${opened?.type})`);
  // #6009: that brand is not the one Theme last wrote here, so the panel asks first; Replace goes on.
  await send({ type: 'apply-theme', input: wrong }, ['apply-result']);
  const refused = await send({ type: 'apply-theme', input: wrong, replace: true }, ['apply-result']);
  ok(refused?.ok === false && String(refused.summary).includes('name: 2026 is invalid') && shared.getSharedPluginData(...at) === held,
    `brand types/refused: a Theme write of it is refused by name, and stores nothing (${refused?.summary})`);
  const again = await send({ type: 'apply-theme', input }, ['apply-result']);
  ok(again?.ok === true && shared.getSharedPluginData(...at) === good, `brand types/recovers: a good Theme write runs clean, and the file holds the good brand (${again?.headline})`);
}

// #4185 B row 3 (owner decision 2026-11-20 on #4364): every axis line of Apply's summary is a capitalized label, "Word:"
// and a space, as "Layout:", "Type:" and "Motion:" are. The labels and their order are typed here, not read from main.ts.
// Mutation: `Palette:` back to `palette` (or any one label) in main.ts → `#4185 main/apply labels`.
{
  const LABELS = ['Palette', 'Color', 'Layout', 'Styles', 'Type', 'Motion'];
  const heads = ((applied.lines ?? []) as string[]).slice(0, LABELS.length).map((l) => /^([^:]*): \d/.exec(l)?.[1] ?? l);
  ok(JSON.stringify(heads) === JSON.stringify(LABELS),
    `#4185 main/apply labels: Apply’s axis lines read "Palette: …", "Color: …", "Layout: …", "Styles: …", "Type: …", "Motion: …" (${JSON.stringify(((applied.lines ?? []) as string[]).slice(0, LABELS.length))})`);
}

// #1109 — APPLY REPORTS THE CORE VARIABLES NO SLICE OWNS, ON ITS SUMMARY. `test-write.ts` holds `uc` on
// `runApplyTheme`'s result; this holds the line a designer reads, through main.ts. Planted in `core`: a hand-made
// `<root>/core/zzlegacy/1` and an un-rooted `zzmisc/1`, neither in any slice. Removed after, so the arms below start
// from the file Apply wrote. The label `core/other` is DRAFT (the owner's).
// Mutation: the `core/other` entry dropped from main.ts's `allOrphans` → `main/apply reports core/other`.
{
  const croot = themePlans(input).colorPlan.palette[0].name.split('/')[0];
  const coreCol = file.collections.find((c: any) => c.name === 'core');
  if (!coreCol) throw new Error('premise: Apply Theme wrote no `core` collection');
  const ghosts = [`${croot}/core/zzlegacy/1`, 'zzmisc/1'].map((n) => file.createVariable(n, coreCol, 'FLOAT'));
  const again = await send({ type: 'apply-theme', input }, ['apply-result']);
  const NOTE = '⚠ 2 variables the brand no longer writes (core/other: 2). Nothing was deleted — Update file › Clean up lists them';
  const lines: string[] = again?.lines ?? [];
  ok(!(applied.lines as string[]).some((l) => l.includes('variables the brand no longer writes')),
    `main/apply clean file, no core/other: the first apply names no orphaned variable (${JSON.stringify((applied.lines as string[]).filter((l) => l.includes('no longer writes')))})`);
  ok(again?.type === 'apply-result' && again.ok === true && lines.includes(NOTE) && String(again.summary).includes(NOTE)
    && ghosts.every((v: any) => !v.removed),
    `main/apply reports core/other: a re-apply’s summary counts the two core variables no slice owns, and removes neither (${JSON.stringify(lines.filter((l) => l.includes('no longer writes')))})`);
  for (const v of ghosts) v.remove();
}

// Three stale variables in the brand's own namespace, in the collection its first color variable lives in.
const anchor = file.vars.find((v: any) => v.resolvedType === 'COLOR' && String(v.name).includes('/'));
if (!anchor) throw new Error('premise: Apply Theme wrote no color variable');
const coll = file.collections.find((c: any) => c.id === anchor.variableCollectionId);
const rootName = String(anchor.name).split('/')[0];
const STALE = [1, 2, 3].map((i) => `${rootName}/color/zz-stale-${i}`);
const planted = STALE.map((n) => file.createVariable(n, coll, 'COLOR'));
for (const v of planted) {
  const real = v.remove.bind(v);
  v.remove = () => { if (v.name === STALE[1] && throwAt2) throw new Error('host refused'); events.push(`remove:${v.name}`); real(); };
}
let throwAt2 = false;
const live = (): string[] => file.vars.filter((v: any) => !v.removed).map((v: any) => String(v.name)).filter((n) => STALE.includes(n));

// The preview: three items and a hash.
const preview = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
ok(preview?.applied === false && preview.count === 3 && typeof preview.previewHash === 'string' && preview.previewHash.length > 0,
  `main/preview: the preview offers the three planted variables and carries a hash (count ${preview?.count}, hash ${JSON.stringify(preview?.previewHash)})`);
const hash = String(preview?.previewHash ?? '');
events.length = 0;

// No hash, and a wrong one.
const r2 = await send({ type: 'prune', input, confirm: true, previewHash: '' }, ['prune-result']);
ok(r2?.ok === false && r2.applied === false && r2.summary === MOVED && live().length === 3 && events.length === 0,
  `main/missing hash refused: a confirm with no hash removes nothing (${JSON.stringify(r2?.summary)}, ${live().length} left, ${JSON.stringify(events)})`);
const r3 = await send({ type: 'prune', input, confirm: true, previewHash: 'deadbeef' }, ['prune-result']);
ok(r3?.ok === false && r3.applied === false && r3.summary === MOVED && live().length === 3 && events.length === 0,
  `main/wrong hash refused: a confirm whose hash is not the file’s now removes nothing (${JSON.stringify(r3?.summary)}, ${live().length} left, ${JSON.stringify(events)})`);

// The real confirm, with removal 2 throwing: a version first, then 1 and 3 removed, 2 reported.
throwAt2 = true;
const r4 = await send({ type: 'prune', input, confirm: true, previewHash: hash }, ['prune-result']);
ok(events[0] === 'version:Saved before Prism3 removed stale items' && events.slice(1).every((e) => e.startsWith('remove:')),
  `main/version first: a named version is saved before the first removal (${JSON.stringify(events)})`);
ok(r4?.applied === true && r4.ok === false && r4.count === 2 && JSON.stringify(live()) === JSON.stringify([STALE[1]])
  && /Removed 2 stale items: 2 variables\. 1 item could not be removed\./.test(String(r4.summary)),
  `main/throw at removal 2: removals 1 and 3 still run, the count says 2, and the one that threw is reported (count ${r4?.count}, left ${JSON.stringify(live())}, ${JSON.stringify(r4?.summary)})`);

// #3709 S1 — a throw OUTSIDE any removal, after removals ran: a stale furniture node whose `removed` read throws once
// the confirm reaches `pruneFurniture`. The variables went first, so the posted count must be theirs, not 0.
throwAt2 = false;
const STALE2 = [4, 5].map((i) => `${rootName}/color/zz-stale-${i}`);
for (const v of STALE2.map((n) => file.createVariable(n, coll, 'COLOR'))) {
  const real = v.remove.bind(v);
  v.remove = () => { events.push(`remove:${v.name}`); real(); };
}
let readThrows = false;
furniture = [{
  id: 'furn-1', type: 'INSTANCE',
  getSharedPluginData: () => JSON.stringify({ v: 1, def: 'button', set: 'gone-set', kind: 'label' }),
  get removed(): boolean { if (readThrows) throw new Error('node read failed'); return false; },
  remove: () => undefined,
}];
const liveAll = (): string[] => file.vars.filter((v: any) => !v.removed).map((v: any) => String(v.name)).filter((n) => STALE.includes(n) || STALE2.includes(n));
const preview2 = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
ok(preview2?.applied === false && preview2.count === 4,
  `main/throw after removals premise: the preview offers the three stale variables and the one stale label (count ${preview2?.count})`);
events.length = 0;
readThrows = true;
const r5 = await send({ type: 'prune', input, confirm: true, previewHash: String(preview2?.previewHash ?? '') }, ['prune-result']);
ok(r5?.applied === true && r5.ok === false && r5.count === 3 && liveAll().length === 0
  && /^Clean up stopped — .*node read failed.*\. Removed 3 stale items before it stopped: 3 variables\.$/.test(String(r5.summary)),
  `main/throw after removals: a throw after three removals reports the three, not 0 (count ${r5?.count}, left ${JSON.stringify(liveAll())}, ${JSON.stringify(r5?.summary)})`);

// #3709 S2 — the third guard's other half: a version save that FAILS removes nothing. Two fresh stale variables, the
// furniture cleared, the right hash, and a host whose `saveVersionHistoryAsync` throws.
readThrows = false;
furniture = [];
const STALE3 = [6, 7].map((i) => `${rootName}/color/zz-stale-${i}`);
for (const v of STALE3.map((n) => file.createVariable(n, coll, 'COLOR'))) {
  const real = v.remove.bind(v);
  v.remove = () => { events.push(`remove:${v.name}`); real(); };
}
const live3 = (): string[] => file.vars.filter((v: any) => !v.removed).map((v: any) => String(v.name)).filter((n) => STALE3.includes(n));
const preview3 = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
ok(preview3?.applied === false && preview3.count === 2 && live3().length === 2,
  `main/no version premise: the preview offers the two fresh stale variables (count ${preview3?.count}, ${live3().length} live)`);
events.length = 0;
saveThrows = true;
const r6 = await send({ type: 'prune', input, confirm: true, previewHash: String(preview3?.previewHash ?? '') }, ['prune-result']);
saveThrows = false;
ok(r6?.ok === false && r6.applied === false && r6.count === 0
  && String(r6.summary).startsWith('Nothing removed — the named version could not be saved')
  && live3().length === 2 && !events.some((e) => e.startsWith('remove:')),
  `main/no version, nothing removed: a failed version save removes nothing (count ${r6?.count}, ${live3().length} left, ${JSON.stringify(r6?.summary)}, ${JSON.stringify(events)})`);

// #2485 (Q294 A) — FURNITURE A MOVED SET LEFT ON ITS OLD PAGE, through main.ts. The set is alive, on page B; one of its
// labels sits beside it, one was left on page A. The preview offers the one left behind under the owner's sentence for
// both causes, and the confirm removes it and only it. The two stale variables the failed save above kept are offered
// too, so the furniture sentence is read as the summary's tail. Mutation: main.ts back to "set alive" only (its
// liveSets a Set, the parent not compared) → `main/moved set's furniture`.
{
  const movedSet = { id: 'moved-set', type: 'COMPONENT_SET', removed: false, parent: { id: 'page-B' } };
  const gone: string[] = [];
  const furn = (id: string, page: string) => {
    const n = {
      id, type: 'INSTANCE', parent: { id: page }, removed: false,
      getSharedPluginData: () => JSON.stringify({ v: 1, def: 'button', set: 'moved-set', kind: 'label' }),
      remove: () => { n.removed = true; gone.push(id); },
    };
    return n;
  };
  furniture = [furn('left-behind', 'page-A'), furn('beside', 'page-B')];
  const realGet = (file as unknown as { getNodeByIdAsync: (id: string) => Promise<unknown> }).getNodeByIdAsync;
  Object.assign(file, { getNodeByIdAsync: async (id: string) => (id === 'moved-set' ? movedSet : null) });
  const p = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
  const r = await send({ type: 'prune', input, confirm: true, previewHash: String(p?.previewHash ?? '') }, ['prune-result']);
  Object.assign(file, { getNodeByIdAsync: realGet });
  furniture = [];
  ok(p?.applied === false && p.count === 3
    && String(p.summary).endsWith(' 1 canvas label or backdrop belongs to a set that was deleted or moved. Deleting it touches no component.')
    && r?.applied === true && r.ok === true && r.count === 3 && JSON.stringify(gone) === JSON.stringify(['left-behind'])
    && String(r.summary).endsWith(' Removed 1 canvas label or backdrop left from a set that was deleted or moved.'),
    `main/moved set’s furniture: the label a moved set left on another page is offered and removed, the one beside it stays (preview count ${p?.count}, ${JSON.stringify(p?.summary)}; applied count ${r?.count}, removed ${JSON.stringify(gone)}, ${JSON.stringify(r?.summary)})`);
}

// #3737 — THE HAND-EDIT PASS READS NOTHING WHILE A PRUNE HOLDS THE FILE. Since #3718 one hold covers every write, but the
// pass's staleness check named four writes and left out prune: a pass asked for while a prune's delete runs read on and
// reported. Here the prune's version save is held open, so the prune holds the file while the pass is asked for.
// Mutation: `stale()` back to its four named writes → `main/hand pass stale under prune`.
const STALE4 = [8, 9].map((i) => `${rootName}/color/zz-stale-${i}`);
for (const v of STALE4.map((n) => file.createVariable(n, coll, 'COLOR'))) {
  const real = v.remove.bind(v);
  v.remove = () => { events.push(`remove:${v.name}`); real(); };
}
const pass = async (ms: number): Promise<any[]> => {
  const from = posted.length;
  (file as unknown as { ui: { onmessage: (m: unknown) => void } }).ui.onmessage({ type: 'hand-edits-request' });
  const t0 = Date.now();
  while (Date.now() - t0 < ms && !posted.slice(from).some((m) => m?.type === 'hand-edits' && m.done === true)) await new Promise((res) => realTimeout(res, 2));
  return posted.slice(from).filter((m) => m?.type === 'hand-edits');
};
const control = await pass(10_000);
ok(control.some((m) => m.done === true), `main/hand pass premise: with nothing holding the file, the pass runs to its end (${JSON.stringify(control)})`);
const preview4 = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
let release: () => void = () => undefined;
const held = new Promise<void>((res) => { release = res; });
const realSave = (file as unknown as { saveVersionHistoryAsync: (t: string) => Promise<unknown> }).saveVersionHistoryAsync;
let saving = false;
Object.assign(file, { saveVersionHistoryAsync: async (t: string) => { saving = true; await held; return realSave(t); } });
posted.length = 0;
(file as unknown as { ui: { onmessage: (m: unknown) => void } }).ui.onmessage({ type: 'prune', input, confirm: true, previewHash: String(preview4?.previewHash ?? ''), hold: { also: asks } });
for (let i = 0; i < 2000 && !saving; i++) await new Promise((res) => realTimeout(res, 2));
const during = await pass(500);
ok(saving && during.length === 0,
  `main/hand pass stale under prune: a pass asked for while a prune holds the file reports nothing (prune holding: ${saving}; posted ${JSON.stringify(during)})`);
release();
for (let i = 0; i < 5000 && !posted.some((m) => m?.type === 'prune-result'); i++) await new Promise((res) => realTimeout(res, 2));
Object.assign(file, { saveVersionHistoryAsync: realSave });
// #3804 — A PASS THE WRITE MADE STALE IS ASKED FOR AGAIN WHEN THE WRITE ENDS. The pass above ended silently, so the panel
// kept every set it hadn't reached at "Checking" until a reload or an Update file run asked again. Nothing asks here: the
// write's end must run the pass to its end by itself. Mutation: the write's end not asking for the owed pass →
// `main/hand pass after the write`.
const ended = posted.findIndex((m) => m?.type === 'prune-result');
for (let i = 0; i < 5000 && !posted.slice(ended).some((m) => m?.type === 'hand-edits' && m.done === true); i++) await new Promise((res) => realTimeout(res, 2));
const after = posted.slice(ended).filter((m) => m?.type === 'hand-edits');
ok(ended >= 0 && after.some((m) => m.done === true),
  `main/hand pass after the write: once the prune ends, the pass it made stale runs to its end unasked (prune-result at ${ended}; posted after it ${JSON.stringify(after)})`);

// #1737 — APPLY REPORTS THE STYLES THIS BRAND DOES NOT PLAN. An earlier brand's styles stay where they were (a new
// brand's apply never touches a style it does not plan), and the verdict said nothing about them, while it reports the
// same drift among variables. Planted here: two text styles and one effect style inside groups this brand's plan emits
// (what an earlier brand leaves), and one hand-made text style outside every group (a designer's, never counted, the
// namespace prune keeps to). Re-applied through main.ts; the note is the owner's DRAFT copy, typed here.
// Mutation: main.ts's style-orphan note dropped from the summary → `main/apply reports orphan styles`.
{
  const plans = themePlans(input);
  const groupOf = (names: readonly string[]): string => (names.find((n) => n.includes('/')) ?? '').split('/')[0];
  const textGroup = groupOf(plans.textPlan.map((r) => r.name));
  const effectGroup = groupOf(plans.stylesPlan.effects.map((r) => r.name));
  if (!textGroup || !effectGroup) throw new Error(`premise: the plan has no grouped text or effect style (${textGroup}, ${effectGroup})`);
  // The first three carry Prism3's mark, as a style an earlier brand's apply wrote does (#6010).
  const plant = (make: () => any, name: string) => { const st = make(); st.name = name; if (name !== 'Marketing/Hero') st.getSharedPluginData = (ns: string, k: string) => (ns === 'prism3' && k === 'owned' ? '1' : ''); return st; };
  const fs = file as unknown as { createTextStyle: () => any; createEffectStyle: () => any };
  const planted = [
    plant(() => fs.createTextStyle(), `${textGroup}/zz-earlier/emphasis`),
    plant(() => fs.createTextStyle(), `${textGroup}/zz-earlier/subtle`),
    plant(() => fs.createEffectStyle(), `${effectGroup}/zz-earlier`),
    plant(() => fs.createTextStyle(), 'Marketing/Hero'),
  ];
  const again = await themeOver(input);   // styles with Prism3's mark that main.ts didn't write
  const NOTE = '⚠ 3 styles the brand no longer writes (text: 2, effect: 1). Nothing was deleted — Update file › Clean up lists them';
  const lines: string[] = again?.lines ?? [];
  ok(applied?.lines?.length > 0 && !(applied.lines as string[]).some((l) => l.includes('the brand no longer writes')),
    `main/apply clean file, no orphan styles: the first apply, into a file holding only what it wrote, names no style (${JSON.stringify((applied?.lines ?? []).filter((l: string) => l.includes('style')))})`);
  ok(again?.type === 'apply-result' && again.ok === true && String(again.summary).includes(NOTE) && lines.includes(NOTE)
    && planted.every((st) => !st.removed),
    `main/apply reports orphan styles: a re-apply names the three styles an earlier brand left in this brand’s groups, not the hand-made one, and removes none (${JSON.stringify(lines.filter((l) => /style/.test(l) && l.startsWith('⚠')))}; removed ${planted.filter((st) => st.removed).length})`);
}

// #1737 — A RENAMED STYLE IS NOT AN ORPHAN. A collision answered Rename (#1909) writes Prism3's style under
// `<name> (Prism3)`, a name no plan holds, inside a group the plan emits and marked as Prism3's: exactly what the
// orphan rule counts, unless the names the collision choice wrote count as planned. Set up here: the arm above's
// plants removed; this brand's own first text style given a designer's description (this shim models no style mark,
// so the description is the whole ownership evidence: someone else's, a collision); re-applied with that collision answered Rename.
// Mutation: `...exec.text` dropped from main.ts's `plannedStyleNames` → `main/apply renamed style, no orphan`.
{
  for (const st of [...file.styles.text, ...file.styles.effect]) if (/zz-earlier|^Marketing\/Hero$/.test(String(st.name))) st.remove();
  const name = themePlans(input).textPlan.map((r) => r.name).find((n) => n.includes('/')) ?? '';
  const theirs = file.styles.text.find((st: any) => st.name === name);
  if (!theirs) throw new Error(`premise: the applied file holds no text style "${name}"`);
  theirs.description = 'Our hero body, hand-made';
  const refused = await send({ type: 'apply-theme', input }, ['apply-result']);
  const key = `text style:${name}`;
  ok(refused?.ok === false && JSON.stringify(refused).includes(name),
    `main/apply renamed style, premise: the hand-described "${name}" is a collision, and the apply is refused (${refused?.headline})`);
  const again = await send({ type: 'apply-theme', input, collisions: { [key]: 'rename' } }, ['apply-result']);
  const lines: string[] = again?.lines ?? [];
  const renamed = file.styles.text.find((st: any) => st.name === `${name} (Prism3)`);
  ok(again?.ok === true && !!renamed && !theirs.removed && !lines.some((l) => l.includes('orphaned style')) && !String(again.summary).includes('orphaned style'),
    `main/apply renamed style, no orphan: Rename writes "${name} (Prism3)" beside the designer’s, and the verdict names no orphan style (${JSON.stringify(lines.filter((l) => /style/.test(l) && l.startsWith('⚠')))}; renamed ${!!renamed})`);
}

// #3860 — PRUNE SPARES THE STYLE A RENAME WROTE. The file above now holds the designer's style and `<name> (Prism3)`
// beside it. Prune's planned names are the plans alone, so before #3860 its preview offered the renamed style, which
// Apply's note (above) does not count. Owner decision A: a name that is planned once every ` (Prism3)` is stripped is
// the plan's own.
// Mutation: `unlessRenamedPlanned` dropped from `orphanStyles` → `main/prune spares renamed style`.
{
  const name = themePlans(input).textPlan.map((r) => r.name).find((n) => n.includes('/')) ?? '';
  const renamed = file.styles.text.find((st: any) => st.name === `${name} (Prism3)`);
  if (!renamed) throw new Error(`premise: the renamed style "${name} (Prism3)" is not in the file`);
  const pv = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
  ok(pv?.type === 'prune-result' && pv.count === 0 && !String(pv.summary).includes('(Prism3)'),
    `main/prune spares renamed style: #3860, Prune’s preview does not offer "${name} (Prism3)" (count ${pv?.count}, ${JSON.stringify(String(pv?.summary ?? '').slice(0, 200))})`);
  renamed.remove();
  file.styles.text.find((st: any) => st.name === name)?.remove();
  await send({ type: 'apply-theme', input }, ['apply-result']);
}

// #6010 — CLEAN UP NEVER LISTS A DESIGNER'S OWN STYLE, AND KEEPS A PRISM3 STYLE LAYERS USE, the issue's steps through main.ts.
// Two styles a designer added in Prism3's folders (`body/legal`, `shadow/promo card`), and two Prism3 left behind, one of
// them used by a layer. Before #6010 all four were listed, ticked, and removed. What stays is read off the file.
// Mutations: `isMarkedOwned` not passed on by `styleFacts` → `#6010 main/prune lists Prism3's`; the `theirs` test dropped
// from `orphanStyles` → `#6010 main/apply names no designer's style`, `#6010 main/prune lists Prism3's`; `withStyleUse` not
// called → `#6010 main/prune keeps one in use`; its catch dropped → `#6010 main/prune keeps one it can't read`.
{
  const fs = file as any;
  const mark = (ns: string, k: string): string => (ns === 'prism3' && k === 'owned' ? '1' : '');
  const add = (make: () => any, name: string, ours: boolean) => { const st = make(); st.name = name; if (ours) st.getSharedPluginData = mark; return st; };
  const legal = add(() => fs.createTextStyle(), 'body/legal', false), promo = add(() => fs.createEffectStyle(), 'shadow/promo card', false);
  const free = add(() => fs.createTextStyle(), 'body/zz-old', true), used = add(() => fs.createTextStyle(), 'body/zz-used', true);
  fs.styleConsumers.set(used.id, [{ node: { name: 'Hero title' }, fields: ['textStyleId'] }]);
  const re = await themeOver(input);
  const noted = ((re?.lines ?? []) as string[]).filter((l) => /styles? the brand no longer writes/.test(l));
  ok(noted.length === 1 && noted[0].includes('⚠ 2 styles the brand no longer writes (text: 2)'), `#6010 main/apply names no designer’s style: the result counts Prism3's two leftovers, not the designer's (${JSON.stringify(noted)})`);
  const pv = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
  const names = ((pv?.groups?.styles ?? []) as any[]).flatMap((g) => g.names as string[]);
  ok(JSON.stringify(names) === JSON.stringify(['body/zz-old']), `#6010 main/prune lists Prism3's unused leftover and nothing a designer made (${JSON.stringify(names)})`);
  const KEPT = 'Kept the text style body/zz-used — 1 layer still uses it (Hero title).';
  ok(JSON.stringify(pv?.groups?.kept) === JSON.stringify([KEPT]) && String(pv?.summary).includes(KEPT), `#6010 main/prune keeps one in use, and says so (${JSON.stringify(pv?.groups?.kept)})`);
  const done = await send({ type: 'prune', input, confirm: true, previewHash: pv?.previewHash }, ['prune-result']);
  ok(done?.ok === true && done.count === 1 && free.removed && !used.removed && !legal.removed && !promo.removed && String(done.summary).includes(KEPT),
    `#6010 main/prune removes the one: the designer’s two and the one in use are still in the file (${done?.count}, "${done?.summary}")`);
  fs.styleConsumers.set(used.id, new Error('in getStyleConsumersAsync: not available'));
  const pe = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
  ok(pe?.ok === true && pe.count === 0 && pe.groups?.kept?.[0] === "Kept the text style body/zz-used — Figma couldn’t say whether layers use it." && String(pe.summary).startsWith('Nothing to remove.'),
    `#6010 main/prune keeps one it can’t read the use of, and doesn’t call the file clean (${pe?.count}, "${pe?.summary}")`);
  for (const st of [legal, promo, used]) st.remove();
  const pc = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
  ok(pc?.count === 0 && pc.summary === 'No stale items — the brand still writes everything Prism3 made in this file.' && !pc.groups?.kept, `#6010 main/prune clean: nothing is listed or kept ("${pc?.summary}")`);
}

// #3869 — PRUNE SPARES THE VARIABLE A RENAME WROTE, the issue's reproduction committed. A palette variable in Prism3's
// own `core` is retyped by hand, so Apply refuses with one collision; Rename writes `<name> (Prism3)` and repoints every
// alias at it. Before #3869, Prune offered that variable and a confirm deleted it, leaving the aliases dangling. Then
// the hand-made variable is removed and the brand re-applied: the renamed one is now what Apply's orphan note would
// count, and Apply's note reads Prune's rule, so it names no orphan either.
// Mutation: `unlessRenamedPlanned` dropped from `computePrunePlan`'s variables arm → `main/prune spares renamed variable`.
// Mutation: `unlessRenamedPlanned` dropped from main.ts's `allOrphans` → `main/apply note spares renamed variable`.
{
  const white = file.vars.find((v: any) => String(v.name).endsWith('/core/palette/white'));
  if (!white) throw new Error('premise: the applied file holds no `…/core/palette/white`');
  const wname = String(white.name);
  white.resolvedType = 'STRING'; white.valuesByMode = { m: 'hand-typed' };
  // #6009: its value was changed by hand, so the panel asks first; Replace goes on to the collision.
  const asked = await send({ type: 'apply-theme', input }, ['apply-result']);
  if (asked?.brandMoved?.variables !== true) throw new Error(`premise: a value changed by hand is asked about (${asked?.headline})`);
  const refused = await send({ type: 'apply-theme', input, replace: true }, ['apply-result']);
  if (refused?.ok !== false || !refused.collisions?.length) throw new Error(`premise: a retyped palette variable is not a collision (${refused?.headline})`);
  const key = `variable:core:${wname}`;
  const again = await send({ type: 'apply-theme', input, collisions: { [key]: 'rename' } }, ['apply-result']);
  const renamed = file.vars.find((v: any) => v.name === `${wname} (Prism3)`);
  const aliasers = (): number => file.vars.filter((v: any) => Object.values(v.valuesByMode ?? {}).some((x: any) => x?.type === 'VARIABLE_ALIAS' && x.id === renamed?.id)).length;
  if (again?.ok !== true || !renamed || aliasers() === 0) throw new Error(`premise: Rename did not write an aliased "${wname} (Prism3)" (ok ${again?.ok}, renamed ${!!renamed}, aliased by ${aliasers()})`);
  const n = aliasers();
  const pv = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
  const pc = await send({ type: 'prune', input, confirm: true, previewHash: String(pv?.previewHash ?? '') }, ['prune-result']);
  ok(pv?.count === 0 && !String(pv?.summary).includes('(Prism3)') && !renamed.removed && file.vars.includes(renamed) && aliasers() === n,
    `main/prune spares renamed variable: #3869, Prune neither offers nor removes "${wname} (Prism3)", and its ${n} aliases still resolve (preview ${JSON.stringify(String(pv?.summary ?? '').slice(0, 200))}; confirm ${JSON.stringify(String(pc?.summary ?? '').slice(0, 120))}; removed ${!!renamed.removed})`);
  white.remove();
  const after = await send({ type: 'apply-theme', input }, ['apply-result']);
  const lines: string[] = after?.lines ?? [];
  ok(after?.ok === true && file.vars.includes(renamed) && !lines.some((l) => l.includes('orphaned variables')) && !String(after.summary).includes('orphaned variables'),
    `main/apply note spares renamed variable: #3869, with the hand-made one gone, a re-apply’s orphan note does not count "${wname} (Prism3)" (${JSON.stringify(lines.filter((l) => l.includes('orphaned')))})`);
}

// #5262 (owner decision (b), 2026-12-11) — CLEAN UP JUDGES AGAINST THE BRAND THE FILE HOLDS, NOT THE ONE OPEN IN THE
// PANEL. The owner's template: the file holds Prism3's preset (display and title at one role, #5205: `max` since #5384) and still carries
// a `display/3xl/emphasis` from the preset before it, while the panel's brand ships display and title at `emphasis` and
// `strong`. Both directions, typed here from that file and never read from a plan (docs/34):
//   · nothing the file's brand writes is listed, though the panel's brand does not write it (the `…/max` items);
//   · what the file's brand no longer writes is listed, though the panel's brand writes it (`display/3xl/emphasis`).
// Then a file that holds no brand, and one whose brand this build can't read: nothing is listed, and the line says why.
{
  const X: BrandInput = brandFromDesignMd(readFileSync(join(REPO, 'packages/engine/examples/prism3.design.md'), 'utf8'));
  // The panel's brand takes Inter for display and title: since #5224 a weight a known face lacks is refused, and the
  // preset's faces lack 500 (Instrument Serif, Brand B's since #5384, has only 400). Inter has them, so Y still plans
  // display and title at emphasis and strong, in Brand B's modes too.
  const Y = { ...X, typography: { ...X.typography, families: { ...X.typography.families, display: 'Inter', title: 'Inter' }, weights: { display: ['emphasis', 'strong'], title: ['emphasis', 'strong'] } },
    modeLevers: Object.fromEntries(Object.entries(X.modeLevers ?? {}).map(([m, l]) => [m, { ...l, families: { ...l?.families, display: 'Inter', title: 'Inter' } }])) } as BrandInput;
  for (const b of [X, Y]) for (const r of themePlans(b).textPlan) {
    if (!file.faces.some((f) => f.family === r.fontFamilyPrimary && f.style === r.fontStyle)) file.faces.push({ family: r.fontFamilyPrimary, style: r.fontStyle });
  }
  const ax = await send({ type: 'apply-theme', input: X }, ['apply-result']);
  if (ax?.type !== 'apply-result') throw new Error(`premise: Apply Theme of Prism3's preset did not answer (${JSON.stringify(ax)?.slice(0, 300)})`);
  const textNames = (): string[] => (file as any).styles.text.map((st: any) => String(st.name));
  if (!textNames().includes('display/3xl/max') || textNames().includes('display/3xl/emphasis')) throw new Error(`premise: Prism3's preset writes display/3xl/max and not …/emphasis (${JSON.stringify(textNames().filter((n) => n.startsWith('display/3xl')))})`);
  const leftover = file.createTextStyle();
  leftover.name = 'display/3xl/emphasis';
  leftover.description = 'display 3xl emphasis';   // as the preset before it wrote it (#6010)
  const pv = await send({ type: 'prune', input: Y, confirm: false }, ['prune-result']);
  const styles: string[] = (pv?.groups?.styles ?? []).flatMap((g: any) => (g.kind === 'text' ? g.names : []));
  const vars: string[] = (pv?.groups?.variables ?? []).flatMap((g: any) => g.names);
  const DEFAULT = /^(display|title)\/[^/]+\/max$|font\/style\/(display|title)\/max$|font-fluid\/(display|title)\/[^/]+\/max$/;
  const heading = (n: string): boolean => /^(display|title)\/|font\/style\/(display|title)\/|font-fluid\/(display|title)\//.test(n);
  ok(pv?.type === 'prune-result' && pv.applied === false && !styles.some((n) => DEFAULT.test(n)) && !vars.some((n) => DEFAULT.test(n)),
    `#5262 main/prune judges the file’s brand: with the panel’s display and title weights at emphasis and strong, nothing the file’s brand writes is listed, none of its display/title …/max styles or variables (listed: ${JSON.stringify([...styles, ...vars].filter(heading))})`);
  ok(styles.includes('display/3xl/emphasis'),
    `#5262 main/prune lists what the file’s brand no longer writes, though the panel’s brand writes it: display/3xl/emphasis (listed: ${JSON.stringify(styles.filter(heading))})`);
  const NS = 'prism3', KEY = 'brandInput';
  const held = root.getSharedPluginData(NS, KEY);
  root.setSharedPluginData(NS, KEY, '');
  const nb = await send({ type: 'prune', input: Y, confirm: false }, ['prune-result']);
  ok(nb?.ok === false && nb.applied === false && nb.count === 0 && nb.summary === NO_BRAND,
    `#5262 main/no brand: a file that holds no brand lists nothing and says so (${JSON.stringify([nb?.count, nb?.summary])})`);
  root.setSharedPluginData(NS, KEY, '{"v":');
  const ub = await send({ type: 'prune', input: Y, confirm: false }, ['prune-result']);
  ok(ub?.ok === false && ub.applied === false && ub.count === 0 && ub.summary === UNREADABLE,
    `#5262 main/unreadable brand: a file whose brand this build can’t read lists nothing and says so (${JSON.stringify([ub?.count, ub?.summary])})`);
  root.setSharedPluginData(NS, KEY, held);
  leftover.remove();
}

// #5356 (owner decision A, 2026-12-14) — A FILE CONVERTED TO THE BRAND LAYER IS OFFERED ITS OLD BRAND MODES, AND A MODE A
// LAYER STILL PINS IS KEPT, NAMED. The file takes the prism3 example as it was before Q-BL5 A (Brand B a plain `brand-b`
// mode on `color` and `core`), then the two-brand prism3 through main.ts's own Apply Theme. Apply removes nothing and its
// run log offers Clean up. A frame pins `color`'s old `brand-b`. Clean up's preview offers `core`'s and keeps `color`'s,
// naming the frame; the confirm removes `core`'s only, and every binding to the color role holds. With the pin gone,
// `color`'s is offered. The modes, the layer and the lines are typed here (docs/34).
// Mutations: Apply removing the old modes itself → `#5356 main/apply offers, removes nothing`; the pin check dropped from
// `computePrunePlan` → `#5356 main/prune keeps a pinned brand mode`.
{
  const ex = EXAMPLE_BRANDS_JSON as Record<string, BrandInput>;
  const P = structuredClone(ex.prism3) as BrandInput & Record<string, any>;
  const rename = (o: Record<string, unknown> | undefined) => {
    if (!o) return o;
    const { 'brand-b-light': light, 'brand-b-dark': _dark, ...rest } = o;
    return light === undefined ? rest : { ...rest, 'brand-b': light };
  };
  const OLD = { ...P, customModes: [{ name: 'brand-b', base: 'light' }], modePalettes: rename(P.modePalettes), modeLevers: rename(P.modeLevers), overrides: rename(P.overrides), surfaces: rename(P.surfaces) } as BrandInput;
  for (const b of [OLD, P]) {
    const pl = themePlans(b);
    for (const fc of [...pl.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })), ...brandFamilyFaces(pl.brandPlan, pl.textPlan)]) {
      if (!file.faces.some((x) => x.family === fc.family && x.style === fc.style)) file.faces.push(fc);
    }
  }
  await writeOld(OLD, file);   // as the plugin before #5642 did
  const colOf = (name: string): any => file.collections.find((c: any) => c.name === name);
  const modeOf = (name: string, mode: string): string | undefined => colOf(name)?.modes.find((m: any) => m.name === mode)?.modeId;
  if (!modeOf('color', 'brand-b') || !modeOf('core', 'brand-b')) throw new Error('premise: the old prism3 writes brand-b on color and core');
  const ROLE = 'pds3/color/background/primary';
  const role = (): any => file.vars.find((v: any) => v.name === ROLE && !v.removed);
  const roleId = role()?.id;
  const a2 = await themeOver(P);
  const OFFER = 'Old brand modes: brand-b on core and color. The brand collection holds that brand now. Nothing was removed — Update file › Clean up offers to remove them';
  ok(a2?.ok === true && (a2.lines as string[]).includes(OFFER) && !!modeOf('color', 'brand-b') && !!modeOf('core', 'brand-b'),
    `#5356 main/apply offers, removes nothing: after converting, both old brand-b modes are still there and the run log offers Clean up (${JSON.stringify(((a2?.lines ?? []) as string[]).filter((l) => l.includes('brand mode')))})`);
  const colorId = colOf('color').id, oldMode = modeOf('color', 'brand-b')!;
  const frame = { name: 'Brand B hero', explicitVariableModes: { [colorId]: oldMode } as Record<string, string> };
  const nodes: any[] = [{ name: 'Plain card', explicitVariableModes: {} }, frame];
  (root as any).findAll = (pred?: (n: unknown) => boolean) => (pred ? nodes.filter(pred) : nodes);
  const pv = await send({ type: 'prune', input: P, confirm: false }, ['prune-result']);
  const offered = (pv?.groups?.modes ?? []).flatMap((g: any) => g.names.map((n: string) => `${g.collection}/${n}`)).filter((n: string) => n.endsWith('/brand-b'));
  const KEPT = ' Kept the old brand-b mode on color — 1 layer still uses it (Brand B hero).';
  const OLDNOTE = ' brand-b on core is an old brand mode; the brand collection holds each brand now.';
  ok(pv?.applied === false && JSON.stringify(offered) === '["core/brand-b"]' && String(pv.summary).includes(KEPT) && String(pv.summary).includes(OLDNOTE),
    `#5356 main/prune keeps a pinned brand mode: Clean up offers core’s old brand-b, and keeps color’s, naming the layer that pins it (offered ${JSON.stringify(offered)}; ${JSON.stringify(String(pv?.summary ?? '').slice(-260))})`);
  const pc = await send({ type: 'prune', input: P, confirm: true, previewHash: pv?.previewHash }, ['prune-result']);
  ok(pc?.applied === true && !modeOf('core', 'brand-b') && modeOf('color', 'brand-b') === oldMode && frame.explicitVariableModes[colorId] === oldMode && String(pc.summary).includes(KEPT),
    `#5356 main/confirm removes only the unpinned mode: core’s brand-b is gone, color’s stays with the layer’s pin, and the run log says so (${JSON.stringify(String(pc?.summary ?? '').slice(-200))})`);
  const v = role(), lightId = modeOf('color', 'light');
  const aliasOf = (x: any) => (x && typeof x === 'object' && x.type === 'VARIABLE_ALIAS' ? file.vars.find((y: any) => y.id === x.id)?.name : x);
  ok(!!v && v.id === roleId && aliasOf(v.valuesByMode[lightId!]) === 'pds3/brand/light/color/background/primary',
    `#5356 main/bindings hold: the color role keeps its id and still aliases its brand twin in light (${JSON.stringify([v?.id === roleId, aliasOf(v?.valuesByMode[lightId!])])})`);
  delete frame.explicitVariableModes[colorId];
  const pv2 = await send({ type: 'prune', input: P, confirm: false }, ['prune-result']);
  const offered2 = (pv2?.groups?.modes ?? []).flatMap((g: any) => g.names.map((n: string) => `${g.collection}/${n}`)).filter((n: string) => n.endsWith('/brand-b'));
  ok(JSON.stringify(offered2) === '["color/brand-b"]' && !String(pv2?.summary).includes('Kept the old'),
    `#5356 main/unpinned is offered: with no layer pinning it, color’s old brand-b is offered (${JSON.stringify(offered2)})`);
  (root as any).findAll = () => [];
}

// #5642 (owner decision Q3 A, 2026-12-21) — DARK'S OWN TYPE STAYS OUT OF FIGMA, AND THE RUN LOG SAYS SO, through main.ts's
// own Apply Theme. A brand whose Dark sets its headings at another weight adds no mode to `core`, and the log carries one line;
// the same brand without it carries none. The line and the weights are typed here (docs/34).
// Mutations: the filter dropped from `buildFigmaFont` → `#5642 main/apply adds no dark mode`; `darkTypeNote` dropped from
// main.ts's list → `#5642 main/apply says so`.
{
  const PLAIN = { id: 'darktype', modes: ['light', 'dark'], primary: { l: 0.55, c: 0.18, h: 285 }, neutral: { hue: 285, chroma: 0.01 }, typography: { families: { display: 'Inter', body: 'Inter' } } } as unknown as BrandInput;
  const DARK = { ...PLAIN, modeLevers: { dark: { weights: { strong: 500 } } } } as unknown as BrandInput;
  for (const r of themePlans(DARK).textPlan) {
    if (!file.faces.some((x) => x.family === r.fontFamilyPrimary && x.style === r.fontStyle)) file.faces.push({ family: r.fontFamilyPrimary, style: r.fontStyle });
  }
  const coreModes = (): string[] => file.collections.find((c: any) => c.name === 'core')!.modes.map((m: any) => String(m.name));
  const SAYS = "Dark uses Light's type in Figma. Code keeps Dark's own type.";
  const before = coreModes();
  const a = await send({ type: 'apply-theme', input: DARK }, ['apply-result']);
  ok(a?.ok === true && !coreModes().includes('dark') && JSON.stringify(coreModes()) === JSON.stringify(before),
    `#5642 main/apply adds no dark mode: Dark has its own weight, and core’s modes are what they were (${JSON.stringify([a?.ok, before, coreModes()])})`);
  ok((a?.lines ?? []).filter((l: string) => l === SAYS).length === 1,
    `#5642 main/apply says so: one line in the run log (${JSON.stringify(((a?.lines ?? []) as string[]).filter((l) => /Dark/.test(l)))})`);
  const b = await send({ type: 'apply-theme', input: PLAIN }, ['apply-result']);
  ok(b?.ok === true && !(b.lines as string[]).some((l) => /Dark uses/.test(l)),
    `#5642 main/apply is silent for a Dark with Light’s type (${JSON.stringify(((b?.lines ?? []) as string[]).filter((l) => /Dark/.test(l)))})`);
}

// #5279 (owner decision A, 2026-12-27) — A MODE'S OWN HEADING SIZES AND TEXT SPACING STAY OUT OF FIGMA, AND THE RUN LOG SAYS SO,
// through main.ts's own Apply Theme. The lines are typed here (docs/34). Mutation: `typeLeftBehindNotes` dropped from main.ts's
// list → `#5279 main/apply says so`.
{
  const PLAIN = { id: 'leftbehind', modes: ['light', 'dark'], primary: { l: 0.55, c: 0.18, h: 285 }, neutral: { hue: 285, chroma: 0.01 }, typography: { families: { display: 'Inter', body: 'Inter' } } } as unknown as BrandInput;
  const with_ = (dark: Record<string, unknown>): BrandInput => ({ ...PLAIN, modeLevers: { dark } }) as unknown as BrandInput;
  for (const r of themePlans(PLAIN).textPlan) {
    if (!file.faces.some((x) => x.family === r.fontFamilyPrimary && x.style === r.fontStyle)) file.faces.push({ family: r.fontFamilyPrimary, style: r.fontStyle });
  }
  const said = async (b: BrandInput): Promise<string> => {
    const r = await send({ type: 'apply-theme', input: b }, ['apply-result']);
    return JSON.stringify([r?.ok, ((r?.lines ?? []) as string[]).filter((l) => /heading sizes|text spacing/.test(l))]);
  };
  const both = await said(with_({ typeSizes: { display: { sm: 40 } }, lineHeights: { normal: 'relaxed' } })), none = await said(with_({ density: 'compact' }));
  ok(both === JSON.stringify([true, ["Dark uses Light's heading sizes and text spacing in Figma. Code keeps Dark's own."]]), `#5279 main/apply says so: one line in the run log (${both})`);
  ok(none === '[true,[]]', `#5279 main/apply is silent for a Dark with only its own density, which Figma carries (${none})`);
  // Dark's density taken off again: its mode stays at 36px, and the run log names it. And a person's own dark, kept.
  const lines = async (b: BrandInput): Promise<string[]> => ((await send({ type: 'apply-theme', input: b }, ['apply-result']))?.lines ?? []) as string[];
  const sizeOf = (): any => file.collections.find((c: any) => c.name === 'size'), control = (): any => file.collections.find((c: any) => c.name === 'control');
  const LEFT = "Leftover mode on size and control: dark. This theme doesn’t write it. Nothing was removed — Update file › Clean up lists it";
  const off = await lines(PLAIN);
  ok(off.includes(LEFT) && sizeOf().modes.some((m: any) => m.name === 'dark'), `#5279 main/apply names the leftover: Dark’s density comes off, and its mode on size and control is named and kept (${JSON.stringify(off.filter((l) => /Leftover/.test(l)))})`);
  for (const c of [sizeOf(), control()]) { c.removeMode(c.modes.find((m: any) => m.name === 'dark').modeId); c.addMode('dark'); }
  const again = await lines(with_({ density: 'compact' }));
  const KEPT = 'Kept modes you made, under new names, since Prism3 writes one with that name (dark→dark-2 on size and control). Layers set to them stay on them';
  ok(again.includes(KEPT) && !again.some((l) => /Leftover mode/.test(l) && /size/.test(l)), `#5279 main/apply says a person’s dark was kept: one line (${JSON.stringify(again.filter((l) => /Kept modes/.test(l)))})`);
  // #6782: and one Prism3 only presumes, from a file with no record of who made its modes, is not called theirs.
  for (const c of [sizeOf(), control()]) {
    for (const m of c.modes.slice(1)) c.removeMode(m.modeId);
    const id = c.addMode('dark'), own = JSON.parse(c.getSharedPluginData('prism3', 'modes:owned'));
    c.setSharedPluginData('prism3', 'modes:owned', JSON.stringify([...own, id])); c.setSharedPluginData('prism3', 'modes:presumed', JSON.stringify([id]));
  }
  const unsure = await lines(with_({ density: 'compact' }));
  const RENAMED = "Renamed modes Prism3 writes again (dark→dark-2 on size and control). They are from before it kept track of its modes, so it can’t tell who made them. Layers set to them stay on them, with the values they had";
  ok(unsure.includes(RENAMED) && !unsure.some((l) => /you made/.test(l)), `#6782 main/apply doesn’t say a person made a mode it only presumes (${JSON.stringify(unsure.filter((l) => /dark-2/.test(l)))})`);
  for (const c of [sizeOf(), control()]) for (const m of c.modes.slice(1)) c.removeMode(m.modeId);   // the next section reads the leftover lines
}

// #5642 (owner decision Q4 A, 2026-12-21) — EVERY LEFTOVER MODE ON `core` IS NAMED IN THE RUN LOG, NOT ONLY A BRAND'S. Three
// files, each through main.ts's own Apply Theme, `core` first cleared of any mode but its default:
//   1. a leftover matching no brand: prism3 with a plain `promo` mode that has its own display family, then prism3;
//   2. one matching a brand and one not: the old prism3 with `brand-b` and `promo`, then the two-brand prism3;
//   3. none: prism3 applied again.
// Each mode stays, a designer's own mode is never named, and Clean up offers what the line says it lists. The modes and
// the lines are typed here (docs/34). Mutations: the header's.
{
  const ex = EXAMPLE_BRANDS_JSON as Record<string, BrandInput>;
  const P = structuredClone(ex.prism3) as BrandInput & Record<string, any>;
  const PROMO = { families: { display: 'Inter' } };
  const rename = (o: Record<string, unknown> | undefined) => {
    if (!o) return o;
    const { 'brand-b-light': light, 'brand-b-dark': _dark, ...rest } = o;
    return light === undefined ? rest : { ...rest, 'brand-b': light };
  };
  const WITH_PROMO = { ...P, customModes: [...(P.customModes ?? []), { name: 'promo', base: 'light' }], modeLevers: { ...(P.modeLevers ?? {}), promo: PROMO } } as BrandInput;
  const OLD = { ...P, customModes: [{ name: 'brand-b', base: 'light' }, { name: 'promo', base: 'light' }], modePalettes: rename(P.modePalettes),
    modeLevers: { ...rename(P.modeLevers), promo: PROMO }, overrides: rename(P.overrides), surfaces: rename(P.surfaces) } as BrandInput;
  for (const b of [WITH_PROMO, OLD, P]) {
    const pl = themePlans(b);
    for (const fc of [...pl.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })), ...brandFamilyFaces(pl.brandPlan, pl.textPlan)]) {
      if (!file.faces.some((x) => x.family === fc.family && x.style === fc.style)) file.faces.push(fc);
    }
  }
  const core = (): any => file.collections.find((c: any) => c.name === 'core');
  const modes = (): string[] => core().modes.map((m: any) => m.name);
  const clear = (): void => { for (const m of core().modes.slice(1)) core().removeMode(m.modeId); };
  const about = (r: any): string[] => ((r?.lines ?? []) as string[]).filter((l) => /^(Leftover|Old brand) mode/.test(l));
  const apply = async (b: BrandInput): Promise<any> => {
    let r = await send({ type: 'apply-theme', input: b }, ['apply-result']);
    if (r?.brandMoved) r = await send({ type: 'apply-theme', input: b, replace: true }, ['apply-result']);   // #6009: `writeOld` leaves no stamp
    // #678: nor a record of its own, and one border color differs, so that one is listed and Prism3's is chosen over the list.
    if (r?.brandMoved?.edits) {
      await send({ type: 'file-sets-request', input: b, seq: 9001 }, ['file-sets']);
      const l = await send({ type: 'due-request', input: b, seq: 9002 }, ['theme-edits']);
      if (l?.list?.length !== 1) throw new Error(`premise: one place is listed (${JSON.stringify(l?.list)?.slice(0, 300)})`);
      r = await send({ type: 'apply-theme', input: b, edits: { choice: 'overwrite', print: l.print } }, ['apply-result']);
    }
    if (r?.ok !== true) throw new Error(`premise: Apply Theme did not run clean (${JSON.stringify(r)?.slice(0, 400)})`);
    return r;
  };
  const LINE = "Leftover mode on core: promo. This theme doesn’t write it. Nothing was removed — Update file › Clean up lists it";

  clear();
  await writeOld(WITH_PROMO, file);
  // Before the update, the file's `promo` modes are its only copy of that brand: `brand` doesn't hold it yet (#5642).
  const staleOf = async (): Promise<string[]> => {
    const p = await send({ type: 'prune', input: WITH_PROMO, confirm: false }, ['prune-result']);
    return ((p?.groups?.modes ?? []) as any[]).flatMap((x) => x.names.map((n: string) => `${x.collection}/${n}`)).filter((n) => n.endsWith('/promo'));
  };
  const early = await staleOf();
  const premise = JSON.stringify(modes());
  if (premise !== '["Default","promo"]') throw new Error(`premise: an older plugin’s plain mode with its own family is a mode on core (${premise})`);
  const r0 = await apply(WITH_PROMO), late = await staleOf();
  ok(!early.length && JSON.stringify(late) === '["core/promo","color/promo"]',
    `#5642 main/prune waits for the update: promo’s old modes are offered once brand holds it, not before (${JSON.stringify([early, late])})`);
  ok(about(r0).length === 1 && about(r0)[0]!.startsWith('Old brand modes: promo on core and color; brand-b on color. The brand collection holds those brands now.') && JSON.stringify(modes()) === '["Default","promo"]',
    `#5642 main/apply moves a plain mode into brand: its old modes stay, on the old brand line and no other (${JSON.stringify([about(r0), modes()])})`);
  core().addMode('print');   // a designer's own, added after the engine's stamp
  const r1 = await apply(P);
  ok(about(r1).includes(LINE) && JSON.stringify(modes()) === '["Default","promo","print"]',
    `#5642 main/apply names a leftover matching no brand: promo is named with Clean up, a designer’s print mode is not, and both stay (${JSON.stringify([about(r1), modes()])})`);
  const pv = await send({ type: 'prune', input: P, confirm: false }, ['prune-result']);
  const offered = (pv?.groups?.modes ?? []).filter((x: any) => x.collection === 'core').flatMap((x: any) => x.names);
  ok(JSON.stringify(offered) === '["promo"]',
    `#5642 main/prune lists what the line names: Clean up offers core’s promo and nothing else there (${JSON.stringify(offered)})`);

  clear();
  await writeOld(OLD, file);
  if (JSON.stringify(modes()) !== '["Default","brand-b","promo"]') throw new Error(`premise: the old prism3 with promo writes both on core (${JSON.stringify(modes())})`);
  const r2 = await apply(P);
  const coreLines = about(r2).filter((l) => l.includes('core'));
  ok(coreLines.length === 2 && coreLines[0].startsWith('Old brand modes: brand-b on core') && coreLines[1] === LINE && JSON.stringify(modes()) === '["Default","brand-b","promo"]',
    `#5642 main/apply names a brand’s leftover once: brand-b is on the old brand line, promo on the leftover line, and both stay (${JSON.stringify([coreLines, modes()])})`);

  clear();
  const r3 = await apply(P);
  ok(!about(r3).some((l) => l.includes('core')) && JSON.stringify(modes()) === '["Default"]',
    `#5642 main/apply with none says nothing: a core with only its own mode gets no line (${JSON.stringify([about(r3), modes()])})`);
  ok(leftoverCoreModesItem('core', ['promo', 'dark']) === "Leftover modes on core: promo and dark. This theme doesn’t write them. Nothing was removed — Update file › Clean up lists them",
    '#5642 the line names two leftovers in the plural');

  // WITH DARK OFF, a mode started from Dark moves into `brand` as a generated light: its old modes are still the only copy of
  // its dark colors, so Clean up offers none of them and no run-log line says `brand` holds them (review of #5875).
  clear();
  const NIGHT = { ...P, modes: ['light'], customModes: [{ name: 'night', base: 'dark' }], modeLevers: { night: PROMO }, modePalettes: undefined, overrides: undefined, surfaces: undefined, modeAnchors: undefined } as BrandInput;
  for (const fc of (() => { const pl = themePlans(NIGHT); return [...pl.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })), ...brandFamilyFaces(pl.brandPlan, pl.textPlan)]; })()) {
    if (!file.faces.some((x) => x.family === fc.family && x.style === fc.style)) file.faces.push(fc);
  }
  await writeOld(NIGHT, file);
  const holds = (): string => file.collections.filter((c: any) => c.modes.some((m: any) => m.name === 'night')).map((c: any) => c.name).sort().join(' ');
  if (holds() !== 'color core') throw new Error(`premise: an older plugin’s dark-started mode with its own family is on color and core (${holds()})`);
  const r4 = await apply(NIGHT);
  if (holds() !== 'brand color core') throw new Error(`premise: the update adds night to brand and keeps its old modes (${holds()})`);
  const said = ((r4.lines ?? []) as string[]).filter((l) => /^(Leftover|Old brand) mode/.test(l) && /\bnight\b/.test(l));
  ok(!said.length, `#5642 main/apply with Dark off doesn’t say brand holds a dark-started mode’s colors (${JSON.stringify(said)})`);
  const pn = await send({ type: 'prune', input: NIGHT, confirm: false }, ['prune-result']);
  const gone = ((pn?.groups?.modes ?? []) as any[]).flatMap((x) => x.names.map((n: string) => `${x.collection}/${n}`)).filter((n) => n.endsWith('/night'));
  ok(pn?.type === 'prune-result' && !gone.length, `#5642 main/prune with Dark off keeps the only copy of a dark-started mode’s colors (offered: ${JSON.stringify(gone)})`);
  const styled = (): string[] => (file as any).styles.effect.map((e: any) => String(e.name)).filter((n: string) => n.startsWith('shadow-night/'));
  const lost = ((pn?.groups?.styles ?? []) as any[]).flatMap((g) => g.names as string[]).filter((n) => n.startsWith('shadow-night/'));
  ok(styled().length > 0 && !lost.length, `#5642 main/prune with Dark off keeps that mode’s shadow styles too (${styled().length} in the file; offered: ${JSON.stringify(lost)})`);
  // A mode's own name is matched too, where it differs from its brand's (`a--b` is the brand `a-b`).
  const named = oldModeNamesOf({ customModes: [{ name: 'a--b', base: 'light', brand: 'a-b' }] }, ['a-b']);
  ok(JSON.stringify(named) === '["a-b","a--b"]', `#5642 old mode names hold a mode’s own name beside its brand’s (${JSON.stringify(named)})`);
}

// #5360 (owner decision 2026-12-14) — EVERY STALE MODE A LAYER STILL PINS IS KEPT, NAMED, NOT ONLY AN OLD BRAND MODE. The
// file takes prism3 with its five breakpoints, then prism3 with four (`layout.breakpoints` [0, 640, 1024, 1280]), so
// `layout`'s 2xl is stale: a breakpoint the brand dropped, no brand mode. A frame pins it. Clean up keeps it and names
// the frame on the kept line; the confirm leaves it and the pin. With the pin gone, 2xl is offered. The mode, the
// layer and the line are typed here (docs/34).
// Mutation: the pin check back to old brand modes only → `#5360 main/prune keeps a pinned breakpoint`.
{
  const ex = EXAMPLE_BRANDS_JSON as Record<string, BrandInput>;
  const FIVE = structuredClone(ex.prism3) as BrandInput;
  const FOUR = { ...FIVE, layout: { ...(FIVE.layout ?? {}), breakpoints: [0, 640, 1024, 1280] } } as BrandInput;
  const colOf = (name: string): any => file.collections.find((c: any) => c.name === name);
  const modeOf = (name: string, mode: string): string | undefined => colOf(name)?.modes.find((m: any) => m.name === mode)?.modeId;
  const a5 = await send({ type: 'apply-theme', input: FIVE }, ['apply-result']);
  const wide = modeOf('layout', '2xl');
  const a4 = await send({ type: 'apply-theme', input: FOUR }, ['apply-result']);
  if (a5?.ok !== true || a4?.ok !== true || !wide || modeOf('layout', '2xl') !== wide) throw new Error(`premise: prism3 writes layout’s 2xl, and the four-breakpoint apply leaves it in place (${JSON.stringify([a5?.ok, a4?.ok, wide, modeOf('layout', '2xl')])})`);
  const layoutId = colOf('layout').id;
  const frame = { name: 'Wide hero', explicitVariableModes: { [layoutId]: wide } as Record<string, string> };
  const nodes: any[] = [{ name: 'Plain card', explicitVariableModes: {} }, frame];
  (root as any).findAll = (pred?: (n: unknown) => boolean) => (pred ? nodes.filter(pred) : nodes);
  const offeredOf = (r: any): string[] => (r?.groups?.modes ?? []).flatMap((g: any) => g.names.map((n: string) => `${g.collection}/${n}`)).filter((n: string) => n === 'layout/2xl');
  const KEPT = ' Kept the old 2xl mode on layout — 1 layer still uses it (Wide hero).';
  const pv = await send({ type: 'prune', input: FOUR, confirm: false }, ['prune-result']);
  ok(pv?.applied === false && offeredOf(pv).length === 0 && String(pv.summary).includes(KEPT),
    `#5360 main/prune keeps a pinned breakpoint: Clean up keeps layout’s stale 2xl, which a layer pins, and names the layer (offered ${JSON.stringify(offeredOf(pv))}; ${JSON.stringify(String(pv?.summary ?? '').slice(-200))})`);
  const pc = await send({ type: 'prune', input: FOUR, confirm: true, previewHash: pv?.previewHash }, ['prune-result']);
  ok(modeOf('layout', '2xl') === wide && frame.explicitVariableModes[layoutId] === wide && pc?.applied === true && String(pc.summary).includes(KEPT),
    `#5360 main/confirm keeps the pinned breakpoint: layout’s 2xl and the layer’s pin are both still there (${JSON.stringify([pc?.applied, !!modeOf('layout', '2xl'), String(pc?.summary ?? '').slice(-160)])})`);
  delete frame.explicitVariableModes[layoutId];
  const pv2 = await send({ type: 'prune', input: FOUR, confirm: false }, ['prune-result']);
  ok(JSON.stringify(offeredOf(pv2)) === '["layout/2xl"]' && !String(pv2?.summary).includes('Kept the old'),
    `#5360 main/unpinned breakpoint is offered: with no layer pinning it, layout’s 2xl is offered (${JSON.stringify(offeredOf(pv2))})`);
  (root as any).findAll = () => [];
}

// #7104 — CLEAN UP READS A RENAMED MODE AS PRISM3 WROTE IT. Somebody renamed `dark` "Night", and an earlier version added a second `dark` beside it. By its name in Figma it is Night that no
// brand plans, and ticking it would take the mode their layers are on. Mutation: the collections as Figma has them in `prune` (`main.ts`) → both.
{
  const brand = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3;
  const a = await send({ type: 'apply-theme', input: brand }, ['apply-result']), color: any = file.collections.find((c: any) => c.name === 'color');
  const night = color.modes.find((m: any) => m.name === 'dark').modeId;
  color.renameMode(night, 'Night');
  const second = color.addMode('dark');
  color.setSharedPluginData('prism3', 'modes:owned', JSON.stringify([...JSON.parse(color.getSharedPluginData('prism3', 'modes:owned')), second]));
  const pv = await send({ type: 'prune', input: brand, confirm: false }, ['prune-result']);
  const offered = (pv?.groups?.modes ?? []).flatMap((g: any) => g.names.map((n: string) => `${g.collection}/${n}`)).filter((n: string) => n.startsWith('color/'));
  ok(a?.ok === true && JSON.stringify(offered) === '["color/dark (added since)"]', `#7104 main/renamed mode: Clean up offers the second dark, and not Night (${JSON.stringify(offered)})`);
  const pc = await send({ type: 'prune', input: brand, confirm: true, previewHash: pv?.previewHash }, ['prune-result']);
  ok(pc?.applied === true && color.modes.some((m: any) => m.modeId === night && m.name === 'Night') && !color.modes.some((m: any) => m.modeId === second), `#7104 main/renamed mode kept: Night is still there, and the second one has gone (${JSON.stringify(color.modes.map((m: any) => m.name))})`);
}

// #4472 — A REMOVED BRAND'S MODE STAYS UNTIL A PERSON TICKS IT IN CLEAN UP. The live check's order: Brand B removed, another
// added under its name (the old mode steps aside as brand-b-2), then that one renamed to Summer, an update after each, through
// main.ts. A frame on a page nobody opened pins the old mode, so `findAll` sees it only once the page is loaded, as in Figma.
// No update removes a mode. Clean up loads the page, keeps the mode and names the frame. With the pin gone it lists the mode
// unticked, and in a published library says other files may use it, since Figma can't see their layers: a confirm that ticks
// nothing keeps it. The names and ids are typed here or read before the update.
// Mutations: `reconcileModes` removing the `brand` modes the plan doesn't name → `#4472 main/updates keep …`; the pages not loaded
// before the pin scan → `#4472 main/unloaded page`; `pruneWhy` leaving modes out → `#4472 main/published`.
{
  const P = structuredClone((EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3) as BrandInput & Record<string, any>;
  const drop = (o: Record<string, unknown> | undefined) => o && Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('brand-b')));
  const { customModes: _c, ...rest } = P;
  const ALONE = { ...rest, modePalettes: drop(P.modePalettes), modeLevers: drop(P.modeLevers), overrides: drop(P.overrides), surfaces: drop(P.surfaces) } as BrandInput;
  const SUMMER = JSON.parse(JSON.stringify(P).replaceAll('brand-b', 'summer')) as BrandInput;
  const brand = (): any => file.collections.find((c: any) => c.name === 'brand');
  const modes = (): string[] => brand().modes.map((m: any) => m.name);
  const idOf = (n: string): string | undefined => brand().modes.find((m: any) => m.name === n)?.modeId;
  const run = async (b: BrandInput, modesWere?: Record<string, string[]>): Promise<void> => {
    const r = await send({ type: 'apply-theme', input: b, ...(modesWere ? { modesWere } : {}) }, ['apply-result']);
    if (r?.ok !== true) throw new Error(`premise: the update runs (${JSON.stringify(r?.summary)})`);
  };
  await run(P);
  const old = idOf('brand-b')!;
  const removed: string[] = [], real = brand().removeMode;
  brand().removeMode = function (m: string) { removed.push(m); real.call(this, m); };
  const frame = { name: 'Old hero', explicitVariableModes: { [brand().id]: old } as Record<string, string> };
  let loads = 0;
  const loaded: any[] = [];
  const away = { name: 'Not opened', type: 'PAGE', isPageDivider: false, children: [{ id: 'f9', type: 'FRAME', name: 'Old hero', getSharedPluginData: () => '' }], loadAsync: async () => { loads++; if (!loaded.length) loaded.push(frame); } };
  (root as any).children = [away];
  (root as any).findAll = (pred?: (n: unknown) => boolean) => (pred ? loaded.filter(pred) : loaded);
  const looks = (): string => JSON.stringify(file.vars.filter((v: any) => !v.removed && v.variableCollectionId === brand().id && /\/color\//.test(v.name)).map((v: any) => [v.id, v.valuesByMode[old]]));
  const was = looks();
  await run(ALONE);
  await run(P, { 'brand-b': [] });
  const aside = idOf('brand-b-2');
  await run(SUMMER, { summer: ['brand-b'] });
  ok(aside === old && idOf('brand-b-2') === old && !!idOf('summer') && !modes().includes('brand-b') && !removed.length && was.length > 1000 && looks() === was,
    `#4472 main/updates keep a removed brand’s mode: removed, replaced and renamed, brand-b-2 is the old mode by id, every color on it as it was, and no update removed a mode (${JSON.stringify([modes(), removed])})`);
  loaded.length = 0; loads = 0;
  const listed = (r: any): string[] => (r?.groups?.modes ?? []).flatMap((g: any) => g.collection === 'brand' ? g.names : []);
  const pv = await send({ type: 'prune', input: SUMMER, confirm: false }, ['prune-result']);
  ok(loads > 0 && !listed(pv).includes('brand-b-2') && String(pv?.summary).includes('brand-b-2 mode on brand — 1 layer still uses it (Old hero).'),
    `#4472 main/unloaded page: Clean up loads the page nobody opened, keeps the mode its frame uses and names the frame (${JSON.stringify([loads, listed(pv), String(pv?.summary ?? '').slice(-120)])})`);
  delete frame.explicitVariableModes[brand().id];
  brand().getPublishStatusAsync = async () => 'CURRENT';
  const pv2 = await send({ type: 'prune', input: SUMMER, confirm: false }, ['prune-result']);
  await send({ type: 'prune', input: SUMMER, confirm: true, previewHash: pv2?.previewHash, hold: { also: [] } }, ['prune-result']);
  ok(listed(pv2).includes('brand-b-2') && pv2?.groups?.why?.['mode=brand/brand-b-2']?.w === 'published' && idOf('brand-b-2') === old,
    `#4472 main/published: in a library, Clean up says other files may use the mode, and a confirm nobody ticked it for keeps it (${JSON.stringify([listed(pv2), pv2?.groups?.why?.['mode=brand/brand-b-2'], modes()])})`);
  const pv3 = await send({ type: 'prune', input: SUMMER, confirm: false }, ['prune-result']);
  await send({ type: 'prune', input: SUMMER, confirm: true, previewHash: pv3?.previewHash, hold: { also: ['mode=brand/brand-b-2'] } }, ['prune-result']);
  ok(JSON.stringify(modes()) === '["prism3","summer"]' && JSON.stringify(removed) === JSON.stringify([old]), `#4472 main/ticked: a person ticks it, and only then does it go (${JSON.stringify([modes(), removed])})`);
  delete brand().getPublishStatusAsync;
  brand().removeMode = real;
  (root as any).findAll = () => [];
  (root as any).children = [];
}

// #5392 (owner decision 2026-12-17) — CLEAN UP OFFERS AN EMPTY FORMER PAGE, THROUGH main.ts. Four pages: Flush Icon Button
// holding only its own header, Code Cell with nothing on it, Brand marks holding a designer's frame, and an empty page of
// a designer's own name. The preview lists the first two, by name, in its groups and its summary, and they are in the
// hash. The confirm holds Code Cell: Flush Icon Button goes, the rest stay. Then Code Cell, now the open page, stays,
// named. The pages, the names and the copy are typed here.
// Mutations: the pages left out of the hash → `#5392 main/pages in the hash`; the hold not passed to the removal →
// `#5392 main/confirm holds a page`; `removeEmptyFormerPages` given no current page → `#5392 main/open page stays`.
{
  const gone: string[] = [];
  const page = (name: string, kids: unknown[]) => ({ name, type: 'PAGE', isPageDivider: false, children: kids, remove() { gone.push(name); const i = (root.children as unknown[]).indexOf(this); if (i >= 0) (root.children as unknown[]).splice(i, 1); } });
  const header = { id: 'h1', type: 'INSTANCE', name: '_Section-header', getSharedPluginData: () => '' };
  const flush = page('↳ Flush Icon Button', [header]);
  const code = page('↳ Code Cell', []);
  const marks = page('↳ Brand marks', [{ id: 'f1', type: 'FRAME', name: 'My notes', getSharedPluginData: () => '' }]);
  const mine = page('↳ My empty page', []);
  const home = page('Cover', [{ id: 'c1', type: 'FRAME', name: 'Cover', getSharedPluginData: () => '' }]);
  (root as any).children = [home, flush, code, marks, mine];
  Object.assign(file, { currentPage: home });
  const pv = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
  ok(pv?.applied === false && JSON.stringify(pv.groups?.pages) === JSON.stringify(['↳ Flush Icon Button', '↳ Code Cell'])
    && String(pv.summary).includes('Flush Icon Button, Code Cell are empty pages a move left behind. Removing them touches nothing else.'),
    `#5392 main/preview lists the empty former pages: the two truly empty former pages, and no other, by name (${JSON.stringify(pv?.groups?.pages)}; ${JSON.stringify(String(pv?.summary ?? '').slice(-160))})`);
  // #6846: neither page says who made it, so each starts unticked, and a confirm that ticks none removes none.
  // MUTATIONS: `pagesWhy` left out of `why`, or `asked.hold.pages` back to `hold.pages` → both by name.
  ok(JSON.stringify(Object.entries(pv.groups?.why ?? {}).filter(([k]) => k.startsWith('page='))) === JSON.stringify([['page=↳ Flush Icon Button', { w: 'unchecked' }], ['page=↳ Code Cell', { w: 'unchecked' }]]),
    `#6846 main/pages start unticked: each empty former page has a reason (${JSON.stringify(pv.groups?.why)})`);
  const none = await send({ type: 'prune', input, confirm: true, previewHash: pv?.previewHash, hold: { also: [] } }, ['prune-result']);
  ok(none?.applied === true && gone.length === 0, `#6846 main/an unticked page stays: a removal nobody ticked a page in removes none (gone ${JSON.stringify(gone)}; ${JSON.stringify(none?.summary)})`);
  asks = Object.keys(pv.groups?.why ?? {});
  const kids = (root as any).children as unknown[];
  kids.splice(kids.indexOf(code), 1);
  const pvLess = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
  kids.splice(2, 0, code);
  ok(typeof pvLess?.previewHash === 'string' && pvLess.previewHash !== pv?.previewHash,
    `#5392 main/pages in the hash: a file with one empty page fewer gives another hash (${JSON.stringify([pv?.previewHash, pvLess?.previewHash])})`);
  const pc = await send({ type: 'prune', input, confirm: true, previewHash: pv?.previewHash, hold: { pages: ['↳ Code Cell'] } }, ['prune-result']);
  ok(pc?.applied === true && JSON.stringify(gone) === JSON.stringify(['↳ Flush Icon Button']) && kids.includes(code) && kids.includes(marks) && kids.includes(mine)
    && String(pc.summary).includes('Removed the empty page Flush Icon Button.'),
    `#5392 main/confirm holds a page: Flush Icon Button goes, the held Code Cell and the pages not offered stay (gone ${JSON.stringify(gone)}; ${JSON.stringify(String(pc?.summary ?? '').slice(-200))})`);
  Object.assign(file, { currentPage: code });
  const pv2 = await send({ type: 'prune', input, confirm: false }, ['prune-result']);
  const pc2 = await send({ type: 'prune', input, confirm: true, previewHash: pv2?.previewHash }, ['prune-result']);
  ok(JSON.stringify(pv2?.groups?.pages) === '["↳ Code Cell"]' && kids.includes(code) && JSON.stringify(gone) === JSON.stringify(['↳ Flush Icon Button'])
    && String(pc2?.summary).includes("Code Cell stayed: Figma can't remove the page you have open. Open another page and run Clean up again."),
    `#5392 main/open page stays: the empty page open in Figma is not removed, and the result says why (gone ${JSON.stringify(gone)}; ${JSON.stringify(String(pc2?.summary ?? '').slice(-200))})`);
  (root as any).children = [];
}

console.log = log;
if (failed) { console.error(`\n${failed} check(s) failed`); process.exit(1); }
console.log(`\nprune through main.ts: all checks pass — ${executed} assertions executed`);
process.exit(0);
