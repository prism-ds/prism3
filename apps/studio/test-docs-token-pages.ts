/**
 * The docs site's token pages show every token a hosted brand ships, once, with the value and the ratio its file holds in
 * each mode (#5983).
 *
 *   npx tsx apps/studio/test-docs-token-pages.ts
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is `docs-tokens.mjs`, read as the pages it draws. The
 * oracle is `packages/engine/out/<brand>.tokens.json`, walked here with this file's own code: no row, resolver or list of
 * the subject's is read. The modes and the pages' sections are typed here. The rows' data has its own test
 * (`test-docs-tokens.ts`); `test-docs-route.ts` checks that every link resolves.
 *
 * Mutations this fails by name: one sentence for all modes → `… says of each role what the engine says in each mode`;\n * capitals read from the wrong field → `… samples have their style's faces, slant, underline and capitals`; a gradient\n * built from its stops → `… draws each gradient as the engine's CSS has it`; a text sample drawn on the page's color → `… stand on the color their ratio names`;
 * a name's break left out of the count → `… says how many tokens it shows`; the dark cell drawn from the light value → `prism3 shows each color as its file has it, in
 * each mode`; a ratio left off → `prism3 prints every ratio its file records for a role`; a section not drawn → `prism3's
 * pages show every token, once`; a composite value not written out → `prism3 writes every value out`; a sample using a
 * name that doesn't exist → `prism3's samples name real tokens`; the switch pointing at the wrong brand → `… switches brand`.
 */
import { readFileSync } from 'node:fs';
import { createServer, get } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDocs } from './docs-route.mjs';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine/out');
const BRANDS = ['prism3', 'aurora', 'harbor'];
const MODES = [['light', 'Light'], ['dark', 'Dark'], ['hc-light', 'High contrast light'], ['hc-dark', 'High contrast dark']] as const;
const PAGES: Record<string, [string, string[]]> = {
  color: ['Color', ['Palette', 'Text and icons', 'Surfaces', 'Borders', 'Controls', 'Over a page or a picture', 'Inverse', 'Gradients', 'Using them']],
  type: ['Type', ['Text styles', 'Faces', 'Scale', 'Using them']],
  space: ['Space and size', ['Space', 'Control height', 'Marks and icons', 'Layout', 'Pixel steps', 'Using them']],
  shape: ['Shape', ['Corners', 'Lines', 'Shadows', 'Blur and opacity', 'Using them']],
  motion: ['Motion', ['Presets', 'Durations', 'Easings', 'Springs', 'Time steps', 'Using them']],
};
/** A second brand Prism3's file carries as an example, and the brands the site doesn't host. */
const GUEST = 'brand-b';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};
const some = (l: string[]): string => `${l.length}: ${l.slice(0, 5).join('; ')}`;

const server = createServer((q, r) => { if (!serveDocs(q, r)) { r.writeHead(418); r.end(); } });
await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
const port = (server.address() as AddressInfo).port;
const page = (path: string): Promise<{ status: number; body: string }> => new Promise((done, fail) => get({ port, path, agent: false }, (r) => { const c: Buffer[] = []; r.on('data', (d) => c.push(d)); r.on('end', () => done({ status: r.statusCode ?? 0, body: Buffer.concat(c).toString('utf8') })); }).on('error', fail));

type Mode = { $value?: unknown; contrast?: number; against?: string };
type Token = { $type: string; $value: unknown; $extensions?: { prism3?: Mode & { modes?: Record<string, Mode> } } };
const words = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

