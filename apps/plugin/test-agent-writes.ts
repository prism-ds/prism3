/**
 * THE AGENT LINK'S WRITE GUARD, `set-properties`, `swap-instances` AND `restyle-text` (#5316, #3147 Phase 2b; the proposal's §4, Q3147.11 A, Q3147.12 A).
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
 *   swap/…           (#5316 part 2) `swap-instances`: `swap/swapped` each component and size before and after;
 *                    `swap/no-insert` exactly one swapComponent per listed instance in the write log, and no append,
 *                    insert, create, clone, detach, reset or removal anywhere; `swap/import-timeout` a stalled import is
 *                    reported for its own swap and the rest go ahead; `swap/version`, `swap/no-spec-override`, one arm
 *                    per refusal reason and per protected kind, and bad args.
 *   restyle/…        (#5316 part 2) `restyle-text`: a style attached only when family, style and size all match
 *                    (`restyle/weight`, `/family`, `/size`, `/counterpart-weight` each leave a near match and list it),
 *                    mixed, ambiguous, already styled, not text, font unavailable, characters and fills kept, the
 *                    protected kinds, the version first (`restyle/only-style`) and bad args.
 *   guard/instance-calls  (#5316 part 2) the instance allowlist is exactly the three calls the commands need, typed here.
 *   guard/instance-calls-per-cmd  (#5316 review) each command may make only its own call: another's is a breach.
 *   restyle/mixed-spacing  (#5316 review) a spacing mixed across ranges is reported as null and reads "Couldn't read".
 *
 *   guard/save-once  (#5332) writes that overlap save one version; a refused save stops them all.
 *   guard/import-after-version  (#5333) the version comes before every import by key, read off the shim's `events`.
 *   restyle/library…  (#5366) `styleKeys`: library text styles imported by key, after the version, each key reported.
 *
 *   unread/…, during/…  (#5920) a layer that can't be read, before its write or after, or that is locked or edited while
 *                    the run waits: refused alone (or listed as changed), with every other layer written and listed.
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
 *   · (#5316 part 2) `swap-instances` creating an instance and inserting it instead of swapping → `swap/no-insert`;
 *     `restyle-text` comparing without the font style, the family or the size → `restyle/weight`, `/family`, `/size`;
 *     either calling its write on the node before the guard's → `swap/version`, `restyle/only-style`; a call added to
 *     `INSTANCE_CALLS` → `guard/instance-calls`. (#5316 review) Only the layer's face loaded, not the style's →
 *     `restyle/weight-spelling`; the mixed spacing passed through as the host's symbol → `restyle/mixed-spacing`; the
 *     guard checking the union instead of the command's own calls → `guard/instance-calls-per-cmd`. Skipping the Layer edits hold fails `test-agent-link.ts`'s
 *     `layer-edits/joins (<cmd>)`; dropping one from the studio's `AGENT_OP` fails `test-host-session.ts`'s
 *     `layer-edits/run (<cmd>)`.
 *   · (#5332) `saveOnce` testing `saved` instead of keeping its promise → `guard/save-once`; (#5333) an import called on the
 *     host, not through `importing` → `guard/import-after-version`; the imports run inside the property loop →
 *     `setprops/import-last`; (#5366) the imported styles left out of the pool → `restyle/library`.
 *   · (#5920) a layer's reads left outside the `try` → `unread/later`; a read back after the write not caught →
 *     `unread/after`; `changedSince` not asked before the write → `during/…`.
 */
import { ENGINE_VERSION } from '@prism3/engine';
import { AGENT_PROTOCOL_VERSION, parseCommand } from './src/agent-protocol';
import type { AgentResult } from './src/agent-protocol';
import { createDispatcher } from './src/agent-dispatch';
import { openWriteGuard, INSTANCE_CALLS, INSTANCE_CALLS_BY_CMD } from './src/agent-write-guard';
import { setProperties, swapInstances, restyleText, layerEditsVerdict } from './src/agent-writes';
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
    // #5333: an edit refused at its import had the version saved first, since the import may add to the file.
    const saved = label === 'bad-value/import' || label === 'bad-value/not-component' ? ['version v'] : [];
    ok(r.ok === true && canon(data(r).refused) === canon([want]) && data(r).changed.length === 0 && canon(fx.writes) === canon(saved),
      `#5316 setprops/${label}: refused as written, and no layer written${saved.length ? '' : ', not even a version saved'} (${canon(data(r).refused)}; ${fx.writes.join(', ') || 'no writes'})`);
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

/* ══ #5316 part 2: swap-instances and restyle-text ═════════════════════════════════════════════════════════════ */

