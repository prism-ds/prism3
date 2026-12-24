/**
 * Prism3 — BRAND AND COLOR MODE SWITCH SEPARATELY IN THE TOKEN CSS, MEASURED IN CHROMIUM (#4472, docs/47 §3 step 8).
 *
 *   npx tsx packages/engine/lint-brand-css.ts
 *
 * In a file with an added brand, `data-brand` picks the brand and `data-theme` the color mode, each on any element at any
 * depth: an element that sets either one takes its nearest brand in its nearest mode. This gate builds each brand file's CSS with
 * the shipped build (`packages/tokens/sd.ship.mjs`, on the inputs `brand-css.ts` stages), nests elements in a page and
 * reads the computed custom properties of every one.
 *
 * EXPECTED (docs/34). Which brand and mode an element should show comes from `walker`, a plain walk down its ancestors that
 * shares nothing with the selectors. What that brand and mode look like is read off a page that asks for the pair by its
 * old name, `<html data-theme="brand-b-dark">`, under the same media: rules `check-package.mjs` holds to the engine's
 * tree. And for the house brand every color is read a second way, from the Figma emission (`out/figma/prism3`), which
 * the CSS build never opens: a `data-brand` and `data-theme` pair shows what Figma shows for that brand and mode.
 *
 * WHAT IS NESTED. Every page state (each brand or none, by each mode or none, the old names and names this file doesn't
 * know included) around every section state, each holding two more levels; then random trees up to six deep.
 *
 * MEDIA. A light and a dark system, reduced motion, and a phone. The first reads every name that differs between any two
 * brand and mode pairs. The other two read the names that medium moves, and one name that tells every pair apart.
 *
 * On a phone an element with an unknown `data-theme` is skipped: it takes the house brand's type in today's rules too (#5953).
 *
 * ORDER. The joined file, then its blocks imported one by one with the themes reversed.
 *
 * LANGUAGE (#5510, owner decision Q-RC12 A). The house file with Arabic on, and a one-brand file with it: `lang="ar"` takes the
 * Arabic type, and another language inside it goes back, whatever theme, brand and width is nearest. EXPECTED is typed here,
 * from the table the owner approved on #5510 (`SPOKEN`), and read as the computed font of a styled element.
 *
 * PLANTED FILES. `three` holds a recorded brand and two plain modes beside the file's own brand, one started from dark.
 * `no-dark` has Dark off and a mode started from dark, so one brand has a dark and the file's own doesn't.
 *
 * MUTATIONS, each failing by name. In `sd.ship.mjs`: drop the first selector of `brandSelectors` → `<data-brand=night> …
 * <data-theme=dark> shows night-light, expected night`; drop `:not(:where(${anyTheme}))` from the third → an old name
 * loses to the mode above it; one `:scope` fewer in the system rule → `system dark … shows light, expected dark`; the
 * light default without its brand → `phone: <html data-brand=brand-b> … --pds3-type-display-sm-max`; no brand rule in
 * `buildReduced` → `reduced motion … --prism-motion-duration-normal`; no brand loop in `buildMobile` → `phone …
 * --pds3-type-…`. In `buildBrandScope`: leave the radius leaves out → `--prism-radius-sm`; skip the alias closure →
 * `--prism-motion-preset-fade-duration`. For LANGUAGE, in `sd.ship.mjs`: no BACK rule → `<html lang=ar> <div lang=en>`; one
 * `:lang()` in place of three → `<html data-brand=brand-b lang=ar>`; no `scripts.` twin of a mode's overlay → `lang=ar in
 * data-theme=brand-b-light … weight`; ON as strong everywhere as in a brand's part → `an app's own override`; its last selector dropped → `<html data-brand=brand-b lang=ar> <div data-theme=dark>`; no twin of the phone sizes → `phone …`; `[lang]` left out of ON → `<html> <div lang=ar>`.
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brandCssInputs, buildBrandCss } from './brand-css';
import EXAMPLE_BRANDS_JSON from './schema/example-brands.json';
import { buildTree } from './tree';
import { brandTheme, type BrandInput } from './theme';
import { boundedEvaluate, EVAL_MS } from '@prism3/engine/shadcn-browser';

const here = dirname(fileURLToPath(import.meta.url));
const SHIP = resolve(here, '../tokens/sd.ship.mjs');
const FIGMA = resolve(here, 'out/figma/prism3');

/** A brand file under test, typed: each `data-brand`, and the old `data-theme` name that shows its appearance alone. The
 *  first is the file's own brand. An appearance a brand hasn't is left out, and shows its light. */
