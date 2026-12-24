/**
 * The Tokens page's values are the exported ones (#6063), in Node: `state/token-value.ts` against the files Export writes.
 *
 *   npx tsx apps/studio/test-token-value.ts
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). The oracle is the export: the base file with a mode's overlay laid over it
 * (`buildOverlaySet`, what the ZIP holds), its links followed by this file's own few lines, as a stock tool reads it.
 * `tokenText` reads the build tree and its `modes` records instead. The three example brands are read as they ship, and
 * with the edit from the issue: Harbor's Dark Enter easing on calm, two links below the presets that use it.
 *
 * The files hold a color as numbers and a hex, and a length as a value and a unit; the page prints one string. So each
 * side is put in the page's form here, by type, with this file's own rules. A spring isn't in the files (DTCG has no type
 * for it), so it is held to the brand's own numbers.
 *
 * Mutations this fails by name: `valueIn` following links in the base mode → `#6063 harbor, Dark Enter on calm, dark: …`;
 * a see-through color read as a link → `#6063 prism3, dark: …`; `tokenText`'s object line dropped → `… prints no [object Object]`.
 */
import { brandTheme, buildOverlaySet, buildTree, resolvePreview, EXAMPLE_BRANDS_JSON, type BrandInput, type TreeNode } from '@prism3/engine';
import { leafIn, tokenText } from './src/state/token-value';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type Node = Record<string, any>;
const leaves = (n: Node, path = '', out: [string, Node][] = []): [string, Node][] => {
  if (!n || typeof n !== 'object') return out;
  if (n.$type !== undefined && '$value' in n) out.push([path, n]);
  else for (const [k, v] of Object.entries(n)) if (!k.startsWith('$')) leaves(v, path ? `${path}.${k}` : k, out);
  return out;
};

/** A mode's file set as a tool reads it: the overlay's leaves in place of the base's, then every link followed. */
const exported = (set: ReturnType<typeof buildOverlaySet>, mode: string): Map<string, Node> => {
  const at = new Map(leaves(set.base as Node));
  for (const [k, n] of leaves((set.overlays.find((o) => o.mode === mode)?.tree ?? {}) as Node)) at.set(k, n);
  const follow = (v: any): any => (typeof v === 'string' && /^\{.+\}$/.test(v) ? follow(at.get(v.slice(1, -1))?.$value)
    : Array.isArray(v) ? v.map(follow) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, follow(x)])) : v);
  return new Map([...at].map(([k, n]) => [k, { ...n, $value: follow(n.$value) }]));
};
const color = (c: any): string => (typeof c === 'string' ? c : `${c.hex}${c.alpha === undefined || c.alpha === 1 ? '' : Math.round(c.alpha * 255).toString(16).padStart(2, '0')}`);
const len = (d: any): string => (typeof d === 'object' ? `${d.value}${d.unit}` : String(d));
const px = (d: any): string => (typeof d === 'object' && d.unit === 'rem' ? `${d.value * 16}px` : len(d));
/** An exported value in the page's form. Null for the two the page prints in parts, held apart below. */
const said = (n: Node): string | null => {
  const v = n.$value;
  switch (n.$type) {
    case 'color': return color(v);
    case 'dimension': return px(v);
    case 'duration': return len(v);
    case 'cubicBezier': return v.join(',');
    case 'transition': return `${len(v.duration)} cubic-bezier(${v.timingFunction.join(',')}) ${len(v.delay)}`;
    case 'gradient': return v.map((s: any) => `${color(s.color)} ${s.position * 100}%`).join(', ');
    case 'shadow': return [v].flat().map((l: any) => `${l.inset ? 'inset ' : ''}${len(l.offsetX)} ${len(l.offsetY)} ${len(l.blur)} ${len(l.spread)} ${color(l.color)}`).join(', ');
    case 'fontFamily': return [v].flat()[0];
    case 'number': case 'fontWeight': case 'strokeStyle': return String(v);
    default: return null;
  }
};

