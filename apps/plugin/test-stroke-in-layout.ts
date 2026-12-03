/**
 * THE BORDER IN LAYOUT, AGAINST THE MAC CHECK'S OWN NUMBERS (#4599).
 *
 *   npx tsx apps/plugin/test-stroke-in-layout.ts
 *
 * #4674 built it: a bordered auto-layout part draws its stroke INSIDE with `strokesIncludedInLayout = true`, so Figma
 * lays the border out as CSS's `border-box` does. `test:roundtrip` gates that over every shipped def, but member
 * against member, with one fixed anchor (the medium filled button's first child at padding + 1). Nothing held the
 * executor and the shim to the numbers the owner measured on the real host, so a shim that laid strokes out wrong in
 * the same way for every member would pass it. This suite types those numbers by hand (docs/34: the oracle is the
 * host's measurement, never the shim or the projector).
 *
 * THE MAC CHECK (issue comment of 2026-11-26): a horizontal auto-layout frame, 16px padding on every side, a 40x20
 * child, a 1px solid stroke.
 *
 *   align    in layout   HUG child / frame    FIXED child / frame
 *   INSIDE   false       16 / 72x52           16 / 120x60
 *   INSIDE   true        17 / 74x54           17 / 120x60
 *   CENTER   true        16 / 72x52           16 / 120x60
 *   OUTSIDE  true        16 / 72x52           16 / 120x60
 *
 * Plus: a 2px weight gives 18 and 76x56, and a 2px TOP weight alone gives child y 18 and a HUG height of 55.
 *
 * TWO LAYERS, because they answer two questions:
 *   1. THE SHIM against the table, every row. Every geometry gate in the plugin reads the shim's layout, so the shim
 *      is the thing that has to agree with the host first. Built with the shim's own node API, no executor.
 *   2. THE EXECUTOR on hand-typed plans: a bordered part (HUG, FIXED, 2px, a 2px top) and an unbordered one, each
 *      built by the real `applyComponentPlan` into the shim and read off the nodes. The plans are typed here, not
 *      projected from a def, so the inputs are the Mac check's frame and nothing else.
 *
 * MUTATIONS, in-suite, each failing by name: the bordered plan without its `strokeInLayout` (the executor writes the
 * flag off, the child sits at 16), and the unbordered plan WITH it (the executor writes the flag on a part with no
 * stroke). The second moves no geometry on the host or in the shim (a frame with no stroke paint takes no layout
 * space, the Mac check of 2026-11-28), so it is read off the flag itself: an unbordered part must read `false`.
 */
import { figmaAnatomySet, componentDefs, planBoundVars, planPaintVars, planComponentName, type AnatomyPlan } from '@prism3/engine/components';
import { applyComponentPlan } from './src/write-components';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

// ── 1. THE SHIM AGAINST THE MAC TABLE ───────────────────────────────────────────────────────────────────────────
type Row = { align: 'INSIDE' | 'CENTER' | 'OUTSIDE'; inLayout: boolean; sizing: 'HUG' | 'FIXED'; weight?: number; top?: number; want: string };
// Typed from the issue comment, one line per measurement. `want` is `childX,childY frameWxframeH`.
const ROWS: Row[] = [
  { align: 'INSIDE', inLayout: false, sizing: 'HUG', want: '16,16 72x52' },
  { align: 'INSIDE', inLayout: true, sizing: 'HUG', want: '17,17 74x54' },
  { align: 'CENTER', inLayout: true, sizing: 'HUG', want: '16,16 72x52' },
  { align: 'OUTSIDE', inLayout: true, sizing: 'HUG', want: '16,16 72x52' },
  { align: 'INSIDE', inLayout: false, sizing: 'FIXED', want: '16,16 120x60' },
  { align: 'INSIDE', inLayout: true, sizing: 'FIXED', want: '17,17 120x60' },
  { align: 'CENTER', inLayout: true, sizing: 'FIXED', want: '16,16 120x60' },
  { align: 'OUTSIDE', inLayout: true, sizing: 'FIXED', want: '16,16 120x60' },
  { align: 'INSIDE', inLayout: true, sizing: 'HUG', weight: 2, want: '18,18 76x56' },
  { align: 'INSIDE', inLayout: true, sizing: 'HUG', top: 2, want: '17,18 74x55' },
];
{
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the shim's node API, structurally
  const api = makeShim({ layoutModel: true }) as any;
  for (const r of ROWS) {
    const f = api.createFrame() as Node & { resize(w: number, h: number): void; appendChild(n: Node): void };
    f.layoutMode = 'HORIZONTAL';
    f.primaryAxisSizingMode = r.sizing === 'HUG' ? 'AUTO' : 'FIXED';
    f.counterAxisSizingMode = r.sizing === 'HUG' ? 'AUTO' : 'FIXED';
    if (r.sizing === 'FIXED') f.resize(120, 60);
    for (const k of ['paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom']) f[k] = 16;
    const c = api.createFrame() as Node & { resize(w: number, h: number): void };
    c.resize(40, 20);
    f.appendChild(c);
    f.strokes = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }];
    f.strokeWeight = r.weight ?? 1;
    if (r.top !== undefined) { f.strokeTopWeight = r.top; f.strokeRightWeight = 1; f.strokeBottomWeight = 1; f.strokeLeftWeight = 1; }
    f.strokeAlign = r.align;
    f.strokesIncludedInLayout = r.inLayout;
    const got = `${String(c.x)},${String(c.y)} ${String(f.width)}x${String(f.height)}`;
    ok(got === r.want,
      `#4599 shim: ${r.align}, in layout ${String(r.inLayout)}, ${r.sizing}${r.weight ? `, ${r.weight}px` : ''}${r.top ? `, top ${r.top}px` : ''} lays out as the Mac check measured: child and frame ${r.want} (got ${got})`);
  }
}