type Pairs = Record<string, Record<string, string>>;
const all = (prefix: string): Record<string, string> => Object.fromEntries(['light', 'dark', 'hc-light', 'hc-dark'].map((a) => [a, `${prefix}${a}`]));
type Case = { id: string; tree: () => unknown; pairs: Pairs };

const seed = { primary: { l: 0.55, c: 0.18, h: 285 }, neutral: { hue: 285, chroma: 0.01 } };
const color = (h: number) => ({ l: 0.5, c: 0.12, h });
const planted = (input: unknown) => () => JSON.parse(JSON.stringify(buildTree(brandTheme(input as BrandInput)).tree)) as unknown;
const HARBOR = { tempo: 'relaxed', radius: 2, density: 'spacious', shadow: { softness: 2 }, families: { display: 'Playfair Display' } };
const CASES: Case[] = [
  { id: 'prism3', tree: () => JSON.parse(readFileSync(join(here, 'out/prism3.tokens.json'), 'utf8')) as unknown, pairs: { prism3: all(''), 'brand-b': all('brand-b-') } },
  { id: 'three', pairs: { three: all(''), harbor: all('harbor-'), promo: { ...all('promo-'), light: 'promo' }, night: { ...all('night-'), dark: 'night' } },
    tree: planted({ id: 'three', ...seed, modes: ['light', 'dark', 'hc-light', 'hc-dark'],
      brandColors: [{ name: 'harbor-primary', oklch: color(190) }, { name: 'promo-primary', oklch: color(25) }, { name: 'night-primary', oklch: color(130) }],
      customModes: [{ name: 'harbor-light', base: 'light', brand: 'harbor' }, { name: 'harbor-dark', base: 'dark', brand: 'harbor' }, { name: 'promo', base: 'light' }, { name: 'night', base: 'dark' }],
      modePalettes: Object.fromEntries([['harbor-light', 'harbor'], ['harbor-dark', 'harbor'], ['promo', 'promo'], ['night', 'night']].map(([m, b]) => [m, { primary: `${b}-primary` }])),
      modeLevers: { 'harbor-light': HARBOR, 'harbor-dark': HARBOR, promo: { italicDefault: ['display'], tempo: 'snappy' } } }) },
  { id: 'no-dark', pairs: { 'no-dark': { light: 'light' }, night: { light: 'night-light', dark: 'night' } },
    tree: planted({ id: 'no-dark', ...seed, modes: ['light'], brandColors: [{ name: 'night-primary', oklch: color(130) }],
      customModes: [{ name: 'night', base: 'dark' }], modePalettes: { night: { primary: 'night-primary' } } }) },
];

/** What an element sets: a `data-brand` and a `data-theme`, or neither. */
type State = { brand: string | null; theme: string | null };
const label = (s: State): string => [s.brand && `data-brand=${s.brand}`, s.theme && `data-theme=${s.theme}`].filter(Boolean).join(' ') || 'plain';

