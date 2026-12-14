/**
 * THE AGENT LINK'S WRITE GUARD AND `set-properties` (#5316, #3147 Phase 2b; the proposal's §4, Q3147.11 A, Q3147.12 A).
 *
 *   npx tsx apps/plugin/test-agent-writes.ts
 *
 * Every command runs through the real dispatcher (`createDispatcher`, the one both transports hand an envelope to) over
 * a `NodeShim` file (`file-shim.ts`), whose write log records every assignment, every call outside its read list and
 * every named version saved, in the order they happen. The arms:
 *
 *   guard/final      a layer on a page whose name contains FINAL is refused (rule final) and the log has no write to it.
 *   guard/locked     a locked layer, and a layer inside a locked frame, are refused (rule locked), untouched.
 *   guard/original   an `Original · …` copy, and a layer inside one, are refused (rule original), untouched.
 *   guard/protect    `protect` adds an id and a name pattern, each covering what is inside it, a page's included; it
 *                    has no way to remove a default (an extra key is
 *                    bad-args, and a FINAL layer stays refused when `protect` is sent).
 *   guard/version    no `version` → bad-args and the shim saw no write and no save; with one, the log's first line is the
 *                    named version, before the first write; a run whose every edit is refused saves none; a host that
 *                    refuses the save leaves the file unwritten.
 *   guard/no-spec-override   no paint, padding, radius or size field is written on an instance or inside one, read from
 *                    the write log against a list typed here.
 *   guard/siblings   a sibling instance's component properties are byte-identical after the command, and nothing calls
 *                    `resetOverrides` or removes anything.
 *   guard/only-listed  every logged write names a listed id, and each call carries only the properties the edit named.
 *   guard/breach     the guard itself refuses a spec field on an instance and on a layer inside one, a spec field
 *                    reached by a method (a bound variable on padding, a fill style), any other write on an instance
 *                    (deny by default), a removal, and a layer it did not clear.
 *   setprops/…       the result's `changed` and `refused`, one arm per refusal reason, by hand.
 *
 * INDEPENDENCE (docs/34). Every expected value is a literal typed here from the fixture below, or read from the shim's
 * own log; none is computed by `agent-write-guard.ts` or `agent-writes.ts`. The spec-field list the log is checked
 * against is typed here, not imported from the guard's `SPEC_FIELDS`, so a field dropped from the guard still fails.
 *
 * Mutations that fail here by name (each tried on this branch, see the PR):
 *   · the FINAL page check dropped from `protectedBy` → `guard/final`;
 *   · the locked check dropped → `guard/locked`; the `Original · ` check dropped → `guard/original`;
 *   · `protect` replacing the defaults when sent → `guard/protect`;
 *   · the version save dropped from `write`, or moved after the host call → `guard/version`; `version` made optional in
 *     `parseCommand` → `guard/version`;
 *   · `set-properties` resizing the instance back to its old size after the swap → `guard/no-spec-override`;
 *   · `set-properties` calling `resetOverrides` first, or setting the sibling's properties too → `guard/siblings`;
 *   · (#5328 review) `inInstance` looking at the layer only → `guard/breach: fills on a layer inside an instance`;
 *     `protect.names` matched on the target only → `guard/protect (inside a name)`; the walk stopping at the page
 *     before `protect` → `guard/protect (page id)` and `(page name)`; the spec rule keyed on the op name only →
 *     `guard/breach: a bound variable on padding` and `a fill style`.
 */
import { ENGINE_VERSION } from '@prism3/engine';
import { AGENT_PROTOCOL_VERSION, parseCommand } from './src/agent-protocol';
import type { AgentResult } from './src/agent-protocol';
import { createDispatcher } from './src/agent-dispatch';
import { openWriteGuard } from './src/agent-write-guard';
import { setProperties, layerEditsVerdict } from './src/agent-writes';
import { envelope } from './agent-snippets';
import { NodeShim } from './file-shim';
import type { NodeSpec } from './file-shim';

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
g.PRISM3_BUILD = '2026-12-13T00:00:00Z tree-test0000';

/** Key-order-free JSON. */
const canon = (x: unknown): string => JSON.stringify(x, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v)
  ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]])) : v));

/* ── the fixture ─────────────────────────────────────────────────────────────────────────────────────────────── */