// Their own fixture, typed here: two instances to swap, the components they swap to, text layers for each match case,
// an instance whose text layers have counterparts in its main component, and a layer of each protected kind.
const text = (id: string, family: string | null, style: string, size: number, extra: Partial<NodeSpec> = {}): NodeSpec => ({
  id, type: 'TEXT', name: id, width: 100, height: 20, characters: `chars of ${id}`, fills: [{ type: 'SOLID', color: { r: 0.1, g: 0.2, b: 0.3 } }],
  fontName: family === null ? 'MIXED' : { family, style }, fontSize: size, textStyleId: '', ...extra,
});
const inst = (id: string, main: string, extra: Partial<NodeSpec> = {}): NodeSpec => ({ id, type: 'INSTANCE', name: 'Button', width: 120, height: 40, main, fills: [], paddingLeft: 16, ...extra });
const PAGES2: NodeSpec[] = [
  { id: 'Q1', type: 'PAGE', name: 'Screens', children: [
    { id: 'G1', type: 'FRAME', name: 'Checkout', width: 375, height: 812, children: [
      inst('W1', 'K2'), inst('W2', 'K2'), inst('W3', 'K2'),
      inst('W4', 'K2', { children: [inst('W4-icon', 'KI1', { width: 16, height: 16 })] }),
      text('X1', 'Inter', 'Regular', 16, { lineHeight: { unit: 'AUTO' }, letterSpacing: { unit: 'PERCENT', value: 0 } }),
      text('X2', 'Inter', 'Medium', 16),
      text('X3', 'Roboto', 'Regular', 16),
      text('X4', 'Inter', 'Regular', 18),
      text('X5', null, 'Regular', 16),
      text('X6', 'Inter', 'Regular', 16, { textStyleId: 'S:body' }),
      text('X7', 'Inter', 'Regular', 12),
      // Owner decision on PR 5354 (2026-12-14): a weight spelled without the space and in another case still matches "Semi Bold".
      text('X8', 'Inter', 'semibold', 14),
      text('X9', 'Inter', 'Semi Bold Italic', 14),
      { id: 'ICARD', type: 'INSTANCE', name: 'Card', width: 300, height: 120, main: 'KC1', children: [
        text('IICARD;KC1-title', 'Inter', 'Bold', 24),
        text('IICARD;KC1-body', 'Inter', 'Medium', 16),
        text('IICARD;KC1-plain', 'Inter', 'Regular', 16),
      ] },
    ] },
    { id: 'LK2', type: 'FRAME', name: 'Note', locked: true, children: [inst('LW', 'K2'), text('LX', 'Inter', 'Regular', 16)] },
    { id: 'OG2', type: 'FRAME', name: 'Original · Checkout', children: [inst('OW', 'K2'), text('OX', 'Inter', 'Regular', 16)] },
  ] },
  { id: 'Q2', type: 'PAGE', name: 'Checkout FINAL', children: [inst('FW', 'K2'), text('FX', 'Inter', 'Regular', 16)] },
  { id: 'Q3', type: 'PAGE', name: 'Components', children: [
    { id: 'KS1', type: 'COMPONENT_SET', name: 'Button', children: [
      { id: 'K2', type: 'COMPONENT', name: 'Size=md', key: 'k-md', width: 120, height: 40 },
      { id: 'K3', type: 'COMPONENT', name: 'Size=lg', key: 'k-lg', width: 140, height: 48 },
    ] },
    { id: 'KI1', type: 'COMPONENT', name: 'Icon/Cart', key: 'k-cart', width: 16, height: 16 },
    { id: 'KC1', type: 'COMPONENT', name: 'Card', key: 'k-card', children: [
      text('KC1-title', 'Inter', 'Bold', 24, { textStyleId: 'S:title' }),
      text('KC1-body', 'Inter', 'Regular', 16, { textStyleId: 'S:body' }),
      text('KC1-plain', 'Inter', 'Regular', 16),
    ] },
  ] },
];
const LIBRARY2 = {
  'k-lib-pill': { id: 'LP', type: 'COMPONENT', name: 'Pill', key: 'k-lib-pill', width: 80, height: 28 } as NodeSpec,
  'k-lib-star': { id: 'LS', type: 'COMPONENT', name: 'Icon/Star', key: 'k-lib-star', width: 20, height: 20 } as NodeSpec,
  'k-hang': 'hang' as const,
  'k-gone': 'refuse' as const,
};
const TEXT_STYLES = [
  { id: 'S:body', name: 'Body/md', fontName: { family: 'Inter', style: 'Regular' }, fontSize: 16, lineHeight: { unit: 'PIXELS', value: 24 }, letterSpacing: { unit: 'PERCENT', value: 0 } },
  { id: 'S:label', name: 'Label', fontName: { family: 'Inter', style: 'Semi Bold' }, fontSize: 14 },
  { id: 'S:title', name: 'Title', fontName: { family: 'Inter', style: 'Bold' }, fontSize: 24 },
  { id: 'S:cap', name: 'Caption', fontName: { family: 'Inter', style: 'Regular' }, fontSize: 12 },
  { id: 'S:cap-old', name: 'Caption (old)', fontName: { family: 'Inter', style: 'Regular' }, fontSize: 12 },
];
const fresh2 = (opts: { refuseVersion?: boolean; fonts?: string[] } = {}) => new NodeShim(PAGES2, { library: LIBRARY2, textStyles: TEXT_STYLES, ...opts });
/** Every instance in this fixture, and every layer inside one: by hand. */
const INSIDE2 = ['W1', 'W2', 'W3', 'W4', 'W4-icon', 'ICARD', 'IICARD;KC1-title', 'IICARD;KC1-body', 'IICARD;KC1-plain', 'LW', 'OW', 'FW'];
const specWrites = (fx: NodeShim, inside: string[]) => fx.writes.filter((w) => {
  const m = /^(?:set|define|delete|call) (.+)\.([^.]+)$/.exec(w);
  return !!m && inside.includes(m[1]) && SPEC.includes(m[2]);
});
/** Calls that make, insert, append, clone, detach, reset or remove a layer: none is ever a swap. */
const INSERTS = /\.(appendChild|insertChild|createInstance|clone|detachInstance|resetOverrides|remove)$/;
type SwapData = { version: string | null; versionId: string | null; swapped: unknown[]; changed: unknown[]; refused: unknown[]; partial: boolean; notRun: string[]; serverReadBack: string };
type RestyleData = { version: string | null; versionId: string | null; restyled: number; changed: unknown[]; unmatched: unknown[]; already: string[]; refused: unknown[]; partial: boolean; notRun: string[] };
const sd = (r: AgentResult) => (r.result?.data ?? {}) as SwapData;
const rd = (r: AgentResult) => (r.result?.data ?? {}) as RestyleData;
const styleOf = (fx: NodeShim, id: string) => fx.byId.get(id).textStyleId as string;

