/**
 * MCP paste PARITY + SIZE gate (#111 / #1553).
 *
 *   npx tsx apps/plugin/test-mcp-paste.ts
 *
 * Proves the paste-in Apply Theme (`mcp-paste.ts` → numbered `use_figma` scripts, each running a bundle of
 * the plugin's own executors) leaves a file IDENTICAL to the plugin's Apply Theme (`apply-theme.ts`'s
 * `runApplyTheme`, the sequence `main.ts` runs), by running both against the same in-memory file model and
 * comparing everything the file holds afterward. The scripts are executed exactly as `use_figma` runs them
 * — as the body of an async function whose only binding is `figma` — so what is tested is the emitted text,
 * bundle and all, not the module it was built from.
 *
 * INDEPENDENCE (docs/34). The expected side is the plugin path, which does not go through the generator,
 * the bundler, the slicer or the runtime; the actual side goes through all four. The shim is shared on
 * purpose — it is the HOST, and both sides must write to the same host for "the same file" to mean
 * anything. Each arm compares one projection of the file and is named for it, so dropping one executor
 * call from the runtime (say `applyGridStylePlan`) fails "grid styles" and nothing that is not about grids.
 *
 * The arms, by name:
 *   · parity/<brand>: collections + modes · variables · values · aliases · scopes · effect styles ·
 *     paint styles · grid styles · text styles · mode stamps (#1581) · persisted brand (#131) · every step ok
 *   · idempotent/<brand>: a second paste run creates nothing and changes nothing
 *   · re-theme: brand A then brand B, both paths, same file
 *   · interrupted (#3742): a paste of brand B stopped after its first write step, then before its persist step, leaves
 *     no print, so the recount reads the file as due for brand A and brand B; a whole paste stamps it again
 *   · slicing: the plan cut into many more scripts than a real run leaves the same file
 *   · readback: the read-back scripts + `compareReadback` find nothing on a clean file, and name a
 *     changed value and a deleted style when one is planted
 *   · summary: `summarize` (report.ts's body) says PASS on a clean run and FAIL, by name, on a drift or a
 *     missing result
 *   · ledger: on a host that refuses shared plugin data, every step says so, the file is otherwise the
 *     plugin's, and the merged ledger is what lets a second run's pre-flight pass (without it, it refuses)
 *   · pre-flight: a foreign same-named collection is reported and nothing is written
 *   · binding scope (#1904): a stranded same-named copy of every variable takes no binding on a second paste
 *   · cleanup: removes what the run made, keeps a foreign collection and a designer's style, by name
 *   · shim premise: a removed style, variable or collection is dead, and a collection's removal kills its
 *     variables — without it the next arm is vacuous
 *   · cleanup read-after-remove/<live|ledger> (#1790): a hand-built file, literal expectations — the step
 *     reads nothing off an object it removed, and reports and leaves exactly what it should
 *   · pack: the transport encoding round-trips every example brand's plans
 *   · components: dependency order, every script compiles, the `loadAllPagesAsync` adapter
 *   · size: every script for every example brand is ≤ SCRIPT_CEILING
 *   · headroom (#4749): every script the generator cannot cut keeps HEADROOM_MARGIN under a ceiling stated here, with
 *     and without a real baked ledger
 *   · ledger/second run (#4749): a second paste with the ledger baked in succeeds, and each write step reads the
 *     records of the collections it writes (a planted stamp survives in each step's own returned record)
 *   · ledger/rename source (#4770): a ledger record stamped under a `COLLECTION_RENAMES` source name is carried to the
 *     step that writes the rename's target, which keeps its planted stamp after the rename pass moves the collection
 *   · size/one member (#3418): a set member that will not fit in a chunk alone is a thrown error naming it
 *   · size/pages (#3414): no chunk script carries the file taxonomy, so a new component page costs a chunk nothing;
 *     each set is placed once, by its own script, before its first chunk
 *   · font preload/<custom mode's own family|brand twins> (#5378): a paste over bound styles loads the faces Apply Theme
 *     preloads beside the text plan's, so the host refuses no family write
 *   · missing weight (#4498): on a family with no Semi Bold, a paste writes the nearest weight, skips no style, and names it
 *   · stand-in refused (#4498): a stand-in weight Figma lists but won't load costs only the styles that need it
 *   · set description (#1657): a pasted set carries its def's description, a designer's own is kept, and a refused set is untouched
 *   · skipped keys (#4089): the paste planner names each x-prism3 key it does not read
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { figmaAnatomySet, componentDefs, standaloneComponentDescription, planBoundVars, planPaintVars, planTextStyles } from '@prism3/engine/components';
import { planSetChunks } from '@prism3/engine/paste';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { pack, unpack, componentFigma, runComponentEmit } from './src/mcp-steps';
import { themeDue, emissionOf, EMISSION_KEY } from './src/theme-emission';
import { LEFT_OUT_KEY, PASTE_LEFT_KEY, readLeftOut } from './src/theme-left-out';
import { readRecord, recordOf } from './src/theme-record';
import { COMING_KEY, HELD_KEY } from './src/file-moved';
import { DETAILS_KEY } from './src/variable-details';
import { NS } from './src/persist-figma';
import { renameMap, CORE_COLLECTION } from '@prism3/engine/figma';
import { fixHostMethods, makeShim } from './component-shim';
import type { Page } from './component-shim';
import { previewUpdate } from './src/update-plan';
import { STAMP_KEY } from './src/write-components';
import { FileShim } from './file-shim';
import type { FileShimOpts as Opts } from './file-shim';
import type { StepReport, Ledger } from './src/mcp-steps';
import {
  themeScripts, themeCleanupScript, componentScripts, componentCleanupScripts, number, buildOrder, compareReadback,
  mergeLedgers, brandFromDesignMd, summarize, ENGINE_VERSION, SCRIPT_CEILING, bundleStep, emitPitch,
} from './mcp-paste';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

/* ── the file model ─────────────────────────────────────────────────────────────────────────────────── */

// `FileShim`, the one file model, lives in `file-shim.ts` (moved unchanged, #2351) so the export-parity gate
// drives the same host this suite does. Its header lists what it models and why.

/** Every face the example brands' text plans ask for, so no text style is skipped for want of a font. */
const allFaces = (inputs: BrandInput[]) => {
  const out = new Map<string, { family: string; style: string }>();
  for (const i of inputs) for (const r of themePlans(i).textPlan) out.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
  return [...out.values()];
};

/** The file, reduced to plain data with every id replaced by a name — ids differ between two shims. */
const snapshot = (f: FileShim) => {
  const colById = new Map(f.collections.map((c) => [c.id, c] as const));
  const varById = new Map(f.vars.map((v) => [v.id, v] as const));
  const modeName = (c: any, id: string) => c.modes.find((m: any) => m.modeId === id)?.name ?? `?${id}`;
  const val = (x: any) => (x && typeof x === 'object' && x.type === 'VARIABLE_ALIAS' ? { alias: varById.get(x.id)?.name ?? `?${x.id}` } : x);
  const bound = (b: Record<string, any>) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, val(v)]).sort());
  const deep = (x: any): any => {
    if (Array.isArray(x)) return x.map(deep);
    if (x && typeof x === 'object') {
      if (x.type === 'VARIABLE_ALIAS') return val(x);
      return Object.fromEntries(Object.entries(x).filter(([, v]) => typeof v !== 'function').map(([k, v]) => [k, deep(v)]).sort(([a], [b]) => (a < b ? -1 : 1)));
    }
    return x;
  };
  const collections = f.collections.map((c) => {
    let owned: string[] = [];
    try { owned = JSON.parse(c.data.get('prism3/modes:owned') ?? '[]').map((id: string) => modeName(c, id)).sort(); } catch { owned = ['<unparseable>']; }
    return { name: c.name, modes: c.modes.map((m: any) => m.name), owned };
  }).sort((a, b) => (a.name < b.name ? -1 : 1));
  const variables = f.vars.map((v) => {
    const c = colById.get(v.variableCollectionId);
    return {
      key: `${c?.name}/${v.name}`, type: v.resolvedType, scopes: [...v.scopes], hidden: v.hiddenFromPublishing, description: v.description,
      // `deep`, not `val` (#4157): a wash's value nests its aliases ({ color, opacity }), and those ids differ between two
      // shims too, as soon as one side makes an object the other does not (the plugin's mode probe).
      values: Object.fromEntries(Object.entries(v.valuesByMode).map(([m, x]) => [modeName(c, m), deep(x)]).sort()),
    };
  }).sort((a, b) => (a.key < b.key ? -1 : 1));
  const styles = Object.fromEntries((['effect', 'paint', 'grid', 'text'] as const).map((k) => [k, f.styles[k].map((s) => {
    const { id: _id, boundVariables, ...rest } = s;
    return { ...deep(rest), boundVariables: bound(boundVariables) };
  }).sort((a: any, b: any) => (a.name < b.name ? -1 : 1))]));
  // #6077: what the paste's scripts tell its last one, so those keys are the paste's alone. What a run left out is both's.
  // #6009: the plugin alone stamps what the file reads as after Theme (`file-moved.ts`). A file the paste wrote has none for its
  // brand, so the panel asks before its first Theme write there.
  // #7102: nor does a paste leave the print of each variable's description, scopes, code name and switch (`variable-details.ts`).
  const root = Object.fromEntries(Object.entries(f.rootRecord()).filter(([k]) => !k.startsWith(`${NS}/${PASTE_LEFT_KEY}:`) && !k.startsWith(`${NS}/${HELD_KEY}`) && !k.startsWith(`${NS}/${DETAILS_KEY}`) && k !== `${NS}/${COMING_KEY}`));
  return { collections, variables, styles, root };
};
type Snap = ReturnType<typeof snapshot>;
const J = (x: unknown) => JSON.stringify(x);

/** Run a script exactly as `use_figma` does: the body of an async function whose one binding is `figma`. */
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (...a: string[]) => (f: unknown) => Promise<StepReport>;
const runScript = async (js: string, f: FileShim): Promise<StepReport> => {
  f.loaded = new Set();   // a fresh plugin run: nothing loaded by an earlier call survives into this one
  return new AsyncFunction('figma', js)(f);
};
const runAll = async (scripts: { js: string }[], f: FileShim): Promise<StepReport[]> => {
  const out: StepReport[] = [];
  for (const s of scripts) out.push(await runScript(s.js, f));
  return out;
};
const writes = (input: BrandInput, ledger?: Ledger) => number(themeScripts(input, { ledger })).filter((s) => s.phase === 'preflight' || s.phase === 'theme');
const readbacks = (input: BrandInput, ledger?: Ledger) => number(themeScripts(input, { ledger })).filter((s) => s.phase === 'readback');

/** First differing element, for a failure message that points somewhere. */
const firstDiff = (a: unknown[], b: unknown[]): string => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (J(a[i]) !== J(b[i])) return ` — first difference at #${i}: plugin ${J(a[i])?.slice(0, 160)} vs paste ${J(b[i])?.slice(0, 160)}`;
  return '';
};

/** The named projections compared by the parity arms — one per thing an executor writes. */
const arms = (a: Snap, b: Snap, plans: ReturnType<typeof themePlans>): [string, boolean, string][] => {
  // An arm may be empty on both sides only when the PLAN emits nothing for it (ref-legacy-redesign has no
  // gradients); an arm empty where the plan has rows would be two empty files agreeing, which proves nothing.
  const planned: Record<string, number> = {
    'effect styles': plans.stylesPlan.effects.length, 'paint styles': plans.stylesPlan.paints.length,
    'grid styles': plans.gridPlan.length, 'text styles': plans.textPlan.length,
  };
  const proj = (s: Snap, f: (v: Snap['variables'][number]) => unknown) => s.variables.map((v) => [v.key, f(v)]);
  const pairs: [string, unknown[], unknown[]][] = [
    ['collections + modes', a.collections.map((c) => [c.name, c.modes]), b.collections.map((c) => [c.name, c.modes])],
    ['variables (names + types)', proj(a, (v) => v.type), proj(b, (v) => v.type)],
    ['literal values', proj(a, (v) => Object.entries(v.values).filter(([, x]) => !(x && typeof x === 'object' && 'alias' in x))), proj(b, (v) => Object.entries(v.values).filter(([, x]) => !(x && typeof x === 'object' && 'alias' in x)))],
    ['aliases', proj(a, (v) => Object.entries(v.values).filter(([, x]) => x && typeof x === 'object' && 'alias' in x)), proj(b, (v) => Object.entries(v.values).filter(([, x]) => x && typeof x === 'object' && 'alias' in x))],
    ['scopes + hidden + descriptions', proj(a, (v) => [v.scopes, v.hidden, v.description]), proj(b, (v) => [v.scopes, v.hidden, v.description])],
    ['effect styles', a.styles.effect, b.styles.effect],
    ['paint styles', a.styles.paint, b.styles.paint],
    ['grid styles', a.styles.grid, b.styles.grid],
    ['text styles', a.styles.text, b.styles.text],
    ['mode stamps (#1581)', a.collections.map((c) => [c.name, c.owned]), b.collections.map((c) => [c.name, c.owned])],
    // By key: the root's shared data is a key-value store, and the two paths write its keys in different orders (#5198
    // slice 2: the paste writes the value record's parts in their own scripts, before persist; Apply Theme after the brand).
    ['persisted brand (#131)', Object.entries(a.root).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)), Object.entries(b.root).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))],
  ];
  return pairs.map(([name, x, y]) => {
    const emptyOk = planned[name] === 0;
    return [name, J(x) === J(y) && (x.length > 0 || emptyOk), J(x) === J(y) ? (x.length ? '' : emptyOk ? ' (the plan emits none)' : ' — EMPTY on both sides while the plan has rows, which proves nothing') : firstDiff(x, y)];
  });
};

/** One section of the suite. A throw inside it is a FAILURE BY NAME, and the sections after it still run —
 *  a harness that dies cannot say which assertion it would have failed (docs/34). */
const section = async (name: string, fn: () => Promise<void>): Promise<void> => {
  try { await fn(); } catch (e) { ok(false, `${name}: the section threw — ${(e as Error)?.message ?? String(e)}`); }
};

/* ── the brands ─────────────────────────────────────────────────────────────────────────────────────── */