try {
  for (const brand of BRANDS) {
    const file = JSON.parse(readFileSync(join(OUT, `${brand}.tokens.json`), 'utf8'));
    const root = String(file.$extensions.prism3.root);
    const tokens = new Map<string, Token>();
    const walk = (node: Record<string, unknown>, path: string[]): void => { if ('$value' in node) { tokens.set(path.join('.'), node as unknown as Token); return; } for (const [k, v] of Object.entries(node)) if (!k.startsWith('$') && v && typeof v === 'object') walk(v as Record<string, unknown>, [...path, k]); };
    walk(file[root], []);
    const at = (path: string, mode: string): unknown => { const t = tokens.get(path); const v = t?.$extensions?.prism3?.modes?.[mode]?.$value ?? t?.$value; const to = typeof v === 'string' ? /^\{[^.}]+\.(.+)\}$/.exec(v)?.[1] : undefined; return to ? at(to, mode) : v; };

    const address = (name: string, b = brand): string => `${name}${b === 'prism3' ? '' : `-${b}`}.html`;
    const drawn = new Map<string, string[]>();
    const texts: string[] = [];
    let all = '';
    for (const [name, [title, listed]] of Object.entries(PAGES)) {
      // Gradients are opt-in: a brand that ships none has no such section.
      const sections = listed.filter((x) => x !== 'Gradients' || [...tokens.keys()].some((p) => p.startsWith('gradient.')));
      const { status, body } = await page(`/docs/foundations/${address(name)}`);
      const main = /<main[\s\S]*?<\/main>/.exec(body)?.[0] ?? '';
      all += main;
      const h2s = [...main.matchAll(/<h2 id="[^"]+">([^<]*)<\/h2>/g)].map((m) => m[1]);
      ok(status === 200 && main.includes(`<h1>${title}</h1>`) && JSON.stringify(h2s) === JSON.stringify(sections), `${brand}'s ${title} page has its sections, in order`, `${status}: ${h2s.join(', ')}`);
      const said = Number(/<li>Tokens <b>(\d+)<\/b>/.exec(main)?.[1]);
      const here = [...main.matchAll(/<tr id="[^"]+"><td>|<li><span class="sw /g)].length;
      ok(said === here && here > 0, `${brand}'s ${title} page says how many tokens it shows`, `says ${said}, shows ${here}`);
      const others = BRANDS.filter((b) => b !== brand).every((b) => new RegExp(`<li class="brands">Brand .*<a href="${address(name, b)}">${b}</a>`, 'i').test(main));
      ok(others && new RegExp(`<li class="brands">Brand .*<b aria-current="true">${brand}</b>`, 'i').test(main), `${brand}'s ${title} page says which brand it shows, and switches brand`);
      ok(new RegExp(`<a href="\\.\\./foundations/${name}\\.html" aria-current="${brand === 'prism3' ? 'page' : 'true'}">`).test(body), `${brand}'s ${title} page is the current one in the rail`);
      for (const [, row] of main.replaceAll('<wbr>', '').matchAll(/<tr id="[^"]+"><td>([\s\S]*?)<\/tr>/g)) { const path = /^<code>([^<]+)<\/code>/.exec(row)?.[1] ?? '?'; drawn.set(path, [...(drawn.get(path) ?? []), row]); }
      for (const [, name_, list] of main.matchAll(/<h3>([^<]+)<\/h3><ul class="ramp">([\s\S]*?)<\/ul>/g)) for (const [, step, hex] of list.matchAll(/<\/span>([\w-]+)<small>(#[0-9a-f]+)<\/small>/g)) {
        const path = `core.palette.${name_ === 'Single colors' ? '' : `${name_.toLowerCase().replace(' ', '-')}.`}${step}`;
        drawn.set(path, [...(drawn.get(path) ?? []), '']);
        if (at(path, 'light') !== hex) texts.push(`${path}: ${hex}, the file says ${at(path, 'light')}`);
      }
    }
    ok(texts.length === 0, `${brand}'s ramps print each step as its file has it`, some(texts));
    const want = [...tokens.keys()].filter((p) => !p.split('.').some((k) => k.startsWith(`${GUEST}-`)));
    const missing = want.filter((p) => !drawn.has(p)), extra = [...drawn.keys()].filter((p) => !want.includes(p)), twice = [...drawn].filter(([, r]) => r.length > 1).map(([p]) => p);
    ok(want.length >= 850 && missing.length + extra.length + twice.length === 0, `${brand}'s pages show every token, once (${want.length}, floor 850)`, `missing ${some(missing)} · extra ${some(extra)} · twice ${some(twice)}`);

    const colors: string[] = [], ratios: string[] = [];
    let cells = 0, printed = 0;
    for (const p of want.filter((x) => x.startsWith('color.'))) {
      const row = drawn.get(p)?.[0] ?? '', t = tokens.get(p) as Token;
      for (const [mode, label] of MODES) {
        const cell = new RegExp(`<td data-label="${label}"><div>([\\s\\S]*?)</div></td>`).exec(row)?.[1] ?? '';
        const value = at(p, mode); cells++;
        if (!cell.includes(`<code>${value}</code>`) || !cell.includes(String(value), cell.indexOf('style='))) colors.push(`${p} in ${label}: ${words(cell)}, the file says ${value}`);
        const own = t.$extensions?.prism3, m = mode === 'light' ? own : own?.modes?.[mode] ?? own;
        if (m?.contrast !== undefined && m.against !== 'self') { printed++; if (!cell.includes(`<small>${m.contrast}:1`)) ratios.push(`${p} in ${label}: ${words(cell)}, the file says ${m.contrast}:1`); }
        else if (/\d:1/.test(cell)) ratios.push(`${p} in ${label} prints a ratio its file doesn't record`);
      }
    }
    ok(cells >= 1000 && colors.length === 0, `${brand} shows each color as its file has it, in each mode (${cells} cells, floor 1000)`, some(colors));
    ok(printed >= 800 && ratios.length === 0, `${brand} prints every ratio its file records for a role (${printed}, floor 800)`, some(ratios));

    const plain = want.filter((p) => /^(space|radius|size|border-width|blur|breakpoint|container|motion\.duration|core\.dimension|core\.font\.size)\b/.test(p));
    const off = plain.filter((p) => !words((drawn.get(p)?.[0] ?? '').split('</td>')[1] ?? '').startsWith(String(at(p, 'light'))));
    ok(plain.length >= 100 && off.length === 0, `${brand} prints each length and time as its file has it (${plain.length}, floor 100)`, some(off));
    // Everything but a color, a text style and a shadow: each number and name in the file's value is in the row's value cell.
    const deep = (v: unknown): unknown => { const to = typeof v === 'string' ? /^\{[^.}]+\.(.+)\}$/.exec(v)?.[1] : undefined; if (to) return deep(at(to, 'light')); if (Array.isArray(v)) return v.map(deep); return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v; };
    const leaves = (v: unknown): string[] => (v && typeof v === 'object' ? Object.values(v).flatMap(leaves) : [String(v)]);
    const cellsOf = (p: string): string[] => (drawn.get(p)?.[0] ?? '').split('</td>').slice(1).map(words);
    const other = want.filter((p) => !/^(color|shadow|core\.palette)\./.test(p) && tokens.get(p)?.$type !== 'typography');
    // A gradient stop's position is written as a percentage.
    const shownAs = (p: string): string[] => (p.startsWith('gradient.') ? (deep(at(p, 'light')) as { color: string; position: number }[]).flatMap((s) => [s.color, `${s.position * 100}%`]) : leaves(deep(at(p, 'light'))));
    const unsaid = other.filter((p) => !shownAs(p).every((x) => (cellsOf(p)[0] ?? '').includes(x)));
    ok(other.length >= 200 && unsaid.length === 0, `${brand} prints every other value as its file has it (${other.length}, floor 200)`, some(unsaid.map((p) => `${p}: ${cellsOf(p)[0]}`)));

    const styles = want.filter((p) => tokens.get(p)?.$type === 'typography');
    const misset = styles.filter((p) => {
      const v = deep(at(p, 'light')) as { fontFamily: string | string[]; fontWeight: number; lineHeight: number };
      const px = (tokens.get(p)?.$extensions?.prism3 as { sizePx?: number } | undefined)?.sizePx;
      const set = cellsOf(p)[0] ?? '';
      return !(set.startsWith([v.fontFamily].flat()[0]) && set.includes(` ${px}px, weight ${v.fontWeight}, line ${v.lineHeight},`));
    });
    ok(styles.length >= 40 && misset.length === 0, `${brand} sets each text style in its file's face, size, weight and line (${styles.length}, floor 40)`, some(misset.map((p) => `${p}: ${cellsOf(p)[0]}`)));

    const shades = want.filter((p) => p.startsWith('shadow.'));
    const unshaded = shades.flatMap((p) => MODES.filter(([mode, label]) => {
      const cell = new RegExp(`<td data-label="${label}"><div>([\\s\\S]*?)</div></td>`).exec(drawn.get(p)?.[0] ?? '')?.[1] ?? '';
      const layers = [deep(at(p, mode))].flat() as { color: string; offsetY: string; blur: string }[];
      return !layers.every((l) => words(cell).includes(`${l.offsetY} ${l.blur}`) && words(cell).includes(l.color));
    }).map(([, label]) => `${p} in ${label}`));
    ok(shades.length >= 3 && unshaded.length === 0, `${brand} draws each shadow as its file has it, in each mode (${shades.length}, floor 3)`, some(unshaded));

    // What a row says of its token is true of every mode it shows: the engine's sentence for that mode, named where the
    // modes' sentences differ, and no floor in it that the mode's ratio doesn't clear.
    type Said = Token & { $description?: string; $extensions?: { prism3?: { modes?: Record<string, { description?: string }>; fallbackStack?: string[]; css?: string } } };
    const bare = (s: string): string => s.replace(/[`\s]/g, '').toLowerCase();
    const unsaidModes: string[] = [], unmet: string[] = [];
    let varying = 0, floors = 0;
    for (const p of want.filter((x) => x.startsWith('color.'))) {
      const t = tokens.get(p) as Said;
      const of = (mode: string): string => (t.$extensions?.prism3?.modes?.[mode]?.description ?? t.$description ?? '').replace(/^`[^`]+` — /, '');
      const cell = bare(words((drawn.get(p)?.[0] ?? '').split('</td>')[0]));
      const differ = new Set(MODES.map(([mode]) => of(mode))).size > 1;
      if (differ) varying++;
      for (const [mode, label] of MODES) {
        const named = MODES.filter(([m]) => of(m) === of(mode)).map(([, l]) => l).join(', ');
        if (!cell.includes(bare(differ ? `${named}: ${of(mode)}` : of(mode)))) unsaidModes.push(`${p} in ${label}`);
        const own = t.$extensions?.prism3 as Mode & { modes?: Record<string, Mode> };
        const ratio = (mode === 'light' ? own : own.modes?.[mode] ?? own).contrast;
        for (const [, floor] of of(mode).matchAll(/clears ([\d.]+):1/g)) if (ratio !== undefined) { floors++; if (ratio < Number(floor)) unmet.push(`${p} in ${label}: says ${floor}:1, measures ${ratio}:1`); }
      }
    }
    ok(varying >= 50 && unsaidModes.length === 0, `${brand} says of each role what the engine says in each mode (${varying} differ by mode, floor 50)`, some(unsaidModes));
    ok(floors >= 100 && unmet.length === 0, `${brand}'s sentences name no floor their mode misses (${floors}, floor 100)`, some(unmet));

    // A text style's sample is set as its file has it: the faces with their fallbacks, slant, underline and capitals.
    const styleOf = (row: string): string => (/<span style="([^"]*)">/.exec(row)?.[1] ?? '').replace(/&#39;|&#x27;/g, "'");
    const family = (v: unknown): string[] => { const to = typeof v === 'string' ? /^\{[^.}]+\.(.+)\}$/.exec(v)?.[1] : undefined; if (!to) return []; const t = tokens.get(to) as Said | undefined; return t?.$extensions?.prism3?.fallbackStack ?? family(t?.$value); };
    let cased = 0;
    const unset = styles.filter((p) => {
      const raw = at(p, 'light') as { fontFamily: string; textCase?: string; textDecoration?: string; fontStyle?: string };
      const css = styleOf(drawn.get(p)?.[0] ?? '');
      if (raw.textCase) cased++;
      const faces = [...[deep(raw.fontFamily)].flat() as string[], ...family(raw.fontFamily)].map((f) => (/\s/.test(f) ? `'${f}'` : f)).join(',');
      return !(css.includes(` ${faces};`) && css.startsWith(`font:${raw.fontStyle ?? 'normal'} `)
        && css.includes(`text-transform:${raw.textCase}`) === Boolean(raw.textCase) && css.includes(`text-decoration:${raw.textDecoration}`) === Boolean(raw.textDecoration));
    });
    ok(cased >= 3 && unset.length === 0, `${brand}'s samples have their style's faces, slant, underline and capitals (${cased} in capitals, floor 3)`, some(unset.map((p) => `${p}: ${styleOf(drawn.get(p)?.[0] ?? '')}`)));

    // A gradient is written and drawn as the engine's own CSS for it.
    const gradients = want.filter((p) => p.startsWith('gradient.'));
    const redrawn = gradients.filter((p) => {
      const css = (tokens.get(p) as Said).$extensions?.prism3?.css ?? '';
      const row = drawn.get(p)?.[0] ?? '';
      return !(css && row.includes(`<code>${css}</code>`) && row.includes(`style="background:${css}"`));
    });
    ok(redrawn.length === 0, `${brand} draws each gradient as the engine's CSS has it (${gradients.length})`, some(redrawn));

    // A text or border sample stands on the color its ratio was measured against: measured again here, by WCAG's formula.
    const lum = (hex: string): number => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0);
    const misplaced: string[] = [];
    let measured = 0;
    for (const [p, [row]] of drawn) for (const m of (row ?? '').matchAll(/<span class="sw (?:ink|edge)" style="background:(#[0-9a-f]{6});(?:border-)?color:(#[0-9a-f]{6})" aria-hidden="true">(?:Aa)?<\/span><span class="val">(?:(?!<\/span>)[\s\S])*?<small>([\d.]+):1/g)) {
      const [hi, lo] = [lum(m[1]), lum(m[2])].sort((x, y) => y - x);
      measured++;
      if (Math.abs((hi + 0.05) / (lo + 0.05) - Number(m[3])) > 0.02) misplaced.push(`${p}: ${m[2]} on ${m[1]} is not ${m[3]}:1`);
    }
    ok(measured >= 300 && misplaced.length === 0, `${brand}'s text and border samples stand on the color their ratio names (${measured}, floor 300)`, some(misplaced));

    const bad = /\[object|undefined|NaN|\{\{|null/.exec(all);
    ok(!bad, `${brand} writes every value out`, bad ? `${bad[0]} near ${words(all.slice(Math.max(0, bad.index - 200), bad.index + 40))}` : '');
    const css = [...all.matchAll(/<pre tabindex="0"><code>([\s\S]*?)<\/code><\/pre>/g)].flatMap((m) => [...m[1].matchAll(/var\(--([\w-]+)\)/g)].map((x) => x[1]));
    const names = new Set([...tokens.keys()].map((p) => `${root}-${p.replace(/\./g, '-')}`));
    const unreal = css.filter((n) => !names.has(n));
    ok(css.length >= 10 && unreal.length === 0, `${brand}'s samples name real tokens (${css.length}, floor 10)`, unreal.join(', '));
    ok(!all.includes(GUEST), `${brand}'s pages don't name a second brand's modes`);
  }
} finally { server.close(); }

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
