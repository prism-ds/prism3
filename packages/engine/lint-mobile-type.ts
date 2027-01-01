/**
 * Prism3 — THE TOKEN CSS GIVES A PHONE THE PHONE TYPE SIZES, MEASURED IN CHROMIUM (#4152).
 *
 *   npx tsx packages/engine/lint-mobile-type.ts
 *
 * The shipped CSS held every fluid type style at its desktop size, at every width. `mobile.css` now restates each one
 * at its phone size under the owner's `@media (max-width: 767.98px)` (2026-12-22). This gate builds each brand's CSS
 * with the shipped build (`packages/tokens/sd.ship.mjs`, on the inputs `brand-css.ts` stages), puts it in a page and
 * reads the COMPUTED font size, line height, letter spacing, slant and weight of EVERY `type.*` style, static ones
 * included, so a style that must not move is held too.
 *
 * WIDTHS. 767, 768 and 1280 are the page's own viewport. A viewport set through Playwright is a whole number, so the
 * fractional ones are made the way a browser makes them, by dividing whole device pixels by the zoom:
 *   · 767.98, the query's own edge: a frame 998 device pixels wide at zoom 1.299513;
 *   · 767.27 and 768.18: windows of 767 and 768 at a device scale of 1.1, which is what browser zoom at 110% sets.
 * Each width is read back through `matchMedia` before anything is measured, so a run that did not reach its width fails.
 *
 * THEMES. In each width: the page with no `data-theme`, under a light and a dark system; a section on each
 * `data-theme`; and the page itself on each `data-theme`. ORDERS (at 767 and 768): the joined file; the blocks imported one by one as the
 * package README lists them; the themes reversed; and the two media blocks swapped, which the README says is the same.
 *
 * INDEPENDENCE (docs/34). ACTUAL is Chromium's computed style. EXPECTED is the canonical `<brand>.tokens.json`: each
 * style's desktop and phone px from `$extensions.prism3`, per mode, and its line height, tracking and weight through this
 * file's own alias walk. The build reads the projections, never that file's extensions. The switch (768) and the
 * widths are typed here.
 *
 * PLANTED BRANDS. No example brand re-sizes type in a mode, sets an upright mode over an italic base, or turns fluid type
 * off, so two brands made here do (`PLANTED`). Without them those rules would go unmeasured. A third has themes named
 * `mobile` and `reduced-motion`, the names of the two media blocks' files: each theme must keep its own file and its
 * rule in the joined CSS, beside the media block (#5791). It has a theme named `base` too, the name of the light
 * defaults' file: the theme must have its rule, and the defaults theirs once (#5806).
 *
 * MOTION ON A PHONE (Q-MH7 A, #1756). `planted-motion` points four presets elsewhere on phones. Its token CSS and its Tailwind
 * theme's variables are read at 767 and 768px, with and without reduced motion, as the computed `transition` of an element
 * that binds a preset, in every theme. EXPECTED is typed here (`MOTION`), in milliseconds and curves, from the steps' own
 * definitions, so neither stylesheet is its own oracle.
 *
 * MUTATIONS, each failing by name: `767.98px` written `767px` in `sd.ship.mjs` → `at 767.27px … font-size`; `768px` →
 * `at 768px … font-size`; `buildMobileMedia` returning no modes → `prism3 … data-theme=brand-b-light … font-style`;
 * mobile joined before the themes → `at 767px … data-theme=dark … font-size`; `mediaFile` returning the plain name →
 * `planted-names: the joined CSS has 0 [data-theme="mobile"] theme rules`, and the same for `reduced-motion`; `DEFAULTS`
 * written `'base'` → `planted-names: the joined CSS has 0 [data-theme="base"] theme rules` and `… 2 light default rules`;
 * `phone` left off `tree.ts`'s slots → `planted-motion … at 767px … surface computes 300ms`; `duration-reduced` left off them →
 * `… reduced motion … move computes 100ms`; the Tailwind theme's phone rule after its reduced one → `… reduced motion … surface computes 900ms`;
 * the rule under both queries left out of `sd.ship.mjs` → `… reduced motion … step computes cubic-bezier(0.2, 0, 0, 1)`;
 * `fileOf` returning `base` for that theme → `planted-names: the joined CSS has 0 light default rules`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brandCssInputs, buildBrandCss } from './brand-css';
import { tailwindThemeCss, webThemeHandoff } from './web-themes';
import { buildTree } from './tree';
import { brandTheme, type BrandInput } from './theme';
import { boundedEvaluate, EVAL_MS } from '@prism3/engine/shadcn-browser';

const here = dirname(fileURLToPath(import.meta.url));
const SHIP = resolve(here, '../tokens/sd.ship.mjs');
/** The example brands, typed: one that left `out/` fails to read rather than leaving the corpus unseen. */
const BRANDS = ['prism3', 'aurora', 'harbor', 'ref-legacy', 'ref-standard'];
/** The first width that is not a phone (owner, 2026-12-22). */
const SWITCH = 768;