const EXAMPLES = new URL('../../packages/engine/examples/', import.meta.url);
const designMd = (id: string): BrandInput => brandFromDesignMd(readFileSync(new URL(`${id}.design.md`, EXAMPLES), 'utf8'));
const ALL_BRANDS: [string, BrandInput][] = [
  ...readdirSync(EXAMPLES).filter((f) => f.endsWith('.design.md')).map((f) => f.replace('.design.md', '')).map((id) => [`${id}.design.md`, designMd(id)] as [string, BrandInput]),
  ...Object.entries(exampleBrands as Record<string, BrandInput>).map(([id, b]) => [`example-brands.json#${id}`, b] as [string, BrandInput]),
];
const FACES = allFaces(ALL_BRANDS.map(([, b]) => b));
const fresh = (opts: Opts = {}) => { const f = new FileShim(opts); f.faces = FACES; return f; };
// The third member is the owner's own case (#1646): a `solid-tint` brand, whose tinted washes are color variables
// aliasing the fill at an `opacity/<n>` variable — so the plugin's Apply Theme must write the FLOAT axes before
// color, and the paste path in the same order, or every wash is a named miss.
const PARITY: [string, BrandInput][] = [['ref-legacy-redesign', designMd('ref-legacy-redesign')], ['aurora', designMd('aurora')], ['ref-legacy-redesign@solid-tint', { ...designMd('ref-legacy-redesign'), outlineInteraction: 'solid-tint' }]];

console.log('MCP paste (#111/#1553) — the paste-in Apply Theme against the plugin\'s own, on one file model\n');

/* ── parity ─────────────────────────────────────────────────────────────────────────────────────────── */

for (const [id, input] of PARITY) { await section(`parity/${id}`, async () => {
  const A = fresh();
  const plugin = await runApplyTheme(input, A as any);
  ok(plugin.guarded.ok, `parity/${id}: the plugin path applied cleanly (control)`);
  const B = fresh();
  const scripts = writes(input);
  const results = await runAll(scripts, B);
  const bad = results.filter((r) => !r.ok);
  ok(bad.length === 0, `parity/${id}: every paste step reports ok (${scripts.length} scripts)${bad.length ? ` — ${bad.map((r) => `${r.label}: ${r.threw ?? J(r.misses ?? r.conflicts)}`.slice(0, 200)).join('; ')}` : ''}`);
  ok(results.every((r) => r.shared.mode === 'live'), `parity/${id}: every step found shared plugin data live on this host`);
  const [sa, sb] = [snapshot(A), snapshot(B)];
  for (const [name, pass, why] of arms(sa, sb, themePlans(input))) ok(pass, `parity/${id}: ${name}${why}`);

  // IDEMPOTENT — a second paste run over the same file.
  const again = await runAll(scripts, B);
  const created = again.reduce((n, r) => n + (r.created ?? 0), 0);
  ok(created === 0 && again.every((r) => r.ok), `idempotent/${id}: a second paste run creates nothing and every step is ok (created ${created})`);
  ok(J(snapshot(B)) === J(sb), `idempotent/${id}: a second paste run leaves the file byte-identical`);

  // READ-BACK — clean, then with a planted value change and a deleted style.
  const p = themePlans(input);
  const rb = await runAll(readbacks(input), B);
  const clean = compareReadback(p, rb);
  ok(clean.findings.length === 0 && clean.coverage.read === clean.coverage.total && clean.coverage.total > 0,
    `readback/${id}: the read-back matches the plan with no findings (${clean.coverage.read}/${clean.coverage.total} variables read)${clean.findings.length ? ` — ${clean.findings.slice(0, 3).map((x) => `${x.category} ${x.name}: ${x.detail}`).join('; ')}` : ''}`);
  // Planted on whatever the paste wrote; if it wrote nothing, the two arms below fail by name rather than
  // the suite dying on an undefined target (the parity arms above already say why).
  const target = B.vars.find((v) => v.resolvedType === 'FLOAT' && Object.values(v.valuesByMode).some((x) => typeof x === 'number'));
  const mode = target && Object.keys(target.valuesByMode).find((m) => typeof target.valuesByMode[m] === 'number');
  if (target && mode) target.valuesByMode[mode] = (target.valuesByMode[mode] as number) + 7;
  const goneStyle = B.styles.text[0];
  const goneName: string | undefined = goneStyle?.name;   // read BEFORE remove(): a removed style is dead
  goneStyle?.remove();
  const dirty = compareReadback(p, await runAll(readbacks(input), B));
  ok(!!target && dirty.findings.some((x) => x.category === 'value' && x.name === target.name), `readback/${id}: a changed value is reported by name (${target?.name ?? 'no FLOAT variable to change'})`);
  ok(!!goneName && dirty.findings.some((x) => x.category === 'missing text style' && x.name === goneName), `readback/${id}: a deleted text style is reported by name (${goneName ?? 'no text style to delete'})`);
}); }

/* ── re-theme: one brand over another ───────────────────────────────────────────────────────────────── */
await section('re-theme', async () => {
  const [[, first], [, second]] = PARITY;
  const A = fresh();
  await runApplyTheme(first, A as any);
  const g = await runApplyTheme(second, A as any);
  const B = fresh();
  await runAll(writes(first), B);
  const res = await runAll(writes(second), B);
  ok(g.guarded.ok === res.filter((r) => r.kind === 'preflight').every((r) => r.ok), 're-theme: the plugin and the paste pre-flight agree on the second brand');
  for (const [name, pass, why] of arms(snapshot(A), snapshot(B), themePlans(second))) ok(pass, `re-theme: ${name}${why}`);
});

/* ── #7104: a mode somebody renamed, before a paste ──────────────────────────────────────────────────── */
await section('renamed', async () => {
  // Mutation: `modesAsWritten` giving the modes as they are (`write-figma.ts`) → this.
  const [[, first], [, second]] = [PARITY[1]!, PARITY[1]!], next = { ...second, density: (second as any).density === 'compact' ? 'spacious' : 'compact' } as BrandInput;
  const A = fresh(), B = fresh();
  for (const f of [A, B]) if (!(await runApplyTheme(first, f as any)).guarded.ok) throw new Error('premise: Theme runs');
  const c = (A.collections as any[]).find((x) => x.name === 'color'), id = c.modes.find((m: any) => m.name === 'dark').modeId, n = c.modes.length;
  c.renameMode(id, 'Night');
  const res = await runAll(writes(next), A), back = await runAll(readbacks(next), A);
  await runAll(writes(next), B);
  const held = (f: FileShim): string => { const k = (f.collections as any[]).find((x) => x.name === 'color'), at = k.modes.find((m: any) => ['dark', 'Night'].includes(m.name)).modeId; return JSON.stringify(f.vars.filter((v) => v.variableCollectionId === k.id).map((v) => { const x: any = v.valuesByMode[at]; return [v.name, x?.type === 'VARIABLE_ALIAS' ? f.vars.find((y) => y.id === x.id)?.name : x?.color ? 'wash' : x]; }).sort()); };
  ok(c.modes.length === n && c.modes.find((m: any) => m.modeId === id)?.name === 'Night' && held(A) === held(B) && [...res, ...back].every((r) => !r.threw), `renamed/paste: the renamed mode is updated under its new name, and no second one is added (${c.modes.map((m: any) => m.name).join()}; ${[...res, ...back].find((r) => r.threw)?.threw ?? 'no step threw'})`);
  ok(compareReadback(themePlans(next), back).findings.filter((x) => x.category.includes('mode')).length === 0, `renamed/read back: nor does the paste's own check call a mode missing`);
});

/* ── #7102: a paste's own words are nobody's ─────────────────────────────────────────────────────────── */
await section('details', async () => {
  // Radii are in their descriptions, so a paste of other corners rewords them. Mutations: `sure` always true (`variable-details.ts`) → `after a paste`; `openDetails` not called by a step (`mcp-steps.ts`) → `after part of one`.
  const input = PARITY[1]![1], round = { ...input, radius: { ...(input as any).radius, scale: 2 }, density: (input as any).density === 'compact' ? 'spacious' : 'compact' } as BrandInput;
  let first = new Set<string>();   // the other density makes a size this brand has none of, which Theme leaves
  const words = (f: FileShim): string => JSON.stringify(f.vars.filter((v) => !first.size || first.has(v.name)).map((v) => [v.name, v.description, [...v.scopes].sort(), v.hiddenFromPublishing, v.codeSyntax]).sort());
  const theme = async (f: FileShim): Promise<any> => { const r = await runApplyTheme(input, f as any); if (!r.guarded.ok) throw new Error('premise: Theme runs'); return r.guarded.result.details; };
  const A = fresh();
  await theme(A);
  first = new Set(A.vars.map((v) => v.name));
  const mine = words(A);
  const all = writes(round);
  await runAll(all, A);
  const other = words(A), d = await theme(A), after = words(A), again = await theme(A);
  ok(other !== mine && after === mine && !d.kept.length && !again.kept.length && !again.unsure.length, `details/after a paste of other corners: Theme puts its own words back, calls none somebody's, and has nothing to say the next time (${d.kept.length} kept, then ${again.kept.length} and ${again.unsure.length})`);
  // A paste that stopped part-way, after a Theme that did: neither stamps a print.
  const B = fresh();
  await theme(B);
  B.root.setSharedPluginData('prism3', 'themeEmission', '');
  const ix = JSON.parse(B.root.getSharedPluginData('prism3', 'themeDetails')); B.root.setSharedPluginData('prism3', 'themeDetails', JSON.stringify({ ...ix, print: '' }));
  await runAll(all.slice(0, Math.ceil(all.length * 0.7)), B);
  const e = await theme(B);
  ok(words(B) === mine && !e.kept.length, `details/after part of one: the same (${e.kept.length} kept)`);
});

/* ── interrupted: a paste that stops part-way leaves no "matching" print (#3742) ─────────────────────── */
await section('interrupted', async () => {
  // The paste writes its steps as separate scripts, and only `runPersist`, the last, stamps the print. A paste that stops
  // before it (an agent session ending, a step that throws, the file closed between steps) left the OLD print beside the
  // half-written variables, so `themeDue` read the file as matching the old brand. Each write step now clears the print
  // first. Expectations are the recount's answers, as `test-apply-interrupted.ts` reads them for Apply Theme. Mutation:
  // the clear in `writeStep` dropped → `interrupted/A not matching`, `interrupted/no print`, `interrupted/first step`.
  const [[, first], [, second]] = PARITY;
  const printOf = (b: BrandInput): string => emissionOf(themePlans(b));
  const B = fresh();
  const root = B.root as any;
  await runAll(writes(first), B);
  ok(!themeDue(root, first, () => printOf(first)), 'interrupted: premise — a whole paste of brand A stamps its print, and the recount finds nothing to apply');
  const all = writes(second);
  const persistAt = all.findIndex((s) => s.kind === 'persist');
  ok(persistAt === all.length - 1, `interrupted: premise — the persist step is the paste's last write (${persistAt} of ${all.length})`);
  // Stopped after the first write script: the print must be gone already, not only by the end.
  const firstWrite = all.findIndex((s) => s.phase === 'theme');
  await runAll(all.slice(0, firstWrite + 1), B);
  ok(!root.getSharedPluginData(NS, EMISSION_KEY), `interrupted/first step: the print is cleared by the paste's first write step (${all[firstWrite]?.label})`);
  // #5198 slice 2: the value record goes with the print. Two guards hold it: `writeStep` clears the index, and `readRecord`
  // refuses an index taken with another print than the file's (cleared here). Mutation: the clear dropped from `writeStep`
  // → `idempotent/…` (a second paste no longer leaves the file byte-identical); this arm still holds by the print check.
  ok(readRecord(root) === null, `interrupted/no record: the value record is cleared by the paste's first write step too (${all[firstWrite]?.label})`);
  // Stopped just before persist: every write done, nothing stamped.
  await runAll(all.slice(firstWrite + 1, persistAt), B);
  ok(themeDue(root, first, () => printOf(first)), 'interrupted/A not matching: the file no longer reads as holding brand A, whose variables the stopped paste replaced');
  ok(themeDue(root, second, () => printOf(second)), 'interrupted/B due: nor does it read as holding brand B, whose paste never finished');
  ok(!root.getSharedPluginData(NS, EMISSION_KEY), 'interrupted/no print: the stored print is cleared, not left at brand A\'s');
  await runAll(all, B);
  ok(!themeDue(root, second, () => printOf(second)) && root.getSharedPluginData(NS, EMISSION_KEY) === printOf(second),
    'interrupted/rerun: a whole paste of brand B stamps its print again, and the recount finds nothing to apply');
  // #5198 slice 2: and its value record, the plugin's own for the same plans (`recordOf`). Mutation: the index dropped
  // from `runPersist` → this arm.
  ok(JSON.stringify(readRecord(root)) === JSON.stringify(recordOf(themePlans(second))), 'interrupted/record: a whole paste of brand B stamps the value record Apply Theme would, from its record scripts and persist');
});