/* ── swap-instances ─────────────────────────────────────────────────────────────────────────────────────── */
section('swap-instances — swapComponent on the instance already there, never an insert (#5316 part 2)');
{
  const fx = fresh2();
  const parentBefore = fx.byId.get('G1').children.map((c: { id: string }) => c.id).join(',');
  const r = await run(fx, 'swap-instances', { version: 'Before swaps', swaps: [
    { id: 'W1', to: { localId: 'K3' } },
    { id: 'W2', to: { key: 'k-lib-pill' } },
    { id: 'W4-icon', to: { key: 'k-lib-star' } },
  ] });
  ok(r.ok === true && !r.error && r.result?.verdict === null, `#5316 swap/envelope: answered ok, with no verdict (${JSON.stringify(r.error ?? r.result?.verdict ?? null)})`);
  ok(canon(sd(r)) === canon({
    version: 'Before swaps', versionId: 'version:1',
    swapped: [
      { id: 'W1', from: { id: 'K2', key: 'k-md', name: 'Size=md' }, to: { id: 'K3', key: 'k-lg', name: 'Size=lg' }, sizeBefore: { width: 120, height: 40 }, sizeAfter: { width: 140, height: 48 } },
      { id: 'W2', from: { id: 'K2', key: 'k-md', name: 'Size=md' }, to: { id: 'LP', key: 'k-lib-pill', name: 'Pill' }, sizeBefore: { width: 120, height: 40 }, sizeAfter: { width: 80, height: 28 } },
      { id: 'W4-icon', from: { id: 'KI1', key: 'k-cart', name: 'Icon/Cart' }, to: { id: 'LS', key: 'k-lib-star', name: 'Icon/Star' }, sizeBefore: { width: 16, height: 16 }, sizeAfter: { width: 20, height: 20 } },
    ],
    changed: [
      { id: 'W1', prop: 'component', before: 'Size=md', after: 'Size=lg' },
      { id: 'W2', prop: 'component', before: 'Size=md', after: 'Pill' },
      { id: 'W4-icon', prop: 'component', before: 'Icon/Cart', after: 'Icon/Star' },
    ],
    refused: [], partial: false, notRun: [], serverReadBack: 'required',
  }), `#5316 swap/swapped: each swap's component before and after, by local id and by key, a nested instance's too, and the sizes as read (${canon(sd(r))})`);
  const mains = await Promise.all(['W1', 'W2', 'W4-icon'].map(async (id) => (await fx.byId.get(id).getMainComponentAsync())?.id));
  // swap/no-insert: the write log has exactly one swapComponent per listed instance and nothing that makes or moves a layer.
  ok(canon(fx.writes) === canon(['version Before swaps', 'call W1.swapComponent', 'call W2.swapComponent', 'call W4-icon.swapComponent'])
    && canon(fx.calls) === canon([{ id: 'W1', method: 'swapComponent', args: [{ node: 'K3' }] }, { id: 'W2', method: 'swapComponent', args: [{ node: 'LP' }] }, { id: 'W4-icon', method: 'swapComponent', args: [{ node: 'LS' }] }])
    && !fx.writes.some((w) => INSERTS.test(w))
    && fx.byId.get('G1').children.map((c: { id: string }) => c.id).join(',') === parentBefore && fx.byId.get('W4').children.map((c: { id: string }) => c.id).join(',') === 'W4-icon'
    && canon(mains) === canon(['K3', 'LP', 'LS']),
    `#5316 swap/no-insert: one swapComponent on each listed instance, no append, insert, create, clone, detach, reset or removal, every layer where it was (${canon(fx.writes)})`);
  ok(specWrites(fx, INSIDE2).length === 0, `#5316 swap/no-spec-override: no paint, padding, radius or size field written on an instance or inside one (${specWrites(fx, INSIDE2).join(', ') || 'none'})`);
  ok(fx.writes[0] === 'version Before swaps' && fx.versions.length === 1 && fx.versions[0].description === `Engine ${ENGINE_VERSION}. Agent link: swap-instances, 3 layers listed.`,
    `#5316 swap/version: the named version is the log's first line, before the first swap, saved once (${canon(fx.writes)} ${JSON.stringify(fx.versions)})`);
}
section('swap/refused — one arm per reason, each swap all or nothing (#5316 part 2)');
{
  const cases: Array<[string, unknown, unknown]> = [
    ['not-found', { id: 'nope', to: { localId: 'K3' } }, { id: 'nope', reason: 'not-found' }],
    ['not-instance', { id: 'X1', to: { localId: 'K3' } }, { id: 'X1', reason: 'not-instance', detail: 'a TEXT layer is not an instance, so it has no component to swap' }],
    ['bad-value/local-not-component', { id: 'W1', to: { localId: 'X1' } }, { id: 'W1', reason: 'bad-value', detail: 'layer X1 is not a component in this file' }],
    ['bad-value/local-missing', { id: 'W1', to: { localId: '0:404' } }, { id: 'W1', reason: 'bad-value', detail: 'layer 0:404 is not a component in this file' }],
    ['bad-value/set', { id: 'W1', to: { localId: 'KS1' } }, { id: 'W1', reason: 'bad-value', detail: 'layer KS1 is not a component in this file' }],
    ['bad-value/import', { id: 'W1', to: { key: 'k-gone' } }, { id: 'W1', reason: 'bad-value', detail: 'the component with key k-gone could not be imported: in importComponentByKeyAsync: Could not find a published component with key "k-gone"' }],
    ['protected/final', { id: 'FW', to: { localId: 'K3' } }, { id: 'FW', reason: 'protected', rule: 'final', at: 'Q2' }],
    ['protected/locked', { id: 'LW', to: { localId: 'K3' } }, { id: 'LW', reason: 'protected', rule: 'locked', at: 'LK2' }],
    ['protected/original', { id: 'OW', to: { localId: 'K3' } }, { id: 'OW', reason: 'protected', rule: 'original', at: 'OG2' }],
  ];
  for (const [label, swap, want] of cases) {
    const fx = fresh2();
    const id = (swap as { id: string }).id;
    const main = fx.byId.get(id) ? (await fx.byId.get(id).getMainComponentAsync?.())?.id : null;
    const r = await run(fx, 'swap-instances', { version: 'v', swaps: [swap] });
    const after = fx.byId.get(id) ? (await fx.byId.get(id).getMainComponentAsync?.())?.id : null;
    const saved = label === 'bad-value/import' ? ['version v'] : [];   // #5333, as above
    ok(r.ok === true && canon(sd(r).refused) === canon([want]) && sd(r).swapped.length === 0 && canon(fx.writes) === canon(saved) && main === after,
      `#5316 swap/${label}: refused as written, untouched, no layer written${saved.length ? '' : ', not even a version saved'} (${canon(sd(r).refused)}; ${fx.writes.join(', ') || 'no writes'})`);
  }
  await (async () => {
    const fx = fresh2();
    const r = await run(fx, 'swap-instances', { version: 'v', swaps: [{ id: 'W1', to: { localId: 'K3' } }], protect: { names: ['^Checkout$'] } });
    ok(canon(sd(r).refused) === canon([{ id: 'W1', reason: 'protected', rule: 'protect', at: 'G1' }]) && fx.writes.length === 0,
      `#5316 swap/protect: a protect name pattern covers what is inside it (${canon(sd(r).refused)})`);
  })();
  // swap/import-timeout: a stalled import refuses its own swap after the timeout, and the next swap still runs. (Called
  // directly: the dispatcher's route takes the real 20 s timeout.)
  const fx = fresh2();
  const direct = await swapInstances(hostOf(fx), { version: 'v', swaps: [{ id: 'W1', to: { key: 'k-hang' } }, { id: 'W2', to: { localId: 'K3' } }] }, { importTimeoutMs: 30 });
  ok(canon(direct.refused) === canon([{ id: 'W1', reason: 'bad-value', detail: 'the component with key k-hang could not be imported: no answer after 30 ms' }])
    && canon(direct.changed) === canon([{ id: 'W2', prop: 'component', before: 'Size=md', after: 'Size=lg' }])
    && canon(fx.writes) === canon(['version v', 'call W2.swapComponent']),
    `#5316 swap/import-timeout: a stalled import is reported for its own swap, and the rest go ahead (${canon(direct)})`);
  let t = 0;
  const b = await swapInstances(hostOf(fresh2()), { version: 'v', budgetMs: 100, swaps: ['W1', 'W2', 'W3'].map((id) => ({ id, to: { localId: 'K3' } })) }, { now: () => (t += 60) });
  ok(b.partial === true && canon(b.notRun) === canon(['W3']) && b.swapped.length === 2, `#5316 swap/budget: past its budget the run stops between swaps, the rest listed (${canon(b.notRun)})`);
}
section('swap/args — malformed swaps are bad-args, never run (#5316 part 2)');
{
  for (const [label, args] of [
    ['no version', { swaps: [{ id: 'W1', to: { localId: 'K3' } }] }],
    ['no swaps', { version: 'v', swaps: [] }],
    ['both key and localId', { version: 'v', swaps: [{ id: 'W1', to: { key: 'k-lg', localId: 'K3' } }] }],
    ['an insert asked for', { version: 'v', swaps: [{ id: 'W1', to: { localId: 'K3' }, insertInto: 'G1' }] }],
    ['an id twice', { version: 'v', swaps: [{ id: 'W1', to: { localId: 'K3' } }, { id: 'W1', to: { key: 'k-lg' } }] }],
    ['an unknown arg', { version: 'v', swaps: [{ id: 'W1', to: { localId: 'K3' } }], resetOverrides: true }],
  ] as const) {
    const fx = fresh2();
    const r = await run(fx, 'swap-instances', args);
    ok(r.ok === false && r.error?.code === 'bad-args' && fx.writes.length === 0 && fx.versions.length === 0, `#5316 swap/args: ${label} is bad-args and nothing is written (${JSON.stringify(r.error)})`);
  }
}

