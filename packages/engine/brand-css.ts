/**
 * The full token CSS for any brand (#5117, owner decision A on #4180): every role as a CSS custom property, the light
 * defaults on `:root, [data-theme="light"]`, one block per mode and, in a file with an added brand, its `data-brand`
 * rules (#4472). The file `@prism3/tokens` ships for the house brand.
 *
 * NODE ONLY, and imported only by `cli.ts --css` and the MCP server's file port (`export_theme` `include: ["css"]`).
 * No surface bundles it: it starts a process.
 *
 * WHY A PROCESS AND NOT A COPY. The CSS comes from `packages/tokens/sd.ship.mjs`, the stock Style Dictionary build the
 * package ships, run as its own `node` process with `--brand <id> --in <dir> --out <dir>`. The engine stays dependency
 * free: it never imports Style Dictionary, which lives in `packages/tokens`. And there is one build, so the CSS an agent
 * writes for its own brand is the CSS the package gates (`check-package.mjs`, `check-consumability.mjs`'s NO CUSTOM
 * CODE rule), not a second flattener in TypeScript that could drift from it. The two alternatives weighed:
 *   - a TypeScript flattener in the engine: no dependency, but a second derivation of the names and values, so the
 *     stock-build promise would hold for the house brand only, and the gate would test the one nobody runs;
 *   - importing `sd.ship.mjs` in process: Style Dictionary becomes a dependency of every engine import graph that
 *     reaches this file, and its build is async where `export_theme` is not.
 *
 * The inputs are the files `emitTheme` writes for the web build (the web base, each overlay, the CSS-only source, the
 * reduced-motion and mobile media overlays, and the two brand files), built here from the tree by the same projections
 * and staged in a temporary folder, so the caller's folder only ever receives `css/<id>.css`.
 *
 * STAGED UNDER A FIXED ID. The brand schema accepts nearly any id (`acme co`, `café`, `acme+1`), but the ship build
 * takes only a file-safe one, so the inputs are staged as `STAGE_ID` and the build runs under that, whatever the
 * brand's own id. The CSS never contains the id: its names come from the token tree's root (`--hds-…`), so the output is
 * byte-identical to a build under the real id. Only the caller's path, `css/<id>.css`, carries the real id.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brandFiles, buildCssOnly, buildOverlaySet, buildReducedMotionMedia, buildWebBase, mobileMediaFiles } from './emit-dtcg-overlay';

const SHIP = resolve(dirname(fileURLToPath(import.meta.url)), '../tokens/sd.ship.mjs');

/** Where the CSS lands, relative to the output folder: the path `--css` and `include: ["css"]` both write. */
/** The id the inputs are staged and built under. Never written anywhere the caller sees. */
const STAGE_ID = 'brand';

export const brandCssPath = (id: string): string => `css/${id}.css`;

/** The files the ship build reads for one brand, by the names `emitTheme` gives them. */
export const brandCssInputs = (tree: unknown, id: string): Array<{ name: string; text: string }> => {
  const json = (o: unknown): string => JSON.stringify(o, null, 2) + '\n';
  const projected = buildOverlaySet(tree);
  return [
    { name: `${id}.web.base.tokens.json`, text: json(buildWebBase(tree)) },
    ...projected.overlays.map((o) => ({ name: `${id}.${o.mode}.overlay.tokens.json`, text: json(o.tree) })),
    { name: `${id}.css-only.json`, text: json(buildCssOnly(tree)) },
    { name: `${id}.reduced-motion.media.tokens.json`, text: json(buildReducedMotionMedia(projected.base)) },
    ...mobileMediaFiles(tree, id).map((f) => ({ name: f.name, text: json(f.tree) })),
    ...brandFiles(tree, id).map((f) => ({ name: f.name, text: json(f.tree) })),
  ];
};

/**
 * Runs the stock ship build for one brand and returns its CSS. Throws with the build's own message when it fails,
 * including when the repo's dependencies are not installed (Style Dictionary lives in `packages/tokens`).
 * Wording approved by the owner, 2026-12-08.
 */
export const buildBrandCss = (tree: unknown): string => {
  if (!existsSync(SHIP)) throw new Error(`the CSS build is not in this checkout (${SHIP})`);
  const root = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-brand-css-'));
  try {
    const inDir = join(root, 'in'), outDir = join(root, 'out');
    mkdirSync(inDir, { recursive: true });
    for (const f of brandCssInputs(tree, STAGE_ID)) writeFileSync(join(inDir, f.name), f.text);
    const r = spawnSync(process.execPath, [SHIP, '--brand', STAGE_ID, '--in', inDir, '--out', outDir], { encoding: 'utf8' });
    if (r.status !== 0) {
      const why = (r.stderr || r.error?.message || '').trim();
      const missing = /Cannot find (package|module) 'style-dictionary'/.test(why);
      throw new Error(missing
        ? 'the CSS build needs the repo\'s dependencies; run npm ci at the repo root, then try again'
        : `the CSS build failed: ${why.split('\n').slice(-3).join(' ')}`);
    }
    return readFileSync(join(outDir, `${STAGE_ID}.css`), 'utf8');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};