// ── 2. THE EXECUTOR ON HAND-TYPED PLANS ─────────────────────────────────────────────────────────────────────────
// The plan's envelope (component, size, coordinate) is borrowed from a projected Button plan, because the executor names
// and stamps members from it; its ROOT is replaced whole by the hand-typed part below, so nothing a def says reaches
// the geometry. Each case is its own set, so the executor's footprint check never compares two of them.
const ENVELOPE = figmaAnatomySet(componentDefs.find((d) => d.id === 'button')!, {})[0]!;
type Part = AnatomyPlan['root'];
const PADS = { paddingLeft: 'space/200', paddingRight: 'space/200', paddingTop: 'space/200', paddingBottom: 'space/200' };
// Sizes the hand plan binds, given their px here; `space/200` is 16 and `border-width/hairline` 1, `thick` 2, in the
// shim as in every brand (`varValue`).
const PX: Record<string, number> = { 'size/child-w': 40, 'size/child-h': 20, 'size/fixed-w': 120, 'size/fixed-h': 60 };
const child = (): Part => ({ name: 'content', type: 'FRAME', bound: { width: 'size/child-w', height: 'size/child-h' }, children: [] } as Part);
const borderedPart = (over: Partial<Part> = {}): Part => ({
  name: 'box', type: 'FRAME', layoutMode: 'HORIZONTAL', primaryAxisSizingMode: 'AUTO', counterAxisSizingMode: 'AUTO',
  bound: { ...PADS, strokeWeight: 'border-width/hairline' }, paints: { strokes: 'color/border' }, strokeInLayout: true,
  children: [child()], ...over,
} as Part);
const plainPart = (over: Partial<Part> = {}): Part => ({
  name: 'box', type: 'FRAME', layoutMode: 'HORIZONTAL', primaryAxisSizingMode: 'AUTO', counterAxisSizingMode: 'AUTO',
  bound: { ...PADS }, children: [child()], ...over,
} as Part);

type Built = { member?: Node; child?: Node; misses: string[] };
const build = async (root: Part): Promise<Built> => {
  const plan: AnatomyPlan = { ...structuredClone(ENVELOPE), root };
  const page: Page = { children: [] };
  const vars = [...new Set([...planBoundVars(root), ...planPaintVars(root)])];
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
    const r = await applyComponentPlan([plan], makeShim({ vars, page, layoutModel: true, varPx: PX }) as any, {});
    const member = (page.children[0]?.children as Node[] | undefined)?.find((m) => String(m.name) === planComponentName(plan));
    return { member, child: (member?.children as Node[] | undefined)?.[0], misses: r.misses };
  } catch (e) {
    return { misses: [`threw: ${e instanceof Error ? e.message : String(e)}`] };
  }
};
const geo = (b: Built): string => (b.member && b.child ? `${String(b.child.x)},${String(b.child.y)} ${String(b.member.width)}x${String(b.member.height)}` : `not built (${b.misses.join('; ')})`);
const flagOf = (b: Built): string => `flag ${String(b.member?.strokesIncludedInLayout)}, ${String(b.member?.strokeAlign)}, ${String((b.member?.strokes as unknown[] | undefined)?.length ?? 0)} stroke paint(s)`;

