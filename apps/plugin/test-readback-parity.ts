/**
 * READ-BACK PARITY GATE (#2351, gap 2, offline) — after the plugin's Apply Theme writes a brand into a file, the
 * file exports to the same DTCG as the engine's Figma emission of that brand, path by path.
 *
 *   npx tsx apps/plugin/test-readback-parity.ts
 *
 * ── the two sides ─────────────────────────────────────────────────────────────────────────────────
 *
 *   ACTUAL    the brand's design.md → `runApplyTheme` (`src/apply-theme.ts`, the sequence `main.ts` runs on
 *             Apply Theme) → the variables and styles it leaves in `FileShim` (`file-shim.ts`, the one file
 *             model, shared with `test-mcp-paste.ts`) → TokenPress's real `TokenExporter`, reading the shim
 *             as its host.
 *   EXPECTED  the committed `packages/engine/out/figma/<brand>/*.json` → the exporter-comparison adapter
 *             (`tools/exporter-comparison/adapt-figma-emission.ts`) → the same `TokenExporter`, same options.
 *
 * The exporter is held constant on purpose: both sides go through it, so what differs is the FILE, and the file is
 * the subject. A defect in the exporter moves both sides together and is `tools/exporter-comparison/gate.ts`'s to
 * find; that gate is also what holds the expected side to the engine's DTCG (`out/<brand>.base` + overlays) on the
 * arms where a difference is a defect: types, unpaired paths, the namespace, opacity scale. So the chain is
 *     Apply Theme's file  ⇐ this gate ⇒  the Figma emission  ⇐ gate.ts ⇒  the engine's DTCG.
 * Value agreement between the emission and the engine's DTCG is gate.ts's category 3, deliberately unpinned
 * (#697: two valid serializations), so this gate does not claim it.
 *
 * ── independence (docs/34) ────────────────────────────────────────────────────────────────────────
 *
 * The expected side never runs the plugin. It is the emission `regen.ts` writes through `figmaArtifacts(theme)` and
 * `regen --check` holds, read from disk. The actual side never reads that emission: Apply Theme builds its plans
 * from the BrandInput through `write-plan.ts` and writes them with the plugin's executors. The two share the
 * engine's theme and its color projection (`buildFigmaColor`), which is the point of comparing them: the subject is
 * the WRITE (plans, executors, renames, the styles writers), not the theme.
 *
 * ── the rule, stated ──────────────────────────────────────────────────────────────────────────────
 *
 * Each exported leaf is keyed by `<zip file>#<token path>`. A difference is printed by key, as one of:
 *   ADDED      in the shim's export, not the emission's;
 *   REMOVED    in the emission's export, not the shim's;
 *   RETYPED    the same key, a different `$type`;
 *   VALUE      the same key and type, a different `$value` beyond the tolerance below;
 *   DESCRIPTION the same key, a different `$description`;
 *   CODE SYNTAX the same key, a different `$extensions.figma.codeSyntax` (#4667) — the name code knows the variable
 *               by, which Apply Theme writes with `setVariableCodeSyntax` and the emission states per variable.
 * Every count is asserted at 0. The rest of `$extensions` is not compared: it carries the host's variable ids, which
 * differ between any two files by construction. An empty code syntax and none are the same: the real host reads `{}`
 * on a variable that has none. And because two exports that both lack every code syntax would agree, the shim's
 * export must also carry at least one.
 *
 * THE TOLERANCE, the only one: a number inside a COLOR (a `components` entry or an `alpha`) may differ by up to
 * HALF AN 8-BIT STEP, 0.5/255. The emission stores a channel as the float32 Figma returns (0.1725490242242813), the
 * shim keeps the float64 the executor wrote (0.17254901960784313), and the exporter rounds each to four places,
 * which can land them 0.0001 apart. Half a step is the largest difference that cannot change the 8-bit color a
 * designer sees. Every other number (a dimension, a weight, a duration, a ratio) and every string, alias included,
 * must be equal.
 *
 * ── the tinted wash: compared, then checked against the emission (#2365) ───────────────────────────
 *
 * Since #1646 Apply Theme writes a tinted wash as an ALIAS WITH OPACITY (`{ color: alias, opacity: alias }`), and since
 * #2365 TokenPress exports it as the color the alias resolves to at that alpha, and the adapter on the expected side
 * passes the opacity through. So the washes cross the export comparison above like every other leaf, with no
 * carve-out. That comparison runs ONE exporter over both sides, so a wash it read wrong on both would agree with
 * itself. Each wash is therefore also checked against the emission, which neither export produced: its exported
 * color's channels are the emission's own `value` channels, within the tolerance above, and its alpha is the
 * emission's `aliasOpacity` percent as a fraction. And each is checked AS WRITTEN in the file: its color alias and its
 * opacity alias, by name, in every mode, against the emission's.
 *
 * ── the style channels compared as written ────────────────────────────────────────────────────────
 *
 * TokenPress reads variables, text, effect and, since #731, paint styles, so the gradients Apply Theme writes also
 * cross the export comparison above as DTCG `gradient` tokens. It reads no grid styles, so the grids would pass any
 * export comparison by being absent from both sides. Both are compared AS WRITTEN as well, shim against emission:
 * the same style names, descriptions, grids, and gradient stops (position, color within the tolerance above, and the
 * variable each stop is bound to). Not compared: a gradient's transform matrix, which the emission states as an
 * angle in its description, and which TokenPress keeps in `$extensions.figma`, outside the compared `$value`.
 *
 * ── motion: the round trip to the engine's DTCG (#2394, #2412) ─────────────────────────────────────
 *
 * Motion goes into the file in Figma's own motion types (#2412, owner Q291): durations as TIMING seconds, curves,
 * easing roles and springs as EASING. The export is what turns them back into DTCG. The two exports above are
 * compared with each other, so a motion value both sides carry wrong would pass. This arm takes its expected side
 * from neither: every `duration`, `cubicBezier` and `spring` leaf under `<root>.motion` in `out/<brand>.tokens.json`,
 * the DTCG the engine writes through `emit-dtcg.ts`/`cli.ts`, which runs no Figma emitter, no write plan and no
 * executor. (`transition` composites have no Figma form, Q291 4, and are not expected.) Each motion leaf in an
 * export (`<mode>/motion.json`, or `shared/motion.json` for one mode) must be one of those paths, carry the same
 * `$type`, and hold the same value:
 *   · duration    — the same alias, or the same MILLISECONDS. Figma holds seconds; TokenPress writes
 *                   `{ value: 200, unit: "ms" }`, the engine `"200ms"`, one duration spelled two ways (#697). No tolerance.
 *   · cubicBezier — the same alias, or the same four numbers.
 *   · spring      — Figma keeps only `bounce` (Q291 3), so the export holds `{ bounce }` and the engine
 *                   `{ damping, stiffness }`: the bounce must be 1 − the damping ratio (the identity spike #2403
 *                   checked against `figma.motion.physicalSpringToNormalized`). Stiffness has no Figma form.
 * A mode other than `Default` reads the leaf's `$extensions.prism3.modes.<mode>` re-point, as the emitter does.
 * It runs on the shim's export for every applied brand, and on the emission's export for every brand, ref-legacy included.
 *
 * ── text spacing: the round trip to the engine's DTCG (#2423) ────────────────────────────────────────
 *
 * The line-height and letter-spacing ladders and their roles go into the file as unscoped FLOAT variables in the
 * `text-spacing` collection (owner Q175 A), named by their DTCG paths and holding the multiplier. The expected side is
 * again the engine's DTCG, not either export: every leaf under `<root>.core.font.{line-height, line-height-role,
 * letter-spacing, letter-spacing-role}` in `out/<brand>.tokens.json`. Each must come back in `shared/text-spacing.json`
 * at the same path, as a `number`, holding the same alias or the same multiplier (no tolerance), and the export may
 * hold nothing else there. Apply Theme's file is also checked as written: every variable in `text-spacing` is a FLOAT
 * with no scopes, and the count is the plan's. Run for every applied brand, and on the emission for every brand.
 *
 * ── which brands ──────────────────────────────────────────────────────────────────────────────────
 *
 * Every brand with a Figma emission, discovered by listing `out/figma/`, each placed in SOURCES (its design.md) or
 * EXCLUDED (with why), and each entry checked against the listing in both directions. `ref-legacy` is excluded: its
 * emission is built from `refLegacyTheme()` and the measured reference rather than a BrandInput, so there is no brief to
 * apply. A floor on the gated count stops an empty listing from passing.
 *
 * ── follow-ups, not built here (#2351) ─────────────────────────────────────────────────────────────
 *
 *   · the LIVE read-back: the same diff over a real Figma file through the agent link's `readback`, as a script the
 *     owner or an agent runs;
 *   · the product question of what TokenPress is for, which decides whether this exporter stays the plugin's.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import type { BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { applyVarCollectionPlan } from './src/write-figma';
import { holdsInput } from './src/persist-figma';
import { themeDue, emissionOf } from './src/theme-emission';
import { brandFromDesignMd } from './mcp-paste';
import { adaptBrand } from '../../tools/exporter-comparison/adapt-figma-emission.ts';
import type { Adapted } from '../../tools/exporter-comparison/adapt-figma-emission.ts';
import { runTokenPress } from '../../tools/exporter-comparison/run-tokenpress.ts';

const REPO = join(import.meta.dirname, '..', '..');
const FIGMA_OUT = join(REPO, 'packages/engine/out/figma');
const EXAMPLES = join(REPO, 'packages/engine/examples');

let failed = 0;
const ok = (cond: boolean, label: string): void => {
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

/** The brief each brand's emission was compiled from (`emit-figma.ts`), applied here the way a person would. */
const SOURCES: Record<string, string> = { prism3: 'prism3.design.md', aurora: 'aurora.design.md', harbor: 'harbor.design.md', 'ref-standard': 'ref-standard.design.md' };
const EXCLUDED: Record<string, string> = {
  'ref-legacy': 'the regression fixture: its emission is built from refLegacyTheme() and the measured reference, not from a BrandInput, so there is no brief to apply',
};
const MIN_BRANDS = 3;
/** Each gated brand plans its tinted washes in every color mode: today one wash in 4 modes. A floor, so an emission that
 *  stopped planning them cannot leave the wash arms passing over nothing (docs/34 shape 9). */
