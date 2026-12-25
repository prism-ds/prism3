/**
 * What the style guides read (#6119, #6126), and how far a row that grew moves the rows below it (#2327): a table's print and the plan each read the file a number of times that grows
 * with the table, not with its square, and give the answers they always gave.
 *
 *   npx tsx apps/plugin/test-style-guide-reads.ts
 *
 * COUNTS, not times. A layer is a Proxy that counts each property read off it, as a read crosses into Figma; a variable
 * counts each read of its name. So a slow runner moves nothing.
 *
 * INDEPENDENCE (docs/34). `PRINTS` are literals, recorded from the code before #6119 on this same fixture (`main` at
 * 00acd42a), so the faster print is held to the slower one's own words. `slowGround` works each ground out again from the
 * whole catalog, written here from the rule and not from `style-guide.ts`.
 *
 * Mutations this fails by name, each in `src/style-guide.ts`:
 *   · `measured` asks every cell of the grid again (`kids(p).some((k) => at(k) === at(n) && content(k, axis))`) → `print/twice the rows`;
 *   · `fontTracks` keeps rows where it is asked for columns → `print/as before: …`;
 *   · `fontTracks` counts a hidden cell → `print/as before: a hidden cell`;
 *   · `groundIndex` built at every call → `plan/twice the roles`;
 *   · `byKey` without the collection in its key → `plan/grounds`;
 *   · `fallbackGround`'s index key without the collection → `plan/grounds, no contract`;
 *   · `rowGrowth` counting a row this run started as growth again (#2327) → `rows/a row this run started`.
 */
import { fingerprintOf, planStyleGuide, rowGrowth, type SgCatalog, type SgContract, type SgVariable } from './src/style-guide';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}${detail ? ` (${detail})` : ''}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      got: ${detail}` : ''}`); }
};

// ── a table, as the generator leaves one ────────────────────────────────────────────────────────────────────────────
type L = Record<string, unknown> & { children?: L[]; parent?: L | null };
let reads = 0;
/** `n` and all under it, each read off it counted. A layer keeps one wrapper, as a handle in Figma stands for one layer. */
const counted = (root: L): L => {
  const seen = new WeakMap<object, L>();
  const wrap = (n: L): L => {
    const had = seen.get(n);
    if (had) return had;
    const p = new Proxy(n, { get: (t, k) => {
      if (typeof k === 'string') reads++;
      const v = t[k as string];
      return k === 'children' ? (v as L[] | undefined)?.map(wrap) : k === 'parent' ? (v ? wrap(v as L) : null) : v;
    } });
    seen.set(n, p);
    return p;
  };
  return wrap(root);
};
const layer = (type: string, name: string, over: L = {}, children: L[] = []): L => {
  const n: L = { type, name, visible: true, width: 40, height: 20, fills: [], strokes: [], explicitVariableModes: {}, ...over, children };
  for (const c of children) c.parent = n;
  return n;
};
const text = (characters: string, width: number, styled: boolean): L =>
  layer('TEXT', characters, { characters, width, height: 16, textAutoResize: 'WIDTH_AND_HEIGHT', fontName: { family: 'Inter', style: 'Regular' }, fontSize: 12, ...(styled ? { textStyleId: 'S:body' } : {}) });
const cell = (r: number, c: number, width: number, inside: L, over: L = {}): L =>
  layer('FRAME', `Cell ${r},${c}`, { layoutMode: 'HORIZONTAL', layoutSizingHorizontal: 'FILL', layoutSizingVertical: 'FILL', gridRowAnchorIndex: r, gridColumnAnchorIndex: c, width, height: 24, ...over }, [inside]);
