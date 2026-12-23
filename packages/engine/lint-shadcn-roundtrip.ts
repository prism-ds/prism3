/**
 * Prism3 — EVERY SHADCN `oklch()` IS THE EMITTED COLOR, THROUGH THE BROWSER (#2997 gate 2).
 *
 *   npx tsx packages/engine/lint-shadcn-roundtrip.ts
 *
 * The projector writes `oklch()` (Q2997.14 A), converted from the emitted hex with `color.ts`. This gate proves each one
 * lands back on the brand's own 8-bit color, in every brand, mode and variable, so the format change loses nothing.
 * It reads two files per brand: `shadcn/<brand>.css` (`emit-shadcn.ts`) and `tailwind/<brand>.theme.css`
 * (`emit-tailwind.ts`, #2997 PR 3), whose `:root` and `.dark` carry the same variables. Gate 5 (`check:shadcn`)
 * proves a Tailwind utility reads each variable; this gate proves the variable holds the brand's color in that mode.
 *
 * INDEPENDENCE (docs/34). Both sides avoid the projector's code:
 *   · ACTUAL — Chromium parses the emitted `oklch()` and paints it on a canvas (`shadcn-browser.ts`); alpha is read
 *     from the raw paint, the color from the same value forced opaque, so premultiplication cannot blur a channel.
 *   · EXPECTED — the role's value in `<brand>.tokens.json`, the full tree with its per-mode `$extensions`, resolved
 *     by this file's own alias walk and color parser. The projector reads the handoff (`base` + `dark.overlay`)
 *     instead, so the two read different files by different code.
 * The role for each variable is the map's claim; gate 4 holds that claim, and this gate holds the value.
 *
 * SHADOWS (#4355). The Tailwind theme also sets `--shadow-<rung>-value` in `:root` and `.dark`. Each is set as a
 * `box-shadow` in Chromium and read back from the computed style (`page.shadows`): per layer, inset, the four lengths
 * in px and the color painted on the canvas. EXPECTED is the `shadow.<rung>` value in `<brand>.tokens.json` for that
 * mode, through the same alias walk (`expectedRaw`) and color parser as the colors, never `emit-tailwind.ts`'s
 * `shadowCss` or the handoff it reads. The rung for each variable is `EXPECTED_SHADOWS`, typed in this gate, never
 * read from `TAILWIND_SHADOWS` (the emitter's map): a gate that took the rung from the map would move with it, so two
 * rungs swapped there would pass. The map is read once, to fail if it names a rung this table doesn't, or drops one.
 *
 * MUTATIONS: round L to two places in `emit-shadcn.ts` and this fails `prism3 light popover: #e9e9e9 → #eaeaea` (or a
 * neighbor) by name. Swap the modes in `emit-tailwind.ts` (light variables in `.dark`) and this fails
 * `prism3 tailwind light background: …` by name. Swap only the shadow variables (`shadows('dark')` in `:root`,
 * `shadows('light')` in `.dark`) and this fails `prism3 tailwind light shadow-xs-value layer 1: alpha 26 → 8` (or a
 * neighbor) by name. Write one rung from another (`shadow-md-value` from `shadow.lg`) and this fails
 * `prism3 tailwind light shadow-md-value layer 1: lengths 0 2 4 -2 → 0 3 6 -3` by name. Swap two rungs in the map
 * (`'shadow-md': 'shadow.lg'` and `'shadow-lg': 'shadow.md'` in `projections/tailwind.ts`) and this fails
 * `prism3 tailwind light shadow-md-value layer 1: lengths 0 2 4 -2 → 0 3 6 -3` by name, as the emitted file then
 * draws `lg` under `shadow-md`. Add a rung to the map only and this fails `TAILWIND_SHADOWS names shadow-3xl, which
 * EXPECTED_SHADOWS does not` by name. Skip the arm and this fails `shadow arm read 0 theme modes, expected 10`.
 *
 * [REDUCED] (#4752, owner decisions 2026-12-03: option A). Each motion preset's `duration-<preset>` utility (and
 * `duration-<preset>-exit`) must slow to the preset's `duration-reduced` when the user asks for reduced motion, through
 * the class names a consumer already writes. Measured, not read: each brand's two web themes are put in front of the
 * pinned stock `@tailwindcss/cli` (4.3.3, `packages/tokens`) as a consumer would load them, compiled, and each utility's
 * computed `transition-duration` is read in Chromium with `reducedMotion` emulated, first `no-preference` (the preset's
 * `duration`), then `reduce` (its `duration-reduced`, the exit half's own under `exit`). Two consumers per brand:
 *   · `tailwind` — the theme file imported after Tailwind, as `apps/studio/README.md` tells a consumer to.
 *   · `shadcn` — the registry item written into a stylesheet the way `npx shadcn add` 4.23.0 writes one
 *     (`shadcnConsumerCss`): `cssVars.theme` into `@theme inline`, `cssVars.light` into `:root`, `cssVars.dark` into
 *     `.dark`, and the item's `css` after them as plain CSS, its `@media` unlayered. That shape was confirmed by running
 *     the shadcn 4.23.0 CLI on the generated item (the evidence is on the #4752 PR); the CLI is not a dependency here.
 * EXPECTED is each preset in `<brand>.tokens.json`, listed from the tree (never from `TAILWIND_MOTION`) and resolved by
 * this file's `expectedRaw`. A premise fails a brand whose every reduced duration equals its full one, since a theme with
 * no reduced-motion rule at all would then pass.
 * MUTATIONS (#4752): drop the `@media` rule from `tailwindThemeCss` and this fails `[REDUCED] prism3 tailwind:
 * duration-fade under reduce computes 0.2s, not motion.preset.fade.duration-reduced (100ms)` by name; drop it from the
 * registry item's `css` and it fails the same line under `prism3 shadcn`; write the duration rows as literals again and
 * both consumers fail it.
 * Make `boundedEvaluate` in `shadcn-browser.ts` return `page.evaluate(expr)` unraced and this fails `#4657: an evaluate
 * that never resolves did not fail by name within its 1500 ms bound` by name, at its own guard rather than hanging.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emitShadcn, handoffBrands } from './emit-shadcn.ts';
import { emitTailwind } from './emit-tailwind.ts';
import { SHADCN_COLOR_VARS } from './projections/shadcn.ts';
import { TAILWIND_SHADOWS } from './projections/tailwind.ts';
import { boundedEvaluate, launchShadcnBrowser, openShadcnPage } from './shadcn-browser.ts';
import { isEntry } from './entry-point';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(here, 'out');

type Node = { $value?: unknown; $extensions?: { prism3?: { modes?: Record<string, { $value?: unknown }> } } };

/** The role's emitted value in `mode`, from the full tree, aliases followed: a string, or a composite as stored. */
export const expectedRaw = (root: string, tree: Record<string, unknown>, role: string, mode: 'light' | 'dark'): unknown => {
  const at = (path: string): Node | undefined => {
    let n: unknown = tree;
    for (const k of path.split('.')) n = n && typeof n === 'object' ? (n as Record<string, unknown>)[k] : undefined;
    return n as Node | undefined;
  };
  const first = at(role);
  if (!first) throw new Error(`${role} is not in the tree`);
  let v: unknown = mode === 'dark' ? (first.$extensions?.prism3?.modes?.dark?.$value ?? first.$value) : first.$value;
  for (let hop = 0; hop < 16; hop++) {
    const m = typeof v === 'string' ? /^\{([^}]+)\}$/.exec(v) : null;
    if (!m) return v;
    const path = m[1]!.startsWith(`${root}.`) ? m[1]!.slice(root.length + 1) : m[1]!;
    v = at(path)?.$value;
  }
  throw new Error(`${role}: alias chain too deep`);
};