const MIN_WASHES = 4;
/** The brands whose Hover fill is None, so their emission plans no wash at all. Typed here from the owner's decisions,
 *  never read off the input; each is held to exactly 0. Empty since #5185 slice E: the house brand was None from #4604
 *  entry 2 and takes the solid-tint wash now (owner, 2026-12-08), so it is held to the floor like every other brand. */
const NO_WASH = new Set<string>([]);
/** Half an 8-bit step: the largest channel difference that cannot change the color a designer sees. */
const COLOR_TOL = 0.5 / 255;
/** How many differences of each kind to print before summarizing. */
const SHOW = 12;

// ── the comparison ──────────────────────────────────────────────────────────────────────────────────
type Leaf = { $type?: string; $value: unknown; $description?: string; $extensions?: { figma?: { codeSyntax?: Record<string, string> } } };

/** Every token leaf in the export, keyed `<zip file>#<dotted path>`. */
const leavesOf = (files: Map<string, unknown>): Map<string, Leaf> => {
  const out = new Map<string, Leaf>();
  const walk = (file: string, node: unknown, path: string[]): void => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) return;
    if ('$value' in (node as object)) { out.set(`${file}#${path.join('.')}`, node as Leaf); return; }
    for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) walk(file, v, [...path, k]);
  };
  for (const [file, json] of files) walk(file, json, []);
  return out;
};

/** Equal, under the one tolerance: numbers under a color key (`components`, `alpha`, `r`/`g`/`b`/`a`) within half
 *  an 8-bit step, everything else exactly. `inColor` is set by the leaf's type or by a `color` key on the way down. */
const same = (a: unknown, b: unknown, inColor: boolean): boolean => {
  if (typeof a === 'number' && typeof b === 'number') return inColor ? Math.abs(a - b) <= COLOR_TOL : a === b;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i], inColor));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a).sort(), kb = Object.keys(b).sort();
    return ka.join() === kb.join() && ka.every((k) => same((a as any)[k], (b as any)[k], inColor || k === 'color'));
  }
  return a === b;
};

type Diff = { kind: 'ADDED' | 'REMOVED' | 'RETYPED' | 'VALUE' | 'DESCRIPTION' | 'CODE SYNTAX'; key: string; detail: string };
/** A leaf's exported code syntax (#4667), `{}` for none, keys sorted, so the two sides compare as text. */
const codeSyntaxOf = (l: Leaf): string => { const c = l.$extensions?.figma?.codeSyntax ?? {}; return JSON.stringify(Object.fromEntries(Object.entries(c).sort())); };
const J = (x: unknown): string => { const s = JSON.stringify(x); return s && s.length > 140 ? `${s.slice(0, 140)}…` : String(s); };

/**
 * Does description `d` carry the variable's own code name (#4667, #4750)? Its property, `<path with ->`, with or without
 * the leading `--` (so `var(--…)` too), bounded by a character no name holds on each side, so a longer property that
 * only starts or ends with this one (`…-brand-subtle` in `…-brand`'s description) does not count. Case-sensitive, as
 * custom properties are. The WEB code syntax the file holds still counts whole, as before #4750.
 */