const buttonProps = () => ({
  Size: { type: 'VARIANT', value: 'md' },
  'Label#1:0': { type: 'TEXT', value: 'Pay' },
  'Show icon#2:0': { type: 'BOOLEAN', value: true },
  'Icon#3:0': { type: 'INSTANCE_SWAP', value: 'CI1' },
});
const button = (id: string, name = 'Button', extra: Partial<NodeSpec> = {}): NodeSpec => ({
  id, type: 'INSTANCE', name, width: 120, height: 40, main: 'C2', componentProperties: buttonProps(),
  fills: [{ type: 'SOLID', visible: true }], paddingLeft: 16, cornerRadius: 8,
  children: [{ id: `${id}-icon`, type: 'INSTANCE', name: 'Icon', width: 16, height: 16, main: 'CI1', componentProperties: { Tone: { type: 'VARIANT', value: 'ink' } } }],
  ...extra,
});

const PAGES: NodeSpec[] = [
  { id: 'P1', type: 'PAGE', name: 'Screens', children: [
    { id: 'F1', type: 'FRAME', name: 'Checkout', width: 375, height: 812, children: [
      button('B1'), button('B2'), button('B3', 'Promo button'), button('B4'),
      // #5328 review: a layer that is not an instance, inside one (the spec rule's "or inside one" half).
      button('B5', 'Button', { children: [{ id: 'B5-label', type: 'TEXT', name: 'Label', width: 80, height: 20, characters: 'Pay' }] }),
      { id: 'T1', type: 'TEXT', name: 'Title', width: 200, height: 32, characters: 'Checkout' },
    ] },
    { id: 'L1', type: 'FRAME', name: 'Note', width: 200, height: 80, locked: true, children: [button('LB')] },
    button('LK', 'Button', { locked: true }),
    { id: 'O1', type: 'FRAME', name: 'Original · Checkout', width: 375, height: 812, children: [button('OB')] },
    button('O2', 'Original · Pay button'),
  ] },
  { id: 'P2', type: 'PAGE', name: 'Checkout FINAL', children: [button('FB')] },
  { id: 'P3', type: 'PAGE', name: 'Components', children: [
    { id: 'S1', type: 'COMPONENT_SET', name: 'Button', key: 'k-set-button',
      componentPropertyDefinitions: { Size: { type: 'VARIANT', variantOptions: ['sm', 'md', 'lg'] } },
      children: [
        { id: 'C1', type: 'COMPONENT', name: 'Size=sm', key: 'k-btn-sm' },
        { id: 'C2', type: 'COMPONENT', name: 'Size=md', key: 'k-btn-md' },
        { id: 'C3', type: 'COMPONENT', name: 'Size=lg', key: 'k-btn-lg' },
      ] },
    { id: 'CI1', type: 'COMPONENT', name: 'Icon/Cart', key: 'k-icon-cart' },
  ] },
];
const LIBRARY = {
  'k-icon-star': { id: 'LIB1', type: 'COMPONENT', name: 'Icon/Star', key: 'k-icon-star' } as NodeSpec,
  'k-hang': 'hang' as const,
  'k-gone': 'refuse' as const,
  'k-frame': { id: 'LIBF', type: 'FRAME', name: 'Not a component', key: 'k-frame' } as NodeSpec,
};
const fresh = (opts: { refuseVersion?: boolean } = {}) => new NodeShim(PAGES, { library: LIBRARY, ...opts });

/** The spec fields: paint, padding, radius and size. Typed here, not imported from the guard. */
const SPEC = ['fills', 'strokes', 'effects', 'fillStyleId', 'strokeStyleId', 'effectStyleId', 'opacity', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'horizontalPadding', 'verticalPadding', 'itemSpacing', 'counterAxisSpacing', 'cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius',
  'width', 'height', 'resize', 'resizeWithoutConstraints', 'rescale', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'layoutSizingHorizontal', 'layoutSizingVertical'];
/** Every instance in the fixture, and every layer inside one: by hand. */
const INSTANCE_OR_INSIDE = [...['B1', 'B2', 'B3', 'B4', 'LB', 'LK', 'OB', 'O2', 'FB'].flatMap((id) => [id, `${id}-icon`]), 'B5', 'B5-label'];