/* ── what a paste leaves out (#6077), and a brand it can't store (#6168) ────────────────────────────────── */
await section('left out', async () => {
  // Expectations are Apply Theme's own record of the same run on a second file, and the recount's answer (`themeDue`).
  // Mutations: the step's note not written → `missing font`, `refused/no print`, `threw`; the clean step's entry kept →
  // `missing font/back`, `refused/rerun`; `run` not compared → `another paste`.
  const [, [, input]] = PARITY;
  const print = emissionOf(themePlans(input)), family = 'Clash Display', without = FACES.filter((f) => f.family !== family);
  const due = (f: FileShim): boolean => themeDue(f.root as any, input, () => print);
  const faces = (f: FileShim): string => J(readLeftOut(f.root as any).map((x) => `${x.family}|${x.style}|${x.stoodIn ?? ''}|${x.listed ?? ''}`).sort());
  const steps = writes(input), last = steps[steps.length - 1]!;
  ok(FACES.length > without.length && last.kind === 'persist', `left out: premise, the brand asks for ${family}, and the last script stores the brand`);

  const A = fresh(), B = fresh();
  A.faces = B.faces = without;
  await runApplyTheme(input, A as any);
  const res = await runAll(steps, B);
  ok(res.some((r) => (r.skipped ?? []).length > 0) && faces(A) !== '[]' && faces(B) === faces(A), `left out/missing font: the paste keeps the faces it lacked, as Apply Theme does (plugin ${faces(A)}, paste ${faces(B)})`);
  ok(!due(B) && !due(A), 'left out/missing font: a missing font alone leaves neither due, since running it again would change nothing');
  const said = (res[res.length - 1] as any).leftOut as string[] | undefined;
  ok(!!said?.length && said.every((l) => l.startsWith('text styles')), `left out/missing font: and the last step names the steps that skipped (${J(said)})`);
  B.faces = FACES;
  await runAll([...steps.filter((x) => said?.includes(x.label)), last], B);
  ok(faces(B) === '[]' && !due(B), `left out/missing font, back: those steps run again with the font there, then the last, leave nothing (${faces(B)})`);

  // One value the host refuses, for a reason that is no font: the paste goes on, and its last step stamps no print.
  const C = fresh();
  await runAll(steps, C);
  const hit = C.vars.find((v: any) => /\/core\/font\/weight-role\/emphasis$/.test(v.name)) as any, write = hit.setValueForMode;
  hit.setValueForMode = () => { throw new Error('in setValueForMode: no permission'); };
  const refused = await runAll(steps, C);
  hit.setValueForMode = write;
  const bad = steps.filter((_, i) => !refused[i]!.ok);
  ok(bad.length === 1 && due(C) && !C.root.getSharedPluginData(NS, EMISSION_KEY) && readRecord(C.root as any) === null && J((refused[refused.length - 1] as any).leftOut) === J(bad.map((x) => x.label)),
    `left out/refused: after a refused value Theme is due, though every later script ran (${bad.map((x) => x.label).join(', ')}; ${J((refused[refused.length - 1] as any).leftOut)})`);
  await runAll([...bad, last], C);
  ok(!due(C) && JSON.stringify(readRecord(C.root as any)) === JSON.stringify(recordOf(themePlans(input))), 'left out/refused, rerun: that step again, then the last, and nothing is due');

  // A step that threw part-way, passed over by an agent that ran on.
  const at = steps.findIndex((x) => x.label.startsWith('float create')), vars = C.variables as any, real = vars.getLocalVariablesAsync;
  let threw: StepReport | null = null;
  for (const [i, x] of steps.entries()) {
    if (i === at) vars.getLocalVariablesAsync = async () => { throw new Error('in getLocalVariablesAsync: the host stopped'); };
    const r = await runScript(x.js, C);
    if (i === at) { vars.getLocalVariablesAsync = real; threw = r; }
  }
  ok(!!threw?.threw && due(C), `left out/threw: a script that stopped part-way leaves Theme due (${threw?.threw})`);

  // Another brand's paste over it starts clean: the first paste's record is not this one's.
  const other = PARITY[0]![1];
  await runAll(writes(other), C);
  ok(!themeDue(C.root as any, other, () => emissionOf(themePlans(other))), 'left out/another paste: what an earlier paste left out is not this one\'s');

  const icons = (n: number): BrandInput => ({ ...input, icons: { glyphs: Object.fromEntries(Array.from({ length: n }, (_, i) => [`mine-${i}`, { path: `M2 2h20v20H2z${'M4 4h2v2H4z'.repeat(90)}` }])) } }) as BrandInput;
  const why = (b: BrandInput): string => { try { return `${themeScripts(b).length} scripts`; } catch (e) { return (e as Error).message; } };
  const large = why(icons(150)), mid = why(icons(60));
  ok(large.startsWith('This brand is 156 kB, and Figma stores at most 100 kB for it in a file.') && large.includes('Nothing was written.'), `too large/for the file: refused before there is a script, with its size (${large})`);
  ok(mid.startsWith('This brand is too large for an agent to write:') && mid.includes('Nothing was written.'), `too large/for one script: so is one the file could hold and a script can't (${mid})`);
  ok(/^\d+ scripts$/.test(why(icons(5))), `too large/control: a brand with 5 such icons is written (${why(icons(5))})`);
});

/* ── slicing: the file does not depend on where the plan is cut ────────────────────────────────────── */
await section('slicing', async () => {
  // A real run cuts the float aliases into ONE script today, so the rule that every float alias script
  // carries EVERY float collection (`applyFloatPlan` resolves aliases only among the collections in its
  // call, and `space` aliases into `core`) would go unexercised. Cutting to a far lower ceiling puts the
  // aliases in several scripts, most of them without `core`'s own alias rows.
  const [id, input] = PARITY[1];
  const A = fresh();
  await runApplyTheme(input, A as any);
  const B = fresh();
  // 30,000 since #1909: the color executor's `names` argument grew its one-item script past 29,500 less the numbering
  // slack, where it had about 100 characters to spare. 30,000 still cuts the aliases into six scripts, so the arm below
  // keeps its point, and sits about 500 over the largest one-item script. 31,000 since #1904: the binding-target index
  // grew the bundle every script carries, and the largest one-item script with it, past 30,000 less the slack. 31,500
  // since #4667: the code syntax write and its transport column grew the bundle again, the largest one-item script (a
  // color create row) to 30,992, past 31,000 less the slack. 32,000 since #4472: the color executor's lookup of a `brand`
  // twin grew the color bundle past 31,500 less the slack. 32,500 since #6077: every step says what it left out, about 400
  // characters more a script.
  const scripts = number(themeScripts(input, { sliceCeiling: 32_500 })).filter((s) => s.phase === 'preflight' || s.phase === 'theme');
  const floatAliasScripts = scripts.filter((s) => s.label.startsWith('float aliases')).length;
  ok(floatAliasScripts >= 3, `slicing/${id}: a 32,500-character slice ceiling cuts the float aliases into ${floatAliasScripts} scripts (${scripts.length} in all)`);
  const res = await runAll(scripts, B);
  ok(res.every((r) => r.ok), `slicing/${id}: every step of the finely-cut run is ok${res.filter((r) => !r.ok).slice(0, 2).map((r) => ` — ${r.label}: ${r.threw ?? J(r.misses).slice(0, 120)}`).join('')}`);
  for (const [name, pass, why] of arms(snapshot(A), snapshot(B), themePlans(input))) ok(pass, `slicing/${id}: ${name}${why}`);
});

/* ── the run summary (report.ts's body) ─────────────────────────────────────────────────────────────── */
await section('summary', async () => {
  const [id, input] = PARITY[1];
  const B = fresh();
  const scripts = number(themeScripts(input));
  const manifest = { brandInput: input, engineVersion: ENGINE_VERSION, scripts: scripts.map((s, i) => ({ ...s, order: i + 1 })) };
  const results = new Map<number, StepReport>();
  for (const [i, s] of scripts.entries()) results.set(i + 1, await runScript(s.js, B));
  const clean = summarize(manifest, results);
  ok(clean.verdict === 'PASS' && clean.fail.length === 0, `summary/${id}: a clean run summarizes as PASS${clean.fail.length ? ` — ${clean.fail[0]}` : ''}`);
  // Plant a drift the read-back must catch, re-read, and drop one result.
  const drifted = B.vars.find((v) => v.resolvedType === 'COLOR' && Object.values(v.valuesByMode).some((x: any) => x && x.r !== undefined));
  const m0 = drifted && Object.keys(drifted.valuesByMode).find((m) => (drifted.valuesByMode[m] as any)?.r !== undefined);
  if (drifted && m0) drifted.valuesByMode[m0] = { r: 0.5, g: 0.25, b: 0.125, a: 1 };
  for (const [i, s] of scripts.entries()) if (s.phase === 'readback') results.set(i + 1, await runScript(s.js, B));
  results.delete(3);
  const dirty = summarize(manifest, results);
  ok(dirty.verdict === 'FAIL' && dirty.fail.some((l) => l.includes('value') && !!drifted && l.includes(drifted.name)), `summary/${id}: a drifted value makes the summary FAIL and names the variable (${drifted?.name ?? 'none found'})`);
  ok(dirty.fail.some((l) => l.includes('have no result') && l.includes('#3')), `summary/${id}: a missing result makes the summary FAIL and names the script`);
});

/* ── pre-flight refuses a foreign file and writes nothing ───────────────────────────────────────────── */
await section('pre-flight', async () => {
  const [id, input] = PARITY[1];
  const B = fresh();
  const foreign = B.createVariableCollection('color');   // same name, no #1581 stamp, no persisted brand
  B.createVariable('designer/own', foreign, 'FLOAT');
  const before = J(snapshot(B));
  const pf = await runAll(writes(input).filter((s) => s.phase === 'preflight'), B);
  const conflicts = pf.flatMap((r) => (r.conflicts as { kind: string; name: string }[]) ?? []);
  ok(conflicts.some((c) => c.kind === 'collection' && c.name === 'color') && pf.some((r) => !r.ok), `pre-flight/${id}: a foreign same-named 'color' collection is reported as a conflict`);
  ok(J(snapshot(B)) === before, `pre-flight/${id}: the pre-flight scripts wrote nothing`);
});

/* ── binding scope (#1904): a stranded same-named copy of every variable takes no binding ──────────────── */
// The paste path's half of `test-write-preflight.ts`'s #1904 arm: a pasted file, then a collection no plan writes holding a
// same-named, same-typed copy of every variable (listed after the originals), then the paste again. Every text-style
// binding, gradient stop, glass blur radius and wash opacity must still name a variable in a collection the paste writes.
// Summed over the parity brands so each kind has rows (only the solid-tint brand carries washes).
await section('binding scope', async () => {
  const n = { text: [0, 0], stop: [0, 0], blur: [0, 0], wash: [0, 0] };
  for (const [, input] of PARITY) {
    const B = fresh();
    await runAll(writes(input), B);
    const stranded = B.createVariableCollection('stranded-1904');
    for (const v of [...B.vars]) B.createVariable(v.name, stranded, v.resolvedType);
    const ids = new Set(B.vars.filter((v) => v.variableCollectionId === stranded.id).map((v) => v.id));
    await runAll(writes(input), B);
    const tally = (k: keyof typeof n, got: (string | undefined)[]): void => { for (const id of got) if (id) { n[k][1]++; if (ids.has(id)) n[k][0]++; } };
    tally('text', B.styles.text.flatMap((x) => Object.values(x.boundVariables as Record<string, { id: string }>).map((a) => a.id)));
    tally('stop', B.styles.paint.flatMap((x) => x.paints.flatMap((p: any) => (p.gradientStops ?? []).map((st: any) => st.boundVariables?.color?.id))));
    tally('blur', B.styles.effect.flatMap((x) => x.effects.map((e: any) => e.boundVariables?.radius?.id)));
    tally('wash', B.vars.flatMap((v) => Object.values(v.valuesByMode).map((x: any) => x?.opacity?.id)));
  }
  for (const [k, what] of [['text', 'font bindings'], ['stop', 'gradient stop bindings'], ['blur', 'glass blur radius bindings'], ['wash', 'wash opacity aliases']] as const)
    ok(n[k][1] > 0 && n[k][0] === 0, `binding scope (#1904): ${n[k][0]} of ${n[k][1]} pasted ${what} landed in the stranded collection`);
});

/* ── ledger: a host that refuses shared plugin data ─────────────────────────────────────────────────── */
await section('ledger', async () => {
  const [id, input] = PARITY[1];
  const A = fresh();
  await runApplyTheme(input, A as any);
  const C = fresh({ refuseSharedData: true });
  const res = await runAll(writes(input), C);
  ok(res.every((r) => r.shared.mode === 'ledger'), `ledger/${id}: every step reports ledger mode on a host that refuses shared plugin data`);
  ok(res.every((r) => r.ok), `ledger/${id}: every step still succeeds${res.filter((r) => !r.ok).map((r) => ` — ${r.label}: ${r.threw}`).join('')}`);
  const sa = snapshot(A);
  const sc = snapshot(C);
  const strip = (s: Snap) => ({ ...s, collections: s.collections.map((c) => ({ ...c, owned: [] })), root: {} });
  ok(J(strip(sa)) === J(strip(sc)), `ledger/${id}: apart from the two provenance records, the file is the plugin's`);
  const ledger = mergeLedgers(res)!;
  const stamped = C.collections.filter((c) => (ledger.collections[c.id]?.data['prism3/modes:owned'] ?? '') !== '');
  ok(stamped.length === C.collections.length && C.collections.length > 0, `ledger/${id}: the merged ledger stamps every collection the run wrote (${stamped.length}/${C.collections.length})`);
  ok(!!ledger.root['prism3/brandInput'], `ledger/${id}: the merged ledger carries the persisted brand`);
  // The stamp the ledger holds names the same modes the live stamp would.
  const ledgerOwned = C.collections.map((c) => [c.name, (JSON.parse(ledger.collections[c.id]?.data['prism3/modes:owned'] ?? '[]') as string[]).map((m) => c.modes.find((x: any) => x.modeId === m)?.name).sort()]).sort();
  ok(J(ledgerOwned) === J(sa.collections.map((c) => [c.name, c.owned])), `ledger/${id}: the ledger's mode stamps match the plugin's live stamps`);
  const without = await runAll(writes(input).filter((s) => s.phase === 'preflight'), C);
  ok(without.some((r) => !r.ok), `ledger/${id}: WITHOUT the ledger, a second run's pre-flight refuses the file it just wrote (the fallback is load-bearing)`);
  const withLedger = await runAll(writes(input, ledger).filter((s) => s.phase === 'preflight'), C);
  ok(withLedger.every((r) => r.ok), `ledger/${id}: WITH the merged ledger baked in, the second run's pre-flight passes`);
});