const NAME_CHAR = '[A-Za-z0-9_-]';
const carriesOwnName = (name: string, web: unknown, d: string): boolean => {
  const bare = name.split('/').join('-').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<!${NAME_CHAR})(?:--)?${bare}(?!${NAME_CHAR})`).test(d) || (typeof web === 'string' && !!web && d.includes(web));
};
// The matcher against cases typed here, not derived from it (docs/34): a matcher that matches nothing passes the arm.
for (const [name, d, want, why] of [
  ['pds3/color/text/primary', 'Body text. Read it as pds3-color-text-primary.', true, 'the bare name, no --'],
  ['pds3/color/text/primary', 'Body text; var(--pds3-color-text-primary).', true, 'the var(--…) form'],
  ['pds3/color/text/primary', 'Body text, --pds3-color-text-primary', true, 'the --name at the end'],
  ['pds3/color/brand', 'Pairs with --pds3-color-brand-subtle on hover.', false, 'a longer name that starts with this one'],
  ['pds3/color/brand', 'Pairs with pds3-color-brand-subtle on hover.', false, 'a longer bare name that starts with this one'],
  ['pds3/color/brand', 'See x-pds3-color-brand.', false, 'a longer name that ends with this one'],
  ['pds3/color/brand', 'See PDS3-COLOR-BRAND.', false, 'another case, which names no custom property'],
] as const) ok(carriesOwnName(name, undefined, d) === want, `description matcher (#4750): ${why} ${want ? 'is' : 'is not'} the variable's own code name (${J(d)})`);

const diffExports = (actual: Map<string, Leaf>, expected: Map<string, Leaf>): Diff[] => {
  const out: Diff[] = [];
  for (const [k, a] of actual) if (!expected.has(k)) out.push({ kind: 'ADDED', key: k, detail: `${a.$type} ${J(a.$value)}` });
  for (const [k, e] of expected) {
    const a = actual.get(k);
    if (!a) { out.push({ kind: 'REMOVED', key: k, detail: `${e.$type} ${J(e.$value)}` }); continue; }
    if (a.$type !== e.$type) { out.push({ kind: 'RETYPED', key: k, detail: `shim ${a.$type}, emission ${e.$type}` }); continue; }
    if (!same(a.$value, e.$value, a.$type === 'color')) out.push({ kind: 'VALUE', key: k, detail: `shim ${J(a.$value)}, emission ${J(e.$value)}` });
    if ((a.$description ?? '') !== (e.$description ?? '')) out.push({ kind: 'DESCRIPTION', key: k, detail: `shim ${J(a.$description)}, emission ${J(e.$description)}` });
    if (codeSyntaxOf(a) !== codeSyntaxOf(e)) out.push({ kind: 'CODE SYNTAX', key: k, detail: `shim ${codeSyntaxOf(a)}, emission ${codeSyntaxOf(e)}` });
  }
  return out;
};

// ── the tinted washes (#2365) ───────────────────────────────────────────────────────────────────────
type Wash = { name: string; mode: string; color: string; opacity: string; rgb: [number, number, number]; percent: number };
/** Every alias-with-opacity value the emission plans, per mode, read from its own color files. */
const washesOf = (brand: string): Wash[] => {
  const out: Wash[] = [];
  for (const f of readdirSync(join(FIGMA_OUT, brand)).filter((x) => x.endsWith('.json')).sort()) {
    const j = JSON.parse(readFileSync(join(FIGMA_OUT, brand, f), 'utf8')) as { $mode?: string; variables?: any[] };
    for (const v of j.variables ?? []) if (v.aliasOpacity) out.push({ name: v.name, mode: j.$mode ?? '', color: v.alias?.name, opacity: v.aliasOpacity.name, rgb: [v.value.r, v.value.g, v.value.b], percent: v.aliasOpacity.value });
  }
  return out;
};
/** The export key a wash lands on: TokenPress writes a collection's mode as `<mode>/<collection>.json`. */
const washKey = (w: Wash, collection: string): string => `${w.mode}/${collection}.json#${w.name.replace(/\//g, '.')}`;

// ── the style channels no exporter reads ───────────────────────────────────────────────────────────
type EmissionStyles = { styles: Record<string, any>[] };
const readStyles = (brand: string, file: string): Record<string, any>[] => {
  try { return (JSON.parse(readFileSync(join(FIGMA_OUT, brand, file), 'utf8')) as EmissionStyles).styles; } catch { return []; }
};

/** A grid style as both sides can state it. */
const gridShape = (s: any) => ({ name: s.name, description: s.description ?? '', layoutGrids: s.layoutGrids });
/** A gradient as both sides can state it: name, description, and per stop its position, color and bound variable. */
const gradientFromShim = (s: any, varName: (id: string) => string | undefined) => ({
  name: s.name, description: s.description ?? '',
  stops: (s.paints?.[0]?.gradientStops ?? []).map((g: any) => ({ position: g.position, color: g.color, alias: g.boundVariables?.color ? varName(g.boundVariables.color.id) ?? null : null })),
});
const gradientFromEmission = (s: any) => ({
  name: s.name, description: s.description ?? '',
  stops: (s.stops ?? []).map((g: any) => ({ position: g.position, color: g.color, alias: g.alias ?? null })),
});

/**
 * An effect style as both sides can state it (#5278): name, description, and each effect with the variable NAME each of
 * its fields binds. TokenPress exports a shadow's local bindings as nothing (it marks only library variables), so the
 * export comparison above passes a file whose shadows bind nothing against an emission whose shadows bind `brand`
 * twins. This compares the bindings as written instead. `nameOf` turns a side's alias (an id in the shim, a name in the
 * emission) into a variable name.
 */
const effectShape = (s: any, nameOf: (alias: any) => string | null) => ({
  name: s.name, description: s.description ?? '',
  effects: (s.effects ?? []).map((e: any) => {
    const { boundVariables, ...plain } = e;
    // Figma's own value on a drop shadow written without it (#6849, `file-shim.ts`). A `false` was written, so it is compared.
    if (plain.showShadowBehindNode === true) delete plain.showShadowBehindNode;
    return { ...plain, binds: Object.fromEntries(Object.entries(boundVariables ?? {}).map(([field, a]) => [field, nameOf(a)]).sort()) };
  }),
});

/** Name-keyed comparison of one style channel: missing, extra, and changed, each printed by name. */
const compareStyles = (label: string, actual: any[], expected: any[]): Diff[] => {
  const out: Diff[] = [];
  const A = new Map(actual.map((s) => [s.name, s])), E = new Map(expected.map((s) => [s.name, s]));
  for (const [n, s] of A) if (!E.has(n)) out.push({ kind: 'ADDED', key: `${label}#${n}`, detail: J(s) });
  for (const [n, e] of E) {
    const a = A.get(n);
    if (!a) out.push({ kind: 'REMOVED', key: `${label}#${n}`, detail: J(e) });
    else if (!same(a, e, false)) out.push({ kind: 'VALUE', key: `${label}#${n}`, detail: `shim ${J(a)}, emission ${J(e)}` });
  }
  return out;
};

/** Print a brand's differences grouped by kind, a few of each, and assert each kind at 0 by name. */
const report = (where: string, diffs: Diff[], kinds: Diff['kind'][]): void => {
  for (const kind of kinds) {
    const mine = diffs.filter((d) => d.kind === kind);
    ok(mine.length === 0, `${where}: ${kind} — ${mine.length}`);
    for (const d of mine.slice(0, SHOW)) console.error(`      ${kind} ${d.key}: ${d.detail}`);
    if (mine.length > SHOW) console.error(`      … and ${mine.length - SHOW} more`);
  }
};

// ── motion: the round trip to the engine's DTCG (#2394) ─────────────────────────────────────────────
/** The DTCG motion types with a Figma form (#2412). `transition` has none (Q291 4). A `dimension` is a distance (#4589). */
const MOTION_TYPES = new Set(['duration', 'cubicBezier', 'spring', 'dimension']);
/** Motion families typed `duration` that have no Figma form yet. Since #2857 a spring's settle time is a hidden TIMING
 *  primitive (a spring preset's duration aliases it), so none is left; the set stays as the place a new one is named. */
const NO_FIGMA_FORM_YET = new Set<string>([]);
/** Every DTCG motion leaf with a Figma form under `<root>.motion`, by dotted path, from the engine's own token tree. */
const dtcgMotion = (brand: string): Map<string, any> => {
  const tree = JSON.parse(readFileSync(join(REPO, 'packages/engine/out', `${brand}.tokens.json`), 'utf8'));
  const root = Object.keys(tree).find((k) => !k.startsWith('$'))!;
  const out = new Map<string, any>();
  const walk = (node: any, path: string[]): void => {
    if (!node || typeof node !== 'object') return;
    if ('$value' in node) { if (MOTION_TYPES.has(node.$type)) out.set(path.join('.'), node); return; }
    for (const [k, v] of Object.entries(node)) if (!k.startsWith('$') && !NO_FIGMA_FORM_YET.has(k)) walk(v, [...path, k]);
  };
  walk(tree[root]?.motion, [root, 'motion']);
  return out;
};
/** Milliseconds from either spelling of a duration — `"200ms"` or `{ value: 200, unit: "ms" }` — else undefined. */
const msOf = (v: unknown): number | undefined => {
  if (typeof v === 'string') { const m = /^(-?\d+(?:\.\d+)?)ms$/.exec(v); return m ? Number(m[1]) : undefined; }
  if (v && typeof v === 'object' && (v as any).unit === 'ms' && typeof (v as any).value === 'number') return (v as any).value;
  return undefined;
};
const isRef = (v: unknown): v is string => typeof v === 'string' && /^\{.+\}$/.test(v);
/** The export's motion leaves against the DTCG's: MISSING, EXTRA, RETYPED and VALUE, each by `<file>#<path>`. */
const motionRoundTrip = (exported: Map<string, Leaf>, dtcg: Map<string, any>): Diff[] => {
  const out: Diff[] = [];
  const files = new Set([...exported.keys()].filter((k) => k.split('#')[0].endsWith('/motion.json')).map((k) => k.split('#')[0]));
  if (!files.size) files.add('shared/motion.json'); // no motion file at all: every DTCG motion token reads as missing
  for (const file of files) {
    // One mode exports as `shared/`; with more, the emitter's base mode is `Default` and the rest are re-points.
    const mode = file.split('/')[0];
    const first = mode === 'shared' || mode === 'Default';
    for (const [k, a] of exported) {
      const [f, path] = k.split('#');
      if (f !== file) continue;
      const leaf = dtcg.get(path);
      if (!leaf) { out.push({ kind: 'ADDED', key: k, detail: `${a.$type} ${J(a.$value)} — no motion token with a Figma form at this path in the engine's DTCG` }); continue; }
      if (a.$type !== leaf.$type) { out.push({ kind: 'RETYPED', key: k, detail: `export ${a.$type}, engine ${leaf.$type}` }); continue; }
      const want = first ? leaf.$value : leaf.$extensions?.prism3?.modes?.[mode]?.$value ?? leaf.$value;
      const agree = isRef(want) ? a.$value === want
        : leaf.$type === 'duration' ? msOf(a.$value) !== undefined && msOf(a.$value) === msOf(want)
        : leaf.$type === 'dimension' ? false   // a distance is an alias in the DTCG (#4589): only the same alias agrees
        : leaf.$type === 'cubicBezier' ? Array.isArray(a.$value) && Array.isArray(want) && a.$value.length === 4 && want.length === 4 && want.every((n: number, i: number) => a.$value[i] === n)
        : typeof a.$value?.bounce === 'number' && typeof want?.damping === 'number' && Math.abs(a.$value.bounce - (1 - want.damping)) < 1e-4;
      if (!agree) out.push({ kind: 'VALUE', key: k, detail: `export ${J(a.$value)}, engine ${J(want)}` });
    }
    for (const path of dtcg.keys()) if (!exported.has(`${file}#${path}`)) out.push({ kind: 'REMOVED', key: `${file}#${path}`, detail: `engine ${J(dtcg.get(path).$value)}, not in the export` });
  }
  return out;
};
/** The floors, per type: a brand whose DTCG has none of one would make that arm vacuous. */
const MIN_MOTION: Record<string, number> = { duration: 20, cubicBezier: 10, spring: 3, dimension: 1 };
const motionFloors = (brand: string, motion: Map<string, any>): void => {
  for (const [type, min] of Object.entries(MIN_MOTION)) {
    const n = [...motion.values()].filter((l) => l.$type === type).length;
    ok(n >= min, `${brand} motion: the engine's DTCG holds ${n} ${type} tokens with a Figma form (at least ${min})`);
  }
};

// ── text spacing: the round trip to the engine's DTCG (#2423) ───────────────────────────────────────
const TEXT_SPACING_GROUPS = ['line-height', 'line-height-role', 'letter-spacing', 'letter-spacing-role'];
const TEXT_SPACING_FILE = 'shared/text-spacing.json';
/** Every DTCG leaf of the four text-spacing groups under `<root>.core.font`, by dotted path. */
const dtcgTextSpacing = (brand: string): Map<string, any> => {
  const tree = JSON.parse(readFileSync(join(REPO, 'packages/engine/out', `${brand}.tokens.json`), 'utf8'));
  const root = Object.keys(tree).find((k) => !k.startsWith('$'))!;
  const out = new Map<string, any>();
  for (const g of TEXT_SPACING_GROUPS) {
    for (const [k, leaf] of Object.entries(tree[root]?.core?.font?.[g] ?? {})) if (!k.startsWith('$')) out.set(`${root}.core.font.${g}.${k}`, leaf);
  }
  return out;
};
/** The export's text-spacing leaves against the DTCG's: ADDED, REMOVED, RETYPED and VALUE, each by `<file>#<path>`. */
const textSpacingRoundTrip = (exported: Map<string, Leaf>, dtcg: Map<string, any>): Diff[] => {
  const out: Diff[] = [];
  for (const [k, a] of exported) {
    const [f, path] = k.split('#');
    if (!f.endsWith('/text-spacing.json')) continue;
    const leaf = f === TEXT_SPACING_FILE ? dtcg.get(path) : undefined;
    if (!leaf) { out.push({ kind: 'ADDED', key: k, detail: `${a.$type} ${J(a.$value)} — no text-spacing token at this path in the engine's DTCG` }); continue; }
    if (a.$type !== 'number' || leaf.$type !== 'number') { out.push({ kind: 'RETYPED', key: k, detail: `export ${a.$type}, engine ${leaf.$type} (both must be number)` }); continue; }
    if (a.$value !== leaf.$value) out.push({ kind: 'VALUE', key: k, detail: `export ${J(a.$value)}, engine ${J(leaf.$value)}` });
  }
  for (const path of dtcg.keys()) if (!exported.has(`${TEXT_SPACING_FILE}#${path}`)) out.push({ kind: 'REMOVED', key: `${TEXT_SPACING_FILE}#${path}`, detail: `engine ${J(dtcg.get(path).$value)}, not in the export` });
  return out;
};
/** The floor per group: a brand whose DTCG had none of one would make that group's arm vacuous. */
const MIN_TEXT_SPACING = 5;
const textSpacingFloors = (brand: string, ts: Map<string, any>): void => {
  for (const g of TEXT_SPACING_GROUPS) {
    const n = [...ts.keys()].filter((p) => p.split('.').slice(-2, -1)[0] === g).length;
    ok(n >= MIN_TEXT_SPACING, `${brand} text spacing: the engine's DTCG holds ${n} ${g} tokens (at least ${MIN_TEXT_SPACING})`);
  }
};

// ── the brands: discovered, then placed ─────────────────────────────────────────────────────────────
console.log(`Read-back parity (#2351 gap 2, offline) — Apply Theme's file vs the engine's Figma emission\n${'='.repeat(78)}`);
const discovered = readdirSync(FIGMA_OUT, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
for (const id of discovered) ok(id in SOURCES || id in EXCLUDED, `brands: ${id} is placed (a design.md to apply, or excluded with a reason)`);
for (const id of [...Object.keys(SOURCES), ...Object.keys(EXCLUDED)]) ok(discovered.includes(id), `brands: ${id} still has a Figma emission (out/figma/${id}/)`);
for (const [id, why] of Object.entries(EXCLUDED)) console.log(`  · ${id}: excluded — ${why}`);
const GATED = discovered.filter((id) => id in SOURCES);

// ── the shim refuses what Figma refused (spike #2403), so a regression in the executor is caught here ──
{
  const f = new FileShim();
  const col = f.createVariableCollection('motion');
  const mode = col.modes[0].modeId;
  const refuses = (fn: () => void): boolean => { try { fn(); return false; } catch { return true; } };
  const t = f.createVariable('t', col, 'TIMING');
  const e = f.createVariable('e', col, 'EASING');
  const fl = f.createVariable('f', col, 'FLOAT');
  ok(refuses(() => { t.scopes = []; }) && refuses(() => { e.scopes = []; }) && !refuses(() => { fl.scopes = []; }),
    'shim (#2412): a scopes write throws on TIMING and EASING, as Figma does, and not on FLOAT');
  ok(refuses(() => e.setValueForMode(mode, { type: 'CUSTOM_SPRING', easingFunctionSpring: { bounce: 0.1, stiffness: 700 } }))
    && !refuses(() => e.setValueForMode(mode, { type: 'CUSTOM_SPRING', easingFunctionSpring: { bounce: 0.1 } })),
    'shim (#2412): an EASING spring takes bounce alone; a stiffness key is refused');
  ok(refuses(() => t.setValueForMode(mode, f.createVariableAlias(fl))) && !refuses(() => t.setValueForMode(mode, 0.2))
    && refuses(() => t.setValueForMode(mode, { type: 'CUSTOM_SPRING', easingFunctionSpring: { bounce: 0.1 } })),
    'shim (#2412): TIMING takes a number; an alias to a FLOAT and an easing object are refused');
}

// ── the motion executor binds an alias across collections (#4589), and never guesses ──
// A hand-built one-row plan, typed here: `x/motion/distance/nudge`, a FLOAT aliasing `x/space/100`, which only another
// collection holds. Bound when the file holds it once; a named miss when it holds none, or two.
{
  const NUDGE = 'x/motion/distance/nudge', SPACE = 'x/space/100';
  const plan = [{ name: 'motion', modes: ['Default'], rows: [{ name: NUDGE, resolvedType: 'FLOAT' as const, scopes: [], description: '', hidden: false, valuesByMode: [8], aliasByMode: [SPACE] }] }];
  const fileWith = (n: number): { f: FileShim; space: any } => {
    const f = new FileShim();
    let space: any;
    for (let i = 0; i < n; i++) { const c = f.createVariableCollection(i ? `elsewhere${i}` : 'space'); space ??= f.createVariable(SPACE, c, 'FLOAT'); if (i) f.createVariable(SPACE, c, 'FLOAT'); }
    return { f, space };
  };
  const once = fileWith(1), none = fileWith(0), twice = fileWith(2);
  const r1 = await applyVarCollectionPlan(plan, once.f as any), r0 = await applyVarCollectionPlan(plan, none.f as any), r2 = await applyVarCollectionPlan(plan, twice.f as any);
  const val = (f: FileShim): any => Object.values(f.vars.find((v: any) => v.name === NUDGE)?.valuesByMode ?? {})[0];
  ok(r1.bound === 1 && r1.misses.length === 0 && val(once.f)?.type === 'VARIABLE_ALIAS' && val(once.f).id === once.space.id
    && JSON.stringify(once.f.vars.find((v: any) => v.name === NUDGE)?.scopes) === '[]',
    `#4589: the motion executor binds ${NUDGE} to ${SPACE} in another collection, and writes its scopes [] (bound ${r1.bound}, misses ${JSON.stringify(r1.misses)})`);
  ok(r0.bound === 0 && r0.misses.join() === `${NUDGE} @Default -> ${SPACE}` && r2.bound === 0 && r2.misses.join() === `${NUDGE} @Default -> ${SPACE} (the file holds two)` && val(twice.f) === 8,
    `#4589: with ${SPACE} absent, or held twice, the bind is a named miss and the row keeps its 8 (${JSON.stringify(r0.misses)}; ${JSON.stringify(r2.misses)})`);
}
ok(GATED.length >= MIN_BRANDS, `brands: ${GATED.length} gated (${GATED.join(', ')}), at least ${MIN_BRANDS}`);

for (const brand of GATED) {
  console.log(`\n${brand}`);
  try {
    const input: BrandInput = brandFromDesignMd(readFileSync(join(EXAMPLES, SOURCES[brand]), 'utf8'));
    // ACTUAL: a fresh file, every face the brand's text plan asks for available, then the plugin's Apply Theme.
    const file = new FileShim();
    const faces = new Map<string, { family: string; style: string }>();
    for (const r of themePlans(input).textPlan) faces.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
    file.faces = [...faces.values()];
    const heldBefore = holdsInput(file.root as any, input);
    const applied = await runApplyTheme(input, file as any);
    ok(applied.guarded.ok === true, `${brand}: Apply Theme ran without a pre-flight refusal`);
    // #3081 Q810 A: Apply Theme stores the brand it wrote, so Update file's badge stops counting the Theme item. The
    // panel's `isDirty` baseline is not what resets: that is the brand as loaded. A brand one lever apart is still unapplied.
    const other: BrandInput = { ...input, controlShape: input.controlShape === 'pill' ? 'rounded' : 'pill' };
    ok(!heldBefore && holdsInput(file.root as any, input) && !holdsInput(file.root as any, other),
      `${brand} #3081: before Apply Theme the fresh file holds no brand; after it, the file holds the brand applied, and not one a lever apart (before ${heldBefore})`);
    // #3422 Q44.1 A (the owner's to confirm): Apply Theme also stamps the print of what it wrote, so the recount reads the
    // file as holding the brand only while this plugin's emission for it is the one written. The print the recount
    // compares is worked out here from the brand alone. MUTATION: `apply-theme.ts` not stamping → this arm, by name.
    const printHere = (b: BrandInput): string => emissionOf(themePlans(b));
    ok(!themeDue(file.root as any, input, () => printHere(input)) && themeDue(file.root as any, other, () => printHere(other)),
      `${brand} #3422 Q44.1 A: after Apply Theme the recount finds nothing to apply for the brand written, and something for one a lever apart`);
    // Motion in the file (#2412): every variable in `motion` is TIMING or EASING, left at ALL_SCOPES (no scopes write
    // reached the host, which would have thrown), and the count is the plan's. The one exception is the nudge distance
    // (#4589), typed by name here: a FLOAT with no scope, aliasing `space/100` in the `space` collection in every mode.
    const motionCol = file.collections.find((c: any) => c.name === 'motion');
    const motionVars = motionCol ? file.vars.filter((v: any) => v.variableCollectionId === motionCol.id) : [];
    const planned = applied.plans.motionPlan.reduce((n, p) => n + p.rows.length, 0);
    const root = applied.plans.motionPlan[0]?.rows[0]?.name.split('/')[0];
    const NUDGE = `${root}/motion/distance/nudge`;
    ok(motionVars.length === planned && planned > 0
      && motionVars.every((v: any) => v.name === NUDGE || ((v.resolvedType === 'TIMING' || v.resolvedType === 'EASING') && JSON.stringify(v.scopes) === '["ALL_SCOPES"]'))
      && motionVars.some((v: any) => v.resolvedType === 'TIMING') && motionVars.some((v: any) => v.resolvedType === 'EASING'),
      `${brand} motion: Apply Theme wrote ${motionVars.length} of ${planned} motion variables, all TIMING or EASING at ALL_SCOPES but the nudge distance`);
    const nudge = motionVars.find((v: any) => v.name === NUDGE);
    const spaceCol = file.collections.find((c: any) => c.name === 'space');
    const space100 = file.vars.find((v: any) => v.name === `${root}/space/100` && v.variableCollectionId === spaceCol?.id);
    const nudgeVals: any[] = nudge ? Object.values(nudge.valuesByMode ?? {}) : [];
    ok(!!nudge && !!space100 && nudge.resolvedType === 'FLOAT' && JSON.stringify(nudge.scopes) === '[]'
      && nudgeVals.length > 0 && nudgeVals.every((x) => x?.type === 'VARIABLE_ALIAS' && x.id === space100.id),
      `${brand} motion #4589: Apply Theme writes ${NUDGE} as a FLOAT with no scope, aliasing ${root}/space/100 in the space collection in every mode (got ${nudge ? `${nudge.resolvedType} [${nudge.scopes}] ${JSON.stringify(nudgeVals)}` : 'absent'})`);
    // Text spacing in the file (#2423): every variable in `text-spacing` is a FLOAT with no scopes, so no picker
    // offers a multiplier for a field Figma binds as pixels, and the count is the plan's.
    const tsCol = file.collections.find((c: any) => c.name === 'text-spacing');
    const tsVars = tsCol ? file.vars.filter((v: any) => v.variableCollectionId === tsCol.id) : [];
    const tsPlanned = applied.plans.floatPlan.filter((p) => p.name === 'text-spacing').reduce((n, p) => n + p.create.length, 0);
    ok(tsVars.length === tsPlanned && tsPlanned > 0 && tsVars.every((v: any) => v.resolvedType === 'FLOAT' && JSON.stringify(v.scopes) === '[]'),
      `${brand} text spacing: Apply Theme wrote ${tsVars.length} of ${tsPlanned} text-spacing variables, all FLOAT with no scopes`);
    ok(file.vars.length > 0 && file.styles.text.length > 0 && file.styles.effect.length > 0,
      `${brand}: the file holds what Apply Theme wrote (${file.vars.length} variables, ${file.styles.text.length} text, ${file.styles.effect.length} effect, ${file.styles.grid.length} grid, ${file.styles.paint.length} paint styles)`);

    // The shim is a host: TokenPress reads its variables and styles directly, the way it reads Figma's.
    const fromShim: Adapted = { collections: file.collections, variables: file.vars, textStyles: file.styles.text, effectStyles: file.styles.effect, paintStyles: file.styles.paint } as unknown as Adapted;
    const actual = leavesOf((await runTokenPress(fromShim)).files);
    const expected = leavesOf((await runTokenPress(adaptBrand(brand, join(FIGMA_OUT, brand)))).files);
    ok(expected.size > 0 && actual.size > 0, `${brand}: both exports hold tokens (shim ${actual.size}, emission ${expected.size})`);
    // THE BRAND LAYER (#4472, Q-BL5 A): a brand whose emission has a `brand` collection is compared with it, not exempted.
    // Its leaves cross the comparison above like any other collection's; this arm proves they are THERE on both sides,
    // one per twin per brand, so a writer that wrote no layer cannot pass by the layer being absent from both exports.
    // The count is read off the committed emission's files, which the writer never reads.
    const brandFiles = readdirSync(join(FIGMA_OUT, brand)).filter((f) => /^brand\.[^.]+\.json$/.test(f));
    const brandTwins = brandFiles.reduce((n, f) => n + JSON.parse(readFileSync(join(FIGMA_OUT, brand, f), 'utf8')).variables.length, 0);
    const inBrand = (m: Map<string, unknown>): number => [...m.keys()].filter((k) => /(^|\/)brand\.json#/.test(k.split('#')[0] + '#') || /#[^.]+\.brand\./.test(k)).length;
    if (brandFiles.length) {
      const bCol = file.collections.find((c: any) => c.name === 'brand');
      const bVars = bCol ? file.vars.filter((v: any) => v.variableCollectionId === bCol.id) : [];
      const loud = bVars.filter((v: any) => v.hiddenFromPublishing !== true || JSON.stringify(v.scopes) !== '[]' || Object.keys(v.codeSyntax ?? {}).length).map((v: any) => v.name);
      ok(brandTwins > 100 && inBrand(actual) === brandTwins && inBrand(expected) === brandTwins
        && JSON.stringify(bCol?.modes.map((m: any) => m.name)) === JSON.stringify(brandFiles.map((f) => f.slice('brand.'.length, -'.json'.length)).sort((a, b) => (a === brand ? -1 : b === brand ? 1 : a < b ? -1 : a > b ? 1 : 0)))
        && bVars.length * brandFiles.length === brandTwins && !loud.length,
        `${brand} brand layer (#4472): Apply Theme wrote the brand collection the emission holds, the file's own brand first, every twin hidden with no scopes or code syntax, and both exports carry its ${brandTwins} leaves (shim ${inBrand(actual)}, emission ${inBrand(expected)}, modes ${JSON.stringify(bCol?.modes.map((m: any) => m.name))}, loud ${JSON.stringify(loud.slice(0, 3))})`);
    }
    // The washes: compared above like every leaf, then checked against the emission and as written (#2365).
    const washes = washesOf(brand);
    const byName = new Map(file.vars.map((v: any) => [v.name, v]));
    const colName = (v: any) => file.collections.find((c: any) => c.id === v.variableCollectionId)?.name ?? '?';
    const diffs = diffExports(actual, expected);
    // A Hover fill None brand plans no outline wash (#4604), but every brand plans the slider halo's pair (#5185 Option A),
    // the disc's ink at an opacity, in each of its modes. Those are its only washes.
    const halos = washes.filter((w) => /\/color\/interactive\/neutral\/indicator\/halo\/(hover|pressed)$/.test(w.name));
    ok(NO_WASH.has(brand) ? washes.length === halos.length && halos.length >= 8 : washes.length >= MIN_WASHES && halos.length >= 8,
      `${brand} washes (#2365): the emission plans ${washes.length} wash leaves, ${halos.length} of them the slider halo's (${NO_WASH.has(brand) ? 'the halo only: Hover fill None, #4604' : `at least ${MIN_WASHES}`})`);
    const offValue: string[] = [];
    for (const w of washes) {
      const leaf = actual.get(washKey(w, byName.has(w.name) ? colName(byName.get(w.name)) : '?'));
      const val: any = leaf?.$value;
      const fits = leaf?.$type === 'color' && val && val.colorSpace === 'srgb' && Array.isArray(val.components)
        && val.components.length === 3 && val.components.every((c: unknown, i: number) => typeof c === 'number' && Math.abs(c - w.rgb[i]) <= COLOR_TOL)
        && typeof val.alpha === 'number' && Math.abs(val.alpha - w.percent / 100) <= COLOR_TOL;
      if (!fits) offValue.push(`${w.name} @${w.mode}: exported ${J(leaf && { $type: leaf.$type, $value: leaf.$value })}, emission rgb ${J(w.rgb)} at ${w.percent}%`);
    }
    ok(offValue.length === 0, `${brand} washes (#2365): each of the ${washes.length} exports as the emission's color at its opacity, as a literal${offValue.length ? ` — ${offValue.slice(0, 3).join('; ')}` : ''}`);
    const wrong: string[] = [];
    for (const w of washes) {
      const v: any = byName.get(w.name);
      const col: any = v && file.collections.find((c: any) => c.id === v.variableCollectionId);
      const modeId = col?.modes.find((m: any) => m.name === w.mode)?.modeId;
      const val = v && modeId ? v.valuesByMode[modeId] : undefined;
      const nameOf = (a: any) => (a && a.type === 'VARIABLE_ALIAS' ? file.vars.find((x: any) => x.id === a.id)?.name : undefined);
      if (!val || nameOf(val.color) !== w.color || nameOf(val.opacity) !== w.opacity) wrong.push(`${w.name} @${w.mode}: file ${J(val && { color: nameOf(val.color), opacity: nameOf(val.opacity) })}, emission ${J({ color: w.color, opacity: w.opacity })}`);
    }
    ok(wrong.length === 0, `${brand} washes (#2365): each of the ${washes.length} is written as its color alias at its opacity alias, as the emission plans${wrong.length ? ` — ${wrong.slice(0, 4).join('; ')}` : ''}`);
    report(`${brand} export`, diffs, ['ADDED', 'REMOVED', 'RETYPED', 'VALUE', 'DESCRIPTION', 'CODE SYNTAX']);
    // #4667: the agreement above passes two exports that both lack every code syntax, so the shim's must carry some.
    const withWeb = [...actual.values()].filter((l) => l.$extensions?.figma?.codeSyntax?.WEB).length;
    ok(withWeb > 0, `${brand} code syntax (#4667): Apply Theme's file exports ${withWeb} leaves with a WEB code syntax`);
    // #4667, the owner decision of 2026-11-30: the code name goes in the code syntax field, never into the description.
    // DESCRIPTION above holds the file to the emission, so an engine that appended the name and regenerated moves both
    // sides together; this reads only what Apply Theme left in the file, each variable against its own name, spelled
    // here (`--<path with ->`) and as the code syntax the file holds. The emission side is `check-code-syntax.mjs`'s
    // [DESCRIPTION]. MUTATION: `writeCodeSyntax` appending the name to `v.description` → this arm, by name. The match
    // is `carriesOwnName` below the helpers (#4750): the bare name or `--name`, on a name boundary, case-sensitive.
    const codeNamed = file.vars.filter((v: any) => carriesOwnName(String(v.name), v.codeSyntax?.WEB, String(v.description ?? '')))
      .map((v: any) => `${v.name}: ${J(v.description)}`);
    ok(file.vars.length > 0 && codeNamed.length === 0,
      `${brand} description (#4667): none of Apply Theme's ${file.vars.length} variable descriptions carries the variable's own code name${codeNamed.length ? ` — ${codeNamed.length} do: ${codeNamed.slice(0, 3).join('; ')}` : ''}`);

    // #3399 (Q22 A, Q22.1 A): WHAT THE FOCUS EDGE BINDS, AS APPLY THEME WRITES IT. A focused field's edge is its own stroke,
    // weighted by `focus/ring/width` and painted in `color/border/focus` or its status role, at the field's
    // `radius/sm`; at rest the weight is `border-width/hairline`. Each must be a variable in the file Apply Theme left,
    // and the two weights must resolve, through any alias chain, to the literal 2px and 1px in every mode, so the edge a
    // designer gets in an applied file is the edge the components were built against.
    {
      const EDGE: Record<string, number | null> = {
        'focus/ring/width': 2, 'border-width/hairline': 1, 'radius/sm': null,
        'color/border/focus': null, 'color/border/danger': null, 'color/border/warning': null, 'color/border/success': null, 'color/field/border/rest': null,
      };
      const byTail = (tail: string) => file.vars.filter((v: any) => v.name === tail || String(v.name).endsWith(`/${tail}`));
      const resolveNum = (v: any, modeId: string, depth = 0): unknown => {
        const val = v?.valuesByMode?.[modeId] ?? Object.values(v?.valuesByMode ?? {})[0];
        if (val && typeof val === 'object' && (val as any).type === 'VARIABLE_ALIAS' && depth < 8) {
          const t: any = file.vars.find((x: any) => x.id === (val as any).id);
          return resolveNum(t, Object.keys(t?.valuesByMode ?? {}).includes(modeId) ? modeId : Object.keys(t?.valuesByMode ?? {})[0], depth + 1);
        }
        return val;
      };
      const off: string[] = [];
      for (const [tail, px] of Object.entries(EDGE)) {
        const found = byTail(tail);
        if (found.length === 0) { off.push(`${tail}: not in the file`); continue; }
        if (px === null) continue;
        for (const v of found) for (const modeId of Object.keys(v.valuesByMode ?? {})) {
          const got = resolveNum(v, modeId);
          if (got !== px) off.push(`${v.name} @${modeId}: ${J(got)}, not ${px}`);
        }
      }
      ok(off.length === 0, `${brand} focus edge (#3399): Apply Theme writes every variable the focus edge binds (${Object.keys(EDGE).join(', ')}), the focus width resolving to 2px and the hairline to 1px in every mode${off.length ? ` — ${off.slice(0, 4).join('; ')}` : ''}`);
    }

    // Motion, both exports against the engine's DTCG (#2394, #2412).
    const motion = dtcgMotion(brand);
    motionFloors(brand, motion);
    report(`${brand} motion, Apply Theme's file → DTCG`, motionRoundTrip(actual, motion), ['ADDED', 'REMOVED', 'RETYPED', 'VALUE']);
    report(`${brand} motion, the emission → DTCG`, motionRoundTrip(expected, motion), ['ADDED', 'REMOVED', 'RETYPED', 'VALUE']);
    // Text spacing, both exports against the engine's DTCG (#2423).
    const textSpacing = dtcgTextSpacing(brand);
    textSpacingFloors(brand, textSpacing);
    report(`${brand} text spacing, Apply Theme's file → DTCG`, textSpacingRoundTrip(actual, textSpacing), ['ADDED', 'REMOVED', 'RETYPED', 'VALUE']);
    report(`${brand} text spacing, the emission → DTCG`, textSpacingRoundTrip(expected, textSpacing), ['ADDED', 'REMOVED', 'RETYPED', 'VALUE']);

    // The two channels no exporter reads, compared as written.
    const varName = (id: string) => file.vars.find((v: any) => v.id === id)?.name;
    const grids = readStyles(brand, 'grid-styles.json'), gradients = readStyles(brand, 'gradient-styles.json');
    report(`${brand} grid styles (${grids.length} emitted)`, compareStyles('grid-styles', file.styles.grid.map(gridShape), grids.map(gridShape)), ['ADDED', 'REMOVED', 'VALUE']);
    report(`${brand} gradient paint styles (${gradients.length} emitted)`,
      compareStyles('gradient-styles', file.styles.paint.map((s: any) => gradientFromShim(s, varName)), gradients.map(gradientFromEmission)), ['ADDED', 'REMOVED', 'VALUE']);
    // Effect styles as written (#5278): each layer's values and the variable each field binds, shim against emission. A
    // two-brand file's shadows bind their color and blur to `brand` twins, which no export reads; the floor below proves
    // the bindings are THERE, read off the committed emission, so a writer that bound nothing cannot pass by agreeing
    // with an emission that binds nothing.
    const effects = readStyles(brand, 'shadow-styles.json');
    report(`${brand} effect styles (${effects.length} emitted)`,
      compareStyles('shadow-styles', file.styles.effect.map((s: any) => effectShape(s, (a) => (a?.id ? varName(a.id) ?? null : null))), effects.map((s) => effectShape(s, (a) => a?.name ?? null))), ['ADDED', 'REMOVED', 'VALUE']);
    if (brandFiles.length) {
      const layers = effects.filter((s) => /^shadow(-dark|-hc-dark)?\//.test(s.name)).flatMap((s) => s.effects as any[]);
      const unbound = layers.filter((e) => !/\/brand\/(light|dark|hc-dark)\/shadow\/.+\/color$/.test(e.boundVariables?.color?.name ?? '') || !/\/brand\/(light|dark|hc-dark)\/shadow\/.+\/blur$/.test(e.boundVariables?.radius?.name ?? ''));
      ok(layers.length >= 39 && !unbound.length,
        `${brand} shadows (#5278): every one of the ${layers.length} layers of shadow/*, shadow-dark/* and shadow-hc-dark/* binds its color and blur to brand twins, in the emission and so in the file${unbound.length ? ` — unbound: ${J(unbound[0])}` : ''}`);
    }
  } catch (e) {
    ok(false, `${brand}: the comparison threw — ${(e as Error)?.message ?? String(e)}`);
  }
}

// The excluded brands have no brief to apply, but their emission still exports: its motion and text spacing are held
// to the DTCG too.
for (const brand of Object.keys(EXCLUDED).filter((id) => discovered.includes(id))) {
  console.log(`\n${brand} (emission only)`);
  try {
    const motion = dtcgMotion(brand);
    motionFloors(brand, motion);
    const emitted = leavesOf((await runTokenPress(adaptBrand(brand, join(FIGMA_OUT, brand)))).files);
    report(`${brand} motion, the emission → DTCG`, motionRoundTrip(emitted, motion), ['ADDED', 'REMOVED', 'RETYPED', 'VALUE']);
    const textSpacing = dtcgTextSpacing(brand);
    textSpacingFloors(brand, textSpacing);
    report(`${brand} text spacing, the emission → DTCG`, textSpacingRoundTrip(emitted, textSpacing), ['ADDED', 'REMOVED', 'RETYPED', 'VALUE']);
  } catch (e) {
    ok(false, `${brand}: the motion comparison threw — ${(e as Error)?.message ?? String(e)}`);
  }
}

console.log(failed ? `\n✗ read-back parity: ${failed} assertion(s) failed` : '\nread-back parity: all assertions pass');
process.exit(failed ? 1 : 0);