/** The old name whose page each element of a chain (the page first) should look like: the walk down its ancestors. */
const walker = (pairs: Pairs): ((chain: State[], systemDark: boolean) => string) => {
  const own = Object.keys(pairs)[0]!;
  const old = new Map(Object.entries(pairs).flatMap(([b, m]) => Object.entries(m).map(([a, name]) => [name, [b, a]] as [string, [string, string]])));
  const appearances = new Set(Object.values(pairs).flatMap((m) => Object.keys(m)));
  const look = (b: string, a: string): string => pairs[b]![a] ?? pairs[b]!.light!;
  return (chain, systemDark) => {
    const page = systemDark && chain[0]!.theme === null && 'dark' in pairs[own]! ? 'dark' : 'light';
    let brand: string | null = null, mode: string | null = null, now = look(own, page);
    for (const s of chain) {
      const b = s.brand !== null && s.brand in pairs ? s.brand : null;
      const [oldBrand, oldMode] = (s.theme !== null && old.get(s.theme)) || [own, s.theme !== null && appearances.has(s.theme) ? s.theme : null];
      brand = b ?? brand;
      mode = oldMode ?? mode;
      // An added brand's old name picks both on its own element. With no brand picked, a mode the file's own brand hasn't
      // sets nothing, as it always has. Otherwise a mode takes the nearest brand, and a brand the nearest mode.
      if (oldMode !== null && oldBrand !== own) now = look(oldBrand, oldMode);
      else if (brand === null && oldMode !== null && !(oldMode in pairs[own]!)) continue;
      else if (oldMode !== null || b !== null) now = look(brand ?? own, mode ?? page);
    }
    return now;
  };
};

const failures: string[] = [];
let reads = 0;
type Page = { evaluate: (e: string) => Promise<unknown>; setContent: (h: string) => Promise<unknown>; emulateMedia: (m: object) => Promise<unknown>; setViewportSize: (s: { width: number; height: number }) => Promise<unknown>; close: () => Promise<unknown> };
type Medium = { name: string; os: 'light' | 'dark'; reduced: boolean; width: number };
const DESKTOP = 1280, PHONE = 390;
const BASE: Medium = { name: 'system light', os: 'light', reduced: false, width: DESKTOP };
const MEDIA: Medium[] = [BASE, { ...BASE, name: 'system dark', os: 'dark' }, { ...BASE, name: 'reduced motion', reduced: true }, { ...BASE, name: 'reduced motion, system dark', os: 'dark', reduced: true },
  { ...BASE, name: 'phone', width: PHONE }, { ...BASE, name: 'phone, system dark', os: 'dark', width: PHONE }];

/** Sets the page to each state in turn and reads `names` off the page and every element in it, in tree order. */
const read = (states: State[], names: string[]): string => `(() => { const h = document.documentElement, names = ${JSON.stringify(names)};
  const set = (e, k, v) => (v === null ? e.removeAttribute(k) : e.setAttribute(k, v));
  return JSON.stringify(${JSON.stringify(states)}.map((s) => { set(h, 'data-brand', s.brand); set(h, 'data-theme', s.theme);
    return [h, ...document.querySelectorAll('i')].map((e) => { const c = getComputedStyle(e); return names.map((n) => c.getPropertyValue(n)); }); })); })()`;

type El = { state: State; children: El[] };
const html = (e: El): string => `<i${e.state.brand === null ? '' : ` data-brand="${e.state.brand}"`}${e.state.theme === null ? '' : ` data-theme="${e.state.theme}"`}>${e.children.map(html).join('')}</i>`;
/** Every element's chain of states from the page down, in tree order. */
const chains = (els: El[], above: State[]): State[][] => els.flatMap((e) => [[...above, e.state], ...chains(e.children, [...above, e.state])]);