/* ── ledger/second run (#4749): each write step reads the records of the collections it writes ─────── */
// A write step carries only part of a baked ledger: no root records, and only the records of the collections it writes
// (`mcp-paste.ts`, `ledgerFor`). The narrowing must not drop a record a step reads. THE ORACLE is planted, not derived:
// every collection's ownership stamp in the baked ledger gains a mode id no run wrote (`mode:prior`, a mode an earlier run
// owned and has since removed). The stamp is append-only (`stampOwnedModes` unions the prior stamp), so a step that read
// its collection's record returns a stamp still holding the planted id, and a step that did not read it returns one
// without. Read off each step's OWN returned record, before any merge: `mergeLedgers` unions over the baked ledger, so the
// merged ledger would hold the planted id either way. Mutation: `ledgerFor` carrying no collection records →
// `ledger/second run: every collection a write step writes keeps its planted stamp`.
await section('ledger/second run', async () => {
  const [id, input] = PARITY[1];
  const C = fresh({ refuseSharedData: true });
  const first = mergeLedgers(await runAll(writes(input), C))!;
  const PLANTED = 'mode:prior';
  const baked: Ledger = JSON.parse(J(first));
  for (const c of Object.values(baked.collections)) {
    const owned = JSON.parse(c.data['prism3/modes:owned'] ?? '[]') as string[];
    c.data['prism3/modes:owned'] = J([...owned, PLANTED]);
  }
  const res = await runAll(writes(input, baked), C);
  ok(res.length > 0 && res.every((r) => r.ok), `ledger/second run/${id}: with the ledger baked in, every step of a whole second paste succeeds${res.filter((r) => !r.ok).map((r) => ` — ${r.label}: ${r.threw ?? J(r.misses ?? r.refused ?? r.conflicts)}`).join('')}`);
  // Every collection the file holds is stamped by at least one write step's own record, and every such record keeps the
  // planted id. A collection no step returned would make the second check vacuous for it, so both are asserted.
  const returned = new Map<string, string[]>();
  const lost: string[] = [];
  for (const r of res.filter((x) => x.kind !== 'preflight')) {
    for (const [cid, rec] of Object.entries(r.ledger?.collections ?? {})) {
      const owned = rec.data['prism3/modes:owned'];
      if (owned === undefined) continue;
      returned.set(cid, [...(returned.get(cid) ?? []), r.label]);
      if (!(JSON.parse(owned) as string[]).includes(PLANTED)) lost.push(`${r.label}: ${rec.name}`);
    }
  }
  const unstamped = C.collections.filter((c) => !returned.has(c.id)).map((c) => c.name);
  ok(C.collections.length > 0 && unstamped.length === 0, `ledger/second run/${id}: every collection in the file is stamped by a write step's own returned record (${returned.size}/${C.collections.length}${unstamped.length ? `; none for ${unstamped.join(', ')}` : ''})`);
  ok(returned.size > 0 && lost.length === 0, `ledger/second run/${id}: every collection a write step writes keeps its planted stamp, so the step read the record it was carried (${lost.length} lost${lost.length ? `: ${lost.slice(0, 4).join('; ')}` : ''})`);
  // And the root records never ride with a write step: the persisted brand is the pre-flight's and the read-back's.
  const scripts = writes(input, baked);
  const carrying = scripts.filter((s) => s.phase === 'theme' && s.js.includes('prism3/brandInput'));
  ok(scripts.some((s) => s.phase === 'preflight' && s.js.includes('prism3/brandInput')) && carrying.length === 0,
    `ledger/second run/${id}: the pre-flight carries the persisted brand and no write step does (${carrying.length} do${carrying.length ? `: ${carrying.map((s) => s.label).slice(0, 3).join(', ')}` : ''})`);
});

/* ── ledger/rename source (#4770): a record stamped under a name the rename pass moves is still carried ── */
// `ledgerFor` filters a baked ledger by each record's RECORDED name, and a file stamped before a `COLLECTION_RENAMES`
// entry landed holds its record under the entry's `from` (today `color.appearance`, stamped before #1148). The rename
// pass (`beginMigration`) moves the collection onto `to` inside the step, so the step reads that record only if
// `ledgerFor` carried it under `from` too. THE ORACLE is planted, as in `ledger/second run`: the record of the collection
// planted under the source name gains `mode:prior`, and the step that writes its modes must return a stamp still holding
// it. Without the carriage the step reads the collection as unstamped, and `stampOwnedModes` seeds the stamp from the
// modes the collection holds, which do not include the planted id. Mutation: drop the closure over `renames` in
// `ledgerFor` → `ledger/rename source: the step that writes <to> keeps the stamp recorded under <from>`.
await section('ledger/rename source', async () => {
  const [id, input] = PARITY[1];
  const p = themePlans(input);
  const written = new Set([CORE_COLLECTION, 'color', ...p.floatPlan.map((c) => c.name), ...p.fontPlan.map((c) => c.name), ...p.motionPlan.map((c) => c.name)]);
  const live = renameMap().collections.filter((r) => written.has(r.to));
  // Premise: the arm has a rename to drive. An empty map is a legitimate state for the engine, and then the carriage is
  // dead code; this failure says to delete both rather than let the arm pass over nothing.
  ok(live.length > 0, `ledger/rename source/${id}: the rename map moves at least one collection onto a collection a write step writes (${renameMap().collections.map((r) => `${r.from} → ${r.to}`).join(', ') || 'none'}; if none, the carriage in \`ledgerFor\` is dead code: delete it with this arm)`);
  for (const r of live) {
    const C = fresh({ refuseSharedData: true });
    const baked: Ledger = JSON.parse(J(mergeLedgers(await runAll(writes(input), C))!));
    // The file as a run before the rename left it: the collection under its old name, its record under that name too.
    const col = C.collections.find((c) => c.name === r.to);
    const rec = col && baked.collections[col.id];
    ok(!!col && !!rec?.data['prism3/modes:owned'], `ledger/rename source/${id}: premise — the first run stamped '${r.to}' in the ledger`);
    if (!col || !rec) continue;
    col.name = r.from;
    rec.name = r.from;
    const PLANTED = 'mode:prior';
    rec.data['prism3/modes:owned'] = J([...(JSON.parse(rec.data['prism3/modes:owned']) as string[]), PLANTED]);
    const res = await runAll(writes(input, baked), C);
    ok(res.length > 0 && res.every((x) => x.ok), `ledger/rename source/${id}: with '${r.to}' renamed back to '${r.from}', every step of a second paste succeeds${res.filter((x) => !x.ok).map((x) => ` — ${x.label}: ${x.threw ?? J(x.misses ?? x.refused ?? x.conflicts)}`).join('')}`);
    ok(col.name === r.to, `ledger/rename source/${id}: premise — the rename pass moved '${r.from}' onto '${r.to}' (it is named '${col.name}')`);
    // Each step's OWN returned record for that collection, before any merge (`mergeLedgers` would union the planted id
    // back in from the baked ledger whatever the step read).
    const stamps = res.filter((x) => x.kind !== 'preflight').flatMap((x) => {
      const owned = x.ledger?.collections[col.id]?.data['prism3/modes:owned'];
      return owned === undefined ? [] : [{ label: x.label, owned: JSON.parse(owned) as string[] }];
    });
    const lost = stamps.filter((s) => !s.owned.includes(PLANTED)).map((s) => s.label);
    ok(stamps.length > 0 && lost.length === 0, `ledger/rename source/${id}: the step that writes '${r.to}' keeps the stamp recorded under '${r.from}' (${stamps.length} step(s) stamped it${lost.length ? `; ${lost.length} read it as unstamped: ${lost.slice(0, 3).join(', ')}` : ''})`);
  }
});

/* ── cleanup ────────────────────────────────────────────────────────────────────────────────────────── */
await section('cleanup', async () => {
  const [id, input] = PARITY[1];
  const B = fresh();
  await runAll(writes(input), B);
  const theirs = B.createVariableCollection('designer tokens');
  B.createVariable('mine/one', theirs, 'FLOAT');
  // UNSTAMPED but entirely under the brand's root — so only the stamp, not the namespace guard, keeps it.
  const root = themePlans(input).colorPlan.palette[0].name.split('/')[0];
  const lookalike = B.createVariableCollection('legacy import');
  B.createVariable(`${root}/legacy/one`, lookalike, 'FLOAT');
  const planned = themePlans(input).textPlan[0].name;
  const own = B.styles.text.find((s) => s.name === planned)!;
  own.description = 'hand-written by a designer';
  const r = await runScript(number([themeCleanupScript(input)])[0].js, B);
  ok(J(B.collections.map((c) => c.name).sort()) === J(['designer tokens', 'legacy import']), `cleanup/${id}: every stamped collection goes; an unstamped one stays even when its variables sit under '${root}/' (left: ${B.collections.map((c) => c.name).join(', ')})`);
  ok(B.styles.text.length === 1 && B.styles.text[0].name === planned, `cleanup/${id}: a planned-name style with a designer's description stays, the engine's go`);
  ok(B.styles.effect.length + B.styles.paint.length + B.styles.grid.length === 0, `cleanup/${id}: every engine effect, paint and grid style goes`);
  ok(B.root.getSharedPluginData('prism3', 'brandInput') === '', `cleanup/${id}: the persisted brand is cleared`);
  ok(((r.kept as string[]) ?? []).some((k) => k.includes('designer tokens')), `cleanup/${id}: the result says what it kept and why`);
});

/* ── cleanup, read-after-remove (#1790) ─────────────────────────────────────────────────────────────── */
// The shim premise first: without it every arm below is vacuous, since a shim that let a dead object be
// read would pass the old read-after-remove ordering. Messages are the host's, typed here.
await section('shim premise', async () => {
  const caught = (f: () => unknown): string => { try { f(); return ''; } catch (e) { return (e as Error).message; } };
  const F = fresh();
  const c = F.createVariableCollection('probe');
  const v = F.createVariable('probe/v', c, 'FLOAT');
  const s = F.createTextStyle();
  s.name = 'probe/style';
  s.remove();
  ok(caught(() => s.name) === `in get_name: The style with id "${s.id}" does not exist`, `shim premise: reading .name off a removed style throws the host's error ("${caught(() => s.name)}")`);
  ok(caught(() => s.remove()) === `in get_remove: The style with id "${s.id}" does not exist`, `shim premise: a second remove() of a style throws ("${caught(() => s.remove())}")`);
  c.remove();
  ok(caught(() => c.name) === `in get_name: The variable collection with id "${c.id}" does not exist`, `shim premise: reading .name off a removed collection throws the host's error ("${caught(() => c.name)}")`);
  ok(caught(() => v.variableCollectionId) === `in get_variableCollectionId: The variable with id "${v.id}" does not exist`,
    `shim premise: removing a collection kills its variables, so a variable fetched before it is dead ("${caught(() => v.variableCollectionId)}")`);
  ok(F.vars.length === 0 && F.collections.length === 0 && F.styles.text.length === 0, 'shim premise: removed objects leave the file\'s lists');
});

// A hand-built file, every name and expectation typed here. Stamped collections are INTERLEAVED with kept
// ones, so the loop reaches a kept collection AFTER a removed one and walks past the removed one's dead
// variables; styles are removed in all four kinds, with survivors between them. Run twice — on a host with
// shared plugin data (the live collections) and on one that refuses it (the ledger's wrappers, `real`).
const RAR_REMOVED = [
  'collection acme color (2 variables)',
  'collection acme space (3 variables)',
  'text style display/lg',
  'text style body/sm',
  'effect style shadow/sm',
  'effect style shadow/md',
  'paint style gradient/brand',
  'grid style md',
];
const RAR_KEPT = [
  'collection designer tokens: no Prism3 stamp',
  "collection acme mixed: 1 variables outside 'acme/' (e.g. other/y)",
  "text style body/md: description is not the engine's",
  "grid style lg: description is not the engine's",
];
for (const mode of ['live', 'ledger'] as const) { await section(`cleanup read-after-remove/${mode}`, async () => {
  const tag = `cleanup read-after-remove/${mode}`;
  const B = fresh({ refuseSharedData: mode === 'ledger' });
  const ledger: Ledger = { root: {}, collections: {} };
  const coll = (name: string, stamped: boolean, varNames: string[]) => {
    const c = B.createVariableCollection(name);
    if (stamped) {
      const owned = JSON.stringify([c.modes[0].modeId]);
      if (mode === 'live') c.setSharedPluginData('prism3', 'modes:owned', owned);
      else ledger.collections[c.id] = { name, data: { 'prism3/modes:owned': owned } };
    }
    for (const n of varNames) B.createVariable(n, c, 'FLOAT');
  };
  coll('acme color', true, ['acme/color/a', 'acme/color/b']);
  coll('designer tokens', false, ['mine/one']);
  coll('acme space', true, ['acme/space/1', 'acme/space/2', 'acme/space/3']);
  coll('acme mixed', true, ['acme/x', 'other/y']);
  const style = (make: () => any, name: string, description: string) => { const s = make(); s.name = name; s.description = description; };
  style(() => B.createTextStyle(), 'display/lg', 'display lg');
  style(() => B.createTextStyle(), 'display/xl', 'display xl');
  style(() => B.createTextStyle(), 'body/md', 'hand-written by a designer');
  style(() => B.createTextStyle(), 'body/sm', 'body sm');
  style(() => B.createEffectStyle(), 'shadow/sm', 'Elevation 1 of 3 — light mode');
  style(() => B.createEffectStyle(), 'shadow/custom', 'Elevation 2 of 3 — light mode');
  style(() => B.createEffectStyle(), 'shadow/md', 'Elevation 2 of 3 — light mode');
  style(() => B.createPaintStyle(), 'gradient/brand', 'gradient brand — linear 90°, 2 stops, oklch interpolation');
  style(() => B.createGridStyle(), 'md', '12-column grid for md — 24px gutter, 32px margin. A static copy of the layout variables.');
  style(() => B.createGridStyle(), 'lg', 'a designer\'s own grid');
  if (mode === 'live') B.root.setSharedPluginData('prism3', 'brandInput', '{"stale":true}');
  else ledger.root['prism3/brandInput'] = '{"stale":true}';

  // The emitted cleanup script, bundle and call as `themeCleanupScript` assembles them, with its data line
  // swapped for this file's literal plan (the same `pack` transport the generator uses).
  const data = {
    step: 0, of: 0, label: 'clean up theme', root: 'acme', ...(mode === 'ledger' ? { ledger } : {}),
    styles: { text: ['display/lg', 'body/md', 'body/sm'], effect: ['shadow/sm', 'shadow/md'], paint: ['gradient/brand'], grid: ['md', 'lg'] },
  };
  const emitted = themeCleanupScript(PARITY[1][1]).js;
  const js = emitted.replace(/^const __D=[^\n]*\n/, () => `const __D=${J(pack(data))};\n`);
  ok(js !== emitted && js.startsWith(`const __D=${J(pack(data))};\n`), `${tag}: the emitted cleanup script carries this file's literal plan`);

  let r: StepReport | undefined;
  const thrown = await runScript(js, B).then((x) => { r = x; return ''; }, (e: Error) => e.message);
  ok(thrown === '', `${tag}: a cleanup of 2 collections, 5 variables and 6 styles across 4 kinds completes without touching a removed object${thrown ? ` (threw "${thrown}")` : ''}`);
  ok(r?.shared.mode === mode, `${tag}: the step ran in ${mode} mode (${r?.shared.mode ?? 'no result'})`);
  ok(J(r?.removed) === J(RAR_REMOVED), `${tag}: it reports exactly the 2 collections and 6 styles it removed, by name (got ${J(r?.removed)})`);
  ok(J(r?.kept) === J(RAR_KEPT), `${tag}: it reports exactly the 2 collections and 2 styles it kept, with the reason (got ${J(r?.kept)})`);
  ok(J(B.collections.map((c) => c.name)) === J(['designer tokens', 'acme mixed']), `${tag}: the surviving collections are the unstamped one and the mixed one (${B.collections.map((c) => c.name).join(', ')})`);
  ok(J(B.vars.map((v) => v.name)) === J(['mine/one', 'acme/x', 'other/y']), `${tag}: the surviving variables are the kept collections' 3, the removed collections' 5 went with them (${B.vars.map((v) => v.name).join(', ')})`);
  ok(J((['text', 'effect', 'paint', 'grid'] as const).map((k) => B.styles[k].map((s) => s.name))) === J([['display/xl', 'body/md'], ['shadow/custom'], [], ['lg']]),
    `${tag}: the surviving styles are the unplanned and designer-described ones, in every kind`);
  if (mode === 'live') ok(B.root.getSharedPluginData('prism3', 'brandInput') === '', `${tag}: the persisted brand is cleared`);
  else {
    const out = r?.ledger as Ledger | undefined;
    ok(!!out && out.root['prism3/brandInput'] === '' && J(Object.values(out.collections).map((c) => c.name)) === J(['acme mixed']),
      `${tag}: the returned ledger clears the persisted brand and drops the removed collections' stamps (left: ${out ? Object.values(out.collections).map((c) => c.name).join(', ') : 'no ledger'})`);
  }
}); }