/** Run one command through the dispatcher over `fx`. */
const run = async (fx: NodeShim, cmd: string, args: unknown): Promise<AgentResult> => {
  const d = createDispatcher({
    // #5329: a node write reaches `layerEdits`, which in `main.ts` holds the file (`test-agent-link.ts` `layer-edits/*`).
    // Here it only runs the write and hands its result back, so these arms read the guard and the command alone.
    actions: { layerEdits: async (_cmd: string, go: () => Promise<Record<string, unknown>>, sink: { data(d: Record<string, unknown>): void }) => { sink.data(await go()); } } as unknown as Parameters<typeof createDispatcher>[0]['actions'],
    status: async () => ({}),
    census: async () => null,
    writeHost: () => hostOf(fx),
  });
  return d(envelope(cmd, args), 'mailbox');
};
const hostOf = (fx: NodeShim) => fx as unknown as Parameters<typeof setProperties>[0];
const data = (r: AgentResult) => (r.result?.data ?? {}) as { version: string | null; versionId: string | null; changed: unknown[]; refused: unknown[]; partial: boolean; notRun: string[] };
const writesTo = (fx: NodeShim, id: string) => fx.writes.filter((w) => w.endsWith(` ${id}`) || w.includes(` ${id}.`));
const propsOf = (fx: NodeShim, id: string) => JSON.stringify(fx.byId.get(id).componentProperties);

/* ── set-properties: what it changes, by hand ──────────────────────────────────────────────────────────────── */
section('set-properties — the listed properties, and nothing else, through the guard (#5316)');
{
  const fx = fresh();
  const r = await run(fx, 'set-properties', { version: 'Before rebind 4', edits: [{ id: 'B1', props: { Size: 'lg', Label: 'Pay now', 'Show icon#2:0': false } }] });
  ok(r.ok === true && !r.error && r.v === AGENT_PROTOCOL_VERSION && r.engineVersion === ENGINE_VERSION && r.result?.verdict === null,
    `#5316 setprops/envelope: answered ok, with no verdict (its value is its data) (${JSON.stringify(r.error ?? r.result?.verdict ?? null)})`);
  ok(canon(data(r)) === canon({
    version: 'Before rebind 4', versionId: 'version:1',
    changed: [
      { id: 'B1', prop: 'Size', before: 'md', after: 'lg' },
      { id: 'B1', prop: 'Label#1:0', before: 'Pay', after: 'Pay now' },
      { id: 'B1', prop: 'Show icon#2:0', before: true, after: false },
    ],
    refused: [], partial: false, notRun: [],
  }), `#5316 setprops/changed: each property before and after, a name before # resolved to its key (${canon(data(r))})`);
  ok(canon(fx.writes) === canon(['version Before rebind 4', 'call B1.setProperties'])
    && canon(fx.calls) === canon([{ id: 'B1', method: 'setProperties', args: [{ Size: 'lg', 'Label#1:0': 'Pay now', 'Show icon#2:0': false }] }]),
    `#5316 setprops/one-call: one named version, then one setProperties call with exactly the edit's properties (${canon(fx.writes)} ${canon(fx.calls)})`);
  ok(fx.versions[0]?.description === `Engine ${ENGINE_VERSION}. Agent link: set-properties, 1 layer listed.`,
    `#5316 setprops/version-text: the version's description names the command and how many layers it lists (${JSON.stringify(fx.versions[0])})`);

  // An instance swap by key: the component is imported and its id is the property's value.
  const sw = fresh();
  const rs = await run(sw, 'set-properties', { version: 'v', edits: [{ id: 'B1', props: { Icon: { key: 'k-icon-star' } } }] });
  ok(canon(data(rs).changed) === canon([{ id: 'B1', prop: 'Icon#3:0', before: 'CI1', after: 'LIB1' }]) && canon(sw.calls[0]?.args) === canon([{ 'Icon#3:0': 'LIB1' }]),
    `#5316 setprops/swap-key: an instance swap by key imports the component and sets its id (${canon(data(rs))})`);
}