const measure = async (page: Page, id: string, css: string, pairs: Pairs, order: string, m: Medium): Promise<void> => {
  const pageOf = (els: El[]): string => `<!doctype html><html><head><style>${css}</style></head><body>${els.map(html).join('')}</body></html>`;
  const shown = walker(pairs);
  const olds = [...new Set(Object.values(pairs).flatMap((m) => Object.values(m)))];
  const own = Object.values(pairs)[0]!;
  const brands: Array<string | null> = [null, ...Object.keys(pairs), 'unknown'];
  const themes: Array<string | null> = [null, ...new Set(['light', ...Object.keys(own), ...Object.values(pairs).flatMap((m) => Object.keys(m)), ...olds]), 'unknown'];
  const states: State[] = brands.flatMap((brand) => themes.map((theme) => ({ brand, theme })));
  // Fixed seed: the same trees on every run.
  let n = 4472;
  const pick = <T>(xs: readonly T[]): T => { n = (n * 1103515245 + 12345) & 0x7fffffff; return xs[(n >> 8) % xs.length]!; };
  const sections: El[] = states.map((state) => ({ state, children: [{ state: pick(states), children: [{ state: pick(states), children: [] }] }] }));
  const deep = (d: number): El => ({ state: pick(states), children: d > 1 ? [deep(d - 1)] : [] });
  const trees: El[] = Array.from({ length: 200 }, () => deep(3 + Math.abs(n) % 4));

  const names = [...new Set([...css.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]!))];
  const at = async (m: Medium): Promise<void> => { await page.emulateMedia({ colorScheme: m.os, reducedMotion: m.reduced ? 'reduce' : 'no-preference' }); await page.setViewportSize({ width: m.width, height: 800 }); };
  const looksIn = async (m: Medium): Promise<Map<string, string[]>> => {
    await at(m);
    await page.setContent(pageOf([]));
    const got = JSON.parse(await boundedEvaluate<string>(page, read(olds.map((theme) => ({ brand: null, theme })), names), `${id} ${m.name} old names`)) as string[][][];
    return new Map(olds.map((o, i) => [o, got[i]![0]!]));
  };
  const base = await looksIn(BASE);
  const differs = names.map((_, i) => i).filter((i) => new Set([...base.values()].map((v) => v[i])).size > 1);
  // One name that differs between every two pairs, to say which pair an element shows.
  const tell = differs.filter((i) => new Set([...base.values()].map((v) => v[i])).size === new Set([...base.values()].map((v) => JSON.stringify(v))).size)[0];
  if (tell === undefined || new Set([...base.values()].map((v) => JSON.stringify(v))).size !== olds.length) { failures.push(`${id}: premise: no one name tells the ${olds.length} brand and mode pairs apart`); return; }

  // `three` is where every kind of value a brand can change does change, so each kind is measured.
  if (id === 'three') for (const kind of ['color', 'type', 'radius', 'shadow', 'control', 'motion'])
    if (!differs.some((i) => names[i]!.startsWith(`--prism-${kind}-`))) failures.push(`three: premise: no ${kind} value differs between its brands`);

  const looks = await looksIn(m);
  const moved = names.map((_, i) => i).filter((i) => olds.some((o) => looks.get(o)![i] !== base.get(o)![i]));
  if ((m.reduced || m.width === PHONE) && !moved.length) { failures.push(`${id} ${m.name}: premise: the medium moves no name`); return; }
  const check = m.reduced || m.width === PHONE ? [tell, ...moved.filter((i) => i !== tell)] : [tell, ...differs.filter((i) => i !== tell)];
  const run = async (els: El[], pages: State[], which: number[]): Promise<void> => {
    await page.setContent(pageOf(els));
    const got = JSON.parse(await boundedEvaluate<string>(page, read(pages, which.map((i) => names[i]!)), `${id} ${m.name}`)) as string[][][];
    const below = chains(els, []);
    pages.forEach((p, pi) => {
      const all = [[p], ...below.map((c) => [p, ...c])];
      if (got[pi]!.length !== all.length) { failures.push(`${id} ${m.name}: read ${got[pi]!.length} elements, expected ${all.length}`); return; }
      all.forEach((chain, ci) => {
        // #5953: on a phone, a `data-theme` this file doesn't know takes the house brand's type, before `data-brand` too.
        if (m.width === PHONE && chain.some((s) => s.theme === 'unknown')) return;
        const want = shown(chain, m.os === 'dark'), values = got[pi]![ci]!;
        reads += which.length;
        const off = which.findIndex((i, k) => looks.get(want)![i] !== values[k]);
        if (off < 0) return;
        const as = olds.find((o) => looks.get(o)![tell] === values[0]);
        failures.push(`${id} ${order} ${m.name}: <html ${label(p)}>${chain.slice(1).map((s) => ` > <${label(s)}>`).join('')} ${as !== want ? `shows ${as ?? 'no pair'}, expected ${want}`
          : `shows ${want}, but ${names[which[off]!]} is ${values[off]!.slice(0, 60) || 'unset'}, expected ${looks.get(want)![which[off]!]!.slice(0, 60)}`}`);
      });
    });
  };
  // Every name on every state, inside a plain page, a page on each brand alone, a dark one and two picked ones. Then every
  // page state and the deep trees with the telling name alone, which no media rule but the system's dark can change.
  await run(sections, [states[0]!, ...Object.keys(pairs).map((brand) => ({ brand, theme: null })), { brand: null, theme: 'dark' }, pick(states), pick(states)], check);
  if (m.reduced || m.width === PHONE) return;
  await run(sections, states, [tell]);
  await run(trees, [states[0]!, ...Array.from({ length: 5 }, () => pick(states))], [tell]);
};