/** The two media blocks' file names, typed. */
const MEDIA_NAMES = ['mobile', 'reduced-motion'];
/** The file a media block is in: the plain name belongs to a theme of that name, when the brand has one. */
const mediaPart = (name: string, modes: string[]): string => (modes.includes(name) ? `${name}.media` : name);

/** The theme file names: `base.css` is the light defaults', so a theme of that name has a dotted one. */
const themePart = (mode: string): string => (mode === 'base' ? 'base.theme' : mode);

const seed = { primary: { l: 0.55, c: 0.18, h: 285 }, neutral: { hue: 285, chroma: 0.01 } };
const PLANTED: Array<{ id: string; input: BrandInput; mobile: boolean }> = [
  // Dark re-sizes two styles, so the system-dark rule needs phone values of its own; two added modes: `plain` is
  // upright over an italic base, `open` opens the tracking.
  { id: 'planted-modes', mobile: true, input: { id: 'planted-modes', ...seed, modes: ['light', 'dark', 'hc-light', 'hc-dark'],
    customModes: [{ name: 'plain', base: 'light' }, { name: 'open', base: 'light' }],
    typography: { families: { display: 'Playfair Display', title: 'Playfair Display', body: 'Inter' }, italicDefault: ['display'] },
    modeLevers: { dark: { typeSizes: { display: { '2xl': 112, '3xl': 128 }, title: { '2xl': 36 } } }, plain: { italicDefault: [] }, open: { letterSpacings: { tight: 'normal' } } },
  } as unknown as BrandInput },
  { id: 'planted-static', mobile: false, input: { id: 'planted-static', ...seed, modes: ['light', 'dark'], typography: { responsive: { fluid: false } } } as unknown as BrandInput },
  // Three themes that take a file name the build uses itself: the two media blocks' and the light defaults'. Each re-sizes a style, so losing either also computes wrong.
  { id: 'planted-names', mobile: true, input: { id: 'planted-names', ...seed, modes: ['light', 'dark'],
    customModes: [...MEDIA_NAMES, 'base'].map((name) => ({ name, base: 'dark' })),
    modeLevers: Object.fromEntries([...MEDIA_NAMES, 'base'].map((name) => [name, { typeSizes: { title: { '2xl': 36 } } }])),
  } as unknown as BrandInput },
];

/** The planted phone presets (#1756), and what each binds to: `[preset, [ms, curve] from 768px, on a phone, then each one's
 *  reduced ms]`. `dark` runs at 0.8 times the pace, so its times are its own. Typed, never derived. */
const PHONE_MOTION = { presets: { step: { easing: 'spring.gentle' }, pop: { exit: { duration: 'duration.slow' } } },
  phonePresets: { surface: { duration: 'duration.long', easing: 'easing.calm' }, move: { duration: 'duration.instant' }, step: { duration: 'duration.fast', easing: 'easing.linear' }, pop: { duration: 'duration.slow' } } };