/* ── refusal reasons ─────────────────────────────────────────────────────────────────────────────────────── */
section('setprops/refused — one arm per reason, each edit all or nothing (#5316)');
{
  const cases: Array<[string, unknown, unknown]> = [
    ['not-found', { id: 'nope', props: { Size: 'lg' } }, { id: 'nope', reason: 'not-found' }],
    ['not-instance', { id: 'T1', props: { Size: 'lg' } }, { id: 'T1', reason: 'not-instance', detail: 'a TEXT layer has no component properties' }],
    ['unknown-property', { id: 'B1', props: { Size: 'lg', Tint: 'red' } }, { id: 'B1', reason: 'unknown-property', prop: 'Tint', detail: 'the instance has Size, Label#1:0, Show icon#2:0, Icon#3:0' }],
    ['bad-value/option', { id: 'B1', props: { Size: 'xl' } }, { id: 'B1', reason: 'bad-value', prop: 'Size', detail: 'not an option; the options are sm, md, lg' }],
    ['bad-value/type', { id: 'B1', props: { 'Show icon': 'yes' } }, { id: 'B1', reason: 'bad-value', prop: 'Show icon#2:0', detail: 'a boolean property takes true or false' }],
    ['bad-value/import', { id: 'B1', props: { Icon: { key: 'k-gone' } } }, { id: 'B1', reason: 'bad-value', prop: 'Icon#3:0', detail: 'the component with key k-gone could not be imported: in importComponentByKeyAsync: Could not find a published component with key "k-gone"' }],
    ['bad-value/not-component', { id: 'B1', props: { Icon: { key: 'k-frame' } } }, { id: 'B1', reason: 'bad-value', prop: 'Icon#3:0', detail: 'key k-frame is not a component' }],
  ];
  for (const [label, edit, want] of cases) {
    const fx = fresh();
    const r = await run(fx, 'set-properties', { version: 'v', edits: [edit] });
    ok(r.ok === true && canon(data(r).refused) === canon([want]) && data(r).changed.length === 0 && fx.writes.length === 0,
      `#5316 setprops/${label}: refused as written, and nothing written, not even a version (${canon(data(r).refused)}; ${fx.writes.join(', ') || 'no writes'})`);
  }
  // A stalled import refuses its own edit after the timeout; the next edit still runs. (Called directly: the dispatcher's
  // route takes the real 20 s timeout.)
  const fx = fresh();
  const direct = await setProperties(hostOf(fx), { version: 'v', edits: [{ id: 'B1', props: { Icon: { key: 'k-hang' } } }, { id: 'B2', props: { Size: 'sm' } }] }, { importTimeoutMs: 30 });
  const r = { result: { data: direct } } as unknown as AgentResult;
  ok(canon(data(r).refused) === canon([{ id: 'B1', reason: 'bad-value', prop: 'Icon#3:0', detail: 'the component with key k-hang could not be imported: no answer after 30 ms' }])
    && canon(data(r).changed) === canon([{ id: 'B2', prop: 'Size', before: 'md', after: 'sm' }]),
    `#5316 setprops/import-timeout: a stalled import refuses its own edit and the next edit still runs (${canon(data(r))})`);
}