interface Table { rows: number; textW?: number; swatchW?: number; edit?: (cells: L[]) => void }
/** Three columns: a styled text, a swatch of a fixed size, and a text in no style. */
const table = ({ rows, textW = 90, swatchW = 32, edit }: Table): L => {
  const cells: L[] = [];
  for (let r = 0; r < rows; r++) cells.push(
    cell(r, 0, textW, text(`token-${r}`, textW - 8, true)),
    cell(r, 1, swatchW, layer('RECTANGLE', 'Swatch', { width: swatchW, height: 20 })),
    cell(r, 2, 64, text('note', 30, false)));
  edit?.(cells);
  const hug = { layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG' };
  const grid = layer('FRAME', 'Table', { layoutMode: 'GRID', ...hug, gridRowCount: rows, gridColumnCount: 3, width: textW + swatchW + 64, height: rows * 24 }, cells);
  return layer('FRAME', 'Style guide — Text', { layoutMode: 'VERTICAL', ...hug, width: grid.width, height: grid.height }, [grid]);
};
const printOf = (t: L): Promise<string> => fingerprintOf(counted(t) as never, { bindings: true, overrides: true, measured: true });

/** Each table's print, recorded from the code before #6119. */
const PRINTS: [string, Table, string][] = [
  ['as drawn', { rows: 4 }, 'd8748f8e823342b4'],
  ['a theme that widens the font', { rows: 4, textW: 130 }, 'd8748f8e823342b4'],
  ['a wider swatch column', { rows: 4, swatchW: 48 }, '6ea46a4ed8048984'],
  ['a hidden cell', { rows: 4, edit: (c) => { c[0].visible = c[3].visible = c[6].visible = c[9].visible = false; } }, '252878dcc1c3b2e6'],
  ['a cell taken out of the layout', { rows: 4, edit: (c) => { for (const i of [0, 3, 6, 9]) c[i].layoutPositioning = 'ABSOLUTE'; } }, '6342c45c5343e5b6'],
  ['one styled text in the swatch column', { rows: 4, edit: (c) => { const t = text('16', 20, true); t.parent = c[4]; c[4].children = [t]; } }, '1ea04663e7f3839b'],
  ['a cell dragged to its own size', { rows: 4, edit: (c) => { c[0].layoutSizingHorizontal = c[0].layoutSizingVertical = 'FIXED'; } }, '52f9398114426b79'],
];

// ── a file's colors, two roots and two collections ──────────────────────────────────────────────────────────────────
let names = 0;
const color = (id: string, name: string, col: string): SgVariable =>
  ({ id, get name() { names++; return name; }, variableCollectionId: col, resolvedType: 'COLOR', description: '', valuesByMode: { [`${col}:l`]: { r: 0, g: 0, b: 0, a: 1 }, [`${col}:d`]: { r: 1, g: 1, b: 1, a: 1 } } }) as unknown as SgVariable;
const colors = (roles: number): SgCatalog => {
  const variables: SgVariable[] = [];
  for (const col of ['one', 'two']) for (const root of ['alpha', 'beta']) {
    const add = (path: string): void => { variables.push(color(`V:${col}/${root}/${path}`, `${root}/color/${path}`, col)); };
    add('inverse/background/primary'); add('background/primary'); add('background/raised'); add('inverse/text/primary');
    for (let i = 0; i < roles; i++) add(`text/r${i}`);
  }
  // An alias keeps each collection a semantic one: a collection with none is drawn as palettes, which have no ground.
  for (const v of variables.filter((x) => x.id.endsWith('/background/raised'))) (v.valuesByMode as Record<string, unknown>)[`${v.variableCollectionId}:l`] = { type: 'VARIABLE_ALIAS', id: v.id.replace('raised', 'primary') };
  const modes = (c: string) => [{ modeId: `${c}:l`, name: 'light' }, { modeId: `${c}:d`, name: 'dark' }];
  return { collections: ['one', 'two'].map((id) => ({ id, name: id, modes: modes(id), defaultModeId: `${id}:l`, variableIds: variables.filter((v) => v.variableCollectionId === id).map((v) => v.id) })), variables } as unknown as SgCatalog;
};
/** The even text roles are measured on the raised ground; the odd ones have no ground of their own. */
const contractFor = (roles: number): SgContract => ['light', 'dark'].map((mode) => ({ mode, roles: {
  'background.primary': { against: 'self', min: 0 }, 'inverse.background.primary': { against: 'self', min: 0 }, 'background.raised': { against: 'self', min: 0 },
  ...Object.fromEntries(Array.from({ length: roles }, (_, i) => i).filter((i) => i % 2 === 0).map((i) => [`text.r${i}`, { against: 'background.raised', min: 4.5 }])),
} }));
/** The ground a role is drawn on, from the rule: in its own collection and its own root, the raised ground where the
 *  contract says so, else the page's, and the inverse page's for an inverse role. */
const slowGround = (id: string, contracted: boolean): string => {
  const [col, root, ...path] = id.replace('V:', '').split('/');
  const role = path[0] === 'text' ? Number(path[1].slice(1)) : -1;
  const ground = path[0] === 'inverse' ? 'inverse/background/primary' : contracted && role >= 0 && role % 2 === 0 ? 'background/raised' : 'background/primary';
  return `V:${col}/${root}/${ground}`;
};

const main = async (): Promise<void> => {
  console.log('\na table\'s print');
  const readsFor = async (rows: number): Promise<number> => { reads = 0; await printOf(table({ rows })); return reads; };
  const [at40, at80] = [await readsFor(40), await readsFor(80)];
  ok(at80 / at40 < 2.2, 'print/twice the rows: about twice the reads', `${at40} for 40 rows, ${at80} for 80`);
  for (const [name, t, want] of PRINTS) { const got = await printOf(table(t)); ok(got === want, `print/as before: ${name}`, got === want ? '' : got); }
  const drawn = PRINTS[0][2];
  ok(PRINTS[1][2] === drawn && PRINTS.slice(2).every((p) => p[2] !== drawn), 'print/the font alone keeps the print, and each other change moves it');

  console.log('\nthe plan');
  const namesFor = (roles: number): number => { const c = colors(roles), k = contractFor(roles); names = 0; planStyleGuide(c, k, {}); return names; };
  const [n30, n60] = [namesFor(30), namesFor(60)];
  ok(n60 / n30 < 2.2, 'plan/twice the roles: about twice the names read', `${n30} for 30 roles, ${n60} for 60`);
  for (const [name, k] of [['plan/grounds', contractFor(6)], ['plan/grounds, no contract', null]] as const) {
    const rows = planStyleGuide(colors(6), k, {}).tables.flatMap((t) => t.rows);
    const wrong = rows.flatMap((r) => r.cells.filter((c) => c.groundId !== slowGround(r.variableId, !!k)).map((c) => `${r.variableId} on ${c.groundId}`));
    ok(rows.length === 40 && !wrong.length, `${name}: each role is drawn on the ground the whole file gives it`, `${rows.length} roles${wrong.length ? `; ${wrong.slice(0, 3).join('; ')}` : ''}`);
  }

  // #2327, on the numbers it was filed with: Dimension, 1970 tall, starts a row, and the row under it is placed at 2130.
  console.log('\nthe rows under a table');
  ok(rowGrowth([{ now: 1970, was: 0, created: true }]) === 0, 'rows/a row this run started pushes nothing: the row under it was placed below its finished height');
  ok(rowGrowth([{ now: 900, was: 600, created: false }, { now: 700, was: 700, created: false }]) === 200, 'rows/a row that grew pushes by its tallest table now, less its tallest before');
  ok(rowGrowth([{ now: 600, was: 600, created: false }, { now: 1000, was: 0, created: true }]) === 400, 'rows/a new table taller than the row it joins still pushes by the difference');

  if (failed) { console.error(`\n${failed} style guide read check(s) failed`); process.exit(1); }
  console.log(`\nstyle guide reads: all checks pass — ${executed} assertions executed`);
};
void main();
