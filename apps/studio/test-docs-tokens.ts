/**
 * The docs site's token rows are what the engine emits, and each printed ratio is the one the colors measure (#5983).
 *
 *   npx tsx apps/studio/test-docs-tokens.ts
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is `docs-data/tokens.mjs`. The oracles are the committed
 * `<brand>.tokens.json` and `<brand>.ai.json`, walked here by this file's own code; the hosted brands, their modes and the
 * second brand's name, typed here; and, for a solid ink on a solid ground, the WCAG 2 ratio worked out here from the
 * two printed colors, so a ratio copied from the wrong role or mode fails even though it is in the file.
 *
 * Mutations this fails by name: the ratio read from the light value in every mode → `prints each ratio the token file
 * records` and `prints the ratio its two colors measure`; the light value shown in every mode →
 * `resolves every value to what the file holds in that mode`; the second brand's filter removed → `shows its own four modes only` and `holds a row for
 * every token`; a tier dropped → `holds a row for every token`; `aurora` swapped for a fixture brand → `the hosted brands
 * have token pages`.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allTokenPages, tokenPages } from './docs-data/tokens.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine/out');
const HOSTED = ['aurora', 'harbor', 'prism3'];
const MODES = ['light', 'dark', 'hc-light', 'hc-dark'];
/** The example second brand Prism3's own file carries. */
const GUEST = 'brand-b';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};
const some = (list: string[]): string => `${list.length}: ${list.slice(0, 5).join('; ')}`;

type Mode = { $value?: unknown; contrast?: number; min?: number; against?: string };
type Token = { $type: string; $value: unknown; $extensions?: { prism3?: Mode & { modes?: Record<string, Mode>; contrastModel?: string; alpha?: number } } };
type Cell = { value: unknown; literal: unknown; ratio?: string; floor?: string; against?: string };
type Row = { path: string; tier: string; type: string; words: Record<string, unknown>; values: Record<string, Cell>; pairs: { token: string; ratio: string; floor: string }[] };
type Page = { brand: string; root: string; modes: string[]; rows: Row[] };

const channel = (hex: string, i: number): number => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminance = (hex: string): number => 0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
const contrast = (a: string, b: string): number => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const solid = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);

const pages = allTokenPages() as Page[];
ok(JSON.stringify(pages.map((p) => p.brand).sort()) === JSON.stringify(HOSTED), 'the hosted brands have token pages, and no other', pages.map((p) => p.brand).join(', '));
const fixtures = readdirSync(OUT).flatMap((f) => /^([\w-]+)\.tokens\.json$/.exec(f)?.[1] ?? []).filter((b) => !HOSTED.includes(b) && !b.includes('.'));
ok(fixtures.length >= 2 && fixtures.every((b) => { try { tokenPages(b); return false; } catch { return true; } }), `a fixture brand is refused (${fixtures.length}, floor 2)`);