/* ── pack ───────────────────────────────────────────────────────────────────────────────────────────── */
for (const [id, input] of ALL_BRANDS) { await section(`pack/${id}`, async () => {
  const { theme: _t, ...plans } = themePlans(input);
  const normal = JSON.parse(J(plans));
  ok(J(unpack(JSON.parse(J(pack(normal))))) === J(normal), `pack/${id}: the columnar transport round-trips every plan`);
}); }

/* ── components ─────────────────────────────────────────────────────────────────────────────────────── */
await section('components', async () => {
  const input = PARITY[1][1];
  // Button swaps to `icon/placeholder`, swaps its pending spinner to `spinner/<size>` (#1670) and nests
  // `focus-ring` — named here from the def's own anatomy rather than from `missingDependencies`, which is the
  // function under test.
  const order = buildOrder(input, ['button']).map((d) => d.id);
  ok(order[order.length - 1] === 'button' && order.includes('icon') && order.includes('focus-ring') && order.includes('spinner') && order.length === 4,
    `components: building 'button' schedules what it swaps to (icon, spinner) and nests (focus-ring) first (${order.join(' → ')})`);
  const all = buildOrder(input, 'all').map((d) => d.id);
  ok(all.indexOf('icon') < all.indexOf('button') && new Set(all).size === all.length, `components: 'all' is deduplicated and dependency-ordered (${all.length} defs)`);
  const scripts = number([...componentScripts(input, 'all'), ...componentCleanupScripts(input, 'all')]);
  const broken = scripts.filter((s) => { try { new AsyncFunction('figma', s.js); return false; } catch { return true; } });
  ok(broken.length === 0, `components: every one of ${scripts.length} component scripts compiles as a use_figma body${broken.length ? ` — ${broken[0].label}` : ''}`);

  // The loadAllPagesAsync adapter, against a host that refuses it and guards root searches behind it.
  const page = (name: string, kids: { name: string; type: string }[]) => {
    let loaded = false;
    return {
      name, async loadAsync() { loaded = true; },
      findAllWithCriteria: (c: { types: string[] }) => { if (!loaded) throw new Error('page not loaded'); return kids.filter((k) => c.types.includes(k.type)); },
      findAll: (fn: (n: unknown) => boolean) => { if (!loaded) throw new Error('page not loaded'); return kids.filter(fn); },
    };
  };
  const refusing: any = {
    root: { children: [page('A', [{ name: 'icon/x', type: 'COMPONENT' }]), page('B', [{ name: 'button', type: 'COMPONENT_SET' }])], findAllWithCriteria: () => { throw new Error('Cannot call with documentAccess: dynamic-page'); }, findAll: () => { throw new Error('Cannot call with documentAccess: dynamic-page'); } },
    async loadAllPagesAsync() { throw new Error('not implemented'); },
  };
  const notes: { loadAllPages?: string } = {};
  const fx = componentFigma(refusing, notes);
  await fx.loadAllPagesAsync();
  // Caught, so a regression fails the arm BY NAME instead of taking the whole suite down with it.
  const attempt = (f: () => string[]): string[] => { try { return f(); } catch (e) { return [`THREW: ${(e as Error).message}`]; } };
  const found = attempt(() => (fx.root as any).findAllWithCriteria({ types: ['COMPONENT', 'COMPONENT_SET'] }).map((n: any) => n.name));
  ok(J(found) === J(['icon/x', 'button']) && /^per-page/.test(notes.loadAllPages ?? ''), `components: with loadAllPagesAsync refused, the adapter loads each page and the root search spans them (${found.join(', ')}; ${notes.loadAllPages})`);
  const swapFound = attempt(() => (fx.root as any).findAll((n: any) => n.name === 'button').map((n: any) => n.name));
  ok(J(swapFound) === J(['button']), `components: the swap-diagnosis search (root.findAll) spans the loaded pages too (${swapFound.join(', ')})`);
  const native: any = { root: { children: [], findAllWithCriteria: () => [{ name: 'native' }] }, async loadAllPagesAsync() {} };
  const n2: { loadAllPages?: string } = {};
  const fn = componentFigma(native, n2);
  await fn.loadAllPagesAsync();
  ok(J((fn.root as any).findAllWithCriteria({ types: ['COMPONENT'] })) === J([{ name: 'native' }]) && n2.loadAllPages === 'native', 'components: where loadAllPagesAsync works, nothing is adapted — the native root search runs');
  // #3209: on Figma the host's methods are fixed, own data properties neither writable nor configurable, and a `Proxy`
  // over the host whose trap returns anything but their own value throws. The same refusing host, its methods fixed.
  // Mutation: `componentFigma` put back as a `Proxy` over `host` → `components/fixed`.
  const fixedHost: any = fixHostMethods({ ...refusing, root: fixHostMethods({ ...refusing.root, children: [page('A', [{ name: 'icon/x', type: 'COMPONENT' }])] }) });
  const n3: { loadAllPages?: string } = {};
  const fixedFound = await (async () => { try { const f = componentFigma(fixedHost, n3); await f.loadAllPagesAsync(); return (f.root as any).findAllWithCriteria({ types: ['COMPONENT'] }).map((n: any) => n.name); } catch (e) { return [`THREW: ${(e as Error).message}`]; } })();
  ok(J(fixedFound) === J(['icon/x']), `components/fixed: over a host whose methods are fixed, as Figma's are, the adapter loads and searches (${fixedFound.join(', ')})`);

  // #4886: a def whose components share one description has the paste write it whole, the summary then the def's guidance
  // on labeled lines, as the build, the dry run and the apply do. THE ORACLE is Spinner's description typed out here, not
  // read from the def and not composed by `componentDescription`, so a writer put back to `def.summary` fails by name, and
  // so does an edit to Spinner's text (update this literal with it). Mutation: `shared = def.summary` at the paste's emit
  // → `components/description shared`.
  const SPINNER_DESCRIPTION = [
    'Indeterminate loading indicator in the icon sizes. Announces "Loading" unless its host hides it.',
    "Use when: A short indeterminate wait of about 200ms to 5s inside a host: a pending Button, a field validating its value, a region reloading. Size it to the host's icon slot.",
    'Avoid when: The wait is under 200ms (show nothing — a spinner shown that briefly only flashes), runs past about 5s or has a known length (Progress: a bar, or a ring in a small space), or is a task that ends in complete or error (a Progress ring, indeterminate until the amount is known), the page is loading its layout (Skeleton), or you want a static icon — the spinner is behavior, not a glyph.',
  ].join('\n');
  const spins = componentScripts(input, ['spinner']).filter((s) => s.kind === 'component-emit');
  const written = spins.map((s) => (unpack(JSON.parse(/^const __D=(.*);$/m.exec(s.js)![1])) as { description?: string }).description);
  ok(spins.length > 0 && written.every((d) => d === SPINNER_DESCRIPTION),
    `components/description shared: #4886 — every Spinner component-emit script writes the summary, "Use when:" and "Avoid when:" lines as the description (${spins.length} script(s); first wrote ${JSON.stringify(written[0]?.slice(0, 120))})`);

  // #5174: the paste gives each icon the description Update file expects of it, its own brief and keywords, not the Icon
  // def's. Icon's emit scripts run AS EMITTED, payloads and all, on the component shim, and the file they leave is read
  // two ways: component by component against `standaloneComponentDescription`, and by Update file's own dry run, with the
  // components stamped as Adopt stamps them (an unstamped component is never offered a description). One icon is typed
  // out here, so the two composed reads cannot agree on a wrong text. Mutations: the member payload's description write
  // dropped, or every member given `componentDescription(def)` → `components/description` and `components/description due`.
  const iconDef = componentDefs.find((d) => d.id === 'icon')!;
  const iconEmits = componentScripts(input, ['icon']).filter((s) => s.kind === 'component-emit');
  const plans = figmaAnatomySet(materializeForBrand(iconDef, input), { swapTarget: SWAP_TARGET });
  const canvas: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
    comps: [], page: canvas, liveRoot: true, identities: true, liveComponents: true, scaleConstrained: true,
  }) as any;
  // The shim answers `getNodeByIdAsync` with a copy, which would swallow a write; the host answers with the node.
  // The page placement needs pages to resolve; `setCurrentPageAsync` stays put, so every component lands on the shim's page.
  const pages: any[] = [];
  const addPage = (type: string, name: string) => { const page = { type, name, children: [] }; pages.push(page); return page; };
  const pasting = {
    ...api,
    root: { ...api.root, children: pages, insertChild: (i: number, n: unknown) => { const at = pages.indexOf(n); if (at >= 0) pages.splice(at, 1); pages.splice(i, 0, n); } },
    currentPage: Object.assign(api.currentPage, { findChild: (fn: (n: unknown) => boolean) => canvas.children.find(fn) ?? null }),
    createPage: () => addPage('PAGE', ''), createPageDivider: (name?: string) => addPage('PAGE_DIVIDER', name ?? ''),
    setCurrentPageAsync: async () => {},
    getNodeByIdAsync: async (nodeId: string) => canvas.children.find((n) => n.id === nodeId) ?? null,
  };
  const reports: StepReport[] = [];
  for (const s of iconEmits) reports.push(await new AsyncFunction('figma', s.js)(pasting));
  const comps = canvas.children.filter((n) => n.type === 'COMPONENT');
  const failures = reports.filter((r) => !r.ok);
  ok(iconEmits.length > 0 && failures.length === 0 && comps.length === plans.length,
    `components/description premise: Icon's ${iconEmits.length} emit script(s) run clean and leave ${comps.length} of ${plans.length} components${failures.length ? ` — ${failures[0].threw ?? J(failures[0].misses?.slice(0, 2))}` : ''}`);
  const wrong = comps.filter((n) => n.description !== standaloneComponentDescription(iconDef, String(n.name)));
  const down = String(comps.find((n) => n.name === 'icon/arrow-down')?.description ?? '');
  ok(comps.length > 0 && wrong.length === 0 && down === 'Moves or points down: scroll down, move down, or descending order.\nKeywords: descending, lower, scroll, south',
    `components/description: #5174 — every pasted icon carries its own brief and keywords (${wrong.length} wrong${wrong.length ? `, first ${String(wrong[0].name)} ${JSON.stringify(String(wrong[0].description).slice(0, 80))}` : ''}; icon/arrow-down ${JSON.stringify(down)})`);
  for (const n of comps) (n as any).setSharedPluginData(NS, STAMP_KEY, `${ENGINE_VERSION}|adopted|1`);
  const host = { ...pasting, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => canvas.children.filter((n) => c.types.includes(String(n.type))) } };
  const [preview] = (await previewUpdate(host as never, [{ def: 'icon', plans, single: true }])).sets;
  ok(preview?.counts.members === plans.length && preview.counts.unstamped === 0 && !preview.description && !preview.descriptionKept,
    `components/description due: #5174 — Update file reads a pasted icon set and lists no description to update or keep (${preview?.counts.members} members; due ${preview?.description?.nodes ?? 0}, kept ${preview?.descriptionKept ?? 0})`);
});

/* ── size ───────────────────────────────────────────────────────────────────────────────────────────── */
for (const [id, input] of ALL_BRANDS) { await section(`size/${id}`, async () => {
  const scripts = number([...themeScripts(input), themeCleanupScript(input), ...componentScripts(input, 'all'), ...componentCleanupScripts(input, 'all')]);
  const worst = scripts.reduce((w, s) => (s.js.length > w.js.length ? s : w));
  const over = scripts.filter((s) => s.js.length > SCRIPT_CEILING);
  ok(over.length === 0, `size/${id}: all ${scripts.length} scripts are ≤ ${SCRIPT_CEILING} characters (largest: ${worst.label}, ${worst.js.length})${over.length ? ` — OVER: ${over.map((s) => `${s.label} ${s.js.length}`).join(', ')}` : ''}`);
}); }