/** The role's emitted value in `mode` as a string (a color). */
export const expectedValue = (root: string, tree: Record<string, unknown>, role: string, mode: 'light' | 'dark'): string =>
  String(expectedRaw(root, tree, role, mode));

/** A DTCG dimension (`"4px"`, `"0.25rem"` or `{ value, unit }`) in CSS px, the unit Chromium computes. */
export const expectedPx = (d: unknown): number => {
  const o = d && typeof d === 'object' ? d as { value?: unknown; unit?: unknown } : null;
  const [n, unit] = o ? [Number(o.value), String(o.unit)] : (() => {
    const m = /^(-?[0-9.]+)(px|rem)?$/.exec(String(d).trim());
    if (!m) throw new Error(`unreadable emitted dimension ${JSON.stringify(d)}`);
    return [Number(m[1]), m[2] ?? 'px'];
  })();
  if (unit === 'px') return n;
  if (unit === 'rem') return n * 16;
  throw new Error(`unreadable emitted dimension ${JSON.stringify(d)}`);
};

/** Each Tailwind shadow variable the theme sets per mode, and the brand role it must hold: Tailwind's rung names on the
 *  left (`shadow-<rung>-value`, the per-mode variable `--shadow-<rung>` reads), the engine's on the right. Typed here
 *  from Tailwind's default shadow scale, never read from `TAILWIND_SHADOWS` (#4355 review). */