/** The house brand's colors in Figma: each brand by appearance, `--pds3-color-…` → 8-bit rgba, aliases followed through `brand`. */
const figmaColors = (): Map<string, Map<string, string>> => {
  type V = { name: string; value: { r: number; g: number; b: number; a: number }; alias: { name: string } | null; aliasOpacity?: number };
  const vars = (f: string): Map<string, V> => new Map((JSON.parse(readFileSync(join(FIGMA, f), 'utf8')).variables as V[]).map((v) => [v.name, v]));
  const palette = vars('core.palette.json'), out = new Map<string, Map<string, string>>();
  for (const brand of ['prism3', 'brand-b']) {
    const layer = vars(`brand.${brand}.json`);
    for (const a of ['light', 'dark', 'hc-light', 'hc-dark']) {
      const roles = vars(`color.${a}.json`), colors = new Map<string, string>();
      for (const [name, role] of roles) {
        // A wash holds its fill at an opacity, which the emission's own value doesn't carry: not a color to compare here.
        let v: V | undefined = role, seen = false;
        for (let hop = 0; v && hop < 8; hop++) { seen ||= v.aliasOpacity !== undefined && v.aliasOpacity !== null; if (!v.alias) break; v = roles.get(v.alias.name) ?? layer.get(v.alias.name) ?? palette.get(v.alias.name); }
        if (!v) { failures.push(`figma: ${name} in ${a} points at nothing`); continue; }
        if (!seen) colors.set(`--${name.replaceAll('/', '-')}`, [v.value.r, v.value.g, v.value.b].map((x) => Math.round(x * 255)).concat(Math.round(v.value.a * 255)).join(' '));
      }
      out.set(`${brand} ${a}`, colors);
    }
  }
  return out;
};
const againstFigma = async (page: Page, css: string): Promise<number> => {
  const want = figmaColors();
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  // The brand on the page and the mode on a section inside it, then the other way around.
  const names = [...new Set([...want.values()].flatMap((m) => [...m.keys()]))];
  await page.setContent(`<!doctype html><html><head><style>${css}</style></head><body><section><b></b></section></body></html>`);
  const READ = `(() => { const p = document.documentElement, s = document.querySelector('section'), b = document.querySelector('b'), names = ${JSON.stringify(names)}, out = {};
    const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgba = (c) => { const m = /^rgba?\\(([^)]*)\\)$/.exec(c); if (!m) return c; const [r, g, bl, a = '1'] = m[1].split(/[\\s,/]+/).filter(Boolean); return [r, g, bl].map((x) => Math.round(Number(x))).concat(Math.round(Number(a) * 255)).join(' '); };
    for (const pair of ${JSON.stringify([...want.keys()])}) for (const [outer, inner, how] of [['brand', 'theme', 'brand outside'], ['theme', 'brand', 'mode outside']]) {
      const [brand, theme] = pair.split(' '), v = { brand, theme };
      for (const e of [p, s]) { e.removeAttribute('data-brand'); e.removeAttribute('data-theme'); }
      p.setAttribute('data-' + outer, v[outer]); s.setAttribute('data-' + inner, v[inner]);
      out[pair + ', ' + how] = names.map((n) => { b.style.color = 'var(' + n + ')'; return rgba(getComputedStyle(b).color); });
    } return JSON.stringify(out); })()`;
  const got = JSON.parse(await boundedEvaluate<string>(page, READ, 'prism3 against Figma')) as Record<string, string[]>;
  let compared = 0;
  for (const [key, values] of Object.entries(got)) {
    const colors = want.get(key.split(', ')[0]!)!;
    names.forEach((n, i) => {
      if (!colors.has(n)) return;
      compared++;
      const a = colors.get(n)!.split(' ').map(Number), b = values[i]!.split(' ').map(Number);
      if (b.length !== 4 || a.some((x, k) => !(Math.abs(x - b[k]!) <= 1))) failures.push(`prism3 ${key}: ${n} computes ${values[i]}, Figma shows ${colors.get(n)}`);
    });
  }
  return compared;
};