for (const page of pages) {
  const { brand } = page;
  const file = JSON.parse(readFileSync(join(OUT, `${brand}.tokens.json`), 'utf8')) as Record<string, unknown>;
  const meta = JSON.parse(readFileSync(join(OUT, `${brand}.ai.json`), 'utf8')) as Record<string, Record<string, Record<string, unknown>>>;
  const tokens = new Map<string, Token>();
  const walk = (node: Record<string, unknown>, path: string): void => {
    if ('$value' in node) { tokens.set(path, node as unknown as Token); return; }
    for (const [k, v] of Object.entries(node)) if (!k.startsWith('$') && v && typeof v === 'object') walk(v as Record<string, unknown>, path ? `${path}.${k}` : k);
  };
  walk(file[page.root] as Record<string, unknown>, '');
  const own = [...tokens.keys()].filter((p) => !p.includes(`${GUEST}-`)).sort();
  const got = page.rows.map((r) => r.path).sort();
  const gotSet = new Set(got), ownSet = new Set(own);
  ok(own.length >= 850 && JSON.stringify(got) === JSON.stringify(own), `${brand} holds a row for every token (${own.length}, floor 850)`, `missing ${some(own.filter((p) => !gotSet.has(p)))}; extra ${some(got.filter((p) => !ownSet.has(p)))}`);
  const strayModes = [...new Set(page.rows.flatMap((r) => Object.keys(r.values)))].filter((m) => !MODES.includes(m));
  ok(JSON.stringify(page.modes) === JSON.stringify(MODES) && strayModes.length === 0, `${brand} shows its own four modes only`, `modes ${page.modes.join(', ')}; in rows ${strayModes.join(', ')}`);

  const modeOf = (t: Token, mode: string): Mode => (mode === 'light' ? undefined : t.$extensions?.prism3?.modes?.[mode]) ?? { ...t.$extensions?.prism3, $value: t.$value };
  /** What a path holds in a mode, aliases followed. */
  const at = (path: string, mode: string): unknown => {
    let v = modeOf(tokens.get(path) as Token, mode).$value ?? tokens.get(path)?.$value;
    while (typeof v === 'string' && v.startsWith('{')) { const p = v.slice(1, -1).split('.').slice(1).join('.'); v = modeOf(tokens.get(p) as Token, mode).$value ?? tokens.get(p)?.$value; }
    return v;
  };
  const values: string[] = [], ratios: string[] = [], measured: string[] = [], words: string[] = [], pairs: string[] = [], thin: string[] = [];
  let printed = 0, checked = 0;
  for (const r of page.rows) {
    const t = tokens.get(r.path);
    if (!t) continue;
    if (Object.keys(t.$extensions?.prism3?.modes ?? {}).length > 0 && Object.keys(r.values).length !== MODES.length) thin.push(r.path);
    for (const [mode, cell] of Object.entries(r.values)) {
      const m = modeOf(t, mode);
      if (JSON.stringify(cell.value) !== JSON.stringify(m.$value ?? t.$value) || JSON.stringify(cell.literal) !== JSON.stringify(at(r.path, mode))) values.push(`${r.path} in ${mode}`);
      const want = m.contrast === undefined || m.against === 'self' ? [undefined, undefined, undefined] : [`${m.contrast}:1`, m.min ? `${m.min}:1` : undefined, m.against];
      if (JSON.stringify([cell.ratio, cell.floor, cell.against]) !== JSON.stringify(want)) ratios.push(`${r.path} in ${mode}: ${cell.ratio}, the file says ${want[0]}`);
      if (cell.ratio) printed++;
      const ground = !cell.against ? undefined : tokens.has(`color.${cell.against}`) ? at(`color.${cell.against}`, mode) : tokens.has(`core.palette.${cell.against}`) ? at(`core.palette.${cell.against}`, mode) : undefined;
      if (cell.ratio && solid(cell.literal) && solid(ground)) {
        checked++;
        const truth = contrast(cell.literal, ground);
        if (Math.abs(truth - parseFloat(cell.ratio)) > 0.011) measured.push(`${r.path} in ${mode}: prints ${cell.ratio}, ${cell.literal} on ${ground} is ${truth.toFixed(2)}:1`);
      }
    }
    const said = meta[r.tier]?.[r.tier === 'color' ? r.path.replace(/^color\./, '') : r.path] ?? {};
    if (r.type !== t.$type || !r.words.description || Object.entries(r.words).some(([k, v]) => JSON.stringify(v) !== JSON.stringify(said[k === 'description' ? '$description' : k]))) words.push(r.path);
    const contracts = (said.contrast_with ?? []) as { token: string; ratio: number; min: string }[];
    if (JSON.stringify(r.pairs) !== JSON.stringify(contracts.map((c) => ({ token: c.token, ratio: `${c.ratio}:1`, floor: c.min })))) pairs.push(r.path);
  }
  ok(thin.length === 0, `${brand} gives a token that varies a value in each mode`, some(thin));
  ok(values.length === 0, `${brand} resolves every value to what the file holds in that mode`, some(values));
  ok(printed >= 800 && ratios.length === 0, `${brand} prints each ratio the token file records (${printed}, floor 800)`, some(ratios));
  ok(checked >= 500 && measured.length === 0, `${brand} prints the ratio its two colors measure (${checked} solid pairs, floor 500)`, some(measured));
  ok(words.length === 0, `${brand}'s words are the engine's`, some(words));
  ok(pairs.length === 0, `${brand}'s contrast pairs are the ones ${brand}.ai.json names`, some(pairs));
  const text = JSON.stringify(page);
  const named = fixtures.filter((b) => text.includes(b));
  ok(named.length === 0, `${brand}'s rows name no brand the site doesn't host`, named.join(', '));
}

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