/* ── headroom (#4749) ───────────────────────────────────────────────────────────────────────────────── */
// A script the generator cannot cut is a thrown error the day it outgrows the ceiling, so each one must keep a stated
// margin below it, and the arm names the first that does not. Two kinds of script are exempt, because they are PACKED:
// the generator fills each slice of a sliced pass, and each chunk of a set, as close to the ceiling as it will go, and
// growth there adds a slice rather than a throw. Every other script is HELD to the margin: the font and motion scripts,
// the persist, cleanup and read-back scripts, and a set's place and reactions scripts.
//
// INDEPENDENCE (docs/34). The ceiling and the margin are stated here, not read from `mcp-paste.ts`; the generator's own
// constant is checked against this one. The measure is the length of the finished, numbered script text, which is what
// `use_figma` is handed, not any estimate the generator makes. Which passes are packed is a literal list, and a packed
// script must also carry its slice number (`<pass> i/n`), so a pass put back into one script is held again. Each script is
// measured as an agent would get it: with no ledger, and with the real ledger a host that refuses shared plugin data
// leaves (a whole paste run on that host, merged as `report.ts` merges it), because a baked ledger rides in every script.
// Mutations: the motion runtime grown past the margin → `headroom/<brand>: motion variables`; the write steps carrying the
// whole ledger again → `headroom/prism3.design.md (ledger)`, where the font script goes over the ceiling.
const PASTE_CEILING: number = 45_000;   // `use_figma` takes 50,000 characters; 5,000 stay back for what a count cannot see
const HEADROOM_MARGIN: number = 2_000;
const PACKED_PASSES: readonly string[] = ['pre-flight', 'float create', 'float aliases', 'palette', 'color create', 'color aliases', 'effect + paint styles', 'grid styles', 'text styles', 'motion presets'];
const PACKED_KINDS: readonly string[] = ['component-chunk', 'component-emit'];
/** The brand layer's two packed passes (#4472): emitted only for a brand with a layer, so not held to "every packed pass is
 *  emitted" on a one-brand file; prism3 emits both, and the arm below says so. */
const PACKED_LAYER_PASSES: readonly string[] = ['brand twins', 'brand aliases'];
const isPacked = (s: { kind: string; label: string }): boolean =>
  PACKED_KINDS.includes(s.kind) || [...PACKED_PASSES, ...PACKED_LAYER_PASSES].some((p) => s.label.startsWith(`${p} `) && /^\d+\/\d+$/.test(s.label.slice(p.length + 1)));
const HELD_THEME: readonly string[] = ['font variables', 'motion variables', 'persist brand', 'clean up theme'];
await section('headroom', async () => {
  ok(SCRIPT_CEILING <= PASTE_CEILING, `headroom: the generator's ceiling (${SCRIPT_CEILING}) is at most the ${PASTE_CEILING} this gate states`);
  const seen = new Map<string, { label: string; room: number }[]>();
  const ledgers = new Map<string, Ledger>();
  for (const [id, input] of ALL_BRANDS) {
    const key = J(input);
    for (const withLedger of [false, true]) {
      const name = `headroom/${id}${withLedger ? ' (ledger)' : ''}`;
      let scripts: { kind: string; label: string; js: string }[];
      let ledger: Ledger | undefined;
      try {
        if (withLedger && !ledgers.has(key)) {
          const L = fresh({ refuseSharedData: true });
          ledgers.set(key, mergeLedgers(await runAll(writes(input), L))!);
        }
        ledger = withLedger ? ledgers.get(key) : undefined;
        scripts = number([...themeScripts(input, { ledger }), themeCleanupScript(input, { ledger }), ...(ledger ? [] : [...componentScripts(input, 'all'), ...componentCleanupScripts(input, 'all')])]);
      } catch (e) { ok(false, `${name}: the scripts could not be built — ${(e as Error).message.slice(0, 200)}`); continue; }
      const held = scripts.filter((s) => !isPacked(s)).map((s) => ({ label: s.label, room: PASTE_CEILING - s.js.length }));
      const short = held.filter((h) => h.room < HEADROOM_MARGIN).sort((a, b) => a.room - b.room);
      const least = held.reduce((w, h) => (h.room < w.room ? h : w), held[0]);
      ok(held.length > 0 && short.length === 0, `${name}: every script the generator cannot cut keeps ${HEADROOM_MARGIN} characters under ${PASTE_CEILING} (${held.length} held; least: ${least?.label}, ${least?.room})${short.length ? ` — SHORT: ${short.slice(0, 4).map((h) => `${h.label} ${h.room}`).join(', ')}` : ''}`);
      seen.set(name, held);
      // The packed list must still name passes the generator emits: a stale entry would exempt nothing, and say so here.
      if (!ledger) {
        const missing = PACKED_PASSES.filter((p) => !scripts.some((s) => isPacked(s) && s.label.startsWith(`${p} `)));
        ok(missing.length === 0, `${name}: every packed pass is emitted, sliced, so each exemption is in use${missing.length ? ` — not emitted: ${missing.join(', ')}` : ''}`);
        if (id.startsWith('prism3')) {
          const layerMissing = PACKED_LAYER_PASSES.filter((p) => !scripts.some((s) => isPacked(s) && s.label.startsWith(`${p} `)));
          ok(layerMissing.length === 0, `${name}: the two-brand house brand emits both brand-layer passes, sliced (#4472)${layerMissing.length ? ` — not emitted: ${layerMissing.join(', ')}` : ''}`);
        }
      }
    }
  }
  // Represented: the scripts the margin exists for are held, on every brand, with and without a ledger.
  const absent = [...seen].flatMap(([name, held]) => HELD_THEME.filter((l) => !held.some((h) => h.label === l)).map((l) => `${name}: ${l}`));
  ok(seen.size === ALL_BRANDS.length * 2 && absent.length === 0, `headroom: the font, motion, persist and cleanup scripts are held on every brand, with and without a ledger (${seen.size} runs${absent.length ? `; not held: ${absent.slice(0, 3).join('; ')}` : ''})`);
});

/* ── size/pages (#3414) ──────────────────────────────────────────────────────────────────────────────── */
// A chunk script's headroom must not shrink as the file taxonomy gains pages. It did: every chunk's bundle carried the
// whole taxonomy (`runComponentChunk` → `placeOnPage` → `resolveComponentPage`), so each new component page took its
// entry's characters out of every chunk of every set, and Dialog's one-member chunks were left 46 characters under the
// ceiling. Placement is now one `component-place` script per set, and a chunk finds its page by name.
//
// THE EXPECTATION IS LITERAL: a taxonomy leaf ships, minified, as `page:"<name>"` (unquoted key, as esbuild prints an
// object literal; a script's `__D` is JSON, whose keys are quoted, so it cannot match). Zero of them in a chunk
// script means a page added to the taxonomy adds zero characters to any chunk. The place bundle must carry them, or
// the zero proves nothing about the pattern. Mutation: `runComponentChunk` calling `placeOnPage` again (the full
// taxonomy back in every chunk) → `size/pages: no chunk script carries a taxonomy entry`.
await section('size/pages', async () => {
  const LEAF = /page:"[^"]*"/g;
  const placeLeaves = bundleStep('runComponentPlace').match(LEAF) ?? [];
  ok(placeLeaves.includes('page:"Dialog"') && placeLeaves.includes('page:"Buttons"') && placeLeaves.length >= 40,
    `size/pages: the placement bundle carries the taxonomy, so the pattern below can see it (${placeLeaves.length} entries, Dialog's and Buttons' among them)`);
  const input = PARITY[1][1];
  const scripts = number(componentScripts(input, 'all'));
  const chunks = scripts.filter((s) => s.kind === 'component-chunk');
  const carrying = chunks.filter((s) => (s.js.match(LEAF) ?? []).length > 0);
  ok(chunks.length > 100 && carrying.length === 0,
    `size/pages: no chunk script carries a taxonomy entry (${carrying.length} of ${chunks.length} do${carrying.length ? ` — ${carrying[0].label}: ${(carrying[0].js.match(LEAF) ?? []).length} entries` : ''})`);
  // Every set placed once, before its first chunk, on the page its chunks are handed by name. Dialog's, literally.
  const pageOf = (s: { js: string }) => (unpack(JSON.parse(/^const __D=(.*);$/m.exec(s.js)![1])) as { page?: string | null }).page;
  const wrong = [...new Set(chunks.map((s) => s.def!))].flatMap((def) => {
    const own = scripts.filter((s) => s.def === def);
    const place = own.filter((s) => s.kind === 'component-place');
    const first = own.findIndex((s) => s.kind === 'component-chunk');
    const pages = new Set(own.filter((s) => s.kind === 'component-chunk').map(pageOf));
    if (place.length === 0) return pages.size === 1 && pages.has(null) ? [] : [`${def}: no place script, chunks on ${[...pages].join(', ')}`];
    if (place.length !== 1 || own.indexOf(place[0]) > first) return [`${def}: ${place.length} place script(s), first chunk at ${first}`];
    return pages.size === 1 && pages.has(pageOf(place[0])) ? [] : [`${def}: placed on ${pageOf(place[0])}, chunks on ${[...pages].join(', ')}`];
  });
  ok(wrong.length === 0, `size/pages: every set is placed once, before its first chunk, on the page its chunks switch to by name${wrong.length ? ` — ${wrong.slice(0, 3).join('; ')}` : ''}`);
  const dialog = scripts.filter((s) => s.def === 'dialog');
  ok(dialog[0]?.kind === 'component-place' && pageOf(dialog[0]) === '↳ Dialog' && dialog.filter((s) => s.kind === 'component-chunk').every((s) => pageOf(s) === '↳ Dialog'),
    `size/pages: dialog is placed on '↳ Dialog' first, and every one of its chunks switches to '↳ Dialog' (${dialog.map((s) => `${s.kind}:${pageOf(s)}`).slice(0, 2).join(', ')}, …)`);
});

/* ── first page (#6686) ──────────────────────────────────────────────────────────────────────────────── */
// An agent's pasted scripts never run Set up file, so the script that places a set removes Figma's own empty "Page 1".
// Mutation: the call dropped from `placeOnPage` → `first page/pasted`.
await section('first page', async () => {
  const place = number(componentScripts(PARITY[1][1], ['badge'])).filter((s) => s.kind === 'component-place');
  const paste = async (layers: unknown[]) => {
    const pages: any[] = [];
    const add = (name: string, isPageDivider = false, children: unknown[] = []) => { const p = { type: 'PAGE', name, isPageDivider, children, guides: [], loadAsync: async () => {}, remove() { pages.splice(pages.indexOf(p), 1); } }; pages.push(p); return p; };
    let current = add('Page 1', false, layers);
    const host = {
      root: { children: pages, insertChild: (i: number, n: unknown) => { const at = pages.indexOf(n); if (at >= 0) pages.splice(at, 1); pages.splice(i, 0, n); } },
      get currentPage() { return current; },
      createPage: () => add(''), createPageDivider: () => add('---', true),
      setCurrentPageAsync: async (p: typeof current) => { current = p; }, loadAllPagesAsync: async () => {},
    };
    const r: StepReport = await new AsyncFunction('figma', place[0].js)(host);
    return { r, names: pages.map((p) => p.name), on: current.name, canvas: (pages.find((p) => p.name === '↳ Badge')?.backgrounds?.[0] as any)?.color?.r };
  };
  const a = await paste([]), b = await paste([{}]);
  ok(place.length === 1 && a.r.ok && (a.r.host as any)?.firstPageRemoved === true && !a.names.includes('Page 1') && a.on === '↳ Badge' && a.canvas === 247 / 255,
    `first page/pasted: an agent's first build removes the empty "Page 1", says so, and makes its page #F7F7F7 (${a.names.join(', ')}; ${a.r.threw ?? 'ok'})`);
  ok(b.r.ok && !(b.r.host as any)?.firstPageRemoved && b.names.includes('Page 1'), `first page/pasted, in use: one with a layer on it stays (${b.names.join(', ')})`);
});

/* ── size/one member (#3418) ─────────────────────────────────────────────────────────────────────────── */
// The header's rule: a single indivisible unit that will not fit is a THROWN ERROR, never a script over the ceiling. A
// set's indivisible unit is one member in a chunk, and `planSetChunks` ships it alone and over budget rather than
// loop. So `componentScripts` must throw, naming the def and the member. Badge has no dependencies, so its chunks are
// the first a lowered ceiling reaches. The ceiling is set so the smallest member sits BETWEEN the budget and the
// ceiling (#3418's harm: a chunk over its budget but under the ceiling, never reported), so a check against the
// ceiling rather than the budget cannot pass. The member's size is measured off the engine's own packer at a budget of
// 1 (one member per chunk), not off `componentScripts`; the budget is the one the error states. Mutations: the
// over-budget check dropped from `componentScripts`, or compared against the ceiling → `size/one member: a member that
// will not fit alone throws`.
await section('size/one member', async () => {
  const input = PARITY[1][1];
  const plans = figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === 'badge')!, input), { swapTarget: SWAP_TARGET });
  // 22,000 since #2884: the trimmed chunk shell put the smallest badge member at 20,698, under the old 32,000's budget.
  const CEILING = 22_000;
  const alone = Math.min(...planSetChunks(plans, 1).map((c) => c.bytes));
  ok(componentScripts(input, ['badge']).filter((s) => s.kind === 'component-chunk').length > 1, 'size/one member: control — at the real ceiling badge packs without a throw, into more than one chunk');
  let thrown = '';
  try { componentScripts(input, ['badge'], { chunkCeiling: CEILING }); } catch (e) { thrown = (e as Error).message; }
  const budget = Number(/over its (\d+)-character budget/.exec(thrown)?.[1] ?? NaN);
  ok(budget < alone && alone < CEILING, `size/one member: premise — budget < alone < ceiling: ${budget} < ${alone} < ${CEILING}, so only the budget catches the smallest badge member`);
  ok(/^badge components: member '[^']*type=status[^']*' alone makes a \d+-character chunk, over its \d+-character budget \(the 22000 ceiling less the script's own \d+\), and a member cannot be split$/.test(thrown),
    `size/one member: a member that will not fit alone throws, naming the def and the member (${thrown ? `"${thrown.slice(0, 220)}"` : 'no throw'})`);
});

