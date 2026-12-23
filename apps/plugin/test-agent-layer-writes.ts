/**
 * THE AGENT LINK'S LAYER WRITES (#5317, #3147 Phase 2c): `rename-layers`, `set-layout`, `annotate` and `set-text`.
 *
 *   npx tsx apps/plugin/test-agent-layer-writes.ts
 *
 * Every command runs through the real dispatcher over a `NodeShim` file (`file-shim.ts`), whose write log records every
 * assignment, call and named version in order. The arms:
 *
 *   preview/<cmd>        without `confirm`: nothing written, no version saved, Layer edits not entered, each value before
 *                        and after in `planned`, and a `previewHash`.
 *   confirm/<cmd>        with that hash: the named version is the log's first line, then exactly the planned writes.
 *   confirm/moved        a layer changed since the preview, or other edits, is refused with nothing written.
 *   guard/<rule> (<cmd>) every command refuses a FINAL page, a locked layer, an original, and what `protect` adds.
 *   guard/version (<cmd>)  no `version` → bad-args; a refused save writes nothing; a run with nothing to write saves none.
 *   guard/no-spec-override, guard/siblings, guard/kept-layers  read off the write log against lists typed here.
 *   guard/instance-sets  the fields a command may assign on an instance, and that another command's is a breach.
 *   rename/…  layout/…  annotate/…  text/…  each command's own rules, one arm per refusal.
 *   during/…             what happens to a layer while a confirmed run waits for its version: deleted, edited, locked.
 *
 * INDEPENDENCE (docs/34). Every expected value is a literal typed here from the fixture below, or read from the shim's
 * log; the one value taken from the subject is `previewHash`, which a confirm must echo and nothing here predicts.
 *
 * Mutations that fail here by name (each tried on this branch, see the PR):
 *   · the hash check dropped from `previewOrWrite` → `confirm/moved`; a preview that writes → `preview/<cmd>`;
 *   · the `Original · ` check dropped from `protectedBy` → `rename/protected`;
 *   · `inInstance` dropped from `setLayout` → `layout/instance`; numbers let through `parseLayouts` → `layout/raw`;
 *   · `annotate` writing only its own notes → `annotate/only-listed`; `kept` returning both texts → `annotate/only-listed`;
 *   · `inInstance` dropped from `setText` → `text/instance`; the font load dropped → `confirm/set-text`;
 *   · the mixed check dropped → `text/mixed`;
 *   · the second reading's `try` dropped → `during/deleted (<cmd>)`; the second reading dropped → `during/text`,
 *     `during/annotation`, `during/restyle`; its `protectedBy` dropped → `during/lock`; each layer read before its own write
 *     instead of all before the first → `during/own-write`;
 *   · `seenLayout` cut to `layoutMode` → `during/layout`; `seenName` made constant → `during/name`;
 *   · `seen` dropped from the hash → `annotate/reordered`; a field dropped from `RUN_FIELDS` → `text/run-fields`;
 *   · the absolute check dropped → `layout/absolute`; the name not read after a write → `text/auto-rename`; the fonts not
 *     asked for ahead of the plan → `text/fonts-together`.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createDispatcher } from './src/agent-dispatch';
import type { AgentResult } from './src/agent-protocol';
import { layerEditsVerdict } from './src/agent-writes';
import { annotate, renameLayers, setText } from './src/agent-layer-writes';
import { INSTANCE_SETS_BY_CMD, openWriteGuard } from './src/agent-write-guard';
import { envelope } from './agent-snippets';
import { NodeShim, type NodeSpec } from './file-shim';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string) => console.log(`\n${s}`);
const g = globalThis as Record<string, unknown>;
g.PRISM3_DEV = true;
g.PRISM3_BUILD = '2026-12-22T00:00:00Z tree-test0000';
/** Key-order-free JSON. */
const canon = (x: unknown): string => JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]])) : v));

/* ── the fixture ─────────────────────────────────────────────────────────────────────────────────────────────── */