const SETTLE = 435, LINEAR = 'cubic-bezier(0, 0, 1, 1)';
const CALM = 'cubic-bezier(0.4, 0, 0.6, 1)', STANDARD = 'cubic-bezier(0.2, 0, 0, 1)', ENTER = 'cubic-bezier(0, 0, 0.2, 1)', EXIT = 'cubic-bezier(0.4, 0, 1, 1)';
type Play = { wide: [number, string]; phone: [number, string]; reduced: [number, number]; low?: [string, string] };
const MOTION = (pace: number): Record<string, Play> => {
  const low = (ms: number): number => Math.min(ms * pace, 100);
  return {
    surface: { wide: [300 * pace, ENTER], phone: [900 * pace, CALM], reduced: [low(300), low(900)] },
    // Its closing half isn't set, so it stays one step shorter than the opening: `slower`, then `normal`.
    'surface-exit': { wide: [200 * pace, EXIT], phone: [800 * pace, EXIT], reduced: [low(200), low(800)] },
    // On a spring from 768px, where the curve is the spring's own and isn't compared. Reduced motion puts the preset's own
    // curve in its place there (`low`), and a phone keeps the one the brand gave it.
    step: { wide: [SETTLE, ''], phone: [100 * pace, LINEAR], reduced: [100, low(100)], low: [STANDARD, LINEAR] },
    move: { wide: [200 * pace, STANDARD], phone: [50 * pace, STANDARD], reduced: [low(200), low(50)] },
    // This closing half is the brand's own, so a phone keeps it.
    'pop-exit': { wide: [500 * pace, EXIT], phone: [500 * pace, EXIT], reduced: [low(500), low(500)] },
    fade: { wide: [200 * pace, ENTER], phone: [200 * pace, ENTER], reduced: [low(200), low(200)] },
  };
};

type Node = Record<string, any>;
type Read = { size: number; line: number; track: number; slant: string; weight: number };
type Style = { path: string; css: string; at: (mode: string | null, phone: boolean) => Read };

/** Every type style of a canonical tree, with what it must compute to in a mode at a phone or a desktop width. */
const stylesOf = (tree: Node): { styles: Style[]; modes: string[]; root: string } => {
  const root = Object.keys(tree).find((k) => !k.startsWith('$'))!;
  const p3 = (n: Node): Node => n.$extensions?.prism3 ?? {};
  const modes = new Set<string>();
  const literal = (v: unknown, mode: string | null): number => {
    for (let hop = 0; hop < 20 && typeof v === 'string' && v.startsWith('{'); hop++) {
      const leaf = v.slice(1, -1).split('.').reduce<Node | undefined>((n, k) => n?.[k], tree);
      if (!leaf) throw new Error(`${v} resolves to nothing in the canonical tree`);
      v = (mode ? p3(leaf).modes?.[mode]?.$value : undefined) ?? leaf.$value;
    }
    return Number(v);
  };
  const styles: Style[] = [];
  const walk = (n: Node, path: string[]): void => {
    for (const m of Object.keys(p3(n).modes ?? {})) modes.add(m);
    if (n.$type === 'typography') {
      const dashed = path.join('-');
      // As the package README tells a consumer to apply a style: the shorthand, and the tracking role beside it.
      const role = String(n.$value.letterSpacing).slice(1, -1).replaceAll('.', '-');
      styles.push({
        path: path.slice(1).join('.'),
        css: `font:var(--${dashed});letter-spacing:calc(var(--${role})*1em)`,
        at: (mode, phone) => {
          const own = mode ? p3(n).modes?.[mode] : undefined;
          const value = own?.$value ?? n.$value, r = own?.responsive ?? p3(n).responsive;
          const size = r.fluid ? (phone ? r.min.px : r.max.px) : r.px;
          return { size, line: literal(value.lineHeight, mode) * size, track: literal(value.letterSpacing, mode) * size,
            slant: value.fontStyle ?? 'normal', weight: literal(value.fontWeight, mode) };
        },
      });
      return;
    }
    if ('$value' in n) return;
    for (const [k, v] of Object.entries(n)) if (!k.startsWith('$') && v && typeof v === 'object') walk(v, [...path, k]);
  };
  walk(tree[root], [root]);
  return { styles, modes: [...modes].sort(), root };
};