/* ── emit/brand marks + emit/spinner (#3139) ─────────────────────────────────────────────────────────── */
// A standalone-component def (`emitAsComponents`) pasted through the MCP path lays out on a grid, sliced across several
// `runComponentEmit` scripts. Its pitch was a fixed 48, which fit the 24px icons and put each wider brand mark over its
// neighbor. `driveEmit` runs `runComponentEmit` itself, slice by slice, with the data each emitted script carries (`__D`),
// on a page stub. Each member's payload is stood in by a node at a box the CALLER supplies, never the pitch the scripts
// carry. The expectation is geometric, read off the placed nodes: no two overlap, and every member was placed, so an empty
// page cannot pass.
const driveEmit = async (name: string, defId: string, input: BrandInput, boxOf: (plan: any) => [number, number], minSlices: number): Promise<void> => {
  const plans = figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === defId)!, input), { swapTarget: SWAP_TARGET });
  const emits = number(componentScripts(input, [defId])).filter((s) => s.kind === 'component-emit');
  const page: { name: string; type: string; children: any[] } = { name: 'marks', type: 'PAGE', children: [] };
  const byId = new Map<string, any>();
  const host: any = {
    root: { children: [page], findAllWithCriteria: () => [], findAll: () => [], insertChild(i: number, n: any) { const c = host.root.children; const at = c.indexOf(n); if (at >= 0) c.splice(at, 1); c.splice(i, 0, n); } },
    currentPage: Object.assign(page, { findChild: (fn: (n: any) => boolean) => page.children.find(fn) ?? null }),
    createPage: () => { const pg: any = { name: '', type: 'PAGE', children: [] }; host.root.children.push(pg); return pg; },
    createPageDivider: (n?: string) => { const pg: any = { name: n ?? '', type: 'PAGE_DIVIDER', children: [] }; host.root.children.push(pg); return pg; },
    setCurrentPageAsync: async () => {}, loadAllPagesAsync: async () => {},
    getNodeByIdAsync: async (id: string) => byId.get(id) ?? null,
  };
  (globalThis as any).figma = host;
  const reports: StepReport[] = [];
  for (const s of emits) {
    const d = JSON.parse(/^const __D=(.*);$/m.exec(s.js)![1]);
    const members = (unpack(d) as { members: { index: number }[] }).members;
    const payloads = members.map((m) => async () => {
      const [width, height] = boxOf(plans[m.index]);
      const node = { id: `n${m.index}`, type: 'COMPONENT', name: '', x: 0, y: 0, width, height };
      page.children.push(node);
      byId.set(node.id, node);
      return { id: node.id, misses: [] };
    });
    reports.push(await runComponentEmit(d, payloads as never));
  }
  const marks = page.children.filter((n) => n.type === 'COMPONENT' && String(n.name).startsWith(`${defId}/`));
  ok(emits.length >= minSlices && marks.length === plans.length && marks.every((n) => n.width > 0 && n.height > 0) && reports.every((r) => !r.threw),
    `${name}: the def is pasted in ${emits.length} slice(s) and every one of its ${plans.length} members is placed, at a nonzero box (${marks.length} placed; ${reports.filter((r) => r.threw).map((r) => r.threw).join('; ') || 'nothing threw'})`);
  // Clearing is not enough: the plugin's grid keeps a 24px gap between neighbors (#3134), a literal here, so a pitch that only
  // just clears the members in one column (a 2×2 spinner grid at 25) fails too. Each box is widened by the gap on its right
  // and bottom; a gap of exactly 24 passes.
  const GAP = 24;
  const over: string[] = [];
  marks.forEach((a, i) => marks.slice(i + 1).forEach((b) => {
    if (a.x < b.x + b.width + GAP && b.x < a.x + a.width + GAP && a.y < b.y + b.height + GAP && b.y < a.y + a.height + GAP) over.push(`${a.name} × ${b.name}`);
  }));
  ok(over.length === 0, `${name}: no two ${name === 'emit/brand marks' ? 'marks' : 'members'} overlap or come within the plugin's 24px gap (${over.length} pair(s) too close${over.length ? `, first ${over[0]}` : ''})`);
};

// Provider-logo: every member has an artboard (`glyphViewBox`), the box the executors build its frame at. Mutation: the 48
// put back in `runComponentEmit` → `emit/brand marks: no two marks overlap or come within the plugin's 24px gap`.
await section('emit/brand marks', async () => {
  await driveEmit('emit/brand marks', 'provider-logo', PARITY[1][1], (p) => p.root.glyphViewBox ?? [0, 0], 2);
});

// Spinner: no artboard, so `emitPitch` takes the bound branch, resolving each size's `icon/size/*` through the brand's tree.
// THE ORACLE is the host, not that tree: the brand's theme is pasted into a file shim, and each stand-in is sized from the
// `icon/size/*` variable the shim holds, aliases followed by id, so a wrong resolution in `emitPitch` cannot size its own
// check. Mutations: `emitPitch`'s bound width read as 1 → `emit/spinner: no two members overlap or come within the plugin's 24px gap`; the throw dropped →
// `emit/no box: a member with neither box throws by name`.
await section('emit/spinner', async () => {
  const input = PARITY[1][1];
  const f = fresh();
  await runAll(writes(input), f);
  const byId = new Map(f.vars.map((v) => [v.id, v] as const));
  const literal = (v: any): number[] => Object.values(v?.valuesByMode ?? {}).flatMap((x: any) =>
    typeof x === 'number' ? [x] : x?.type === 'VARIABLE_ALIAS' ? literal(byId.get(x.id)) : []);
  const sizeOf = (bound: string): number => {
    const vs = f.vars.filter((v) => v.name === bound || String(v.name).endsWith(`/${bound}`));
    const xs = [...new Set(vs.flatMap(literal))];
    if (vs.length !== 1 || xs.length !== 1) throw new Error(`emit/spinner: '${bound}' is not one variable with one size in the shim (${vs.length} variable(s), sizes ${JSON.stringify(xs)})`);
    return xs[0];
  };
  const plans = figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === 'spinner')!, input), { swapTarget: SWAP_TARGET });
  const sizes = plans.map((p) => `${p.root.bound?.width}=${p.root.bound?.width ? sizeOf(p.root.bound.width) : '?'}`);
  // The premise: spinner reaches the bound branch (no artboard), and its sizes differ, so a pitch fit to the smallest overlaps.
  ok(plans.length > 1 && plans.every((p) => !p.root.glyphViewBox && p.root.bound?.width && p.root.bound?.height) && new Set(sizes).size === plans.length,
    `emit/spinner: premise — every member is sized by its bound, not an artboard, at distinct sizes (${sizes.join(', ')})`);
  await driveEmit('emit/spinner', 'spinner', input, (p) => [sizeOf(p.root.bound.width), sizeOf(p.root.bound.height)], 1);
});

await section('emit/no box', async () => {
  const input = PARITY[1][1];
  const plans = figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === 'spinner')!, input), { swapTarget: SWAP_TARGET });
  const boxless = { ...plans[0], root: { ...plans[0].root, bound: undefined, glyphViewBox: undefined } };
  let thrown = '';
  try { emitPitch(input, [plans[1], boxless as never]); } catch (e) { thrown = (e as Error).message; }
  ok(/^emitPitch: \S+ has no box to lay out by \(no glyphViewBox, and no bound width and height that resolve in '[^']+'\)$/.test(thrown),
    `emit/no box: a member with neither box throws by name (${thrown ? `"${thrown.slice(0, 200)}"` : 'no throw'})`);
});

/* ── font cut spelling: the paste's font step writes each cut in its family's spelling (#3861) ─────────── */
await section('font cut spelling', async () => {
  // A host whose families spell a multi-word cut without its space (`SemiBold`, as Playfair does) where the engine
  // writes `Semi Bold`. Apply Theme resolves the cut variables before its variable stage (#1728); the paste's font step
  // now does too, from the cut → family pairing it carries. A paste stopped right after its font step must leave no cut
  // variable naming a style its family lacks. THE ORACLE is the host: each value is looked up in the shim's own face
  // list for that cut's family, never through `resolveCutPlan`. Mutations: `runFont` writing `d.plans` as built, or the font step shipped without `cutPairs` →
  // `font cut spelling/after the font step`.
  const brand = PARITY[0][1];
  const tp = themePlans(brand).textPlan;
  const respell = (style: string): string => style.replace(/ /g, '');
  const faces = FACES.map((f) => ({ family: f.family, style: respell(f.style) }));
  const B = new FileShim({});
  B.faces = faces;
  const all = writes(brand);
  const fontAt = all.findIndex((s) => s.kind === 'font');
  await runAll(all.slice(0, fontAt + 1), B);
  const pairs = new Map(tp.filter((r) => r.fontStyleVar && r.fontFamilyVar).map((r) => [r.fontStyleVar!, r.fontFamilyVar!] as const));
  const byName = new Map(B.vars.map((v) => [v.name, v] as const));
  const lit = (v: any, mode: string): string | null => { const x = v?.valuesByMode?.[mode]; return typeof x === 'string' ? x : null; };
  const has = (family: string, style: string): boolean => faces.some((f) => f.family === family && f.style === style);
  const read: string[] = [];
  const wrong: string[] = [];
  for (const [cutName, famName] of pairs) {
    const cv = byName.get(cutName), fv = byName.get(famName);
    if (!cv || !fv) continue;
    for (const mode of Object.keys(cv.valuesByMode)) {
      // Since #5642 a family aliases its typeface, which holds the font in every mode of `core`.
      const typeface = B.vars.find((v) => v.id === (fv.valuesByMode[mode] as any)?.id);
      const cut = lit(cv, mode), fam = lit(fv, mode) ?? lit(typeface, mode);
      if (cut === null || fam === null) continue;
      read.push(`${cutName}=${cut}`);
      if (!has(fam, cut)) wrong.push(`${cutName}: ${fam} ${cut}`);
    }
  }
  // The premise: the engine plans multi-word cuts this host spells without the space, so the arm is not vacuous.
  const planned = themePlans(brand).fontPlan.flatMap((c) => c.rows.filter((r) => pairs.has(r.name)).flatMap((r) => r.valuesByMode)).filter((v) => typeof v === 'string' && / /.test(v)).length;
  ok(read.length > 0 && planned > 0, `font cut spelling: premise — the engine plans ${planned} multi-word cut values, which this host spells without the space (${read.length} cut values read)`);
  ok(read.length > 0 && wrong.length === 0, `font cut spelling/after the font step: every cut variable names a style its family has (${wrong.length} not: ${JSON.stringify(wrong.slice(0, 3))})`);
});

/* ── font preload (#5378): the paste's write steps load a custom mode's own family and the brand twins' faces ── */
await section('font preload', async () => {
  // The old layout (Brand B a custom mode in `core`) with Brand B's display and title on a face no other brand in the file
  // uses (Urbanist, typed here so the arm doesn't lean on the example's faces, docs/34). The house brand alone is pasted
  // first, so text styles bind the family; then the old layout's paste writes Urbanist into Brand B's mode of that row,
  // which re-resolves the bound styles. The shim refuses a write over a style whose font this script never loaded, and
  // `runScript` empties the loaded set per script, as a fresh plugin run does. THE ORACLE is the host's refusal, not
  // `brandFamilyFaces`. Mutation: `faces` dropped from the write steps' data in `mcp-paste.ts`, or `d.faces` from
  // `writeStep`'s preload → `font preload/custom mode's own family`.
  const { customModes: _c, modePalettes: _p, modeLevers: _l, ...rest } = structuredClone((exampleBrands as Record<string, BrandInput>).prism3) as BrandInput & Record<string, any>;
  const drop = (o: Record<string, unknown> | undefined) => o && Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('brand-b')));
  const alone = { ...rest, overrides: drop(rest.overrides), surfaces: drop(rest.surfaces) } as BrandInput;
  const base = structuredClone((exampleBrands as Record<string, BrandInput>).prism3) as BrandInput & Record<string, any>;
  const rename = (o: Record<string, unknown> | undefined) => {
    if (!o) return o;
    const { 'brand-b-light': light, 'brand-b-dark': _dark, ...others } = o;
    return light === undefined ? others : { ...others, 'brand-b': light };
  };
  const levers = rename(base.modeLevers) as Record<string, any> | undefined;
  const old = {
    ...base, customModes: [{ name: 'brand-b', base: 'light' }], modePalettes: rename(base.modePalettes), overrides: rename(base.overrides), surfaces: rename(base.surfaces),
    modeLevers: { ...levers, 'brand-b': { ...levers?.['brand-b'], families: { display: 'Urbanist', title: 'Urbanist' } } },
  } as BrandInput;
  const tp = themePlans(old).textPlan;
  const cuts = [...new Set(tp.filter((r) => r.fontFamilyVar === 'pds3/core/font/family/display').map((r) => r.fontStyle))];
  const f = fresh();
  f.faces = [...allFaces([alone, old]), ...cuts.map((style) => ({ family: 'Urbanist', style }))];
  const r0 = await runAll(writes(alone), f);
  const r1 = await runAll(writes(old), f);
  const bad = [...r0, ...r1].filter((r) => !r.ok).map((r) => `${r.kind}: ${J(r.refused?.slice(0, 2) ?? r.threw ?? r.misses?.slice(0, 2))}`);
  ok(cuts.length > 0, `font preload: premise — the display family's styles set ${J(cuts)}, so Brand B's Urbanist re-resolves bound styles`);
  ok(r0.length > 0 && r1.length > 0 && bad.length === 0,
    `font preload/custom mode's own family (#5378): the old layout's paste over bound styles loads Brand B's own family first, and Figma refuses no write (${bad.length} step(s) not ok: ${J(bad.slice(0, 2))})`);

  // The brand layer (Q-BL5 A): Brand B a brand of its own, its display and title on Urbanist in both of its modes, so the
  // brand twins' step writes Urbanist into the `brand` family twin the bound styles resolve through (the shim follows the
  // alias, `file-shim.ts`). Mutation: `faces` dropped from the brand twins' data → `font preload/brand twins`.
  const two = structuredClone((exampleBrands as Record<string, BrandInput>).prism3) as BrandInput & Record<string, any>;
  for (const m of ['brand-b-light', 'brand-b-dark']) two.modeLevers = { ...two.modeLevers, [m]: { ...two.modeLevers?.[m], families: { display: 'Urbanist', title: 'Urbanist' } } };
  const g = fresh();
  g.faces = [...allFaces([alone, two]), ...cuts.map((style) => ({ family: 'Urbanist', style }))];
  const s0 = await runAll(writes(alone), g);
  const s1 = await runAll(writes(two), g);
  const badB = [...s0, ...s1].filter((r) => !r.ok).map((r) => `${r.kind}: ${J(r.refused?.slice(0, 2) ?? r.threw ?? r.misses?.slice(0, 2))}`);
  ok(s0.length > 0 && s1.length > 0 && badB.length === 0,
    `font preload/brand twins (#5378): a second brand's own family pasted over bound styles is loaded by the brand twins' step, and Figma refuses no write (${badB.length} step(s) not ok: ${J(badB.slice(0, 2))})`);
});