const EX = EXAMPLE_BRANDS_JSON as Record<string, BrandInput>;
const calm = structuredClone(EX.harbor) as BrandInput;
calm.modeLevers = { ...calm.modeLevers, dark: { ...calm.modeLevers?.dark, easings: { enter: 'calm' } } } as BrandInput['modeLevers'];
for (const [name, input] of [['prism3', EX.prism3], ['aurora', EX.aurora], ['harbor', EX.harbor], ['harbor, Dark Enter on calm', calm]] as const) {
  const theme = brandTheme(structuredClone(input) as BrandInput), tree: TreeNode = buildTree(theme).tree, modes = resolvePreview(theme).modes as string[];
  const set = buildOverlaySet(tree), page = new Map(leaves(tree)), odd: string[] = [];
  for (const mode of modes) {
    const file = exported(set, mode);
    let held = 0;
    const off: string[] = [];
    for (const [path, node] of page) {
      const text = tokenText(tree, node, mode, modes[0]!);
      if (text === '—' || /\[object|undefined|NaN/.test(text)) odd.push(`${mode} ${path} "${text}"`);
      const f = file.get(path);
      if (!f) continue;
      if (f.$type === 'typography') {
        const v = f.$value, parts = text.split(' · ');
        if (parts[0] !== [v.fontFamily].flat()[0] || parts[1] !== String(v.fontWeight) || parts[2] !== `${Math.round(parseFloat(px(v.fontSize)))}px`) off.push(`${path} ${text}`);
        held++;
        continue;
      }
      const want = said(f);
      if (want === null) { off.push(`${path}: this test has no form for ${f.$type}`); continue; }
      held++;
      if (want !== text) off.push(`${path} prints ${text}, the file holds ${want}`);
    }
    ok(off.length === 0 && held >= 600, `#6063 ${name}, ${mode}: all ${held} values are the file's${off.length ? ` — ${off.length} are not: ${off.slice(0, 3).join('; ')}` : ''}`);
  }
  ok(odd.length === 0, `#6063 ${name}: every value in every mode prints, with no dash and prints no [object Object]${odd.length ? ` — ${odd.length}: ${odd.slice(0, 3).join('; ')}` : ''}`);
}

// The issue's three, typed from it.
{
  const read = (input: BrandInput, path: string, mode: string): string => {
    const tree: TreeNode = buildTree(brandTheme(structuredClone(input))).tree, root = tree.$extensions.prism3.root as string;
    return tokenText(tree, path.split('.').reduce((n, k) => n?.[k], tree[root]), mode, 'light');
  };
  const wash = read(EX.prism3!, 'color.interactive.primary.subtle-fill.hover', 'dark');
  ok(wash === '#026dfd1a', `#6063 a see-through color in Dark prints its value, #026dfd1a (${wash})`);
  const spring = read(EX.prism3!, 'motion.spring.snappy', 'light');
  ok(spring === 'damping 0.9 · stiffness 700', `#6063 a spring prints its numbers (${spring})`);
  const [light, dark] = ['light', 'dark'].map((m) => read(calm, 'motion.easing-role.enter', m));
  ok(light === '0,0,0.2,1' && dark === '0.4,0,0.6,1', `#6063 Harbor's Enter easing on calm in Dark prints 0.4,0,0.6,1 there and 0,0,0.2,1 in Light (${dark}, ${light})`);
}

// #6173: what no example brand holds today. A mode's own value comes with the mode's own details, on a small tree made here:
// Dark's width has no `px` of its own, so Light's must not be printed for it. And a tree whose colors are written `rgb()`.
// MUTATIONS: `leafIn` returning the base's `$extensions` beside a mode's value → the first two; `tokenText` printing the
// leaf's `hex` where it has one → the `rgb()` arm.
{
  const width = { $type: 'dimension', $value: '1rem', $extensions: { prism3: { px: 16, modes: { dark: { $value: '2rem' }, wide: { $value: '3rem', px: 48 } } } } } as TreeNode;
  const tree = { width, link: { $type: 'dimension', $value: '{width}' } } as TreeNode;
  const px = (m: string): unknown => leafIn(tree, tree.link, m, 'light')?.$extensions?.prism3?.px;
  ok(px('light') === 16 && px('wide') === 48 && px('dark') === undefined, `#6173 a mode's value brings its own px, or none, never Light's (${px('light')}, ${px('wide')}, ${px('dark')})`);
  const said3 = ['light', 'wide', 'dark'].map((m) => tokenText(tree, tree.link, m, 'light'));
  ok(JSON.stringify(said3) === JSON.stringify(['16px', '48px', '2rem']), `#6173 a mode with no px of its own prints its own value, not Light's 16px (${said3.join(', ')})`);
  const rgb: TreeNode = buildTree({ ...brandTheme(structuredClone(EX.prism3!)), colorFormat: 'rgb' }).tree, root = rgb[rgb.$extensions.prism3.root as string];
  const colors = [root.core.palette.primary['600'], root.color.interactive.primary['subtle-fill'].hover].map((n) => tokenText(rgb, n, 'dark', 'light'));
  ok(colors[0] === 'rgb(0, 84, 200)' && /^rgba\(2, 109, 253, 0\.1\d*\)$/.test(colors[1]!), `#6173 a theme written in rgb() prints rgb() and rgba() (${colors.join(' | ')})`);
}

console.log(`\n${executed - failed}/${executed} token-value assertions passed.`);
if (failed) process.exit(1);
