/**
 * How a member draws, read off its snapshot (#6123): the same faults as a read of the live layers finds, for a fraction of
 * the reads.
 *
 *   npx tsx apps/plugin/test-drawn-read.ts
 *
 * One member holds every fault `drawnFaults` names, and one of each that is not a fault. `FAULTS` is typed by hand from the
 * fixture. A variable resolves for the layer it is asked about, and only for a live one, so an answer worked out for a
 * snapshot or for a neighbor fails.
 *
 * Mutations this fails by name, each in `src/drawn.ts`:
 *   · a snapshot's layer handed to the variable (`live()` → `n`) → `drawn/snapshot`;
 *   · every layer resolved as the member (`own ??= …` returning the root) → `drawn/snapshot`;
 *   · an instance's vectors read off the snapshot (`live()` → `n` in the instance branch) → `drawn/snapshot`;
 *   · `read` not used (`walk(root …)`) → `drawn/reads`.
 */
import { drawnFaults, type DrawVar } from './src/drawn';
import { snapshotMember } from './src/member-baseline';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail: unknown = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}\n      got: ${JSON.stringify(detail)}`); }
};

type L = Record<string, unknown> & { children?: L[] };
let reads = 0;
const live = new WeakSet<object>();
/** A layer as Figma hands it: each property read crosses to the host. */
const layer = (type: string, name: string, over: L = {}, children?: L[]): L => {
  const at: L = { type, name, id: name, visible: true, fills: [], strokes: [], x: 0, y: 0, width: 16, height: 16, ...over, ...(children ? { children } : {}) };
  const n = new Proxy(at, { get: (t, k) => { if (typeof k === 'string') reads++; return t[k as string]; } });
  live.add(n);
  return n;
};
const RED = { r: 1, g: 0, b: 0 }, BLACK = { r: 0, g: 0, b: 0 }, BLUE = { r: 0, g: 0, b: 1 };
const bound = (id: string, color: object, opacity = 1): object => ({ type: 'SOLID', color, opacity, boundVariables: { color: { type: 'VARIABLE_ALIAS', id } } });
/** `ink` is red, `wash` is red at half strength, and `mode` is blue in the layer pinned to dark and red elsewhere. */
const variable = (name: string, of: (n: L) => object): DrawVar => ({ name: `brand/${name}`, resolveForConsumer: (n) => {
  if (!live.has(n as object)) throw new Error('not a layer of the file');
  return { value: of(n as L) };
} });
const VARS = new Map<string, DrawVar>([
  ['ink', variable('ink', () => ({ ...RED, a: 1 }))],
  ['wash', variable('wash', () => ({ ...RED, a: 0.5 }))],
  ['mode', variable('mode', (n) => ({ ...(n.dark ? BLUE : RED), a: 1 }))],
]);
const member = (): L => layer('COMPONENT', 'tone=quiet', { fills: [bound('ink', BLACK)], width: 120, height: 40 }, [
  layer('TEXT', 'label', { fills: [bound('ink', RED)], characters: 'Label' }),
  layer('FRAME', 'row', { strokes: [bound('wash', RED, 1)] }, [
    layer('FRAME', 'pinned', { dark: true, fills: [bound('mode', BLUE)] }, []),
    layer('FRAME', 'plain', { fills: [bound('mode', BLUE)] }, []),
    layer('FRAME', 'veil', { fills: [{ type: 'GRADIENT_LINEAR', gradientStops: [{ color: { ...BLACK, a: 1 }, position: 0, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: 'ink' } } }] }] }, []),
  ]),
  layer('FRAME', 'glyph', {}, [layer('VECTOR', 'outline', { width: 24, height: 24, fills: [bound('ink', RED)] })]),
  (() => {
    const vector = layer('VECTOR', 'outline', { fills: [bound('ink', BLACK)] }), words = layer('TEXT', 'words', { fills: [bound('ink', BLACK)] });
    return layer('INSTANCE', 'icon', { fills: [bound('ink', BLACK)], findAll: (f: (n: L) => boolean) => [vector, words].filter(f) }, [vector, words]);
  })(),
]);
const FAULTS = [
  '. fills: stored #000000 at 100%, want ink, which resolves to #ff0000 at 100%',
  'row strokes: stored #ff0000 at 100%, want wash, which resolves to #ff0000 at 50%',
  'row/plain fills: stored #0000ff at 100%, want mode, which resolves to #ff0000 at 100%',
  'row/veil fills: stored #000000 at 100%, want ink, which resolves to #ff0000 at 100%',
  'glyph glyph: a vector 24.0×24.0 at 0.0,0.0, want inside its 16×16 frame',
  'icon fills: stored #000000 at 100%, want ink, which resolves to #ff0000 at 100%',
];
const lines = (fs: ReturnType<typeof drawnFaults>): string[] => fs.map((f) => `${f.part} ${f.field}: ${f.file}, want ${f.want}`);
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

const m = member();
reads = 0;
const slow = lines(drawnFaults(m, VARS));
const slowReads = reads;
ok(same(slow, FAULTS), 'drawn/live: a read of the live layers names the six faults', slow);

const snap = await snapshotMember(m);
reads = 0;
const fast = lines(drawnFaults(m, VARS, undefined, snap));
const fastReads = reads;
ok(same(fast, FAULTS), 'drawn/snapshot: a read of the snapshot names the same six, each resolved for its own live layer', fast);
ok(fastReads * 3 < slowReads, `drawn/reads: with the snapshot, under a third of the layer reads (${fastReads}, ${slowReads} without)`, fastReads);

const skip = (p: string): boolean => p === 'row' || p.startsWith('row/');
ok(same(lines(drawnFaults(m, VARS, skip, snap)), FAULTS.filter((f) => !f.startsWith('row'))), 'drawn/skip: a kept part is left unread, with the snapshot too', lines(drawnFaults(m, VARS, skip, snap)));

if (failed) { console.error(`\n${failed} drawn read check(s) failed`); process.exit(1); }
console.log(`\ndrawn read: all checks pass — ${executed} assertions executed`);