export const EXPECTED_SHADOWS: Readonly<Record<string, string>> = {
  'shadow-xs-value': 'shadow.xs',
  'shadow-sm-value': 'shadow.sm',
  'shadow-md-value': 'shadow.md',
  'shadow-lg-value': 'shadow.lg',
  'shadow-xl-value': 'shadow.xl',
  'shadow-2xl-value': 'shadow.2xl',
};

type ExpectedLayer = { color: unknown; offsetX: unknown; offsetY: unknown; blur: unknown; spread: unknown; inset?: boolean };

/** `#rrggbb[aa]` or `rgb[a](…)` as [r, g, b, alpha byte]. */
export const expectedRgba = (value: string): [number, number, number, number] => {
  const hx = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})?$/i.exec(value.trim());
  if (hx) return [parseInt(hx[1]!, 16), parseInt(hx[2]!, 16), parseInt(hx[3]!, 16), hx[4] ? parseInt(hx[4], 16) : 255];
  const fn = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+)\s*)?\)$/.exec(value.trim());
  if (fn) return [Number(fn[1]), Number(fn[2]), Number(fn[3]), fn[4] === undefined ? 255 : Math.round(Number(fn[4]) * 255)];
  throw new Error(`unreadable emitted color ${value}`);
};

/** A CSS time (`0.2s`, `160ms`) or a DTCG duration (that string, or `{ value, unit }`) in ms; NaN otherwise. */
export const durationMs = (v: unknown): number => {
  if (v && typeof v === 'object') {
    const o = v as { value?: unknown; unit?: unknown };
    return o.unit === 'ms' ? Number(o.value) : o.unit === 's' ? Number(o.value) * 1000 : NaN;
  }
  const m = /^([\d.]+)(ms|s)$/.exec(String(v ?? '').trim());
  return m ? Number(m[1]) * (m[2] === 's' ? 1000 : 1) : NaN;
};

/** #4752: each motion half a brand's tree carries, as the utility that plays it and its full and reduced durations. */
export type ReducedHalf = { cls: string; role: string; full: number; reduced: number };
export const reducedHalves = (root: string, tree: Record<string, unknown>): ReducedHalf[] => {
  const presets = ((tree.motion as Record<string, unknown> | undefined)?.preset ?? {}) as Record<string, Record<string, unknown>>;
  return Object.keys(presets).sort().flatMap((p) => [['', `motion.preset.${p}`], ...(presets[p]?.exit ? [['-exit', `motion.preset.${p}.exit`]] : [])]
    .map(([suffix, at]) => ({
      cls: `duration-${p}${suffix}`, role: `${at}.duration-reduced`,
      full: durationMs(expectedRaw(root, tree, `${at}.duration`, 'light')),
      reduced: durationMs(expectedRaw(root, tree, `${at}.duration-reduced`, 'light')),
    })));
};

/** A registry item's `css` object as plain CSS, nesting kept; an `@apply` entry is left out (no utility it names is
 *  in the fixture). */
const objectCss = (o: Readonly<Record<string, unknown>>, pad = ''): string => Object.entries(o).map(([k, v]) => {
  if (typeof v === 'string') return `${pad}${k}: ${v};`;
  if (k.startsWith('@apply')) return '';
  return `${pad}${k} {\n${objectCss(v as Record<string, unknown>, `${pad}  `)}\n${pad}}`;
}).filter(Boolean).join('\n');

/** The consumer stylesheet `npx shadcn add` 4.23.0 writes from a registry item, minus the scaffold: `cssVars.theme` in
 *  `@theme inline` (plus the `--<k>: var(--<k>)` row it adds for each non-color `cssVars.light` key it does not map,
 *  here the motion duration variables), `cssVars.light` in `:root`, `cssVars.dark` in `.dark`, then the item's `css`. */