const failures: string[] = [];
let reads = 0, moved = 0, plays = 0;

/** The page: every style once with no theme of its own, then once in a section per theme. */
const pageOf = (css: string, styles: Style[], themes: string[]): string => {
  const probes = styles.map((s) => `<p style="${s.css}">x</p>`).join('');
  return `<!doctype html><html><head><style>${css}</style></head><body><div>${probes}</div>${themes.map((t) => `<section data-theme="${t}">${probes}</section>`).join('')}</body></html>`;
};
/** The viewport's width as `matchMedia` answers it, by bisection: the number the CSS query itself sees. Chromium lets a
 *  `min-width` match up to 1/64px (its layout unit) past the width, so that is taken off. */
const WIDTH = `(() => { let lo = 0, hi = 4096; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (matchMedia('(min-width:' + m + 'px)').matches) lo = m; else hi = m; } return lo - 1 / 64; })()`;
/** Per block (the unthemed one, then each section): each probe's computed values. `attr` sets the page's own theme first. */
const readBlocks = (attr: string | null): string => `(() => { const h = document.documentElement; ${attr ? `h.setAttribute('data-theme', '${attr}')` : `h.removeAttribute('data-theme')`};
  return JSON.stringify([...document.body.children].slice(0, ${attr ? 1 : 'undefined'}).map((b) => [...b.children].map((e) => { const s = getComputedStyle(e);
    return { size: parseFloat(s.fontSize), line: parseFloat(s.lineHeight), track: parseFloat(s.letterSpacing) || 0, slant: s.fontStyle, weight: Number(s.fontWeight) }; }))); })()`;

const PROPS: Array<[keyof Read, string]> = [['size', 'font-size'], ['line', 'line-height'], ['track', 'letter-spacing'], ['slant', 'font-style'], ['weight', 'font-weight']];
type Doc = { evaluate: (e: string) => Promise<unknown> };

const compare = (where: string, width: number, styles: Style[], mode: string | null, got: Read[]): void => {
  if (got.length !== styles.length) { failures.push(`${where}: read ${got.length} styles, expected ${styles.length}`); return; }
  styles.forEach((s, i) => {
    const want = s.at(mode, width < SWITCH);
    if (want.size !== s.at(mode, width >= SWITCH).size) moved++;
    reads++;
    // One line per style: its first difference names it, and a wrong size drags the line height and tracking with it.
    const off = PROPS.find(([k]) => (typeof want[k] === 'number' ? !(Math.abs((want[k] as number) - (got[i]![k] as number)) <= 0.02) : want[k] !== got[i]![k]));
    if (off) failures.push(`${where} ${s.path}: ${off[1]} computes ${got[i]![off[0]]}, expected ${want[off[0]]}`);
  });
};

type Brand = { id: string; styles: Style[]; themes: Array<[string, string | null]>; modes: string[]; joined: string; dir: string };

/** Reads one document at `width` in every theme it holds. `pages` also puts each theme on the page itself. */
const measure = async (doc: Doc, b: Brand, label: string, width: number, os: 'light' | 'dark', pages: boolean): Promise<void> => {
  const at = `${b.id} ${label} at ${width}px, system ${os},`;
  const real = await boundedEvaluate<number>(doc, WIDTH, `${at} width`);
  if (Math.abs(real - width) > 0.005) { failures.push(`${at} the viewport is ${real.toFixed(3)}px wide, so this width was not measured`); return; }
  const blocks = JSON.parse(await boundedEvaluate<string>(doc, readBlocks(null), `${at} type styles`)) as Read[][];
  if (blocks.length !== b.themes.length + 1) { failures.push(`${at} read ${blocks.length} blocks, expected ${b.themes.length + 1}`); return; }
  compare(`${at} no data-theme,`, width, b.styles, os === 'dark' && b.modes.includes('dark') ? 'dark' : null, blocks[0]!);
  b.themes.forEach(([theme, mode], i) => compare(`${at} data-theme=${theme},`, width, b.styles, mode, blocks[i + 1]!));
  if (pages) for (const [theme, mode] of b.themes) {
    const [own] = JSON.parse(await boundedEvaluate<string>(doc, readBlocks(theme), `${at} the page on ${theme}`)) as Read[][];
    compare(`${at} <html data-theme=${theme}>,`, width, b.styles, mode, own!);
  }
};