/** The bordered part's checks, run on the real plan and again on the mutant. Each returns its failure, or ''. */
const borderedChecks = async (strip: (p: Part) => Part): Promise<Record<string, string>> => {
  const hug = await build(strip(borderedPart()));
  const fixed = await build(strip(borderedPart({ primaryAxisSizingMode: 'FIXED', counterAxisSizingMode: 'FIXED', bound: { ...PADS, strokeWeight: 'border-width/hairline', width: 'size/fixed-w', height: 'size/fixed-h' } } as Partial<Part>)));
  const heavy = await build(strip(borderedPart({ bound: { ...PADS, strokeWeight: 'border-width/thick' } })));
  const top = await build(strip(borderedPart({ bound: { ...PADS, strokeTopWeight: 'border-width/thick', strokeRightWeight: 'border-width/hairline', strokeBottomWeight: 'border-width/hairline', strokeLeftWeight: 'border-width/hairline' } })));
  const want = (b: Built, w: string, flag: boolean): string =>
    (geo(b) === w && b.member?.strokesIncludedInLayout === flag && b.member?.strokeAlign === 'INSIDE' ? '' : `${geo(b)}, ${flagOf(b)}`);
  return {
    hug: want(hug, '17,17 74x54', true),
    fixed: want(fixed, '17,17 120x60', true),
    heavy: want(heavy, '18,18 76x56', true),
    top: want(top, '17,18 74x55', true),
  };
};
const plainCheck = async (part: Part): Promise<string> => {
  const b = await build(part);
  return geo(b) === '16,16 72x52' && b.member?.strokesIncludedInLayout === false && !(b.member?.strokes as unknown[] | undefined)?.length ? '' : `${geo(b)}, ${flagOf(b)}`;
};

{
  const r = await borderedChecks((p) => p);
  ok(r.hug === '', `#4599 executor: a bordered HUG part (16px padding, 1px INSIDE stroke, a 40x20 child) puts the child at 17,17 and hugs at 74x54, flag on, INSIDE — CSS's border-box${r.hug ? ` (got ${r.hug})` : ''}`);
  ok(r.fixed === '', `#4599 executor: the same part FIXED at 120x60 stays 120x60 with the child at 17,17${r.fixed ? ` (got ${r.fixed})` : ''}`);
  ok(r.heavy === '', `#4599 executor: a 2px stroke puts the child at 18,18 and hugs at 76x56${r.heavy ? ` (got ${r.heavy})` : ''}`);
  ok(r.top === '', `#4599 executor: a 2px top weight alone puts the child at 17,18 and hugs at 74x55${r.top ? ` (got ${r.top})` : ''}`);
  const plain = await plainCheck(plainPart());
  ok(plain === '', `#4599 executor: an unbordered part is unaffected — child at 16,16, hugs at 72x52, flag off, no stroke paint${plain ? ` (got ${plain})` : ''}`);
}

// MUTATION 1: the flag is not set. The bordered plan loses `strokeInLayout`, the executor writes the flag off, the stroke
// leaves the layout and every bordered check fails by name.
{
  const r = await borderedChecks((p) => { const q = structuredClone(p); delete q.strokeInLayout; return q; });
  const fails = Object.entries(r).filter(([, v]) => v !== '').map(([k]) => k);
  ok(fails.length === 4,
    `#4599 MUTATION: a bordered part without the flag fails every bordered check by name (${fails.join(', ') || 'none failed'}; HUG reads ${r.hug || 'as unmutated'})`);
}
// MUTATION 2: the flag is set on an unbordered part. No geometry moves (no paint, no layout space), so the check reads
// the flag, and fails by name.
{
  const r = await plainCheck(plainPart({ strokeInLayout: true }));
  ok(r !== '' && r.includes('flag true'),
    `#4599 MUTATION: an unbordered part with the flag on fails the unbordered check by name (${r || 'passed unmutated'})`);
}

console.log(`\nplugin STROKE IN LAYOUT (#4599): ${failed === 0 ? 'ALL PASS' : failed + ' FAILED'} — ${executed} assertions executed`);
if (failed) process.exit(1);