export const shadcnConsumerCss = (item: { cssVars?: Record<string, Record<string, string>>; css?: Record<string, unknown> }): string => {
  const block = (sel: string, vars: Record<string, string>): string => `${sel} {\n${Object.entries(vars).map(([k, v]) => `  --${k}: ${v};`).join('\n')}\n}`;
  const light = item.cssVars?.light ?? {};
  const echoed = Object.fromEntries(Object.keys(light).filter((k) => k.startsWith('motion-duration-') || k.endsWith('-value')).map((k) => [k, `var(--${k})`]));
  return [block('@theme inline', { ...(item.cssVars?.theme ?? {}), ...echoed }), block(':root', light), block('.dark', item.cssVars?.dark ?? {}), objectCss(item.css ?? {})].join('\n\n');
};

const hex = (c: readonly number[]): string => `#${c.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')}`;

if (isEntry(import.meta.url)) {
  const tmp = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-shadcn-'));
  process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
  emitShadcn(tmp);
  emitTailwind(tmp);
  const failures: string[] = [];
  let checked = 0, withAlpha = 0, files = 0, shadowFiles = 0, shadowLayers = 0, boundTook = -1;
  // THE BOUND HOLDS (#4657), on a real page, before any brand is read: an evaluate that never resolves goes through the
  // same `boundedEvaluate` every read here does, and must reject naming its read within the bound. Raced against a guard
  // of its own, so a bound that stopped working fails here by name rather than hanging the run.
  {
    const MS = 1500, GUARD = MS + 10000;
    const { page, close } = await launchShadcnBrowser();
    const t0 = Date.now();
    const said = await Promise.race([
      boundedEvaluate(page, 'new Promise(() => {})', 'the never-resolving probe', MS).then(() => 'it resolved', (e: unknown) => String((e as Error)?.message ?? e)),
      new Promise<string>((r) => setTimeout(() => r(`still waiting at the ${GUARD} ms guard`), GUARD)),
    ]);
    const took = Date.now() - t0;
    boundTook = took;
    await close();
    if (!(said.includes('the never-resolving probe did not answer within 1500 ms') && took < MS + 5000)) {
      failures.push(`#4657: an evaluate that never resolves did not fail by name within its ${MS} ms bound (after ${took} ms: ${said.slice(0, 160)})`);
    }
  }
  const vars = Object.entries(SHADCN_COLOR_VARS);
  const shadowVars = Object.entries(EXPECTED_SHADOWS);
  // The map's rungs must be the table's: one the map adds is unchecked, and one it drops is unset.
  const mapped = Object.keys(TAILWIND_SHADOWS).map((k) => `${k}-value`);
  for (const k of mapped) if (!(k in EXPECTED_SHADOWS)) failures.push(`TAILWIND_SHADOWS names ${k.replace(/-value$/, '')}, which EXPECTED_SHADOWS does not`);
  for (const k of Object.keys(EXPECTED_SHADOWS)) if (!mapped.includes(k)) failures.push(`EXPECTED_SHADOWS names ${k.replace(/-value$/, '')}, which TAILWIND_SHADOWS does not`);
  const brands = handoffBrands();
  for (const brand of brands) {
    const full = JSON.parse(readFileSync(join(OUT, `${brand}.tokens.json`), 'utf8')) as Record<string, Record<string, unknown>>;
    const root = Object.keys(full)[0]!;
    // The shadcn file first, under the brand's bare name, then the Tailwind theme, labeled `<brand> tailwind`.
    for (const [label, file] of [[brand, join(tmp, 'shadcn', `${brand}.css`)], [`${brand} tailwind`, join(tmp, 'tailwind', `${brand}.theme.css`)]] as const) {
      files++;
      const page = await openShadcnPage(readFileSync(file, 'utf8'));
      try {
        for (const mode of ['light', 'dark'] as const) {
          const opaque = await page.read(mode, vars.map(([k]) => `oklch(from var(--${k}) l c h / 1)`));
          const raw = await page.read(mode, vars.map(([k]) => `var(--${k})`));
          vars.forEach(([k, role], i) => {
            const want = expectedRgba(expectedValue(root, full[root]!, role, mode));
            const got = opaque[i]!, gotAlpha = raw[i]![3];
            checked++;
            if (want[3] !== 255) withAlpha++;
            if (got[3] !== 255) failures.push(`${label} ${mode} ${k}: did not paint (unparsed value?)`);
            else if (got[0] !== want[0] || got[1] !== want[1] || got[2] !== want[2]) failures.push(`${label} ${mode} ${k}: ${hex(want)} → ${hex(got)}`);
            if (gotAlpha !== want[3]) failures.push(`${label} ${mode} ${k}: alpha ${want[3]} → ${gotAlpha}`);
          });
          // The shadow arm (#4355): only the Tailwind theme carries shadow variables.
          if (file.endsWith('.theme.css')) {
            const read = await page.shadows(mode, shadowVars.map(([v]) => `var(--${v})`));
            shadowFiles++;
            shadowVars.forEach(([v, role], i) => {
              const name = `${label} ${mode} ${v}`;
              const raw = expectedRaw(root, full[root]!, role, mode);
              const want = (Array.isArray(raw) ? raw : [raw]) as ExpectedLayer[];
              const got = read[i];
              if (!got) { failures.push(`${name}: computed none (unset or unparsed)`); return; }
              if (got.length !== want.length) { failures.push(`${name}: ${want.length} layers → ${got.length}`); return; }
              want.forEach((w, j) => {
                const at = `${name} layer ${j + 1}`, g = got[j]!;
                shadowLayers++;
                const color = expectedRgba(typeof w.color === 'string' && /^\{/.test(w.color) ? expectedValue(root, full[root]!, w.color.slice(1, -1).replace(`${root}.`, ''), mode) : String(w.color));
                const lengths = [w.offsetX, w.offsetY, w.blur, w.spread].map(expectedPx);
                if (Boolean(w.inset) !== g.inset) failures.push(`${at}: inset ${Boolean(w.inset)} → ${g.inset}`);
                if (g.lengths.length !== 4 || lengths.some((v, n) => Math.abs(v - g.lengths[n]!) > 0.01)) {
                  failures.push(`${at}: lengths ${lengths.join(' ')} → ${g.lengths.join(' ')}`);
                }
                if (g.rgba[0] !== color[0] || g.rgba[1] !== color[1] || g.rgba[2] !== color[2]) failures.push(`${at}: ${hex(color)} → ${hex(g.rgba)}`);
                if (g.rgba[3] !== color[3]) failures.push(`${at}: alpha ${color[3]} → ${g.rgba[3]}`);
              });
            });
          }
        }
      } finally { await page.close(); }
    }
  }
  // [REDUCED] (#4752): the duration utilities under reduced motion, compiled by the pinned stock CLI, measured in Chromium.
  let reducedReads = 0, reducedWanted = 0;
  {
    const tokens = resolve(here, '..', 'tokens');
    const req = createRequire(join(tokens, 'package.json'));
    const pinned = (JSON.parse(readFileSync(join(tokens, 'package.json'), 'utf8')) as { devDependencies: Record<string, string> }).devDependencies;
    const cliDir = dirname(req.resolve('@tailwindcss/cli/package.json'));
    const cliPkg = JSON.parse(readFileSync(join(cliDir, 'package.json'), 'utf8')) as { version: string; bin: string | Record<string, string> };
    if (cliPkg.version !== pinned['@tailwindcss/cli']) failures.push(`[REDUCED] premise: @tailwindcss/cli ${cliPkg.version} installed, ${pinned['@tailwindcss/cli']} pinned in packages/tokens`);
    const cli = join(cliDir, typeof cliPkg.bin === 'string' ? cliPkg.bin : cliPkg.bin.tailwindcss!);
    const twIndex = req.resolve('tailwindcss/index.css');
    const { page, close } = await launchShadcnBrowser();
    try {
      for (const brand of brands) {
        const full = JSON.parse(readFileSync(join(OUT, `${brand}.tokens.json`), 'utf8')) as Record<string, Record<string, unknown>>;
        const root = Object.keys(full)[0]!;
        const halves = reducedHalves(root, full[root]!);
        if (!halves.length) failures.push(`[REDUCED] premise: ${brand}.tokens.json has no motion.preset`);
        if (halves.some((x) => !Number.isFinite(x.full) || !Number.isFinite(x.reduced))) failures.push(`[REDUCED] premise: ${brand}: a preset's duration or duration-reduced does not resolve in the tree`);
        if (!halves.some((x) => x.reduced !== x.full)) failures.push(`[REDUCED] premise: ${brand}: every duration-reduced equals its duration, so a theme with no reduced-motion rule could not fail here`);
        const item = JSON.parse(readFileSync(join(tmp, 'shadcn', `${brand}.registry-item.json`), 'utf8'));
        const fixture = `@source inline("${halves.map((x) => x.cls).join(' ')}");`;
        for (const [consumer, body] of [
          ['tailwind', `@import "${join(tmp, 'tailwind', `${brand}.theme.css`)}";`],
          ['shadcn', shadcnConsumerCss(item)],
        ] as const) {
          reducedWanted += halves.length * 2;
          const input = join(tmp, `${brand}.${consumer}.reduced.in.css`), output = join(tmp, `${brand}.${consumer}.reduced.out.css`);
          writeFileSync(input, `@import "${twIndex}" source(none);\n${fixture}\n${body}\n`);
          const r = spawnSync(process.execPath, [cli, '-i', input, '-o', output], { cwd: tokens, encoding: 'utf8' });
          if (r.status !== 0) { failures.push(`[REDUCED] ${brand} ${consumer}: the Tailwind CLI exited ${r.status}: ${(r.stderr || '').trim().split('\n').slice(-2).join(' / ')}`); continue; }
          const css = readFileSync(output, 'utf8');
          await page.setContent(`<style>${css}</style>${halves.map((x, i) => `<div data-half="${i}" class="${x.cls}"></div>`).join('')}`);
          for (const pref of ['no-preference', 'reduce'] as const) {
            await page.emulateMedia({ reducedMotion: pref });
            const got = JSON.parse(await boundedEvaluate<string>(page,
              `JSON.stringify([...document.querySelectorAll('[data-half]')].map((e) => getComputedStyle(e).transitionDuration))`,
              `the ${brand} ${consumer} durations under ${pref}`)) as string[];
            halves.forEach((x, i) => {
              reducedReads++;
              const want = pref === 'reduce' ? x.reduced : x.full;
              const role = pref === 'reduce' ? x.role : x.role.replace(/-reduced$/, '');
              if (durationMs(got[i]) !== want) failures.push(`[REDUCED] ${brand} ${consumer}: ${x.cls} under ${pref} computes ${got[i]}, not ${role} (${want}ms)`);
            });
          }
        }
      }
    } finally { await close(); }
  }
  // Every half of every brand, in both consumers and both preferences (docs/34: represented, not counted files).
  if (reducedReads !== reducedWanted || reducedWanted === 0) failures.push(`[REDUCED] read ${reducedReads} computed durations, expected ${reducedWanted}`);
  // Both files per brand must have been read: a scope that silently dropped the Tailwind theme would pass on half.
  if (files !== brands.length * 2) failures.push(`read ${files} files, expected ${brands.length * 2} (shadcn + tailwind per brand)`);
  // The shadow arm must have read every Tailwind theme in both modes, and found layers to compare (docs/34: represented).
  if (shadowFiles !== brands.length * 2) failures.push(`shadow arm read ${shadowFiles} theme modes, expected ${brands.length * 2}`);
  if (!shadowVars.length || shadowLayers === 0) failures.push('shadow arm compared no layers');
  if (failures.length) {
    console.error(`✗ shadcn round trip: ${failures.length} failures over ${checked} color values and ${shadowLayers} shadow layers`);
    for (const f of failures) console.error(`    ${f}`);
    console.error('\n  Fix: a `<brand>` line is emit-shadcn.ts losing a channel (raise toOklchCss precision); a `<brand> tailwind` line is\n' +
      '  emit-tailwind.ts writing a value that is not the brand\'s color in that mode (check which mode block it writes);\n' +
      '  a `shadow-<rung>-value` line is emit-tailwind.ts writing a shadow that is not the brand\'s `shadow.<rung>` in that mode;\n' +
      '  a `[REDUCED]` line is web-themes.ts losing the reduced-motion rule, or a duration row that no longer reads its :root variable.');
    process.exit(1);
  }
  console.log(`✓ shadcn round trip — ${checked} values over ${brands.length} brands × 2 files (shadcn, tailwind) × 2 modes × ` +
    `${vars.length} variables, each parsed by Chromium back to its emitted 8-bit color (${withAlpha} with alpha); ` +
    `${shadowLayers} shadow layers over ${shadowFiles} Tailwind theme modes × ${shadowVars.length} shadows, each computed ` +
    `by Chromium back to its emitted lengths and color; ${reducedReads} computed transition-durations (${brands.length} brands × ` +
    `2 consumers, tailwind and shadcn, × no-preference and reduce), each the preset's duration or duration-reduced (#4752); an evaluate that never resolved failed by name in ${boundTook} ms (#4657).`);
}