/* ── the guard's defaults ────────────────────────────────────────────────────────────────────────────────── */
section('guard — FINAL pages, locked layers and originals are refused by default, and protect only adds (#5316, Q3147.11 A)');
{
  const one = async (label: string, id: string, want: unknown, extra: Record<string, unknown> = {}) => {
    const fx = fresh();
    const before = propsOf(fx, id);
    const r = await run(fx, 'set-properties', { version: 'v', edits: [{ id, props: { Size: 'lg' } }], ...extra });
    ok(r.ok === true && canon(data(r).refused) === canon([want]) && writesTo(fx, id).length === 0 && fx.writes.length === 0 && propsOf(fx, id) === before,
      `${label}: ${id} refused as ${canon(want)}, untouched, nothing written (${canon(data(r).refused)}; ${fx.writes.join(', ') || 'no writes'})`);
  };
  await one('#5316 guard/final', 'FB', { id: 'FB', reason: 'protected', rule: 'final', at: 'P2' });
  await one('#5316 guard/final (protect sent)', 'FB', { id: 'FB', reason: 'protected', rule: 'final', at: 'P2' }, { protect: { ids: ['B4'] } });
  await one('#5316 guard/locked', 'LK', { id: 'LK', reason: 'protected', rule: 'locked', at: 'LK' });
  await one('#5316 guard/locked (inside)', 'LB', { id: 'LB', reason: 'protected', rule: 'locked', at: 'L1' });
  await one('#5316 guard/original', 'O2', { id: 'O2', reason: 'protected', rule: 'original', at: 'O2' });
  await one('#5316 guard/original (inside)', 'OB', { id: 'OB', reason: 'protected', rule: 'original', at: 'O1' });
  await one('#5316 guard/protect (id)', 'B4', { id: 'B4', reason: 'protected', rule: 'protect', at: 'B4' }, { protect: { ids: ['B4'] } });
  await one('#5316 guard/protect (inside an id)', 'B4', { id: 'B4', reason: 'protected', rule: 'protect', at: 'F1' }, { protect: { ids: ['F1'] } });
  await one('#5316 guard/protect (name)', 'B3', { id: 'B3', reason: 'protected', rule: 'protect', at: 'B3' }, { protect: { names: ['^Promo '] } });
  await one('#5316 guard/protect (inside a name)', 'B4', { id: 'B4', reason: 'protected', rule: 'protect', at: 'F1' }, { protect: { names: ['^Checkout$'] } });
  await one('#5316 guard/protect (page id)', 'B1', { id: 'B1', reason: 'protected', rule: 'protect', at: 'P1' }, { protect: { ids: ['P1'] } });
  await one('#5316 guard/protect (page name)', 'B1', { id: 'B1', reason: 'protected', rule: 'protect', at: 'P1' }, { protect: { names: ['^Screens$'] } });
  // protect has no way to remove a default: any other key is refused before anything runs.
  for (const [label, protect] of [['a defaults key', { defaults: false }], ['an allow list', { ids: ['B1'], allow: ['FB'] }], ['a bad pattern', { names: ['('] }]] as const) {
    const fx = fresh();
    const r = await run(fx, 'set-properties', { version: 'v', edits: [{ id: 'FB', props: { Size: 'lg' } }], protect });
    ok(r.ok === false && r.error?.code === 'bad-args' && fx.writes.length === 0,
      `#5316 guard/protect (adds only): ${label} is bad-args and nothing is written (${JSON.stringify(r.error)})`);
  }
  // In one run: the protected edits are refused and the free one is written, after the version.
  const fx = fresh();
  const r = await run(fx, 'set-properties', { version: 'Mixed', edits: ['FB', 'LK', 'OB', 'B1'].map((id) => ({ id, props: { Size: 'lg' } })) });
  ok(canon(data(r).refused.map((x) => (x as { id: string }).id)) === canon(['FB', 'LK', 'OB']) && canon(fx.writes) === canon(['version Mixed', 'call B1.setProperties']),
    `#5316 guard/mixed: the three protected layers are refused, the free one is written after the version (${canon(fx.writes)})`);
}

/* ── a version first ────────────────────────────────────────────────────────────────────────────────────── */
section('guard/version — a named version is required and saved before the first write (#5316, Q3147.12 A)');
{
  for (const [label, version] of [['missing', undefined], ['empty', ''], ['blank', '   '], ['not a string', 3]] as const) {
    const fx = fresh();
    const r = await run(fx, 'set-properties', { ...(version === undefined ? {} : { version }), edits: [{ id: 'B1', props: { Size: 'lg' } }] });
    ok(r.ok === false && r.error?.code === 'bad-args' && fx.writes.length === 0 && fx.versions.length === 0 && propsOf(fx, 'B1') === JSON.stringify(buttonProps()),
      `#5316 guard/version (${label}): bad-args, and the shim saw no write and no save (${JSON.stringify(r.error)}; ${fx.writes.join(', ') || 'no writes'})`);
  }
  const fx = fresh();
  await run(fx, 'set-properties', { version: 'Before swap', edits: [{ id: 'B1', props: { Size: 'sm' } }, { id: 'B2', props: { Size: 'lg' } }] });
  const firstWrite = fx.writes.findIndex((w) => !w.startsWith('version '));
  ok(fx.writes[0] === 'version Before swap' && firstWrite === 1 && fx.versions.length === 1,
    `#5316 guard/version (order): the log's first line is the named version, before the first write, and it is saved once (${canon(fx.writes)})`);
  const none = fresh();
  await run(none, 'set-properties', { version: 'Nothing to do', edits: [{ id: 'FB', props: { Size: 'lg' } }] });
  ok(none.writes.length === 0 && none.versions.length === 0, `#5316 guard/version (no write, no version): a run whose every edit is refused saves no version (${canon(none.writes)})`);
  const refusing = fresh({ refuseVersion: true });
  const rr = await run(refusing, 'set-properties', { version: 'v', edits: [{ id: 'B1', props: { Size: 'lg' } }] });
  ok(rr.ok === false && rr.error?.code === 'handler-threw' && /named version could not be saved/.test(rr.error?.message ?? '') && refusing.writes.length === 0 && propsOf(refusing, 'B1') === JSON.stringify(buttonProps()),
    `#5316 guard/version (refused): a host that refuses the save leaves the file unwritten (${JSON.stringify(rr.error)}; ${refusing.writes.join(', ') || 'no writes'})`);
}