/* ── one version, before any import (#5332, #5333) ───────────────────────────────────────────────────────── */
section('guard/save-once and guard/import-after-version — one named version, before every write and import (#5332, #5333)');
{
  const fx = fresh();
  const g = openWriteGuard(hostOf(fx), { cmd: 'set-properties', version: 'Overlap', ids: ['B1', 'B2', 'B3'] });
  const ts = await Promise.all(['B1', 'B2', 'B3'].map((id) => g.target(id)));
  await Promise.all(ts.map((t) => (t.ok ? g.write(t.target, { call: 'setProperties', args: [{ Size: 'lg' }] }) : Promise.reject(new Error('not cleared')))));
  ok(canon(fx.versions.map((v) => v.title)) === canon(['Overlap']) && fx.writes[0] === 'version Overlap' && fx.writes.length === 4,
    `#5332 guard/save-once: three writes that overlap save one version, before all of them (${canon(fx.writes)})`);
  const no = fresh({ refuseVersion: true });
  const h = openWriteGuard(hostOf(no), { cmd: 'set-properties', version: 'v', ids: ['B1', 'B2'] });
  const us = await Promise.all(['B1', 'B2'].map((id) => h.target(id)));
  const ends = await Promise.allSettled(us.map((t) => (t.ok ? h.write(t.target, { call: 'setProperties', args: [{ Size: 'lg' }] }) : Promise.resolve())));
  ok(ends.every((e) => e.status === 'rejected') && no.writes.length === 0, `#5332 guard/save-once (refused): a save the host refuses stops every overlapping write (${ends.map((e) => e.status).join(', ')}; ${no.writes.join(', ') || 'no writes'})`);

  const a = fresh();
  await run(a, 'set-properties', { version: 'Before import', edits: [{ id: 'B1', props: { Icon: { key: 'k-icon-star' }, Size: 'lg' } }] });
  ok(canon(a.events) === canon(['version Before import', 'import k-icon-star']) && propsOf(a, 'B1').includes('"value":"LIB1"'),
    `#5333 guard/import-after-version (set-properties): the version is saved before the import by key (${canon(a.events)})`);
  const b = fresh2();
  await run(b, 'swap-instances', { version: 'Before import', swaps: [{ id: 'W2', to: { key: 'k-lib-pill' } }] });
  ok(canon(b.events) === canon(['version Before import', 'import k-lib-pill']), `#5333 guard/import-after-version (swap-instances): the version is saved before the import by key (${canon(b.events)})`);
  const c = fresh();
  const cr = await run(c, 'set-properties', { version: 'v', edits: [{ id: 'B1', props: { Icon: { key: 'k-icon-star' }, Size: 'xl' } }] });
  ok(data(cr).refused.length === 1 && c.events.length === 0, `#5333 setprops/import-last: an edit refused for another property imports nothing and saves no version (${canon(data(cr).refused)}; ${canon(c.events)})`);
  const d = fresh({ refuseVersion: true });
  const dr = await run(d, 'set-properties', { version: 'v', edits: [{ id: 'B1', props: { Icon: { key: 'k-icon-star' } } }] });
  ok(dr.ok === false && /named version could not be saved/.test(dr.error?.message ?? '') && d.events.length === 0, `#5333 guard/import-after-version (refused): a host that refuses the save imports nothing (${JSON.stringify(dr.error)}; ${canon(d.events)})`);
}