/**
 * LANGUAGE. Each page as `[outer, inner]` attributes and what its text should show: a script, and the brand whose weights and
 * faces it takes. Two styles tell everything apart: `body.md.default` moves in size, line and face, and `title.lg.max` in
 * those, its weight (700, or 400 in Brand B), its slant and its phone size too.
 */
type Spoken = { size: [string, string]; line: [string, string]; title: Record<string, string> };
const SPOKEN: Record<'latin' | 'arabic', Spoken> = {
  latin: { size: ['28px', '24px'], line: ['32.2px', '27.6px'], title: { prism3: '700 normal DM Sans', 'brand-b': '400 italic Instrument Serif' } },
  arabic: { size: ['32px', '28px'], line: ['46.4px', '40.6px'], title: { prism3: '700 normal Noto Sans Arabic', 'brand-b': '400 normal Noto Sans Arabic' } },
};
const BODY = { latin: '16px 24px 400 normal Inter 0px', arabic: '18px 26.1px 400 normal Noto Sans Arabic 0px' };
const PAGES: Array<[string, string, 'latin' | 'arabic', 'prism3' | 'brand-b', boolean?]> = [
  ['', '', 'latin', 'prism3', true], ['lang=en', '', 'latin', 'prism3', true], ['lang=ar', '', 'arabic', 'prism3', true], ['lang=ar-EG', '', 'arabic', 'prism3', true], ['lang=fa', '', 'latin', 'prism3', true],
  ['', 'lang=ar', 'arabic', 'prism3', true], ['lang=ar', 'lang=en', 'latin', 'prism3', true], ['lang=ar', 'data-theme=dark', 'arabic', 'prism3', true], ['data-theme=dark', 'lang=ar', 'arabic', 'prism3', true],
  ['data-theme=brand-b-light', '', 'latin', 'brand-b'], ['data-theme=brand-b-light', 'lang=ar', 'arabic', 'brand-b'], ['lang=ar', 'data-theme=brand-b-light', 'arabic', 'brand-b'],
  ['data-theme=brand-b-dark', 'lang=ar data-theme=light', 'arabic', 'prism3'], ['lang=ar data-theme=brand-b-light', 'lang=en', 'latin', 'brand-b'],
  ['data-brand=brand-b lang=ar', 'data-theme=dark', 'arabic', 'brand-b'], ['data-brand=brand-b', 'data-theme=dark lang=ar', 'arabic', 'brand-b'],
  ['data-brand=brand-b lang=ar', '', 'arabic', 'brand-b'], ['data-brand=brand-b data-theme=dark', 'lang=ar', 'arabic', 'brand-b'], ['data-brand=brand-b lang=ar', 'data-brand=prism3', 'arabic', 'prism3'], ['data-brand=brand-b lang=ar', 'lang=en', 'latin', 'brand-b'],
];
const spoken = async (page: Page, css: string, root: string, one: boolean): Promise<number> => {
  const attrs = (s: string): string => s.split(' ').filter(Boolean).map((a) => ` ${a.replace('=', '="')}"`).join('');
  let compared = 0;
  for (const [medium, width, at] of [['desktop', DESKTOP, 0], ['phone', PHONE, 1]] as const) for (const os of ['light', 'dark'] as const) {
    await page.setViewportSize({ width, height: 800 });
    await page.emulateMedia({ colorScheme: os, reducedMotion: 'no-preference' });
    for (const [outer, inner, script, brand, shared] of PAGES) {
      if (one && !shared) continue;
      await page.setContent(`<!doctype html><html${attrs(outer)}><head><style>${css}
        b { font: var(--${root}-type-body-md-default); letter-spacing: calc(var(--${root}-core-font-letter-spacing-role-normal) * 1em); }
        i { font: var(--${root}-type-title-lg-max); letter-spacing: calc(var(--${root}-core-font-letter-spacing-role-snug) * 1em); }</style></head><body><div${attrs(inner)}><b>x</b><i>x</i></div></body></html>`);
      const [body, title] = JSON.parse(await boundedEvaluate<string>(page, `JSON.stringify(['b', 'i'].map((s) => { const c = getComputedStyle(document.querySelector(s)), px = (v) => v === 'normal' ? '0px' : v;
        return [c.fontSize, c.lineHeight, c.fontWeight, c.fontStyle, c.fontFamily.split(',')[0].replace(/"/g, ''), px(c.letterSpacing)].join(' '); }))`, 'the page in a language')) as [string, string];
      const want = SPOKEN[script], spacing = script === 'arabic' ? '0px' : at ? '-0.24px' : '-0.28px';
      const where = `${medium}, system ${os}: <html${outer ? ` ${outer}` : ''}>${inner ? ` <div ${inner}>` : ''}`;
      compared += 2;
      if (body !== BODY[script]) failures.push(`${where}: body text shows ${body}, expected ${BODY[script]}`);
      const full = `${want.size[at]} ${want.line[at]} ${want.title[brand]} ${spacing}`;
      if (title !== full) failures.push(`${where}: a title shows ${title}, expected ${full}`);
    }
  }
  // An app's own override, as the package's README gives it, after the import: it wins in either language, on a page that sets a
  // brand too.
  await page.setViewportSize({ width: DESKTOP, height: 800 });
  for (const [outer, body] of [['', '40px'], ['lang=ar', '30px'], ...(one ? [] : [['data-brand=brand-b', '40px'], ['data-brand=brand-b lang=ar', '30px']])] as [string, string][]) {
    await page.setContent(`<!doctype html><html${attrs(outer)}><head><style>${css}
      :root, :root:not([data-theme]), [data-theme] { --${root}-type-body-md-default: 400 40px/1 serif; } ${one ? ':root:lang(ar)' : ':root:lang(ar), [data-brand]:lang(ar):lang(ar):lang(ar)'} { --${root}-type-body-md-default: 400 30px/1 serif; } b { font: var(--${root}-type-body-md-default); }</style></head><body><b>x</b></body></html>`);
    const got = await boundedEvaluate<string>(page, `getComputedStyle(document.querySelector('b')).fontSize`, 'an override');
    compared++;
    if (got !== body) failures.push(`<html${outer ? ` ${outer}` : ''}> with an app's own override and its :root:lang(ar): body text shows ${got}, expected ${body}`);
  }
  return compared;
};