const tmp = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-mobile-type-'));
try {
  // ---- BUILD every brand's CSS with the shipped build ----
  const brands: Brand[] = [];
  const add = (id: string, tree: Node, mobile: boolean): void => {
    const { styles, modes } = stylesOf(tree);
    const inDir = join(tmp, id, 'in'), dir = join(tmp, id, 'out');
    mkdirSync(inDir, { recursive: true });
    for (const f of brandCssInputs(tree, id)) writeFileSync(join(inDir, f.name), f.text);
    const r = spawnSync(process.execPath, [SHIP, '--brand', id, '--in', inDir, '--out', dir], { encoding: 'utf8' });
    if (r.status !== 0) { failures.push(`${id}: the CSS build exited ${r.status}: ${(r.stderr || '').trim().split('\n').slice(-2).join(' ')}`); return; }
    if (existsSync(join(dir, id, `${mediaPart('mobile', modes)}.css`)) !== mobile) failures.push(`${id}: ${mediaPart('mobile', modes)}.css ${mobile ? 'is missing' : 'was written for a brand whose type is static'}`);
    if (mobile !== styles.some((s) => s.at(null, true).size !== s.at(null, false).size)) failures.push(`${id}: premise: the tree ${mobile ? 'has no' : 'has a'} style whose phone size differs`);
    const joined = readFileSync(join(dir, `${id}.css`), 'utf8');
    // A theme rule is the one that opens a line on its own selector: a media block's is nested, so indented.
    for (const m of modes) {
      const rules = joined.split('\n').filter((l) => l === `[data-theme="${m}"] {`).length;
      if (rules !== 1) failures.push(`${id}: the joined CSS has ${rules} [data-theme="${m}"] theme rules, expected 1`);
    }
    const defaults = joined.split('\n').filter((l) => l === ':root, [data-theme="light"] {').length;
    if (defaults !== 1) failures.push(`${id}: the joined CSS has ${defaults} light default rules, expected 1`);
    const reduced = joined.split('@media (prefers-reduced-motion: reduce)').length - 1;
    // A file with an added brand has a second one, for its `data-brand` rules (#4472).
    const blocks = modes.some((m) => !['dark', 'hc-light', 'hc-dark'].includes(m)) ? 2 : 1;
    if (reduced !== blocks) failures.push(`${id}: the joined CSS has ${reduced} reduced-motion blocks, expected ${blocks}`);
    brands.push({ id, styles, modes, themes: [['light', null], ...modes.map((m): [string, string] => [m, m])], joined, dir });
  };
  for (const id of BRANDS) add(id, JSON.parse(readFileSync(join(here, 'out', `${id}.tokens.json`), 'utf8')), true);
  for (const p of PLANTED) add(p.id, JSON.parse(JSON.stringify(buildTree(brandTheme(p.input)).tree)), p.mobile);
  // The planted brand's premises, so a lever that stopped reaching the tree cannot leave its rule unmeasured.
  const planted = brands.find((b) => b.id === 'planted-modes');
  const differs = (mode: string, k: keyof Read): boolean => !!planted?.styles.some((s) => s.at(mode, true).size !== s.at(mode, false).size && s.at(mode, true)[k] !== s.at(null, true)[k]);
  for (const [mode, k] of [['dark', 'size'], ['plain', 'slant'], ['open', 'track']] as const)
    if (!differs(mode, k)) failures.push(`planted-modes: premise: no fluid style differs from light in ${mode} by ${k} on a phone`);

  // ---- MEASURE ----
  const { chromium } = await import('playwright');
  const phoneMotion = async (): Promise<void> => {
    const tree = JSON.parse(JSON.stringify(buildTree(brandTheme({ id: 'planted-motion', ...seed, modes: ['light', 'dark'], motionPersonality: PHONE_MOTION, modeLevers: { dark: { tempo: 'snappy' } } } as unknown as BrandInput)).tree)) as Node;
    const root = Object.keys(tree).find((k) => !k.startsWith('$'))!, names = Object.keys(MOTION(1));
    // The Tailwind theme gives a curve a variable only where a phone or a spring needs one.
    const eased = (sheet: string, p: string): boolean => sheet !== 'the Tailwind theme' || p === 'step' || p === 'surface';
    const token = (p: string): string => `--${root}-motion-preset-${p}`;
    // The Tailwind theme's motion doesn't vary by mode, and a browser skips its `@theme` block: an element binds the variable.
    const sheets: Array<[string, string, string[], (p: string) => string]> = [
      ['the token CSS', buildBrandCss(tree), ['light', 'dark'], (p) => `transition:opacity var(${token(p)}-duration) var(${token(p)}-easing)`],
      ['the token CSS composite', buildBrandCss(tree), ['light', 'dark'], (p) => `transition:var(${token(p)}-transition)`],
      ['the Tailwind theme', tailwindThemeCss(webThemeHandoff(tree, 'planted-motion')), ['light'], (p) => `transition-duration:var(--motion-duration-${p});${eased('the Tailwind theme', p) ? `transition-timing-function:var(--motion-ease-${p})` : ''}`],
    ];
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage();
      for (const [sheet, css, themes, style] of sheets) {
        // A spring has no composite: DTCG's `transition` can't hold one.
        const presets = names.filter((p) => p !== 'step' || !sheet.endsWith('composite'));
        await page.setContent(`<!doctype html><html><head><style>${css}</style></head><body>${themes.map((t) => `<section data-theme="${t}">${presets.map((p) => `<p style="${style(p)}">x</p>`).join('')}</section>`).join('')}</body></html>`);
        for (const width of [767, 768]) for (const reduced of [false, true]) {
          await page.setViewportSize({ width, height: 800 });
          await page.emulateMedia({ colorScheme: 'light', reducedMotion: reduced ? 'reduce' : 'no-preference' });
          const got = JSON.parse(await boundedEvaluate<string>(page, `JSON.stringify([...document.querySelectorAll('section')].map((s) => [...s.children].map((e) => { const c = getComputedStyle(e); return [parseFloat(c.transitionDuration) * 1000, c.transitionTimingFunction]; })))`, `${sheet} motion`)) as Array<Array<[number, string]>>;
          themes.forEach((theme, t) => presets.forEach((p, i) => {
            const play = MOTION(theme === 'dark' ? 0.8 : 1)[p]!, phone = width < SWITCH;
            const want = reduced ? play.reduced[phone ? 1 : 0] : (phone ? play.phone : play.wide)[0], curve = (reduced && play.low ? play.low[phone ? 1 : 0] : (phone ? play.phone : play.wide)[1]);
            const [ms, ease] = got[t]![i]!, at = `planted-motion ${sheet} at ${width}px${reduced ? ', reduced motion' : ''}, ${theme},`;
            plays++;
            if (Math.abs(ms - want) > 0.5) failures.push(`${at} ${p} computes ${Math.round(ms)}ms, expected ${want}ms`);
            if (curve && eased(sheet, p) && ease !== curve) failures.push(`${at} ${p} computes ${ease}, expected ${curve}`);
          }));
        }
      }
    } finally { await browser.close(); }
  };
  const main = await chromium.launch();
  const zoomed = await chromium.launch({ args: ['--force-device-scale-factor=1.1'] });
  try {
    await Promise.all(brands.map(async (b) => {
      const page = await main.newPage();
      const html = (css: string): string => pageOf(css, b.styles, b.themes.map(([t]) => t));
      await page.setContent(html(b.joined));
      for (const width of [767, 768, 1280]) {
        await page.setViewportSize({ width, height: 800 });
        for (const os of ['light', 'dark'] as const) {
          await page.emulateMedia({ colorScheme: os });
          await measure(page, b, 'joined CSS', width, os, os === 'light');
        }
      }
      // The same blocks, imported one by one.
      const part = (name: string): string => { const f = join(b.dir, b.id, `${name}.css`); return existsSync(f) ? readFileSync(f, 'utf8') : ''; };
      const [mobile, reduced] = MEDIA_NAMES.map((n) => mediaPart(n, b.modes)) as [string, string];
      const orders: Array<[string, string[]]> = [
        ['blocks in README order', ['base', ...b.modes.map(themePart), mobile, reduced]],
        ['blocks, themes reversed', ['base', ...b.modes.map(themePart).reverse(), mobile, reduced]],
        ['blocks, media swapped', ['base', ...b.modes.map(themePart), reduced, mobile]],
      ];
      for (const [label, names] of orders) {
        await page.setContent(html(names.map(part).join('\n')));
        for (const width of [767, 768]) {
          await page.setViewportSize({ width, height: 800 });
          for (const os of ['light', 'dark'] as const) { await page.emulateMedia({ colorScheme: os }); await measure(page, b, label, width, os, false); }
        }
      }
      // 767.98: the edge itself, in a zoomed frame.
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.emulateMedia({ colorScheme: 'light' });
      const zoom = 1.299513;
      await page.setContent(`<iframe style="border:0;height:600px;zoom:${zoom};width:${998 / zoom}px"></iframe>`);
      const frame = page.frames()[1]!;
      await frame.setContent(html(b.joined));
      await measure(frame, b, 'joined CSS', 767.98, 'light', true);
      await page.close();
      // Browser zoom: the window is whole device pixels, so the viewport is not a whole number.
      const context = await zoomed.newContext({ viewport: null });
      const zp = await context.newPage();
      const cdp = await context.newCDPSession(zp);
      const { windowId } = await cdp.send('Browser.getWindowForTarget');
      await zp.setContent(html(b.joined));
      for (const [bound, width] of [[767, 767.27], [768, 768.18]] as const) {
        await cdp.send('Browser.setWindowBounds', { windowId, bounds: { width: bound, height: 800 } });
        await zp.waitForFunction(`Math.abs(visualViewport.width - ${width}) < 0.03`, undefined, { timeout: 5000 }).catch(() => {});
        for (const os of ['light', 'dark'] as const) { await zp.emulateMedia({ colorScheme: os }); await measure(zp, b, 'joined CSS', width, os, false); }
      }
      await context.close();
    }));
  } finally {
    // Bounded, as every read is (#4657): a browser that does not close in time is left to the process's exit.
    const closed = Promise.all([main.close(), zoomed.close()]).catch(() => {});
    await Promise.race([closed, new Promise((r) => { setTimeout(r, EVAL_MS).unref(); })]);
  }
  await phoneMotion();
  if (brands.length !== BRANDS.length + PLANTED.length) failures.push(`measured ${brands.length} brands, expected ${BRANDS.length + PLANTED.length}`);
  if (!moved) failures.push('no style measured has a phone size that differs from its desktop size, so nothing was proved');

  if (failures.length) {
    console.error(`✗ mobile type: ${failures.length} failure(s) over ${reads} computed styles`);
    for (const f of failures.slice(0, 40)) console.error(`    ${f}`);
    if (failures.length > 40) console.error(`    … and ${failures.length - 40} more`);
    console.error('\n  Fix: a wrong size near 768px is the query in sd.ship.mjs; a wrong slant or size in one data-theme is that mode\'s\n' +
      '  file from `buildMobileMedia` (emit-dtcg-overlay.ts), or mobile.css joined before a theme block.');
    process.exitCode = 1;
  } else {
    console.log(`✓ mobile type — ${reads} computed type styles over ${brands.length} brands (${PLANTED.length} planted), at 767, 767.27, 767.98, 768, 768.18 and 1280px, ` +
      `each the canonical tree's phone size, line height and letter spacing below ${SWITCH}px and its desktop ones from ${SWITCH}px, in every theme and import order; ${plays} presets' motion on a phone, from 768px and under reduced motion.`);
  }
} finally { rmSync(tmp, { recursive: true, force: true }); }