/* ── restyle-text ───────────────────────────────────────────────────────────────────────────────────────── */
section('restyle-text — a style attached only when family, style and size all match (#5316 part 2)');
{
  const fx = fresh2();
  const keep = ['X1', 'X2', 'X3', 'X4'].map((id) => [fx.byId.get(id).characters, JSON.stringify(fx.byId.get(id).fills)]);
  const r = await run(fx, 'restyle-text', { version: 'Before restyle', mode: 'match-style', ids: ['X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'W1'] });
  ok(r.ok === true && !r.error && r.result?.verdict === null, `#5316 restyle/envelope: answered ok, with no verdict (${JSON.stringify(r.error ?? r.result?.verdict ?? null)})`);
  const d = rd(r);
  ok(canon(d.changed.filter((c) => (c as { prop: string }).prop === 'textStyle')) === canon([{ id: 'X1', prop: 'textStyle', before: null, after: 'Body/md' }]) && d.restyled === 1 && styleOf(fx, 'X1') === 'S:body',
    `#5316 restyle/match: the one layer whose family, style and size equal a local style's gets it (${canon(d.changed)})`);
  // Owner decision on PR 5354 (2026-12-14): line height and letter spacing are not matched on; what the style moved is listed. X1's line
  // height was Auto and Body/md's is 24 px; its letter spacing was already 0%, so it is not listed.
  ok(canon(d.changed) === canon([{ id: 'X1', prop: 'textStyle', before: null, after: 'Body/md' }, { id: 'X1', prop: 'lineHeight', before: { unit: 'AUTO' }, after: { unit: 'PIXELS', value: 24 } }]),
    `#5316 restyle/spacing: the line height the style changed is listed beside it, the letter spacing it kept is not (${canon(d.changed)})`);
  const um = (id: string) => (d.unmatched as Array<{ id: string }>).find((u) => u.id === id);
  ok(canon(um('X2')) === canon({ id: 'X2', reason: 'no-style', detail: 'no local text style is Inter Medium 16' }) && styleOf(fx, 'X2') === '',
    `#5316 restyle/weight: Inter Medium 16 is left as it is and listed, though Body/md is Inter Regular 16 (${canon(um('X2'))})`);
  ok(canon(um('X3')) === canon({ id: 'X3', reason: 'no-style', detail: 'no local text style is Roboto Regular 16' }) && styleOf(fx, 'X3') === '',
    `#5316 restyle/family: Roboto Regular 16 is left and listed (${canon(um('X3'))})`);
  ok(canon(um('X4')) === canon({ id: 'X4', reason: 'no-style', detail: 'no local text style is Inter Regular 18' }) && styleOf(fx, 'X4') === '',
    `#5316 restyle/size: Inter Regular 18 is left and listed (${canon(um('X4'))})`);
  ok(canon(um('X5')) === canon({ id: 'X5', reason: 'mixed', detail: 'the layer mixes fonts or sizes, so no one style matches it' }), `#5316 restyle/mixed: a layer of mixed fonts is left and listed (${canon(um('X5'))})`);
  ok(canon(um('X7')) === canon({ id: 'X7', reason: 'ambiguous', detail: '2 local text styles are Inter Regular 12: Caption, Caption (old)' }) && styleOf(fx, 'X7') === '',
    `#5316 restyle/ambiguous: two matching styles, neither is picked (${canon(um('X7'))})`);
  ok(canon(um('W1')) === canon({ id: 'W1', reason: 'not-text', detail: 'the layer is INSTANCE, not TEXT' }), `#5316 restyle/not-text: an instance is listed, not written (${canon(um('W1'))})`);
  ok(canon(d.already) === canon(['X6']) && d.unmatched.length === 6 && d.refused.length === 0, `#5316 restyle/already: a layer that has the style is not written again (${canon(d.already)})`);
  ok(canon(fx.writes) === canon(['version Before restyle', 'call X1.setTextStyleIdAsync']) && canon(fx.calls) === canon([{ id: 'X1', method: 'setTextStyleIdAsync', args: ['S:body'] }]),
    `#5316 restyle/only-style: one named version, then one setTextStyleIdAsync, on the matched layer only (${canon(fx.writes)})`);
  ok(canon(['X1', 'X2', 'X3', 'X4'].map((id) => [fx.byId.get(id).characters, JSON.stringify(fx.byId.get(id).fills)])) === canon(keep),
    '#5316 restyle/kept: characters and fills are as they were, the restyled layer\'s included');
  ok(fx.loaded.has('Inter|Regular') && fx.loaded.size === 1, `#5316 restyle/font: the matched layer's font is loaded before its style is attached (${[...fx.loaded].join(', ')})`);
}
section('restyle/weight-spelling — a font style name matches whatever its spaces and case (#5316, owner decision 2026-12-14)');
{
  const fx = fresh2();
  const r = await run(fx, 'restyle-text', { version: 'v', mode: 'match-style', ids: ['X8', 'X9'] });
  const d = rd(r);
  ok(canon(d.changed) === canon([{ id: 'X8', prop: 'textStyle', before: null, after: 'Label' }]) && styleOf(fx, 'X8') === 'S:label',
    `#5316 restyle/weight-spelling: "semibold" matches the style's "Semi Bold" (${canon(d.changed)})`);
  ok(canon(d.unmatched) === canon([{ id: 'X9', reason: 'no-style', detail: 'no local text style is Inter Semi Bold Italic 14' }]) && styleOf(fx, 'X9') === '',
    `#5316 restyle/weight-spelling: an italic is still not its roman, so "Semi Bold Italic" is left and listed (${canon(d.unmatched)})`);
}
section('restyle/counterpart — the style of the same layer in the main component, on the same match (#5316 part 2)');
{
  const fx = fresh2();
  const r = await run(fx, 'restyle-text', { version: 'v', mode: 'instance-counterpart', ids: ['IICARD;KC1-title', 'IICARD;KC1-body', 'IICARD;KC1-plain', 'X1'] });
  const d = rd(r);
  ok(canon(d.changed) === canon([{ id: 'IICARD;KC1-title', prop: 'textStyle', before: null, after: 'Title' }]) && styleOf(fx, 'IICARD;KC1-title') === 'S:title',
    `#5316 restyle/counterpart: a text layer inside an instance gets its main component's style when the fonts match (${canon(d.changed)})`);
  ok(canon(d.unmatched) === canon([
    { id: 'IICARD;KC1-body', reason: 'mismatch', detail: 'the main component\'s style Body/md differs: style "Medium" vs "Regular"' },
    { id: 'IICARD;KC1-plain', reason: 'no-style', detail: 'the main component\'s layer KC1-plain has no text style' },
    { id: 'X1', reason: 'no-counterpart', detail: 'the layer is not inside an instance' },
  ]) && styleOf(fx, 'IICARD;KC1-body') === '',
    `#5316 restyle/counterpart-weight: a weight that differs from the counterpart's style is left and listed (${canon(d.unmatched)})`);
  ok(canon(fx.writes) === canon(['version v', 'call IICARD;KC1-title.setTextStyleIdAsync']) && specWrites(fx, INSIDE2).length === 0,
    `#5316 restyle/no-spec-override: inside an instance, the one write is the style, never a spec field (${canon(fx.writes)})`);
}
section('restyle/guard — the same protected layers, version first, and a font that will not load (#5316 part 2)');
{
  for (const [id, want] of [['FX', { id: 'FX', reason: 'protected', rule: 'final', at: 'Q2' }], ['LX', { id: 'LX', reason: 'protected', rule: 'locked', at: 'LK2' }], ['OX', { id: 'OX', reason: 'protected', rule: 'original', at: 'OG2' }]] as const) {
    const fx = fresh2();
    const r = await run(fx, 'restyle-text', { version: 'v', mode: 'match-style', ids: [id] });
    ok(canon(rd(r).refused) === canon([want]) && fx.writes.length === 0 && styleOf(fx, id) === '', `#5316 restyle/${want.rule}: ${id} refused, untouched, no version (${canon(rd(r).refused)})`);
  }
  for (const [label, args] of [
    ['no version', { mode: 'match-style', ids: ['X1'] }],
    ['no mode', { version: 'v', ids: ['X1'] }],
    ['an unknown mode', { version: 'v', mode: 'nearest', ids: ['X1'] }],
    ['no ids', { version: 'v', mode: 'match-style', ids: [] }],
    ['an id twice', { version: 'v', mode: 'match-style', ids: ['X1', 'X1'] }],
    ['an unknown arg', { version: 'v', mode: 'match-style', ids: ['X1'], loose: true }],
  ] as const) {
    const fx = fresh2();
    const r = await run(fx, 'restyle-text', args);
    ok(r.ok === false && r.error?.code === 'bad-args' && fx.writes.length === 0 && fx.versions.length === 0, `#5316 restyle/args: ${label} is bad-args and nothing is written (${JSON.stringify(r.error)})`);
  }
  const refusing = fresh2({ refuseVersion: true });
  const rr = await run(refusing, 'restyle-text', { version: 'v', mode: 'match-style', ids: ['X1'] });
  ok(rr.ok === false && rr.error?.code === 'handler-threw' && refusing.writes.length === 0 && styleOf(refusing, 'X1') === '',
    `#5316 restyle/version (refused): a host that refuses the save leaves the layer unwritten (${JSON.stringify(rr.error)})`);
  const swapRefusing = fresh2({ refuseVersion: true });
  const sr = await run(swapRefusing, 'swap-instances', { version: 'v', swaps: [{ id: 'W1', to: { localId: 'K3' } }] });
  ok(sr.ok === false && sr.error?.code === 'handler-threw' && swapRefusing.writes.length === 0 && (await swapRefusing.byId.get('W1').getMainComponentAsync()).id === 'K2',
    `#5316 swap/version (refused): a host that refuses the save leaves the instance unswapped (${JSON.stringify(sr.error)})`);
  const noFont = fresh2({ fonts: [] });
  const nf = await run(noFont, 'restyle-text', { version: 'v', mode: 'match-style', ids: ['X1'] });
  ok(canon(rd(nf).unmatched) === canon([{ id: 'X1', reason: 'font-unavailable', detail: 'Inter Regular could not be loaded: The font "Inter Regular" could not be loaded' }]) && noFont.writes.length === 0,
    `#5316 restyle/font-unavailable: a font that will not load leaves the layer, and nothing is written (${canon(rd(nf).unmatched)})`);
}
section('restyle/library — library text styles by key, imported after the named version (#5366)');
{
  const LIB = {
    'k-medium': { id: 'S:lib-medium,1:1', name: 'Library/Body medium', fontName: { family: 'Inter', style: 'Medium' }, fontSize: 16 },
    'k-body': { id: 'S:lib-body,1:2', name: 'Library/Body', fontName: { family: 'Inter', style: 'Regular' }, fontSize: 16 },
    'k-paint': { id: 'S:lib-paint,1:3', name: 'Library/Ink', type: 'PAINT' },
    'k-hang': 'hang' as const, 'k-gone': 'refuse' as const,
  };
  const lib = () => new NodeShim(PAGES2, { library: LIBRARY2, textStyles: TEXT_STYLES, libraryStyles: LIB });
  const rows = (r: { styleKeys?: unknown }) => canon(r.styleKeys);
  const fx = lib();
  const r = await run(fx, 'restyle-text', { version: 'Before library', mode: 'match-style', ids: ['X2', 'X3', 'X8'], styleKeys: ['k-medium'] });
  const d = rd(r) as RestyleData & { styleKeys?: unknown };
  ok(styleOf(fx, 'X2') === 'S:lib-medium,1:1' && canon(d.changed) === canon([{ id: 'X2', prop: 'textStyle', before: null, after: 'Library/Body medium' }, { id: 'X8', prop: 'textStyle', before: null, after: 'Label' }]),
    `#5366 restyle/library: a layer only a library style matches takes it, and a local match still attaches (${canon(d.changed)})`);
  ok(canon(fx.events) === canon(['version Before library', 'import k-medium']), `#5366 restyle/library-version: the version is saved before the one import, which runs once for the run (${canon(fx.events)})`);
  ok(rows(d) === canon([{ key: 'k-medium', name: 'Library/Body medium' }]) && canon(d.unmatched) === canon([{ id: 'X3', reason: 'no-style', detail: 'no local or imported text style is Roboto Regular 16' }]),
    `#5366 restyle/library-rows: each key is reported, and a layer neither matches is listed (${rows(d)}; ${canon(d.unmatched)})`);
  const both = lib();
  const bd = rd(await run(both, 'restyle-text', { version: 'v', mode: 'match-style', ids: ['X1'], styleKeys: ['k-body'] }));
  ok(styleOf(both, 'X1') === '' && canon(bd.unmatched) === canon([{ id: 'X1', reason: 'ambiguous', detail: '2 local or imported text styles are Inter Regular 16: Body/md, Library/Body' }]),
    `#5366 restyle/library-ambiguous: a local and a library match are two, so the layer is left and both are named (${canon(bd.unmatched)})`);
  // Called directly for the short timeout: the dispatcher's route takes the real 20 s.
  const bad = lib();
  const x = await restyleText(hostOf(bad), { version: 'v', mode: 'match-style', ids: ['X2'], styleKeys: ['k-hang', 'k-gone', 'k-paint', 'k-medium'] }, { importTimeoutMs: 30 });
  ok(rows(x) === canon([
    { key: 'k-hang', name: null, detail: 'the text style with key k-hang could not be imported: no answer after 30 ms' },
    { key: 'k-gone', name: null, detail: 'the text style with key k-gone could not be imported: in importStyleByKeyAsync: Could not find a published style with key "k-gone"' },
    { key: 'k-paint', name: null, detail: 'key k-paint is not a text style' },
    { key: 'k-medium', name: 'Library/Body medium' },
  ]) && styleOf(bad, 'X2') === 'S:lib-medium,1:1', `#5366 restyle/library-timeout: a key that stalls, is missing or is no text style is reported for itself, and the rest are used (${rows(x)})`);
  const idle = lib();
  await run(idle, 'restyle-text', { version: 'v', mode: 'match-style', ids: ['W1', 'FX'], styleKeys: ['k-medium'] });
  ok(idle.events.length === 0, `#5366 restyle/library-lazy: a run with no text layer to match imports nothing and saves no version (${canon(idle.events)})`);
  for (const [label, args] of [
    ['with instance-counterpart', { version: 'v', mode: 'instance-counterpart', ids: ['X1'], styleKeys: ['k-body'] }],
    ['empty', { version: 'v', mode: 'match-style', ids: ['X1'], styleKeys: [] }],
    ['a key twice', { version: 'v', mode: 'match-style', ids: ['X1'], styleKeys: ['k-body', 'k-body'] }],
  ] as const) {
    const f = lib();
    const b = await run(f, 'restyle-text', args);
    ok(b.ok === false && b.error?.code === 'bad-args' && f.events.length === 0, `#5366 restyle/library-args: styleKeys ${label} is bad-args, and nothing is imported (${JSON.stringify(b.error)})`);
  }
}
section('guard/instance-calls — the calls a command may make on an instance or inside one, exactly (#5316 part 2)');
{
  // Typed here. Each command's one call: set-properties' setProperties, swap-instances' swapComponent, restyle-text's
  // setTextStyleIdAsync. Anything added to the guard's list beyond these fails this arm.
  const WANT = ['setProperties', 'setTextStyleIdAsync', 'swapComponent'];
  ok(canon([...INSTANCE_CALLS].sort()) === canon(WANT), `#5316 guard/instance-calls: the allowlist is exactly ${WANT.join(', ')} (${[...INSTANCE_CALLS].join(', ')})`);
  const fx = fresh2();
  const guard = openWriteGuard(hostOf(fx), { cmd: 'test', version: 'v', ids: ['W1', 'IICARD;KC1-title'] });
  const w = await guard.target('W1');
  const tl = await guard.target('IICARD;KC1-title');
  const throws = async (f: () => Promise<unknown>): Promise<string> => { try { await f(); return ''; } catch (e) { return (e as Error).constructor.name; } };
  const asked: Array<[string, Promise<string>]> = w.ok && tl.ok ? [
    ['a text range style inside an instance', throws(() => guard.write(tl.target, { call: 'setRangeTextStyleIdAsync', args: [0, 1, 'S:body'] }))],
    ['characters inside an instance', throws(() => guard.write(tl.target, { set: 'characters', value: 'x' }))],
    ['createInstance on an instance', throws(() => guard.write(w.target, { call: 'createInstance', args: [] }))],
    ['insertChild on an instance', throws(() => guard.write(w.target, { call: 'insertChild', args: [0, {}] }))],
  ] : [];
  for (const [label, p] of asked) ok(await p === 'GuardBreach', `#5316 guard/instance-calls: ${label} is a GuardBreach`);
  ok(asked.length === 4 && fx.writes.length === 0, `#5316 guard/instance-calls: none wrote anything (${fx.writes.join(', ') || 'no writes'})`);
}
section('guard/instance-calls-per-cmd — each command may make only its own call on an instance (#5316 review)');
{
  // Typed here: each command's one call. Another command's call is a breach, through the guard opened for that command.
  const WANT = { 'restyle-text': ['setTextStyleIdAsync'], 'set-properties': ['setProperties'], 'swap-instances': ['swapComponent'] };
  const got = Object.fromEntries(Object.entries(INSTANCE_CALLS_BY_CMD).map(([k, v]) => [k, [...v].sort()]));
  ok(canon(got) === canon(WANT), `#5316 guard/instance-calls-per-cmd: each command's calls are exactly its own (${canon(got)})`);
  const fx = fresh2();
  const throws = async (f: () => Promise<unknown>): Promise<string> => { try { await f(); return ''; } catch (e) { return (e as Error).constructor.name; } };
  const asRestyle = openWriteGuard(hostOf(fx), { cmd: 'restyle-text', version: 'v', ids: ['W1'] });
  const w = await asRestyle.target('W1');
  const asSwap = openWriteGuard(hostOf(fx), { cmd: 'swap-instances', version: 'v', ids: ['IICARD;KC1-title'] });
  const tl = await asSwap.target('IICARD;KC1-title');
  const k3 = fx.byId.get('K3');
  const a = w.ok ? await throws(() => asRestyle.write(w.target, { call: 'swapComponent', args: [k3] })) : 'not cleared';
  const b = tl.ok ? await throws(() => asSwap.write(tl.target, { call: 'setTextStyleIdAsync', args: ['S:title'] })) : 'not cleared';
  ok(a === 'GuardBreach' && b === 'GuardBreach' && fx.writes.length === 0,
    `#5316 guard/instance-calls-per-cmd: restyle-text's swapComponent and swap-instances' setTextStyleIdAsync are each a GuardBreach, and nothing is written (${a}, ${b}; ${fx.writes.join(', ') || 'no writes'})`);
}
section('restyle/mixed-spacing — a line height or letter spacing mixed across ranges reads as unreadable, never a symbol (#5316 review)');
{
  // A layer of one font and size whose spacing is mixed across its ranges: the host reads it as `figma.mixed`, a symbol.
  // The style still matches on family, style and size, and attaching it makes the spacing uniform. Typed expectations.
  const MIXED = Symbol('figma.mixed');
  const fx = new NodeShim([{ id: 'QM', type: 'PAGE', name: 'Screens', children: [
    text('XM', 'Inter', 'Regular', 14, { lineHeight: MIXED as unknown as NodeSpec['lineHeight'], letterSpacing: MIXED as unknown as NodeSpec['letterSpacing'] }),
  ] }] as NodeSpec[], { textStyles: [{ id: 'S:small', name: 'Body/sm', fontName: { family: 'Inter', style: 'Regular' }, fontSize: 14, lineHeight: { unit: 'PIXELS', value: 20 }, letterSpacing: { unit: 'PERCENT', value: 0 } }] });
  const d = rd(await run(fx, 'restyle-text', { version: 'v', mode: 'match-style', ids: ['XM'] }));
  const rows = layerEditsVerdict(d as unknown as Parameters<typeof layerEditsVerdict>[0]).lines;
  ok(canon(d.changed) === canon([
    { id: 'XM', prop: 'textStyle', before: null, after: 'Body/sm' },
    { id: 'XM', prop: 'lineHeight', before: null, after: { unit: 'PIXELS', value: 20 } },
    { id: 'XM', prop: 'letterSpacing', before: null, after: { unit: 'PERCENT', value: 0 } },
  ]) && canon(rows) === canon(['XM · textStyle: No style → Body/sm', "XM · lineHeight: Couldn't read → 20px", "XM · letterSpacing: Couldn't read → 0%"]),
    `#5316 restyle/mixed-spacing: a mixed line height and letter spacing are reported as null and read "Couldn't read" in the row, not as a symbol (${canon(d.changed)} ${canon(rows)})`);
}
section('unread — a layer that can\'t be read, or changes while the run waits, is refused alone, and the rest are listed (#5920)');
{
  /** `id`'s `field` throws when read, from now on. */
  const broken = (fx: NodeShim, id: string, field: string): void => { Object.defineProperty(fx.byId.get(id), field, { configurable: true, get: () => { throw new Error(`${field} could not be read`); } }); };
  /** The command, with `meanwhile` happening during its version save, as a designer's edit would. */
  const waits = async (fx: NodeShim, cmd: string, args: Record<string, unknown>, meanwhile: () => void) => {
    const save = fx.saveVersionHistoryAsync.bind(fx);
    fx.saveVersionHistoryAsync = async (title: string, description?: string) => { const v = await save(title, description); meanwhile(); return v; };
    return run(fx, cmd, { version: 'v', ...args });
  };
  const ids = (xs: unknown[]): string[] => [...new Set((xs as Array<{ id: string }>).map((x) => x.id))];
  const swaps = (...of: string[]) => ({ swaps: of.map((id) => ({ id, to: { key: 'k-lib-pill' } })) });
  const edits = (...of: string[]) => ({ edits: of.map((id) => ({ id, props: { Size: 'lg' } })) });
  const styles = (...of: string[]) => ({ mode: 'match-style', ids: of });
  // Two more layers restyle-text can match, so the unreadable one has one on each side.
  const text = (): NodeShim => { const fx = fresh2(); for (const id of ['X2', 'X3']) Object.assign(fx.byId.get(id), { fontName: { family: 'Inter', style: 'Regular' } }); fx.writes.length = 0; return fx; };
  const three: Array<[cmd: string, args: Record<string, unknown>, field: string, make: () => NodeShim, on: [string, string, string]]> = [
    ['set-properties', edits('B1', 'B2', 'B3'), 'componentProperties', () => fresh(), ['B1', 'B2', 'B3']],
    ['swap-instances', swaps('W1', 'W2', 'W3'), 'width', () => fresh2(), ['W1', 'W2', 'W3']],
    ['restyle-text', styles('X1', 'X2', 'X3'), 'fontName', text, ['X1', 'X2', 'X3']],
  ];
  for (const [cmd, args, field, make, [a, b, c]] of three) {
    const fx = make();
    broken(fx, b, field);
    const r = await run(fx, cmd, { version: 'v', ...args });
    const d = data(r);
    ok(r.ok === true && canon(ids(d.changed ?? [])) === canon([a, c]) && canon(d.refused) === canon([{ id: b, reason: 'unreadable', detail: `${field} could not be read` }]) && d.version === 'v',
      `#5920 unread/later (${cmd}): the second layer is refused alone, the others are written and listed, and the version is named (${canon(r.error ?? d)})`);

    // Read again after its write, a layer that throws was still changed.
    const af = make();
    const call = { 'set-properties': 'setProperties', 'swap-instances': 'swapComponent', 'restyle-text': 'setTextStyleIdAsync' }[cmd]!;
    const node = af.byId.get(a), real = node[call];
    Object.defineProperty(node, call, { configurable: true, value: (...x: unknown[]) => { const out = real(...x); broken(af, a, cmd === 'restyle-text' ? 'lineHeight' : field); return out; } });
    const ar = await run(af, cmd, { version: 'v', ...args });
    ok(ar.ok === true && canon(ids(data(ar).changed ?? [])) === canon([a, b, c]) && data(ar).refused.length === 0,
      `#5920 unread/after (${cmd}): a layer that can't be read back after its write is in changed, never refused (${canon(ar.error ?? data(ar))})`);

    // Locked while the version was saved.
    const lk = make();
    const l = data(await waits(lk, cmd, args, () => { lk.byId.get(a).locked = true; }));
    ok(canon(ids(l.changed)) === canon([b, c]) && canon(l.refused) === canon([{ id: a, reason: 'protected', rule: 'locked', at: a }]),
      `#5920 during/lock (${cmd}): a layer locked while the run waited is refused as protected (${canon(l)})`);
  }

  const refusedVersion = async (cmd: string, args: Record<string, unknown>, fx: NodeShim) => { fx.saveVersionHistoryAsync = async () => { throw new Error('no'); }; return run(fx, cmd, { version: 'v', ...args }); };
  for (const [cmd, args, , make] of three) {
    const fx = make();
    const r = await refusedVersion(cmd, args, fx);
    ok(r.ok === false && r.error?.code === 'handler-threw' && fx.writes.length === 0, `#5920 unread/version (${cmd}): a refused save still ends the run with nothing written (${JSON.stringify(r.error)})`);
  }

  // A designer's own edit, made while the version was saved, is kept.
  const CHANGED = (id: string) => [{ id, reason: 'changed', detail: 'the layer changed during the run' }];
  const pr = fresh();
  const p = data(await waits(pr, 'set-properties', edits('B1', 'B2'), () => { pr.byId.get('B1').componentProperties = { ...buttonProps(), Size: { type: 'VARIANT', value: 'sm' } }; }));
  ok(pr.byId.get('B1').componentProperties.Size.value === 'sm' && canon(p.refused) === canon(CHANGED('B1')) && canon(ids(p.changed)) === canon(['B2']), `#5920 during/property: a property set while the run waited is kept (${canon(p)})`);
  const sw = fresh2();
  const s = data(await waits(sw, 'swap-instances', swaps('W1', 'W2'), () => { const other = sw.byId.get('K3'); sw.byId.get('W1').getMainComponentAsync = async () => other; }));
  ok(canon(s.refused) === canon(CHANGED('W1')) && canon(ids(s.changed)) === canon(['W2']) && !sw.writes.includes('call W1.swapComponent'), `#5920 during/component: an instance swapped while the run waited is kept (${canon(s)})`);
  for (const [field, value] of [['fontSize', 40], ['textStyleId', 'S:other'], ['lineHeight', { unit: 'PIXELS', value: 99 }]] as const) {
    const st = text();
    const t = data(await waits(st, 'restyle-text', styles('X1', 'X2'), () => { st.byId.get('X1')[field] = value; }));
    ok(canon(t.refused) === canon(CHANGED('X1')) && canon(ids(t.changed)) === canon(['X2']) && !st.writes.includes('call X1.setTextStyleIdAsync'), `#5920 during/text (${field}): text restyled while the run waited is kept (${canon(t)})`);
  }
}

section('layer-edits/unmatched — a restyle\'s unmatched layers keep its row from reading ok (#5316 part 2)');
{
  const v = layerEditsVerdict({ version: 'v', changed: [{ id: 'X1', prop: 'textStyle', before: null, after: 'Body/md' }], refused: [], notRun: [], unmatched: [{ id: 'X2', reason: 'no-style', detail: 'x' }] });
  ok(v.ok === false && v.headline === 'Changed 1 of 2 layers — the rest are listed' && canon(v.lines) === canon(['X1 · textStyle: No style → Body/md', 'X2: left as it is — no-style']),
    `#5316 layer-edits/unmatched: the row counts and lists the layer left as it is (${canon(v)})`);
  // Owner decision on PR 5354 (2026-12-14): no null in a row. Typed here: "No style", "Couldn't read", and spacing in its unit.
  const w = layerEditsVerdict({ version: 'v', refused: [], notRun: [], changed: [
    { id: 'W1', prop: 'component', before: null, after: 'Pill' },
    { id: 'X1', prop: 'textStyle', before: 'Body/sm', after: 'Body/md' },
    { id: 'X1', prop: 'lineHeight', before: { unit: 'AUTO' }, after: { unit: 'PIXELS', value: 24 } },
    { id: 'X1', prop: 'letterSpacing', before: { unit: 'PERCENT', value: 0 }, after: { unit: 'PIXELS', value: 0.5 } },
  ] });
  ok(canon(w.lines) === canon(['W1 · component: Couldn\'t read → Pill', 'X1 · textStyle: Body/sm → Body/md', 'X1 · lineHeight: Auto → 24px', 'X1 · letterSpacing: 0% → 0.5px']) && w.headline === 'Changed 2 layers',
    `#5316 layer-edits/words: an unread component reads "Couldn't read", a missing style "No style", spacing in its unit, and the headline counts layers (${canon(w)})`);
}

if (failed) { console.error(`\n${failed} of ${executed} agent-write checks failed`); process.exit(1); }
console.log(`\nagent writes: all checks pass — ${executed} assertions executed`);