/* ── no spec override, siblings untouched, only what is listed ────────────────────────────────────────────── */
section('guard — no spec override on an instance, siblings byte-identical, only the listed ids and fields (#5316)');
{
  const fx = fresh();
  const siblings = ['B2', 'B3', 'B4', 'B1-icon', 'B2-icon'];
  const before = Object.fromEntries(siblings.map((id) => [id, propsOf(fx, id)]));
  const r = await run(fx, 'set-properties', { version: 'v', edits: [
    { id: 'B1', props: { Size: 'lg', Icon: { key: 'k-icon-star' }, Label: 'Go' } },
    { id: 'B4-icon', props: { Tone: 'ink' } },
  ] });
  ok(r.ok === true && data(r).changed.length === 4, `#5316 guard premise: the run wrote (${canon(data(r).changed)})`);
  const spec = fx.writes.filter((w) => {
    const m = /^(?:set|define|delete|call) ([^.]+)\.(.+)$/.exec(w);
    return !!m && INSTANCE_OR_INSIDE.includes(m[1]) && SPEC.includes(m[2]);
  });
  ok(spec.length === 0, `#5316 guard/no-spec-override: no paint, padding, radius or size field written on an instance or inside one (${spec.join(', ') || 'none'})`);
  const moved = siblings.filter((id) => propsOf(fx, id) !== before[id]);
  ok(moved.length === 0 && !fx.writes.some((w) => /\.(resetOverrides|remove|detachInstance)$/.test(w)),
    `#5316 guard/siblings: every sibling's component properties are byte-identical after, and nothing resets, removes or detaches (${moved.join(', ') || 'none moved'}; ${fx.writes.join(', ')})`);
  const listed = new Set(['B1', 'B4-icon']);
  const stray = fx.writes.filter((w) => !w.startsWith('version ') && !listed.has(/^\w+ ([^.]+)\./.exec(w)?.[1] ?? ''));
  ok(stray.length === 0 && canon(fx.calls.map((c) => ({ id: c.id, keys: Object.keys((c.args[0] ?? {}) as object).sort() })))
    === canon([{ id: 'B1', keys: ['Icon#3:0', 'Label#1:0', 'Size'] }, { id: 'B4-icon', keys: ['Tone'] }]),
    `#5316 guard/only-listed: each write names a listed id, and each call carries only the properties its edit named (${stray.join(', ') || 'none stray'})`);
}

/* ── the guard on its own: a breach is refused by name ──────────────────────────────────────────────────── */
section('guard/breach — the guard refuses what no command may write (#5316)');
{
  const fx = fresh();
  const guard = openWriteGuard(hostOf(fx), { cmd: 'test', version: 'v', ids: ['B1', 'F1', 'T1', 'B5-label'] });
  const b1 = await guard.target('B1');
  const t1 = await guard.target('T1');
  const label = await guard.target('B5-label');
  const throws = async (f: () => Promise<unknown>): Promise<string> => { try { await f(); return ''; } catch (e) { return (e as Error).constructor.name; } };
  const asked: Array<[string, Promise<string>]> = b1.ok && t1.ok && label.ok ? [
    ['fills on an instance', throws(() => guard.write(b1.target, { set: 'fills', value: [] }))],
    ['fills on a layer inside an instance', throws(() => guard.write(label.target, { set: 'fills', value: [] }))],
    ['a bound variable on padding', throws(() => guard.write(b1.target, { call: 'setBoundVariable', args: ['paddingLeft', { id: 'VariableID:1:1' }] }))],
    ['a fill style', throws(() => guard.write(b1.target, { call: 'setFillStyleIdAsync', args: ['S:1'] }))],
    ['a write not on the instance allowlist', throws(() => guard.write(b1.target, { set: 'name', value: 'Renamed' }))],
    ['resize on an instance', throws(() => guard.write(b1.target, { call: 'resize', args: [10, 10] }))],
    ['remove', throws(() => guard.write(t1.target, { call: 'remove', args: [] }))],
    ['resetOverrides', throws(() => guard.write(b1.target, { call: 'resetOverrides', args: [] }))],
    ['a layer it did not clear', throws(() => guard.write({ id: 'B1', layer: fx.byId.get('B1') }, { call: 'setProperties', args: [{}] }))],
    ['an unlisted id', throws(() => guard.target('B2'))],
  ] : [];
  for (const [label, p] of asked) ok(await p === 'GuardBreach', `#5316 guard/breach: ${label} is a GuardBreach`);
  ok(asked.length === 10 && fx.writes.length === 0, `#5316 guard/breach: none of them wrote anything, not even a version (${fx.writes.join(', ') || 'no writes'})`);
}

