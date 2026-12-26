/**
 * Whether what a layer scan read has changed since (#5563, R5 A), over a page of this file's own.
 *
 *   npx tsx apps/plugin/test-scan-changed.ts
 *
 * INDEPENDENCE (docs/34). The tree, the changes and which of them count are typed here; the host calls each listener as Figma does.
 *
 * Mutations this fails by name (`src/scan-changed.ts`):
 *   · `QUIET` not read → `quiet/…`; the walk to the parents dropped → `inside/…`; `early` never replayed → `during/…`;
 *   · `stop()` dropped before `said()` → `once/…`; `start` not letting the last scan go → `again/…`; every layer counted → `outside/…`.
 */
import { changeWatch, type ChangePage, type LayerChange } from './src/scan-changed';
import type { LayerScan } from './src/layer-scan-types';

let failed = 0, executed = 0;
const eq = (got: unknown, want: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(got) === JSON.stringify(want)) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}\n      got: ${JSON.stringify(got)}\n      want: ${JSON.stringify(want)}`); }
};
type Page = ChangePage & { fns: ((e: { nodeChanges: readonly LayerChange[] }) => void)[] };
const pageOf = (id: string): Page => { const p: Page = { id, fns: [], on: (_t, f) => { p.fns.push(f); }, off: (_t, f) => { p.fns = p.fns.filter((x) => x !== f); } }; return p; };
type N = { id: string; parent: N | null; removed?: boolean };
const under = (id: string, parent: N | null): N => ({ id, parent });
const root = under('p1', null), cart = under('1:1', root), box = under('1:2', cart), other = under('1:9', root);
const prop = (node: N, ...properties: string[]): LayerChange => ({ type: 'PROPERTY_CHANGE', id: node.id, node, properties });
const made = (node: N): LayerChange => ({ type: 'CREATE', id: node.id, node });
const gone = (id: string): LayerChange => ({ type: 'DELETE', id, node: { id, removed: true } });
/** A scan of the Cart frame and the box in it, on p1. */
const scan = (from: LayerScan['scope']['from'] = 'selection', ids = ['1:1'], layers = ['1:1', '1:2']): LayerScan => ({ scope: { from, ids }, layers: layers.map((id) => ({ id, place: 0 })) }) as unknown as LayerScan;
/** How many times it is said, after each of `changes` arrives on the page that was read. */
const after = (changes: LayerChange[], s = scan(), during: LayerChange[] = []): number => {
  let said = 0;
  const p = pageOf('p1'), w = changeWatch(() => { said++; });
  w.start(p);
  for (const c of during) for (const f of p.fns) f({ nodeChanges: [c] });
  w.read(s, [p]);
  for (const c of changes) for (const f of [...p.fns]) f({ nodeChanges: [c] });
  return said;
};

eq([after([prop(box, 'fills')]), after([prop(cart, 'x', 'itemSpacing')]), after([gone('1:2')])], [1, 1, 1], '#5563 counts/a color, a gap or a layer deleted is a change');
eq(after([prop(box, 'somethingNew')]), 1, '#5563 counts/a property this does not know is one too');
eq([after([prop(cart, 'x', 'y')]), after([prop(cart, 'width', 'height', 'relativeTransform')]), after([prop(box, 'pluginData')])], [0, 0, 0], '#5563 quiet/moving or resizing a layer changes nothing a scan reads');
eq([after([prop(other, 'fills')]), after([made(under('1:10', root))]), after([gone('1:9')])], [0, 0, 0], '#5563 outside/another frame on the page is not what was read');
eq([after([made(under('1:3', cart))]), after([made(under('1:4', under('1:3', box)))]), after([prop(under('1:9', cart), 'parent')])], [1, 1, 1], '#5563 inside/a layer made in the frame, or moved into it, is a change');
eq([after([made(under('1:10', root))], scan('current-page', ['p1'])), after([made(under('1:10', root))], scan('whole-file', []))], [1, 1], '#5563 inside/with a page read whole, so is a new frame on it');
eq(after([prop(box, 'fills'), prop(box, 'fills'), gone('1:2')]), 1, '#5563 once/it is said once for a scan');
eq([after([], scan(), [prop(box, 'fills')]), after([], scan(), [prop(other, 'fills')])], [1, 0], '#5563 during/an edit on the page in view while the scan runs is said when it ends');
{
  let said = 0;
  const a = pageOf('p1'), b = pageOf('p2'), w = changeWatch(() => { said++; });
  eq(a.fns.length, 0, '#5563 listens/nothing listens before a scan');
  w.start(a); w.read(scan('whole-file', []), [a, b]);
  eq([a.fns.length, b.fns.length], [1, 1], '#5563 listens/once on each page that was read');
  w.start(a);
  eq([a.fns.length, b.fns.length], [1, 0], '#5563 again/a new scan lets the last one go');
  for (const f of [...a.fns]) f({ nodeChanges: [prop(box, 'fills')] });
  eq(said, 0, '#5563 again/what changes before the new scan ends waits for it');
  w.read(scan(), [a]);
  eq([said, a.fns.length], [1, 0], '#5563 once/and then nothing listens');
  w.start(a); w.stop();
  eq(a.fns.length, 0, '#5563 listens/a scan that failed leaves nothing behind');
  const bare = changeWatch(() => { said++; });
  bare.start({ id: 'p1' }); bare.read(scan(), [{ id: 'p1' }]);
  eq(said, 1, '#5563 listens/a host without the event is no error');
}
console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