const tmp = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-brand-css-gate-'));
try {
  const { chromium } = await import('playwright');
  // Several browsers, because the pages of one share its renderer thread.
  const browsers = await Promise.all(Array.from({ length: 4 }, () => chromium.launch()));
  let next = 0;
  let figma = 0, languages = 0;
  const house = () => EXAMPLE_BRANDS_JSON.prism3 as unknown as BrandInput & { typography: object };
  const arabic = (more: object) => { const b = structuredClone(house()); return { ...b, ...more, typography: { ...b.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } } } as unknown as BrandInput; };
  try {
    await Promise.all([['two', arabic({}), false], ['one', arabic({ customModes: [], brands: undefined, modeLevers: undefined, modePalettes: undefined, overrides: undefined, surfaces: { light: { base: 'white' } } }), true]].map(async ([, input, one]) => {
      const page = await browsers[next++ % browsers.length]!.newPage() as unknown as Page;
      try { const n = await spoken(page, buildBrandCss(buildTree(brandTheme(input as BrandInput)).tree), 'pds3', one as boolean); languages += n; } finally { await page.close(); }
    }));
    await Promise.all(CASES.map(async (c) => {
      const inDir = join(tmp, c.id, 'in'), out = join(tmp, c.id, 'out');
      mkdirSync(inDir, { recursive: true });
      for (const f of brandCssInputs(c.tree(), c.id)) writeFileSync(join(inDir, f.name), f.text);
      const failed = await promisify(execFile)(process.execPath, [SHIP, '--brand', c.id, '--in', inDir, '--out', out]).then(() => null, (e: { stderr?: string; message: string }) => e);
      if (failed) { failures.push(`${c.id}: the CSS build failed: ${(failed.stderr || failed.message).trim().split('\n').slice(-2).join(' ')}`); return; }
      const joined = readFileSync(join(out, `${c.id}.css`), 'utf8');
      const part = (name: string): string => { const f = join(out, c.id, `${name}.css`); return existsSync(f) ? readFileSync(f, 'utf8') : ''; };
      const modes = [...new Set(Object.values(c.pairs).flatMap((m) => Object.values(m)))].filter((m) => m !== 'light').sort();
      const blocks = ['base', ...modes.reverse(), 'mobile', 'reduced-motion'].map(part).join('\n');
      const withPage = async (go: (p: Page) => Promise<void>): Promise<void> => { const p = await browsers[next++ % browsers.length]!.newPage() as unknown as Page; try { await go(p); } finally { await p.close(); } };
      await Promise.all([
        ...MEDIA.map((m) => withPage((p) => measure(p, c.id, joined, c.pairs, 'joined CSS,', m))),
        ...[MEDIA[1]!, MEDIA[3]!, MEDIA[5]!].map((m) => withPage((p) => measure(p, c.id, blocks, c.pairs, 'blocks, themes reversed,', m))),
        ...(c.id === 'prism3' ? [withPage(async (p) => { figma = await againstFigma(p, joined); })] : []),
      ]);
    }));
  } finally {
    // Bounded, as every read is (#4657): a browser that does not close in time is left to the process's exit.
    await Promise.race([Promise.all(browsers.map((b) => b.close())).catch(() => {}), new Promise((r) => { setTimeout(r, EVAL_MS).unref(); })]);
  }
  if (languages !== 238 && !failures.length) failures.push(`${languages} texts were read in a language, not the 238 the pages hold`);
  if (figma < 1000 && !failures.length) failures.push(`only ${figma} colors were compared with Figma's, so that arm proved nothing`);
  if (failures.length) {
    console.error(`✗ brand CSS: ${failures.length} failure(s) over ${reads} computed values`);
    for (const f of failures.slice(0, 40)) console.error(`    ${f}`);
    if (failures.length > 40) console.error(`    … and ${failures.length - 40} more`);
    console.error('\n  Fix: an element that shows the wrong pair is `brandSelectors` in sd.ship.mjs; a right pair with one wrong name is\n' +
      '  `buildBrandScope` (emit-dtcg-overlay.ts), or the media rule for that medium.');
    process.exitCode = 1;
  } else {
    console.log(`✓ brand CSS — ${reads} computed values over ${CASES.length} files (${CASES.length - 1} planted): every element shows its nearest brand in its nearest mode, ` +
      `nested up to six deep, in a light and a dark system, with reduced motion and on a phone, in both import orders; and ${figma} house-brand colors are the ones Figma shows. And ${languages} texts take the page's language: Arabic type under lang=ar, and back again inside it.`);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