/* ── budget ─────────────────────────────────────────────────────────────────────────────────────────────── */
section('setprops/budget — a run past its budget stops between edits and lists the rest (#5316)');
{
  const fx = fresh();
  let t = 0;
  const r = await setProperties(hostOf(fx), { version: 'v', budgetMs: 100, edits: [{ id: 'B1', props: { Size: 'sm' } }, { id: 'B2', props: { Size: 'sm' } }, { id: 'B4', props: { Size: 'sm' } }] }, { now: () => (t += 60) });
  ok(r.partial === true && canon(r.notRun) === canon(['B4']) && canon(r.changed.map((c) => c.id)) === canon(['B1', 'B2']),
    `#5316 setprops/budget: past 100 ms the run stops before the next edit, partial, with the rest listed (${canon(r)})`);
  const bad = parseCommand(envelope('set-properties', { version: 'v', budgetMs: 5, edits: [{ id: 'B1', props: { Size: 'sm' } }] }));
  ok(!bad.ok && bad.error.code === 'bad-args', `#5316 setprops/budget-range: a budget under 100 ms is bad-args (${JSON.stringify(!bad.ok && bad.error)})`);
}

/* ── args ───────────────────────────────────────────────────────────────────────────────────────────────── */
section('setprops/args — malformed edits are bad-args, never run (#5316)');
{
  for (const [label, args] of [
    ['no edits', { version: 'v', edits: [] }],
    ['an id twice', { version: 'v', edits: [{ id: 'B1', props: { Size: 'sm' } }, { id: 'B1', props: { Label: 'x' } }] }],
    ['an empty props', { version: 'v', edits: [{ id: 'B1', props: {} }] }],
    ['a number value', { version: 'v', edits: [{ id: 'B1', props: { Size: 3 } }] }],
    ['an extra key on an edit', { version: 'v', edits: [{ id: 'B1', props: { Size: 'sm' }, fills: [] }] }],
  ] as const) {
    const fx = fresh();
    const r = await run(fx, 'set-properties', args);
    ok(r.ok === false && r.error?.code === 'bad-args' && fx.writes.length === 0, `#5316 setprops/args: ${label} is bad-args and nothing is written (${JSON.stringify(r.error)})`);
  }
}

section('layer-edits/count — a layer listed in two edits counts once in the row\'s headline (review N1)');
{
  // Typed here: one layer, one edit landed and one refused; one layer not run twice; two distinct layers stay two.
  const refused = (id: string) => ({ id, reason: 'protected' as const, rule: 'locked' as const });
  const base = { version: null, changed: [], refused: [], notRun: [] };
  const a = layerEditsVerdict({ ...base, changed: [{ id: 'A', prop: 'p', before: 1, after: 2 }], refused: [refused('A')] } as never);
  ok(a.headline === 'Changed 1 of 1 layer — the rest are listed' && a.ok === false, `layer-edits/count: a layer changed and refused counts once (${a.headline})`);
  const b = layerEditsVerdict({ ...base, refused: [refused('B'), refused('B')], notRun: ['B'] } as never);
  ok(b.headline === 'Changed 0 of 1 layer — the rest are listed', `layer-edits/count: a layer refused twice and not run counts once (${b.headline})`);
  const c = layerEditsVerdict({ ...base, changed: [{ id: 'A', prop: 'p', before: 1, after: 2 }], refused: [refused('B')] } as never);
  ok(c.headline === 'Changed 1 of 2 layers — the rest are listed', `layer-edits/count: two distinct layers stay two (${c.headline})`);
}

if (failed) { console.error(`\n${failed} of ${executed} agent-write checks failed`); process.exit(1); }
console.log(`\nagent writes: all checks pass — ${executed} assertions executed`);