/* ── a weight the family lacks (#4498): the paste writes Apply Theme's own fallback, and names it ─────────── */
await section('missing weight', async () => {
  // A host with every face harbor asks for except Inter Semi Bold, and with Inter Medium and Bold, so the nearest to a
  // missing 600 is Bold (CSS's tie rule). Typed here, as `test-weight-fallback.ts` types it for Apply Theme.
  // Mutations: the fill dropped from `runText` → `/no style skipped`, `/styles`; from `runFont` → `/cuts`; the summary's
  // `weights` line dropped → `/reported`; `compareReadback` handed no fallbacks → `/summary`.
  const harbor = (exampleBrands as Record<string, BrandInput>).harbor;
  const semi = themePlans(harbor).textPlan.filter((r) => r.fontFamilyPrimary === 'Inter' && r.fontStyle === 'Semi Bold');
  const f = fresh();
  f.faces = [...allFaces([harbor]).filter((x) => !(x.family === 'Inter' && x.style === 'Semi Bold')), { family: 'Inter', style: 'Medium' }, { family: 'Inter', style: 'Bold' }];
  const scripts = number(themeScripts(harbor));
  const reports = await runAll(scripts, f);
  const bad = reports.filter((r) => !r.ok);
  ok(semi.length > 0 && bad.length === 0, `#4498 premise: harbor asks for Inter Semi Bold in ${semi.length} text styles, and every step is ok (${bad.map((r) => `${r.label}: ${r.threw ?? J(r.misses ?? r.refused)}`).slice(0, 2).join('; ') || 'none not ok'})`);
  const skipped = reports.flatMap((r) => r.skipped ?? []);
  ok(skipped.length === 0, `#4498 missing weight/no style skipped (${skipped.length} skipped: ${skipped.slice(0, 2).map((x) => x.name).join(', ') || 'none'})`);
  const styles = new Map(f.styles.text.map((s: any) => [s.name, s]));
  ok(semi.every((r) => styles.get(r.name)?.fontName?.family === 'Inter' && styles.get(r.name)?.fontName?.style === 'Bold'),
    `#4498 missing weight/styles: each of the ${semi.length} styles is written in Inter Bold (${semi.slice(0, 2).map((r) => `${r.name}: ${styles.get(r.name)?.fontName?.style ?? 'missing'}`).join(', ')})`);
  const cutNames = new Set(semi.map((r) => r.fontStyleVar));
  const cuts = f.vars.filter((v) => cutNames.has(v.name));
  ok(cuts.length > 0 && cuts.length === cutNames.size && cuts.every((v) => Object.values(v.valuesByMode).every((x) => x === 'Bold')),
    `#4498 missing weight/cuts: the cut variables those styles bind hold Bold too (${cuts.map((v) => `${v.name}=${J(Object.values(v.valuesByMode))}`).join(' ')})`);
  const manifest = { brandInput: harbor, engineVersion: ENGINE_VERSION, scripts: scripts.map((s, i) => ({ ...s, order: i + 1 })) };
  const sum = summarize(manifest, new Map(reports.map((r, i) => [i + 1, r] as const)));
  const line = `Not in this Figma: Inter Semi Bold — ${semi.length} text styles use Bold instead. To choose the weight, set Theme › Type › Weights and styles.`;
  ok(sum.warn.filter((w) => w === line).length === 1, `#4498 missing weight/reported: the run's summary names the face once, in Apply Theme's words (${sum.warn.find((w) => w.startsWith('Not in this Figma')) ?? 'no line'})`);
  ok(sum.verdict === 'PASS', `#4498 missing weight/summary: a named fallback is a warning, not a failure (${sum.verdict}; ${sum.fail[0] ?? 'nothing failed'})`);
});

/* ── a stand-in weight Figma lists but won't load (#4498): only the styles that need it are skipped ─────────── */
await section('stand-in refused', async () => {
  // Two brands, each with an Inter weight missing and its stand-in listed but refused on load; faces typed here. Harbor asks
  // for Bold itself too, so the preload reports it first; nothing in aurora asks for Semi Bold, so only the stand-in's own load
  // can. The rest of the file is held to Apply Theme's on the same host. Mutations, in `standIn`: the `catch` dropped →
  // `/other styles`, `/type variables`, `/level with Apply Theme`; the load or its report dropped → `/named (aurora)`; the
  // already-named check dropped → `/named (harbor)`.
  for (const [id, missing, used] of [['harbor', 'Semi Bold', 'Bold'], ['aurora', 'Medium', 'Semi Bold']] as const) {
    const input = (exampleBrands as Record<string, BrandInput>)[id];
    const plans = themePlans(input);
    const lost = (family: string, style: string): boolean => family === 'Inter' && (style === missing || style === used);
    const host = () => {
      const f = fresh();
      f.faces = [...allFaces([input]).filter((x) => !lost(x.family, x.style)), { family: 'Inter', style: used }];
      const load = f.loadFontAsync.bind(f);
      f.loadFontAsync = async (x) => { if (x.family === 'Inter' && x.style === used) throw new Error('refused here'); return load(x); };
      return f;
    };
    const A = host(), B = host();
    await runApplyTheme(input, A as any);
    const reports = await runAll(writes(input), B);
    const want = plans.textPlan.filter((r) => !lost(r.fontFamilyPrimary, r.fontStyle)).map((r) => r.name).sort();
    const got = B.styles.text.map((s: any) => s.name).sort();
    ok(want.length > 0 && want.length < plans.textPlan.length && J(got) === J(want),
      `#4498 stand-in refused/other styles (${id}): the ${want.length} of ${plans.textPlan.length} text styles that don't need Inter ${used} are written, and only those (${got.length} written; ${reports.filter((r) => r.threw).map((r) => `${r.label}: ${r.threw}`)[0] ?? 'no step threw'})`);
    const fontVars = plans.fontPlan.flatMap((c) => c.rows.map((r) => r.name));
    const have = new Set(B.vars.map((v) => v.name));
    const gone = fontVars.filter((n) => !have.has(n));
    ok(fontVars.length > 0 && gone.length === 0, `#4498 stand-in refused/type variables (${id}): all ${fontVars.length} are written (${gone.length} missing)`);
    const filled = reports.filter((r) => r.weightFallbacks);
    ok(filled.length > 1 && filled.every((r) => r.fonts?.unavailable.filter((u) => u.face === `Inter|${used}` && u.reason === 'refused here').length === 1),
      `#4498 stand-in refused/named (${id}): each of the ${filled.length} steps that stands a weight in names the refused face once (${J(filled.map((r) => r.fonts?.unavailable.map((u) => u.face)))})`);
    const diff = arms(snapshot(A), snapshot(B), plans).filter(([, same]) => !same);
    ok(diff.length === 0, `#4498 stand-in refused/level with Apply Theme (${id}): the same file on the same host (${diff.map(([n, , why]) => n + why)[0] ?? 'no difference'})`);
  }
});

/* ── a pasted set's description (#1657) ──────────────────────────────────────────────────────────────────── */
await section('set description', async () => {
  // Badge's scripts, run AS EMITTED on the component shim. Expected text typed here, not composed by
  // `componentDescription`: an edit to Badge's guidance updates this literal with it. Mutations: the description dropped
  // from the last chunk's data in `mcp-paste.ts` → `/written`; `runComponentChunk` writing whatever is there → `/theirs`, `/unrecorded`; writing over one with no record
  // → `/unrecorded`; the record never written → `/refreshed`; `out.set` unread → `/refused set`.
  const BADGE = [
    'A static status label, count or dot. Nothing to click; color is not meant to be the only signal.',
    "Use when: A short state or attribute shown next to what it describes (status), an actionable number over an icon button or tab (count), or presence or unread state over an avatar or nav item (dot). Inline style: a quieter status in a list or table row or a card's details, where a filled label would draw too much attention. Count and dot come only in bold, so set emphasis to bold first, then type.",
    'Avoid when: The user can click, toggle or remove it (use Tag), the message is feedback about an action (use Toast or Banner), or the color would be the only signal.',
  ].join('\n');
  const badge = componentDefs.find((d) => d.id === 'badge')!;
  const input = PARITY[1][1];
  const plans = figmaAnatomySet(materializeForBrand(badge, input), { swapTarget: SWAP_TARGET });
  const canvas: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    comps: [SWAP_TARGET], page: canvas, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const pages: any[] = [];
  const addPage = (type: string, name: string) => { const page = { type, name, isPageDivider: type === 'PAGE_DIVIDER', children: [] }; pages.push(page); return page; };
  const pasting = {
    ...api,
    root: { ...api.root, children: pages, insertChild: (i: number, n: unknown) => { const at = pages.indexOf(n); if (at >= 0) pages.splice(at, 1); pages.splice(i, 0, n); } },
    createPage: () => addPage('PAGE', ''), createPageDivider: (name?: string) => addPage('PAGE_DIVIDER', name ?? ''),
    setCurrentPageAsync: async () => {},
  };
  const scripts = number(componentScripts(input, ['badge'])).filter((s) => s.kind === 'component-place' || s.kind === 'component-chunk');
  const chunks = scripts.filter((s) => s.kind === 'component-chunk');
  const run = async (list: { js: string }[]) => { const out: StepReport[] = []; for (const s of list) out.push(await new AsyncFunction('figma', s.js)(pasting)); return out; };
  const first = await run(scripts);
  const set = canvas.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'badge') as any;
  const bad = first.filter((r) => !r.ok);
  ok(!!set && bad.length === 0 && set.children.length === plans.length, `#1657 premise: Badge's ${scripts.length} scripts run clean and build ${set?.children.length} of ${plans.length} members (${bad[0] ? bad[0].threw ?? J(bad[0].misses?.slice(0, 2)) : 'none not ok'})`);
  ok(set?.description === BADGE, `#1657 set description/written: the pasted set carries Badge's description (${J(set?.description)})`);
  set.description = 'Our badge: status only.';
  await run(chunks.slice(-1));
  ok(set.description === 'Our badge: status only.', `#1657 set description/theirs: a description a designer wrote is kept when the last chunk runs again (${J(set.description)})`);
  set.description = '';
  await run(chunks.slice(-1));
  ok(set.description === BADGE, `#1657 set description/empty: an emptied one is filled (${J(String(set.description).slice(0, 40))})`);
  // Prism3's own older text, with the record a paste left beside it: the record is what lets a later paste refresh it.
  const recorded = set.getSharedPluginData(NS, 'description');
  set.description = 'An older summary.';
  if (recorded) set.setSharedPluginData(NS, 'description', 'An older summary.');
  await run(chunks.slice(-1));
  ok(recorded === BADGE && set.description === BADGE, `#1657 set description/refreshed: the paste records what it wrote, and refreshes its own older text (recorded ${J(recorded.slice(0, 40))}; now ${J(String(set.description).slice(0, 40))})`);
  set.setSharedPluginData(NS, 'description', '');
  set.description = 'Our badge, never pasted.';
  await run(chunks.slice(-1));
  ok(set.description === 'Our badge, never pasted.', `#1657 set description/unrecorded: a description with no Prism3 record is a designer's, and is kept (${J(set.description)})`);
  // A set the paste refuses: the same one, its members renamed onto another axis list, with no description or record.
  set.description = '';
  for (const c of set.children) c.name = `Look=${c.name.replace(/[=,] ?/g, '-')}`;
  const names = J(set.children.map((c: any) => c.name));
  const [refused] = await run(chunks.slice(-1));
  ok(!!refused.misses?.some((m) => m.includes('AXES CHANGED')) && J(set.children.map((c: any) => c.name)) === names && set.description === '' && set.getSharedPluginData(NS, 'description') === '',
    `#1657 set description/refused set: a set on other axes is reported and left as it was, with no description or record written (${refused.misses?.length} miss; ${J(set.description)}, ${J(set.getSharedPluginData(NS, 'description'))})`);
});

/* ── what a brief sets and Prism3 skips (#4089) ──────────────────────────────────────────────────────────── */
await section('skipped keys', async () => {
  // The planner run as an agent runs it, on a brief with one key the dialect doesn't read. The line is typed, the CLI's
  // own. Mutation: the loop dropped from `tools/figma-mcp/plan.ts` → this arm.
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-4089-'));
  try {
    const brief = join(dir, 'skipped.design.md');
    writeFileSync(brief, '---\nname: Skipped\ncolors:\n  primary: "#3366cc"\n  neutral: "#888888"\nx-prism3:\n  controlShape: pill\n  root: uk\n---\n');
    const r = spawnSync('npx', ['tsx', fileURLToPath(new URL('../../tools/figma-mcp/plan.ts', import.meta.url)), '--brand', brief, '--out', join(dir, 'out'), '--build', 'badge'], { encoding: 'utf8' });
    const lines = (r.stdout ?? '').split('\n').filter((l) => l.includes('⚠'));
    ok(r.status === 0 && J(lines) === J(["  ⚠ x-prism3: ignored unknown setting 'controlShape'"]),
      `#4089 skipped keys: the paste planner names the one key it skipped, and not the one it read (exit ${r.status}; ${J(lines)}; ${(r.stderr ?? '').slice(0, 200)})`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

console.log(`${failed ? `\n${failed} FAILED` : '\nmcp-paste: all assertions pass'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