const INTER = { family: 'Inter', style: 'Regular' };
const text = (id: string, extra: Partial<NodeSpec> = {}): NodeSpec => ({ id, type: 'TEXT', name: id, characters: `old ${id}`, fontName: INTER, fontSize: 16, textStyleId: 'S:body', fills: [{ type: 'SOLID' }], annotations: [], ...extra });
const auto = (id: string, extra: Partial<NodeSpec> = {}): NodeSpec => ({ id, type: 'FRAME', name: id, layoutMode: 'VERTICAL', itemSpacing: 10, paddingTop: 7, paddingRight: 7, paddingBottom: 7, paddingLeft: 7, layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED', annotations: [], ...extra });
const inst = (id: string, name: string, main: string, extra: Partial<NodeSpec> = {}): NodeSpec => ({ id, type: 'INSTANCE', name, main, layoutMode: 'HORIZONTAL', itemSpacing: 4, paddingLeft: 16, layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG', annotations: [], ...extra });
/** Three annotations: one read back with its text both ways, as the host gives it, one with a category, one with a pin only. */
const NOTES = () => [
  { label: 'Keep me', labelMarkdown: '**Keep** me', categoryId: 'cat:1' },
  { label: 'Old note', properties: [{ type: 'width' }], categoryId: 'cat:2' },
  { properties: [{ type: 'fills' }] },
];
const PAGES: NodeSpec[] = [
  { id: 'P1', type: 'PAGE', name: 'Screens', children: [
    auto('F1', { children: [
      auto('A1', { boundVariables: { paddingTop: { type: 'VARIABLE_ALIAS', id: 'V24' } }, paddingTop: 24 }),
      auto('A2'),
      auto('A3', { layoutMode: 'GRID' }),
      { id: 'R1', type: 'RECTANGLE', name: 'Rectangle 4', annotations: NOTES() },
      { id: 'R2', type: 'RECTANGLE', name: 'Line', annotations: NOTES() },
      text('T1'), text('T2'), text('T3'),
      text('TA', { autoRename: true }),
      { id: 'AB', type: 'FRAME', name: 'Badge', layoutMode: 'NONE', layoutPositioning: 'ABSOLUTE', layoutSizingHorizontal: 'FIXED' },
      text('TM', { fontName: Symbol('mixed') as unknown as string }),
      text('TR', { runs: [{ characters: 'old ' }, { characters: 'TR' }] }),
      text('TB', { boundVariables: { characters: { type: 'VARIABLE_ALIAS', id: 'VT' } } }),
      text('TF', { fontName: { family: 'Gone', style: 'Bold' } }),
      inst('I1', 'Frame 12', 'C2', { children: [text('I1-t'), auto('I1-f')] }),
      inst('I2', 'pay cta', 'CI'),
      inst('I3', 'Button', 'C2'),
      inst('I4', 'Orphan', ''),
    ] }),
    { id: 'N1', type: 'FRAME', name: 'Plain', layoutMode: 'NONE', children: [{ id: 'N2', type: 'FRAME', name: 'Child', layoutMode: 'NONE' }] },
    auto('H1', { hostRefuses: 'layoutSizingVertical' }),
    { id: 'G1', type: 'GROUP', name: 'Group' },
    { id: 'L1', type: 'FRAME', name: 'Note', locked: true, children: [auto('LX'), text('LT'), inst('LI', 'x', 'C2')] },
    { id: 'O1', type: 'FRAME', name: 'Original · Checkout', children: [auto('OX'), text('OT'), inst('OI', 'x', 'C2')] },
  ] },
  { id: 'P2', type: 'PAGE', name: 'Checkout FINAL', children: [auto('FX'), text('FT'), inst('FI', 'x', 'C2')] },
  { id: 'P3', type: 'PAGE', name: 'Components', children: [
    { id: 'S1', type: 'COMPONENT_SET', name: 'Button', children: [{ id: 'C2', type: 'COMPONENT', name: 'Size=md', key: 'k-md' }] },
    { id: 'CI', type: 'COMPONENT', name: 'Icon/Cart', key: 'k-cart' },
  ] },
];
const NUMBERS = [{ id: 'V16', name: 'space/16', value: 16 }, { id: 'V24', name: 'space/24', value: 24 }, { id: 'D1', name: 'gap', value: 1 }, { id: 'D2', name: 'gap', value: 2 }];
const fresh = (opts: { refuseVersion?: boolean } = {}) => new NodeShim(PAGES, { numbers: NUMBERS, fonts: ['Inter|Regular'], ...opts });
/** Every instance here, and every layer inside one: by hand. */
const INSIDE = ['I1', 'I1-t', 'I1-f', 'I2', 'I3', 'I4', 'LI', 'OI', 'FI'];
const SPEC = ['fills', 'strokes', 'effects', 'fillStyleId', 'strokeStyleId', 'effectStyleId', 'opacity', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'itemSpacing', 'counterAxisSpacing', 'cornerRadius',
  'width', 'height', 'resize', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'layoutSizingHorizontal', 'layoutSizingVertical', 'setBoundVariable'];

type Data = { preview: boolean; previewHash: string; version: string | null; versionId: string | null; planned: unknown[]; changed: unknown[]; refused: Array<{ id: string; reason: string; rule?: string; detail?: string }>; already: string[]; partial: boolean; notRun: string[] } & Record<string, unknown>;
const data = (r: AgentResult) => (r.result?.data ?? {}) as Data;
let held = 0;
const hostOf = (fx: NodeShim) => fx as unknown as Parameters<typeof renameLayers>[0];
const run = async (fx: NodeShim, cmd: string, args: unknown): Promise<AgentResult> => createDispatcher({
  // `main.ts`'s entry holds the file; here it counts its calls, so a preview that takes it shows.
  actions: { layerEdits: async (_c: string, go: () => Promise<Record<string, unknown>>, sink: { data(d: Record<string, unknown>): void }) => { held++; sink.data(await go()); } } as unknown as Parameters<typeof createDispatcher>[0]['actions'],
  status: async () => ({}), census: async () => null, writeHost: () => hostOf(fx),
})(envelope(cmd, args), 'mailbox');
/** Preview, then confirm with the preview's hash. */
const both = async (fx: NodeShim, cmd: string, args: Record<string, unknown>) => {
  const p = data(await run(fx, cmd, args));
  return { p, r: await run(fx, cmd, { ...args, confirm: true, previewHash: p.previewHash }) };
};

/* ── preview, then confirm ──────────────────────────────────────────────────────────────────────────────────── */
/** One ordinary run of each command: its args, the plan by hand, and the write log by hand. */
const RUNS: Array<{ cmd: string; args: Record<string, unknown>; planned: unknown[]; writes: string[]; extra: Record<string, unknown> }> = [
  { cmd: 'rename-layers', args: { version: 'Before', renames: [{ id: 'R1', name: 'Divider' }, { id: 'I1-t', name: 'Label' }] },
    planned: [{ id: 'R1', prop: 'name', before: 'Rectangle 4', after: 'Divider' }, { id: 'I1-t', prop: 'name', before: 'I1-t', after: 'Label' }],
    writes: ['version Before', 'set R1.name', 'set I1-t.name'],
    extra: { renamed: [{ id: 'R1', before: 'Rectangle 4', after: 'Divider' }, { id: 'I1-t', before: 'I1-t', after: 'Label' }] } },
  { cmd: 'set-layout', args: { version: 'Before', edits: [{ id: 'A1', itemSpacing: 'space/16', padding: { top: 'space/16', left: 'space/24' }, sizing: { h: 'FILL', v: 'HUG' } }] },
    planned: [
      { id: 'A1', prop: 'layoutSizingHorizontal', before: 'FIXED', after: 'FILL' }, { id: 'A1', prop: 'layoutSizingVertical', before: 'FIXED', after: 'HUG' },
      { id: 'A1', prop: 'itemSpacing', before: 10, after: 'space/16' }, { id: 'A1', prop: 'paddingTop', before: 'space/24', after: 'space/16' }, { id: 'A1', prop: 'paddingLeft', before: 7, after: 'space/24' }],
    writes: ['version Before', 'set A1.layoutSizingHorizontal', 'set A1.layoutSizingVertical', 'call A1.setBoundVariable', 'call A1.setBoundVariable', 'call A1.setBoundVariable'], extra: {} },
  { cmd: 'annotate', args: { version: 'Before', add: [{ id: 'R1', label: 'New' }, { id: 'I2', label: 'On an instance' }], update: [{ id: 'R1', index: 1, label: 'Better note' }], remove: [{ id: 'R1', index: 2 }] },
    planned: [
      { id: 'R1', prop: 'annotation', before: 'Old note', after: 'Better note', kind: 'updated', index: 1 }, { id: 'R1', prop: 'annotation', before: null, after: null, kind: 'removed', index: 2 },
      { id: 'R1', prop: 'annotation', before: null, after: 'New', kind: 'added', index: 2 }, { id: 'I2', prop: 'annotation', before: null, after: 'On an instance', kind: 'added', index: 0 }],
    writes: ['version Before', 'set R1.annotations', 'set I2.annotations'],
    extra: { added: [{ id: 'R1', index: 2, label: 'New' }, { id: 'I2', index: 0, label: 'On an instance' }], updated: [{ id: 'R1', index: 1, before: 'Old note', after: 'Better note' }], removed: [{ id: 'R1', index: 2, label: null }],
      annotations: [{ id: 'R1', labels: ['Keep me', 'Old note', null] }, { id: 'I2', labels: [] }] } },
  { cmd: 'set-text', args: { version: 'Before', edits: [{ id: 'T1', characters: 'Pay now' }, { id: 'T2', characters: '' }] },
    planned: [{ id: 'T1', prop: 'characters', before: 'old T1', after: 'Pay now' }, { id: 'T2', prop: 'characters', before: 'old T2', after: '' }],
    writes: ['version Before', 'set T1.characters', 'set T2.characters'], extra: {} },
];
const bare = (rows: unknown[]) => (rows as Array<Record<string, unknown>>).map(({ kind: _k, index: _i, ...r }) => r);
const HAS_PREVIEWED = new Set<string>();
for (const { cmd, args, planned, writes, extra } of RUNS) {
  section(`${cmd} — previewed, then confirmed (#5317)`);
  const fx = fresh();
  held = 0;
  const pr = await run(fx, cmd, args);
  const p = data(pr);
  ok(pr.ok === true && pr.result?.verdict === null && p.preview === true && /^[0-9a-f]{8}$/.test(p.previewHash) && canon(p.planned) === canon(planned)
    && p.changed.length === 0 && p.refused.length === 0 && p.version === null && fx.writes.length === 0 && fx.versions.length === 0 && held === 0,
    `#5317 preview/${cmd}: each value before and after, a hash, and nothing written, saved or held (${canon(p)}; ${fx.writes.join(', ') || 'no writes'}; held ${held})`);
  HAS_PREVIEWED.add(cmd);
  const r = await run(fx, cmd, { ...args, confirm: true, previewHash: p.previewHash });
  const d = data(r);
  ok(r.ok === true && !r.error && r.result?.verdict === null && held === 1 && canon(fx.writes) === canon(writes) && canon(d.changed) === canon(bare(planned))
    && d.preview === false && d.version === 'Before' && d.versionId === 'version:1' && d.refused.length === 0 && d.partial === false
    && Object.entries(extra).every(([k, v]) => canon(d[k]) === canon(v)),
    `#5317 confirm/${cmd}: the named version first, then exactly the planned writes, through Layer edits once (${canon(fx.writes)} ${canon(r.error ?? d)})`);
  // The same edits again: every layer already is as asked, except an annotation, which is added again by nature.
  if (cmd !== 'annotate') {
    fx.writes.length = 0;
    const again = await both(fx, cmd, args);
    ok(canon(data(again.r).already) === canon([...new Set((planned as Array<{ id: string }>).map((x) => x.id))]) && fx.writes.length === 0,
      `#5317 already/${cmd}: sent again, the layers are listed as already so, and nothing is written, not even a version (${canon(data(again.r))})`);
  }
}
section('confirm/moved — a confirm writes only what its preview showed (#5317)');
for (const { cmd, args } of RUNS) {
  const fx = fresh();
  const p = data(await run(fx, cmd, args));
  const list = Object.keys(args).find((k) => Array.isArray(args[k]))!;
  const first = (args[list] as Array<Record<string, unknown>>)[0];
  // The layer moves under the preview: its name, text, spacing or notes, set on the shim directly.
  const node = fx.byId.get(first.id as string);
  if (cmd === 'rename-layers') node.name = 'Renamed by hand';
  else if (cmd === 'set-layout') node.itemSpacing = 99;
  else if (cmd === 'annotate') node.annotations = [{ label: 'Someone else' }, ...node.annotations.map((a: { labelMarkdown?: string }) => ({ ...a, labelMarkdown: undefined }))];
  else node.characters = undefined;
  fx.writes.length = 0;
  const moved = await run(fx, cmd, { ...args, confirm: true, previewHash: p.previewHash });
  const wrong = await run(fresh(), cmd, { ...args, confirm: true, previewHash: '00000000' });
  ok(moved.ok === false && moved.error?.code === 'bad-args' && fx.writes.length === 0 && fx.versions.length === 0 && wrong.error?.code === 'bad-args'
    && moved.error.message === `${cmd}: nothing was written, because these edits are not the ones previewed or a listed layer has changed since. Send it again without confirm to preview it`,
    `#5317 confirm/moved (${cmd}): a layer changed since the preview, or another hash, is refused with nothing written (${canon(moved.error)}; ${fx.writes.join(', ') || 'no writes'})`);
}

/* ── the shared guard ───────────────────────────────────────────────────────────────────────────────────────── */
section('guard — every command refuses the protected layers, needs a version, and touches only what it lists (#5317)');
/** A command's args for one layer that it would otherwise write. `t` is a text layer, `f` an auto layout. */
const ONE: Record<string, (t: string, f: string) => Record<string, unknown>> = {
  'rename-layers': (t) => ({ renames: [{ id: t, name: 'New' }] }),
  'set-layout': (_t, f) => ({ edits: [{ id: f, itemSpacing: 'space/16' }] }),
  annotate: (t) => ({ add: [{ id: t, label: 'New' }] }),
  'set-text': (t) => ({ edits: [{ id: t, characters: 'New' }] }),
};
ok(canon([...HAS_PREVIEWED].sort()) === canon(Object.keys(ONE).sort()), `#5317 guard/every-command: the arms below run for each command previewed above (${Object.keys(ONE).join(', ')})`);
for (const [cmd, one] of Object.entries(ONE)) {
  for (const [rule, t, f, at] of [['final', 'FT', 'FX', 'P2'], ['locked', 'LT', 'LX', 'L1'], ['original', 'OT', 'OX', 'O1']] as const) {
    const fx = fresh();
    const { p, r } = await both(fx, cmd, { version: 'v', ...one(t, f) });
    const want = canon([{ id: cmd === 'set-layout' ? f : t, reason: 'protected', rule, at }]);
    const name = cmd === 'rename-layers' && rule === 'original' ? 'rename/protected' : `guard/${rule} (${cmd})`;
    ok(canon(p.refused) === want && canon(data(r).refused) === want && fx.writes.length === 0,
      `#5317 ${name}: refused in the preview and the confirm, untouched, no version saved (${canon(data(r).refused)}; ${fx.writes.join(', ') || 'no writes'})`);
  }
  const fp = fresh();
  const pro = data((await both(fp, cmd, { version: 'v', ...one('T1', 'A1'), protect: { names: ['^F1$'] } })).r);
  ok(pro.refused[0]?.rule === 'protect' && fp.writes.length === 0, `#5317 guard/protect (${cmd}): a protected name covers what is inside it (${canon(pro.refused)})`);

  const none = fresh();
  const nv = await run(none, cmd, one('T1', 'A1'));
  const no = fresh({ refuseVersion: true });
  const rv = (await both(no, cmd, { version: 'v', ...one('T1', 'A1') })).r;
  ok(nv.error?.code === 'bad-args' && none.writes.length === 0 && rv.ok === false && rv.error?.code === 'handler-threw' && no.writes.length === 0,
    `#5317 guard/version (${cmd}): no version is bad-args, and a version that can't be saved leaves the file unwritten (${canon([nv.error, rv.error])})`);

  const nh = await run(fresh(), cmd, { version: 'v', ...one('T1', 'A1'), confirm: true });
  const nc = await run(fresh(), cmd, { version: 'v', ...one('T1', 'A1'), confirm: 'yes' });
  const xa = await run(fresh(), cmd, { version: 'v', ...one('T1', 'A1'), resetOverrides: true });
  ok([nh, nc, xa].every((x) => x.error?.code === 'bad-args'), `#5317 args/${cmd}: a confirm with no hash, a confirm that is no boolean and an unknown arg are bad-args (${canon([nh.error, nc.error, xa.error])})`);

  // Every layer that is not listed reads the same after, and no layer is made, moved or removed.
  const fx = fresh();
  const id = cmd === 'set-layout' ? 'A1' : 'T1';
  const seen = () => canon([...fx.byId.entries()].filter(([k]) => k !== id).map(([k, n]) => [k, n.name, n.characters, n.itemSpacing, n.annotations, n.boundVariables, (n.children ?? []).map((c: { id: string }) => c.id)]));
  const before = seen(), count = fx.byId.size;
  await both(fx, cmd, { version: 'v', ...one('T1', 'A1') });
  ok(seen() === before && fx.byId.size === count && fx.writes.length === 2 && fx.writes[1].includes(` ${id}.`) && !fx.writes.some((w) => /\.(remove|appendChild|insertChild|clone|detachInstance|resetOverrides)$/.test(w)),
    `#5317 guard/siblings (${cmd}): one write, to the listed layer, every other layer as it was, and none made, moved or removed (${canon(fx.writes)})`);

  // Aimed at an instance and at layers inside one, no command writes a paint, padding, radius or size field there.
  const on = fresh();
  for (const target of ['I1', 'I1-t', 'I1-f']) await both(on, cmd, { version: 'v', ...one(target, target) });
  const spec = on.writes.filter((w) => { const m = /^(?:set|define|delete|call) (.+)\.([^.]+)$/.exec(w); return !!m && INSIDE.includes(m[1]) && SPEC.includes(m[2]); });
  ok(spec.length === 0, `#5317 guard/no-spec-override (${cmd}): no spec field written on an instance or inside one (${spec.join(', ') || 'none'}; ${on.writes.join(', ')})`);
}
{
  const fx = fresh();
  const breach = async (cmd: string, op: { set: string; value: unknown }): Promise<string> => {
    const gd = openWriteGuard(hostOf(fx), { cmd, version: 'v', ids: ['I1'] });
    const t = await gd.target('I1');
    try { if (t.ok) await gd.write(t.target, op); return 'written'; } catch (e) { return (e as Error).constructor.name; }
  };
  const got = [await breach('set-text', { set: 'name', value: 'x' }), await breach('rename-layers', { set: 'annotations', value: [] }), await breach('annotate', { set: 'name', value: 'x' }), await breach('rename-layers', { set: 'itemSpacing', value: 1 })];
  ok(canon(Object.entries(INSTANCE_SETS_BY_CMD).map(([k, v]) => [k, [...v]])) === canon([['rename-layers', ['name']], ['annotate', ['annotations']]]) && got.every((x) => x === 'GuardBreach') && fx.writes.length === 0,
    `#5317 guard/instance-sets: on an instance, rename-layers assigns name and annotate annotations, and nothing else passes (${canon(got)}; ${fx.writes.join(', ') || 'no writes'})`);
}

/* ── each command's own rules ───────────────────────────────────────────────────────────────────────────────── */
const refusals = async (name: string, cmd: string, cases: Array<[string, Record<string, unknown>, Record<string, unknown>]>) => {
  for (const [label, args, want] of cases) {
    const fx = fresh();
    const { r } = await both(fx, cmd, { version: 'v', ...args });
    ok(r.ok === true && canon(data(r).refused) === canon([want]) && fx.writes.length === 0, `#5317 ${name}/${label}: refused, untouched, no version saved (${canon(r.error ?? data(r).refused)}; ${fx.writes.join(', ') || 'no writes'})`);
  }
};
const badArgs = async (name: string, cmd: string, cases: Array<[string, Record<string, unknown>]>) => {
  for (const [label, args] of cases) {
    const fx = fresh();
    const r = await run(fx, cmd, { version: 'v', ...args });
    ok(r.ok === false && r.error?.code === 'bad-args' && fx.writes.length === 0, `#5317 ${name}: ${label} is bad-args, and nothing is written (${canon(r.error)})`);
  }
};

section('rename-layers (#5317)');
{
  const fx = fresh();
  const { r } = await both(fx, 'rename-layers', { version: 'v', ids: ['I1', 'I2', 'I3'], rule: 'component-name' });
  ok(canon(data(r).renamed) === canon([{ id: 'I1', before: 'Frame 12', after: 'Button' }, { id: 'I2', before: 'pay cta', after: 'Icon/Cart' }]) && canon(data(r).already) === canon(['I3']) && fx.byId.get('I1').name === 'Button',
    `#5317 rename/component-name: a variant's instance takes its set's name, any other its component's, and one already so is left (${canon(data(r))})`);
  await refusals('rename', 'rename-layers', [
    ['page', { renames: [{ id: 'P1', name: 'Archive' }] }, { id: 'P1', reason: 'not-a-layer', detail: 'PAGE is not a layer; pages are never renamed' }],
    ['not-instance', { ids: ['R1'], rule: 'component-name' }, { id: 'R1', reason: 'not-instance', detail: 'a RECTANGLE layer has no component to take its name from' }],
    ['no-component', { ids: ['I4'], rule: 'component-name' }, { id: 'I4', reason: 'unreadable', detail: "the instance's component could not be read" }],
    ['not-found', { renames: [{ id: 'nope', name: 'x' }] }, { id: 'nope', reason: 'not-found' }],
  ]);
  await badArgs('rename/args', 'rename-layers', [
    ['no names and no rule', {}], ['an empty name', { renames: [{ id: 'R1', name: ' ' }] }], ['a layer listed twice', { renames: [{ id: 'R1', name: 'a' }, { id: 'R1', name: 'b' }] }],
    ['names and a rule together', { renames: [{ id: 'R1', name: 'a' }], ids: ['I1'], rule: 'component-name' }], ['another rule', { ids: ['I1'], rule: 'upper-case' }], ['ids with no rule', { ids: ['I1'] }],
    ['201 names', { renames: Array.from({ length: 201 }, (_, i) => ({ id: `x${i}`, name: 'a' })) }],
  ]);
  let t = 0;
  const args = { version: 'v', renames: ['R1', 'R2', 'T1'].map((id) => ({ id, name: `new ${id}` })) };
  const host = fresh();
  const p = await renameLayers(hostOf(host), args);
  const b = await renameLayers(hostOf(host), { ...args, budgetMs: 100, confirm: true, previewHash: p.previewHash }, { now: () => (t += 60) });
  ok(b.partial === true && canon(b.notRun) === canon(['T1']) && b.renamed.length === 2, `#5317 rename/budget: past its budget the run stops between layers and lists the rest (${canon(b)})`);
}

section('set-layout (#5317)');
{
  const inside = "spacing and sizing go on the layout around an instance, never on it or inside it";
  await refusals('layout', 'set-layout', [
    ['instance', { edits: [{ id: 'I1', itemSpacing: 'space/16' }] }, { id: 'I1', reason: 'in-instance', detail: inside }],
    ['instance-inside', { edits: [{ id: 'I1-f', padding: { top: 'space/16' } }] }, { id: 'I1-f', reason: 'in-instance', detail: inside }],
    ['instance-sizing', { edits: [{ id: 'I1', sizing: { h: 'FILL' } }] }, { id: 'I1', reason: 'in-instance', detail: inside }],
    ['unknown-variable', { edits: [{ id: 'A1', itemSpacing: 'space/99' }] }, { id: 'A1', reason: 'bad-value', prop: 'itemSpacing', detail: 'no number variable in this file is named space/99' }],
    ['two-variables', { edits: [{ id: 'A1', itemSpacing: 'gap' }] }, { id: 'A1', reason: 'bad-value', prop: 'itemSpacing', detail: '2 number variables in this file are named gap' }],
    ['no-auto-layout', { edits: [{ id: 'N1', padding: { top: 'space/16' } }] }, { id: 'N1', reason: 'bad-value', prop: 'paddingTop', detail: 'the layer has no auto layout' }],
    ['grid-gap', { edits: [{ id: 'A3', itemSpacing: 'space/16' }] }, { id: 'A3', reason: 'bad-value', prop: 'itemSpacing', detail: 'the layer has no horizontal or vertical auto layout' }],
    ['fill', { edits: [{ id: 'N2', sizing: { h: 'FILL' } }] }, { id: 'N2', reason: 'bad-value', prop: 'layoutSizingHorizontal', detail: 'FILL needs a parent with auto layout' }],
    ['hug', { edits: [{ id: 'N1', sizing: { v: 'HUG' } }] }, { id: 'N1', reason: 'bad-value', prop: 'layoutSizingVertical', detail: 'HUG needs a layer with auto layout, or a text layer' }],
    ['fixed', { edits: [{ id: 'N1', sizing: { v: 'FIXED' } }] }, { id: 'N1', reason: 'bad-value', prop: 'layoutSizingVertical', detail: 'FIXED needs a layer with auto layout or in one, or a text layer' }],
    ['all-or-nothing', { edits: [{ id: 'A1', itemSpacing: 'space/16', padding: { left: 'space/99' } }] }, { id: 'A1', reason: 'bad-value', prop: 'paddingLeft', detail: 'no number variable in this file is named space/99' }],
  ]);
  await badArgs('layout/raw', 'set-layout', [['a raw gap', { edits: [{ id: 'A1', itemSpacing: 16 }] }], ['a raw padding', { edits: [{ id: 'A1', padding: { top: 'space/16', left: 24 } }] }]]);
  await badArgs('layout/args', 'set-layout', [
    ['an edit with nothing to set', { edits: [{ id: 'A1' }] }], ['an unknown field', { edits: [{ id: 'A1', cornerRadius: 'radius/8' }] }], ['an unknown side', { edits: [{ id: 'A1', padding: { all: 'space/16' } }] }],
    ['an unknown sizing', { edits: [{ id: 'A1', sizing: { h: 'AUTO' } }] }], ['a layer listed twice', { edits: [{ id: 'A1', itemSpacing: 'space/16' }, { id: 'A1', itemSpacing: 'space/24' }] }],
  ]);
  // The host refuses a sizing the checks passed: what landed before it is listed, what follows is not tried.
  const fx = fresh();
  const { r } = await both(fx, 'set-layout', { version: 'v', edits: [{ id: 'H1', itemSpacing: 'space/16', sizing: { h: 'HUG', v: 'HUG' } }, { id: 'A2', itemSpacing: 'space/16' }] });
  ok(canon(data(r).changed) === canon([{ id: 'H1', prop: 'layoutSizingHorizontal', before: 'FIXED', after: 'HUG' }, { id: 'A2', prop: 'itemSpacing', before: 10, after: 'space/16' }])
    && canon(data(r).refused) === canon([{ id: 'H1', reason: 'bad-value', prop: 'layoutSizingVertical', detail: 'the host refused the edit: in set_layoutSizingVertical: refused by the host' }]),
    `#5317 layout/host-refused: a field the host refuses stops its own layer, what landed is listed, and the next layer runs (${canon(data(r))})`);
}

section('annotate (#5317)');
{
  const fx = fresh();
  const { r } = await both(fx, 'annotate', { version: 'v', add: [{ id: 'R1', label: 'New' }], update: [{ id: 'R1', index: 1, label: 'Better' }] });
  // By hand: the first keeps its rich text and category (its plain copy may not be written beside it), the second its
  // category and pin under the new text, the third its pin.
  ok(r.ok === true && canon(fx.byId.get('R1').annotations) === canon([
    { labelMarkdown: '**Keep** me', categoryId: 'cat:1' }, { properties: [{ type: 'width' }], categoryId: 'cat:2', label: 'Better' }, { properties: [{ type: 'fills' }] }, { label: 'New' },
  ]) && canon(fx.byId.get('R2').annotations) === canon(NOTES()),
    `#5317 annotate/only-listed: annotations not named keep their text, category and pins, here and on every other layer (${canon(fx.byId.get('R1').annotations)} ${canon(data(r).refused)})`);
  const rm = fresh();
  await both(rm, 'annotate', { version: 'v', remove: [{ id: 'R1', index: 0 }, { id: 'R1', index: 2 }], update: [{ id: 'R1', index: 1, label: 'Only' }] });
  ok(canon(rm.byId.get('R1').annotations) === canon([{ properties: [{ type: 'width' }], categoryId: 'cat:2', label: 'Only' }]), `#5317 annotate/index: each index is the place before the run, whatever is removed (${canon(rm.byId.get('R1').annotations)})`);
  await refusals('annotate', 'annotate', [
    ['no-such-index', { add: [{ id: 'R1', label: 'x' }], remove: [{ id: 'R1', index: 3 }] }, { id: 'R1', reason: 'bad-value', prop: 'annotations', detail: 'there is no annotation 3; the layer has 3' }],
    ['no-annotations', { add: [{ id: 'G1', label: 'x' }] }, { id: 'G1', reason: 'bad-value', prop: 'annotations', detail: 'a GROUP layer takes no annotations' }],
  ]);
  await badArgs('annotate/args', 'annotate', [
    ['no list', {}], ['an empty label', { add: [{ id: 'R1', label: '' }] }], ['a negative index', { remove: [{ id: 'R1', index: -1 }] }],
    ['one annotation updated and removed', { update: [{ id: 'R1', index: 0, label: 'x' }], remove: [{ id: 'R1', index: 0 }] }], ['a category', { add: [{ id: 'R1', label: 'x', categoryId: 'cat:1' }] }],
  ]);
  const d = await annotate(hostOf(fresh()), { version: 'v', update: [{ id: 'R1', index: 1, label: 'Old note' }] });
  ok(canon(d.already) === canon(['R1']) && d.planned.length === 0, `#5317 annotate/already: an update to the text it has is no write (${canon(d)})`);
}

section('set-text (#5317)');
{
  const fx = fresh();
  await both(fx, 'set-text', { version: 'v', edits: [{ id: 'T1', characters: 'Pay now' }] });
  const n = fx.byId.get('T1');
  ok(n.characters === 'Pay now' && n.textStyleId === 'S:body' && canon(n.fills) === canon([{ type: 'SOLID' }]) && canon(n.fontName) === canon(INTER), `#5317 text/style-kept: only the characters change (${canon([n.characters, n.textStyleId, n.fills])})`);
  const mixed = 'the layer mixes text styles, and new text would take only the first';
  await refusals('text', 'set-text', [
    ['instance', { edits: [{ id: 'I1-t', characters: 'x' }] }, { id: 'I1-t', reason: 'in-instance', detail: "text inside an instance is set with set-properties, on the instance's text property" }],
    ['not-text', { edits: [{ id: 'A1', characters: 'x' }] }, { id: 'A1', reason: 'not-text', detail: 'the layer is FRAME, not TEXT' }],
    ['mixed', { edits: [{ id: 'TM', characters: 'x' }] }, { id: 'TM', reason: 'mixed', detail: mixed }],
    ['mixed-runs', { edits: [{ id: 'TR', characters: 'x' }] }, { id: 'TR', reason: 'mixed', detail: mixed }],
    ['bound', { edits: [{ id: 'TB', characters: 'x' }] }, { id: 'TB', reason: 'bad-value', prop: 'characters', detail: "the layer's text is bound to a variable" }],
    ['font', { edits: [{ id: 'TF', characters: 'x' }] }, { id: 'TF', reason: 'font-unavailable', detail: 'Gone Bold could not be loaded: The font "Gone Bold" could not be loaded' }],
  ]);
  await badArgs('text/args', 'set-text', [['no edits', { edits: [] }], ['a number for text', { edits: [{ id: 'T1', characters: 5 }] }], ['a layer listed twice', { edits: [{ id: 'T1', characters: 'a' }, { id: 'T1', characters: 'b' }] }]]);
  const hang = Object.assign(fresh(), { loadFontAsync: () => new Promise<void>(() => undefined) });
  const h = await setText(hostOf(hang), { version: 'v', edits: [{ id: 'T1', characters: 'a' }] }, { fontTimeoutMs: 20 });
  ok(canon(h.refused) === canon([{ id: 'T1', reason: 'font-unavailable', detail: 'Inter Regular could not be loaded: no answer after 20 ms' }]), `#5317 text/font-timeout: a font that never loads refuses its own layer (${canon(h.refused)})`);
}

section('during — a confirm reads every layer again once its version is saved (#5835 review)');
/** Preview, then confirm while `meanwhile` happens during the version save, as a designer's edit would. */
const during = async (fx: NodeShim, cmd: string, args: Record<string, unknown>, meanwhile: () => void) => {
  const p = data(await run(fx, cmd, args));
  const save = fx.saveVersionHistoryAsync.bind(fx);
  fx.saveVersionHistoryAsync = async (title: string, description?: string) => { const v = await save(title, description); meanwhile(); return v; };
  fx.writes.length = 0;
  const r = await run(fx, cmd, { ...args, confirm: true, previewHash: p.previewHash });
  return { r, d: data(r) };
};
const CHANGED = (id: string) => ({ id, reason: 'changed', detail: 'the layer changed during the run' });
{
  const three: Array<[string, Record<string, unknown>, [string, string, string]]> = [
    ['rename-layers', { renames: ['R1', 'R2', 'T1'].map((id) => ({ id, name: `new ${id}` })) }, ['R1', 'R2', 'T1']],
    ['set-layout', { edits: ['A1', 'A2', 'F1'].map((id) => ({ id, itemSpacing: 'space/16' })) }, ['A1', 'A2', 'F1']],
    ['annotate', { add: ['R1', 'R2', 'T1'].map((id) => ({ id, label: 'New' })) }, ['R1', 'R2', 'T1']],
    ['set-text', { edits: ['T1', 'T2', 'T3'].map((id) => ({ id, characters: 'New' })) }, ['T1', 'T2', 'T3']],
  ];
  for (const [cmd, args, [a, b, c]] of three) {
    const fx = fresh();
    // The spec is the fixture's own object, so the flag is taken off again below.
    const spec = fx.byId.get(b).__spec as NodeSpec;
    const { r, d } = await during(fx, cmd, { version: 'v', ...args }, () => { spec.unreadable = true; });
    delete spec.unreadable;
    const changed = [...new Set((d.changed as Array<{ id: string }> | undefined ?? []).map((x) => x.id))];
    ok(r.ok === true && canon(changed) === canon([a, c]) && canon(d.refused) === canon([{ id: b, reason: 'unreadable', detail: `node ${b} could not be read` }]) && d.version === 'v',
      `#5317 during/deleted (${cmd}): a layer gone during the save is refused alone, and the others are written, listed and the version named (${canon(r.error ?? d)})`);
  }

  const tx = fresh();
  const t = await during(tx, 'set-text', { version: 'v', edits: [{ id: 'T1', characters: 'Agent' }, { id: 'T2', characters: 'Agent' }] }, () => { tx.byId.get('T1').characters = 'Designer'; });
  ok(tx.byId.get('T1').characters === 'Designer' && tx.byId.get('T2').characters === 'Agent' && canon(t.d.refused) === canon([CHANGED('T1')]),
    `#5317 during/text: text edited during the save is kept (${canon([tx.byId.get('T1').characters, t.d.refused])})`);

  const an = fresh();
  const n = await during(an, 'annotate', { version: 'v', add: [{ id: 'R1', label: 'Agent' }] }, () => { an.byId.get('R1').annotations = [{ label: 'Designer' }]; });
  ok(canon(an.byId.get('R1').annotations) === canon([{ label: 'Designer' }]) && canon(n.d.refused) === canon([CHANGED('R1')]),
    `#5317 during/annotation: a note added during the save is kept (${canon([an.byId.get('R1').annotations, n.d.refused])})`);

  const lk = fresh();
  const l = await during(lk, 'rename-layers', { version: 'v', renames: [{ id: 'R1', name: 'New' }] }, () => { lk.byId.get('R1').locked = true; });
  ok(lk.byId.get('R1').name === 'Rectangle 4' && canon(l.d.refused) === canon([{ id: 'R1', reason: 'protected', rule: 'locked', at: 'R1' }]),
    `#5317 during/lock: a layer locked during the save is refused as protected (${canon(l.d.refused)})`);

  // Part of the text restyled, the characters as they were: new characters would flatten it.
  const rs = fresh();
  const s = await during(rs, 'set-text', { version: 'v', edits: [{ id: 'T1', characters: 'Agent' }] }, () => { rs.byId.get('T1').getStyledTextSegments = () => [{ characters: 'old ' }, { characters: 'T1' }]; });
  ok(rs.byId.get('T1').characters === 'old T1' && canon(s.d.refused) === canon([CHANGED('T1')]), `#5317 during/restyle: a restyle of part of the text during the save is kept (${canon(s.d.refused)})`);

  const ly = fresh();
  const g2 = await during(ly, 'set-layout', { version: 'v', edits: [{ id: 'A2', itemSpacing: 'space/16' }] }, () => { ly.byId.get('A2').itemSpacing = 40; });
  ok(ly.byId.get('A2').itemSpacing === 40 && canon(g2.d.refused) === canon([CHANGED('A2')]), `#5317 during/layout: spacing edited during the save is kept (${canon(g2.d.refused)})`);

  const nm = fresh();
  const m = await during(nm, 'rename-layers', { version: 'v', renames: [{ id: 'R1', name: 'Agent' }] }, () => { nm.byId.get('R1').name = 'Designer'; });
  ok(nm.byId.get('R1').name === 'Designer' && canon(m.d.refused) === canon([CHANGED('R1')]), `#5317 during/name: a layer renamed during the save keeps that name (${canon(m.d.refused)})`);

  // In Figma one write can move another listed layer's sizing. Modeled: A1's sizing reads from F1's gap.
  const ow = fresh();
  Object.defineProperty(ow.byId.get('A1'), 'layoutSizingHorizontal', { get: () => (ow.byId.get('F1').boundVariables ? 'FILL' : 'FIXED') });
  const o = data((await both(ow, 'set-layout', { version: 'v', edits: [{ id: 'F1', itemSpacing: 'space/16' }, { id: 'A1', itemSpacing: 'space/16' }] })).r);
  ok(o.refused.length === 0 && o.changed.length === 2, `#5317 during/own-write: what the run's own write moves is not someone else's edit (${canon(o)})`);

  // Two notes with pins and no text: their labels read the same, so only the whole list tells them apart.
  const ro = fresh();
  ro.byId.get('R1').annotations = [{ properties: [{ type: 'width' }] }, { properties: [{ type: 'fills' }] }];
  const args = { version: 'v', remove: [{ id: 'R1', index: 0 }] };
  const p = data(await run(ro, 'annotate', args));
  ro.byId.get('R1').annotations = [{ properties: [{ type: 'fills' }] }, { properties: [{ type: 'width' }] }];
  const moved = await run(ro, 'annotate', { ...args, confirm: true, previewHash: p.previewHash });
  ok(moved.error?.code === 'bad-args' && ro.byId.get('R1').annotations.length === 2, `#5317 annotate/reordered: notes swapped since the preview are refused, so the wrong one is not removed (${canon(moved.error ?? data(moved))})`);
}
{
  // The fields a run can differ in, read from Figma's typings. The three left out: the run's own text and range.
  // `fontWeight` and `fontStyle` follow `fontName`.
  const dts = readFileSync(createRequire(import.meta.url).resolve('@figma/plugin-typings/plugin-api.d.ts'), 'utf8');
  const block = /\ninterface StyledTextSegment \{\n([\s\S]*?)\n\}\n/.exec(dts)?.[1] ?? '';
  const fields = [...block.matchAll(/^ {2}(?:readonly )?(\w+)\??:/gm)].map((m) => m[1]).filter((f) => !['characters', 'start', 'end', 'fontWeight', 'fontStyle'].includes(f));
  const fx = fresh();
  let asked: string[] = [];
  fx.byId.get('T1').getStyledTextSegments = (f: string[]) => { asked = f; return [{}]; };
  await run(fx, 'set-text', { version: 'v', edits: [{ id: 'T1', characters: 'x' }] });
  const unasked = fields.filter((f) => !asked.includes(f));
  ok(fields.length > 20 && unasked.length === 0, `#5317 text/run-fields: set-text asks about every field a run can differ in (${fields.length} in the typings; not asked: ${unasked.join(', ') || 'none'})`);
}
{
  await refusals('layout', 'set-layout', [['absolute', { edits: [{ id: 'AB', sizing: { h: 'FILL' } }] }, { id: 'AB', reason: 'bad-value', prop: 'layoutSizingHorizontal', detail: "FILL needs a layer the parent's auto layout places, not an absolute one" }]]);

  const fx = fresh();
  const r = data((await both(fx, 'set-text', { version: 'v', edits: [{ id: 'TA', characters: 'Pay now' }] })).r);
  ok(canon(r.changed) === canon([{ id: 'TA', prop: 'characters', before: 'old TA', after: 'Pay now' }, { id: 'TA', prop: 'name', before: 'TA', after: 'Pay now' }]),
    `#5317 text/auto-rename: a layer named after its text lists its new name (${canon(r.changed)})`);

  const asked: string[] = [];
  const hang = Object.assign(fresh(), { loadFontAsync: (f: { family: string }) => { asked.push(f.family); return new Promise<void>(() => undefined); } });
  for (const [id, family] of [['T1', 'A'], ['T2', 'B'], ['T3', 'C']]) hang.byId.get(id).fontName = { family, style: 'Regular' };
  const going = setText(hostOf(hang), { version: 'v', edits: ['T1', 'T2', 'T3'].map((id) => ({ id, characters: 'x' })) }, { fontTimeoutMs: 200 });
  await new Promise((done) => setTimeout(done, 50));
  const early = [...asked];
  await going;
  ok(canon(early) === canon(['A', 'B', 'C']), `#5317 text/fonts-together: every face is asked for before the first times out (${canon(early)})`);
}

section('layer-edits — the row a confirmed run shows (#5317)');
{
  const v = layerEditsVerdict({ version: 'v', refused: [], notRun: [], changed: [{ id: 'R1', prop: 'annotation', before: null, after: 'New' }, { id: 'R1', prop: 'annotation', before: 'Old', after: null }, { id: 'A1', prop: 'itemSpacing', before: 10, after: 'space/16' }] });
  ok(canon(v.lines) === canon(['R1 · annotation: None → New', 'R1 · annotation: Old → None', 'A1 · itemSpacing: 10 → space/16']), `#5317 layer-edits/words: an added or removed annotation reads None on its missing side (${canon(v.lines)})`);
}

if (failed) { console.error(`\n${failed} of ${executed} agent layer-write checks failed`); process.exit(1); }
console.log(`\nagent layer writes: all checks pass — ${executed} assertions executed`);
