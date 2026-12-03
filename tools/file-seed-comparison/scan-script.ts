/**
 * The external rows' read-only capture (#2075 part 2, made resumable by #2853): `use_figma` scripts that run part 1's
 * OWN scan (`figmaFactsSource`, apps/plugin/src/file-facts-figma.ts, over the engine's `file-facts.ts`) inside the open
 * file, a step at a time, and the join that assembles the report on this side. Running the shipped scan rather than a
 * hand-written serializer keeps the external rows on the exact code the plugin carries.
 *
 *   npx tsx tools/file-seed-comparison/scan-script.ts start <dir> --scope <scope> [--budget <ms>] [--cache auto|none|storage|global]
 *   npx tsx tools/file-seed-comparison/scan-script.ts next <dir>      # prints the next script; says where to save its result
 *   npx tsx tools/file-seed-comparison/scan-script.ts join <dir> --out <report.json>
 *   npx tsx tools/file-seed-comparison/scan-script.ts bridge-join <dir> --out <report.json>   # the bridge path's slices
 *   npx tsx tools/file-seed-comparison/scan-script.ts selftest
 *
 * THE BRIDGE PATH (#2853, the one that works on the real host). Nothing persists between `use_figma` calls (measured: no
 * global survives, `figma.clientStorage` is not a supported API there, `new Function` compiles but has nowhere to keep
 * its result), so every `use_figma` step below would carry the whole bundle. The dev build of the plugin carries the
 * scan itself as the agent-link command `scan-facts` (`apps/plugin/src/scan-facts.ts`), run with `figma_run` over the
 * desktop bridge with its state in the plugin's memory; `bridge-join` joins its saved `slice` results. The README has
 * the steps. The `use_figma` steps stay for reference and for the self-test.
 *
 * SCOPE (#2853 Q5 A), required, so a capture never takes a scope by default:
 *   --scope file              every page (the whole-file report)
 *   --scope selection         the layers selected on the current page; with nothing selected, the current page (Q1 A)
 *   --scope <id>[,<id>…]      the named pages, or the named layers (frames or sections), as Figma ids (`12:345`)
 * An id the file does not hold fails the `defs` call by name.
 *
 * THE HOST'S LIMITS, as measured on the real host (#2853, five files, one session each):
 *   · An EXECUTION DEADLINE per call: "the plugin ran past its execution deadline". The old one-pass script scanned
 *     the whole file in every call and a large file died on its first. Its length was not measured; every `batch`
 *     result reports the milliseconds it took (`ms`), so a run measures it.
 *   · A RETURN CAP of 48,000 BYTES: "Return value exceeds the 48000-byte limit (48095 bytes)", from a 40,000-character
 *     slice once escaped. So slices are cut by bytes of the escaped return (below), never by characters.
 *   · PASTE SIZE: the old script pasted the whole bundle (about 30,000 characters) into every call, and repeated large
 *     pastes stopped the agent's turn mid-paste. So the bundle is pasted once where the host keeps state (below).
 *
 * HOW A CAPTURE RUNS. Steps, each its own `use_figma` call, each short:
 *   1. `probe`, twice: does a global (`globalThis`) or `figma.clientStorage` survive from one call to the next, and can
 *      the host compile a function from text (`new Function`)? Figma's own `use_figma` guidance says no state persists
 *      across calls, so the runner measures rather than trusts either way. Neither writes the file: a global lives in
 *      the host's memory, `clientStorage` is per user and per plugin, on the host's side, and never in the document.
 *      Shared plugin data would persist but writes the file, so it is not used. `--cache` skips the probe.
 *   2. `install`, when something persists: the one paste of the bundle, kept as a live module in a global, or as text
 *      in `clientStorage` compiled by each later step. Every later step is a few kilobytes.
 *   3. `defs`: resolves the scope and lists the local variables, collections and styles, plus the plan (the pages in
 *      scope). For `--scope file`, or a list of page ids only, it loads no page; a list naming a layer loads every page.
 *   4. `batch`, per page: loads that page and walks its top-level layers from where the last batch stopped until the
 *      time budget (`--budget`, default 3,000 ms from the call's start) is spent, always at least one layer. The walk
 *      starts fresh at each top-level layer (`file-facts.ts`, THE RESUMABLE SCAN), so where a batch stops moves no count.
 *   5. Slices. A step's text can outrun one return. Each step returns slice 0 and the slice count. With a cache, the
 *      step kept the whole text, and each later slice is a `read` of a few hundred bytes that runs no scan. With none,
 *      a later slice reruns the step over the same layers (`to` fixed by its first call), which yields the same text.
 *   6. `clear`: removes everything the run kept (the global, every `p3ff/` key in `clientStorage`, the probe's marks).
 * A step that finds its cache gone returns `miss`, and `next` reinstalls or recomputes; after a second miss of the
 * same kind it stops using that cache for the rest of the run (THE LOOP GUARD, below) and says so on stderr. A kept
 * text replaces the one before it, so `clientStorage` holds the code and one step's text at a time. Figma's plugin
 * docs give each plugin 5 MB of `clientStorage` (https://developers.figma.com/docs/plugins/api/figma-clientStorage/);
 * whether `use_figma` gets the same quota is unconfirmed, and a write over it fails the call rather than missing.
 `--cache none` runs neither the probe, the install nor the clear: no script it prints names `clientStorage` or a
 global, for a job whose rules keep it off both. Every step then carries the bundle.
 * `next` reads the results saved so far and prints the one script to run now; `join` reassembles every step's text,
 * checks each against its stated length and hash, checks each page's batches tile its layers exactly once, and merges
 * the parts (`mergeFactsParts`, `assembleFacts`) into the report: the same bytes as the one-pass scan
 * (`scanOpenFile`) of the same file, which the self-test holds over a multi-page fixture and the Prism 2 export.
 *
 * THE BYTE CAP. A slice is cut so its return, serialized, is at most 48,000 bytes with margin: the slice's text is
 * held to 40,000 bytes counting every character at its widest JSON form (a quote or backslash 2, a control character 2
 * or 6, any non-ASCII UTF-16 unit 6, the size of its `\uXXXX` escape), so it fits whether the host sends UTF-8 or
 * ASCII-escaped JSON. A surrogate pair is never split, since half a pair has no UTF-8 form. The script measures its
 * own serialized return in UTF-8 and fails the call by name rather than return one byte over the cap.
 *
 * WHAT IS WEAKER THAN THE ONE-PASS SCRIPT. It rescanned the whole file in every call, so a file edited between calls
 * hashed differently and the join refused. Now each step reads only its own page: `join` refuses a page whose
 * top-level layers changed between its batches (count and ids), and a rerun slice whose text changed, but an edit
 * inside a layer between two batches is not detected. Don't edit the file between calls.
 *
 * READ-ONLY. The scan loads pages and reads; part 1's plugin suite runs it, in every scope, under write-logging shims
 * of the nodes and of `figma` itself, and fails on any write. It never changes the selection or the current page. The
 * scripts write only the cache above, which is not the file.
 */
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { isEntry } from '../../packages/engine/entry-point';
import { assembleFacts, mergeFactsParts, type FactsPart, type FactsScope } from '../../packages/engine/file-facts';
import type { PlanPage } from './scan-runtime';
import { sliceCuts } from '../../apps/plugin/src/file-facts-run';

/** Where to cut a text into byte-bounded slices: the plugin's own function, which the `scan-facts` command uses too. */
export { sliceCuts };

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');

export const STEP_FORMAT = 'prism3-file-facts-step/2';
export const RUN_FORMAT = 'prism3-file-facts-run/2';
/** The host's return cap, as measured: "Return value exceeds the 48000-byte limit". */
export const RETURN_CAP = 48000;
/** A slice's text, counted at its widest JSON form; the envelope around it is a few hundred bytes. */
export const SLICE_BYTES = 40000;
export const DEFAULT_BUDGET_MS = 3000;
/** `use_figma`'s code limit is 50,000 characters (tools/figma-mcp/README.md); every script stays under this. */
export const SCRIPT_CHARS = 45000;
const KEY = 'p3ff/2';

/* ── the in-script helpers: plain functions, inlined into the scripts by `toString()` ───────────────────────────────── */

/** FNV-1a over UTF-16 code units, as hex: the same function in the scripts and in `join`. */
export function fnv(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
/** UTF-8 bytes of a string as a host would send it (a lone surrogate as U+FFFD, 3 bytes). */
export function utf8Bytes(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const u = s.charCodeAt(i);
    if (u < 0x80) n += 1;
    else if (u < 0x800) n += 2;
    else if (u >= 0xd800 && u <= 0xdbff && i + 1 < s.length && s.charCodeAt(i + 1) >= 0xdc00 && s.charCodeAt(i + 1) <= 0xdfff) { n += 4; i++; }
    else n += 3;
  }
  return n;
}
/** One return: the meta, the whole text's length and hash, and slice `k`; refuses, by name, a return over the cap. */
export function envelope(meta: Record<string, unknown>, text: string, k: number, budget: number, cap: number): Record<string, unknown> {
  const cuts = sliceCuts(text, budget);
  if (!(k >= 0 && k < cuts.length - 1)) throw new Error(`p3ff: slice ${k} does not exist; the text has ${cuts.length - 1} slice(s)`);
  const r = { ...meta, length: text.length, fnv: fnv(text), slices: cuts.length - 1, slice: k, text: text.slice(cuts[k], cuts[k + 1]) };
  const bytes = utf8Bytes(JSON.stringify(r));
  if (bytes > cap) throw new Error(`p3ff: slice ${k} serializes to ${bytes} bytes, over the ${cap}-byte return cap`);
  return r;
}
const helpers = (): string => [fnv, utf8Bytes, sliceCuts, envelope].map((f) => f.toString()).join('\n');

/* ── the bundle ─────────────────────────────────────────────────────────────────────────────────────────────────────── */

let bundled: string | null = null;
/** The host module (`scan-runtime.ts` with the adapter and the engine), as one IIFE assigning `__p3`. */
export const bundle = async (): Promise<string> => {
  if (bundled) return bundled;
  const out = await build({
    stdin: { contents: `export { defs, batch } from './scan-runtime';`, resolveDir: here, loader: 'ts' },
    bundle: true, minify: true, format: 'iife', globalName: '__p3', platform: 'neutral', target: 'es2020',
    mainFields: ['module', 'main'], write: false, legalComments: 'none',
  });
  bundled = out.outputFiles[0].text.trim();
  return bundled;
};

/* ── the scripts ────────────────────────────────────────────────────────────────────────────────────────────────────── */

export type Cache = 'none' | 'storage' | 'global';
export type Caches = { code: Cache; result: Cache };
export type ScopeArg = { from: 'whole-file' } | { from: 'selection' } | { from: 'ids'; ids: string[] };
export type Run = { format: typeof RUN_FORMAT; id: string; scope: ScopeArg; budget: number; cache: 'auto' | Cache; sliceBytes?: number };

/** `--scope`'s value as the adapter's `ScopeChoice`; null when it is not one. */
export const parseScope = (v: string | undefined): ScopeArg | null => {
  if (!v) return null;
  if (v === 'file') return { from: 'whole-file' };
  if (v === 'selection') return { from: 'selection' };
  const ids = v.split(',').map((x) => x.trim());
  return ids.every((x) => /^[^\s,]+$/.test(x)) ? { from: 'ids', ids } : null;
};

const J = JSON.stringify;
const codeKey = async () => `${KEY}/code/${fnv(await bundle())}`;
const globalName = async () => `__p3ff_${fnv(await bundle())}`;
const partKey = (run: Run, name: string) => `${KEY}/part/${run.id}/${name}`;
const budgetOf = (run: Run) => run.sliceBytes ?? SLICE_BYTES;

export const probeScript = (run: Run): string => `const T=${J(run.id)},F=${J(STEP_FORMAT)},g=globalThis,K=${J(`${KEY}/probe`)};
const err=(e)=>'error: '+String(e&&e.message||e).slice(0,200);
const before={global:g.__p3ffProbe===T?'kept':'absent'};
try{before.storage=(await figma.clientStorage.getAsync(K))===T?'kept':'absent'}catch(e){before.storage=err(e)}
g.__p3ffProbe=T;
let storage;try{await figma.clientStorage.setAsync(K,T);storage=(await figma.clientStorage.getAsync(K))===T?'ok':'read back differs'}catch(e){storage=err(e)}
let compile;try{compile=(new Function('return 6*7'))()===42?'ok':'wrong answer'}catch(e){compile=err(e)}
return {format:F,step:'probe',run:T,before,storage,compile};`;

/** The caches a run uses, from its second probe: a kept global first (no compile), then a kept `clientStorage`. */
export const decideCaches = (probe2: Record<string, any>): Caches => {
  if (probe2.before?.global === 'kept') return { code: 'global', result: 'global' };
  if (probe2.before?.storage === 'kept') return { code: probe2.compile === 'ok' ? 'storage' : 'none', result: 'storage' };
  return { code: 'none', result: 'none' };
};

export const installScript = async (run: Run, caches: Caches): Promise<string> => {
  const b = await bundle();
  const head = `const F=${J(STEP_FORMAT)};`;
  if (caches.code === 'global') return `${head}\n${b}\nglobalThis[${J(await globalName())}]=__p3;\nreturn {format:F,step:'install',run:${J(run.id)},cache:'global',ok:typeof __p3.batch==='function'};`;
  return `${head}const S=${J(`${b}\nreturn __p3;`)};\nawait figma.clientStorage.setAsync(${J(await codeKey())},S);\nconst M=(new Function(S))();\nreturn {format:F,step:'install',run:${J(run.id)},cache:'storage',ok:typeof M.batch==='function'};`;
};

/** The lines that put the host module in `M`: the bundle itself, or a few hundred bytes that fetch the installed one. */
const prelude = async (step: string, caches: Caches): Promise<string> => {
  const miss = `return {format:F,step:${J(step)},miss:'code'};`;
  if (caches.code === 'global') return `const M=globalThis[${J(await globalName())}];if(!M||typeof M.batch!=='function')${miss}`;
  if (caches.code === 'storage') return `const S=await figma.clientStorage.getAsync(${J(await codeKey())});if(typeof S!=='string')${miss}const M=(new Function(S))();`;
  return `${await bundle()}\nconst M=__p3;`;
};
/**
 * The lines that keep a step's text (when a result cache is on) and return slice `k`. A kept text replaces the one
 * before it, `prev` (every slice of which `next` has read before it moves on), so the cache holds one text at a time,
 * never the sum of a run's texts: `clientStorage` has a per-plugin quota (README).
 */
const deliver = (run: Run, caches: Caches, name: string, k: number, prev: string | null): string => {
  const drop = prev && prev !== name ? `await figma.clientStorage.deleteAsync(${J(partKey(run, prev))});` : '';
  const keep = caches.result === 'global' ? `globalThis.__p3ffParts={[${J(name)}]:X};`
    : caches.result === 'storage' ? `${drop}await figma.clientStorage.setAsync(${J(partKey(run, name))},X);` : '';
  return `${keep}return envelope(Object.assign({format:F,run:${J(run.id)},name:${J(name)}},Y),X,${k},${budgetOf(run)},${RETURN_CAP});`;
};

export const defsScript = async (run: Run, caches: Caches, k = 0, prev: string | null = null): Promise<string> => [
  `const F=${J(STEP_FORMAT)};`, helpers(), await prelude('defs', caches),
  `const X=await M.defs(figma,{kind:'defs',scope:${J(run.scope)}}),Y={step:'defs'};`,
  deliver(run, caches, 'defs', k, prev),
].join('\n');

export type BatchSpec = { name: string; page: string; index: number; roots: string[] | null; from: number; to?: number };
export const batchScript = async (run: Run, caches: Caches, spec: BatchSpec, k = 0, prev: string | null = null): Promise<string> => [
  `const F=${J(STEP_FORMAT)},T0=Date.now();`, helpers(), await prelude('batch', caches),
  `const R=await M.batch(figma,${J({ kind: 'batch', ...spec, budget: run.budget })},T0,()=>Date.now()),X=R.text,Y=Object.assign({step:'batch'},R.meta);`,
  deliver(run, caches, spec.name, k, prev),
].join('\n');

/** A later slice of a kept text: runs no scan, carries no bundle. */
export const readScript = (run: Run, caches: Caches, name: string, k: number): string => [
  `const F=${J(STEP_FORMAT)};`, helpers(),
  caches.result === 'global' ? `const X=(globalThis.__p3ffParts||{})[${J(name)}];` : `const X=await figma.clientStorage.getAsync(${J(partKey(run, name))});`,
  `if(typeof X!=='string')return {format:F,step:'read',run:${J(run.id)},name:${J(name)},miss:'part'};`,
  `return envelope({format:F,step:'read',run:${J(run.id)},name:${J(name)}},X,${k},${budgetOf(run)},${RETURN_CAP});`,
].join('\n');

/** Removes everything a run kept: the globals and every `p3ff/` key (other runs' and older versions' too). */
export const clearScript = (run: Run): string => `const F=${J(STEP_FORMAT)},g=globalThis;let keys=0,storage='ok';
for(const k of Object.keys(g))if(k.startsWith('__p3ff'))delete g[k];
try{for(const k of await figma.clientStorage.keysAsync())if(k.startsWith('p3ff/')){await figma.clientStorage.deleteAsync(k);keys++}}catch(e){storage='error: '+String(e&&e.message||e).slice(0,200)}
return {format:F,step:'clear',run:${J(run.id)},keys,storage};`;

/* ── the run: which script comes next, from the results saved so far ────────────────────────────────────────────────── */

type Result = Record<string, any>;
type Text = { name: string; length: number; fnv: string; slices: number; got: Map<number, string>; meta: Result };
type BatchDone = { name: string; page: string; from: number; to: number; total: number; ids: string; text: string };
export type RunState = {
  probes: Result[]; caches: Caches | null; installed: boolean;
  defs: Text | null; plan: PlanPage[] | null; defsText: string | null;
  page: number; cursor: number; batch: Text | null; batches: BatchDone[]; cleared: boolean;
  /** Cache misses so far, by kind, and what the run fell back to after a repeated one (the loop guard, below). */
  misses: { code: number; part: number }; fallback: string[];
};
/**
 * THE LOOP GUARD. A host can keep state across the two probes and drop it afterwards, or drop a step's kept text
 * before its read. One miss is recovered (reinstall, or recompute); a second miss of the same kind means the cache
 * can't be trusted, so the run stops using it: no code cache (every step carries the bundle) after a second code
 * miss, no result cache (a later slice reruns its step) after a second part miss. Without this, `next` would print
 * the install, or the step and its read, forever.
 */
export const MISS_LIMIT = 2;
export class RunError extends Error {}

const complete = (t: Text): string | null => {
  if (t.got.size < t.slices) return null;
  const text = Array.from({ length: t.slices }, (_, i) => t.got.get(i)!).join('');
  if (text.length !== t.length || fnv(text) !== t.fnv) throw new RunError(`the ${t.name} text does not match its stated length and hash: capture again from start`);
  return text;
};
const addSlice = (t: Text | null, r: Result): Text => {
  if (t && (t.length !== r.length || t.fnv !== r.fnv || t.slices !== r.slices))
    throw new RunError(`the ${r.name} text changed between calls (length ${t.length} → ${r.length}): the file changed; capture again from start`);
  const out = t ?? { name: r.name, length: r.length, fnv: r.fnv, slices: r.slices, got: new Map(), meta: r };
  out.got.set(r.slice, r.text);
  return out;
};

/** Replays the saved results in order. Throws `RunError`, by name, on a result that is not the one asked for. */
export const replay = (run: Run, results: Result[]): RunState => {
  const s: RunState = { probes: [], caches: run.cache === 'auto' ? null : { code: run.cache, result: run.cache }, installed: false, defs: null, plan: null, defsText: null, page: 0, cursor: 0, batch: null, batches: [], cleared: false, misses: { code: 0, part: 0 }, fallback: [] };
  results.forEach((r, n) => {
    const where = `result ${n}`;
    if (r?.format !== STEP_FORMAT) throw new RunError(`${where} is not a ${STEP_FORMAT} result: save the value use_figma returned, unedited`);
    if (r.run !== undefined && r.run !== run.id) throw new RunError(`${where} belongs to run ${r.run}, not this run (${run.id})`);
    if (r.miss === 'code') {
      s.installed = false;
      if (++s.misses.code >= MISS_LIMIT && s.caches && s.caches.code !== 'none') {
        s.caches = { ...s.caches, code: 'none' };
        s.fallback.push(`the installed scan was lost ${s.misses.code} times: every step carries the bundle from here`);
      }
      return;
    }
    if (r.miss === 'part') {
      if (r.name === 'defs') s.defs = null; else s.batch = null;
      if (++s.misses.part >= MISS_LIMIT && s.caches && s.caches.result !== 'none') {
        s.caches = { ...s.caches, result: 'none' };
        s.fallback.push(`a kept text was lost ${s.misses.part} times: later slices rerun their step from here`);
      }
      return;
    }
    switch (r.step) {
      case 'probe': s.probes.push(r); if (!s.caches && s.probes.length === 2) s.caches = decideCaches(r); return;
      case 'install': if (!r.ok) throw new RunError(`${where}: the install did not leave a module behind`); s.installed = true; return;
      case 'clear': s.cleared = true; return;
      case 'defs': case 'read': case 'batch': break;
      default: throw new RunError(`${where} is an unknown step ${J(r.step)}`);
    }
    if (r.name === 'defs') {
      s.defs = addSlice(s.defs, r);
      const text = complete(s.defs);
      if (text) { s.defsText = text; s.plan = (JSON.parse(text) as { plan: PlanPage[] }).plan; }
      return;
    }
    const expect = s.plan ? batchName(s.plan[s.page], s.cursor) : null;
    if (r.name !== expect) throw new RunError(`${where} is ${J(r.name)}, but the run asked for ${J(expect)}`);
    s.batch = addSlice(s.batch, r);
    if (r.step === 'batch' && (r.from !== s.batch.meta.from || r.to !== s.batch.meta.to || r.total !== s.batch.meta.total || r.ids !== s.batch.meta.ids))
      throw new RunError(`${where}: a rerun of ${r.name} covered other layers: the page changed; capture again from start`);
    const text = complete(s.batch);
    if (!text) return;
    const m = s.batch.meta;
    s.batches.push({ name: m.name, page: m.page, from: m.from, to: m.to, total: m.total, ids: m.ids, text });
    s.batch = null;
    s.cursor = m.to;
    if (s.cursor >= m.total) { s.page++; s.cursor = 0; }
  });
  return s;
};
const batchName = (p: PlanPage, from: number) => `b${p.index}-${from}`;

/** `notes`: what the loop guard fell back to, for `next` to say on stderr. */
export type Next = { label: string; script: string; notes: string[] } | { done: true; notes: string[] };
export const nextStep = async (run: Run, results: Result[]): Promise<Next> => {
  const s = replay(run, results);
  const n = await nextOf(run, s);
  return { ...n, notes: s.fallback } as Next;
};
const nextOf = async (run: Run, s: RunState): Promise<{ label: string; script: string } | { done: true }> => {
  if (!s.caches) return { label: `probe ${s.probes.length + 1} of 2: what persists between calls`, script: probeScript(run) };
  const c = s.caches;
  if (c.code !== 'none' && !s.installed) return { label: `install: the one paste of the scan (${c.code})`, script: await installScript(run, c) };
  if (!s.defsText) {
    if (!s.defs) return { label: 'defs: the scope, the plan and the definitions', script: await defsScript(run, c) };
    const k = [...Array(s.defs.slices).keys()].find((i) => !s.defs!.got.has(i))!;
    return { label: `defs slice ${k + 1} of ${s.defs.slices}`, script: c.result === 'none' ? await defsScript(run, c, k) : readScript(run, c, 'defs', k) };
  }
  const plan = s.plan!;
  if (s.page < plan.length) {
    const p = plan[s.page];
    const name = batchName(p, s.cursor);
    // The text kept before this one: the last batch's, or the defs' for the first batch.
    const prev = s.batches.length ? s.batches[s.batches.length - 1].name : 'defs';
    if (!s.batch) return { label: `batch: page ${s.page + 1} of ${plan.length}, from layer ${s.cursor}`, script: await batchScript(run, c, { name, page: p.page, index: p.index, roots: p.roots, from: s.cursor }, 0, prev) };
    const k = [...Array(s.batch.slices).keys()].find((i) => !s.batch!.got.has(i))!;
    const m = s.batch.meta;
    return {
      label: `batch ${name} slice ${k + 1} of ${s.batch.slices}`,
      script: c.result === 'none' ? await batchScript(run, c, { name, page: p.page, index: p.index, roots: p.roots, from: m.from, to: m.to }, k) : readScript(run, c, name, k),
    };
  }
  // `--cache none` ran no probe and kept nothing, so it has nothing to clear, and stays off `clientStorage` entirely.
  if (!s.cleared && run.cache !== 'none') return { label: 'clear: remove what the run kept on the host', script: clearScript(run) };
  return { done: true };
};

/** The report from a finished run's results: every text checked, every page's layers covered once, the parts merged. */
export const joinRun = (run: Run, results: Result[]): string => {
  const s = replay(run, results);
  if (!s.defsText || !s.plan) throw new RunError('the defs step is not complete');
  const defs = JSON.parse(s.defsText) as { scope: FactsScope; plan: PlanPage[]; part: FactsPart };
  const parts: FactsPart[] = [defs.part];
  for (const p of s.plan) {
    const mine = s.batches.filter((b) => b.page === p.page);
    if (!mine.length) throw new RunError(`page ${p.index} has no batch: the run is not finished`);
    let at = 0;
    for (const b of mine) {
      if (b.from !== at || b.to <= b.from && b.total > 0) throw new RunError(`page ${p.index}: a batch covers layers ${b.from}–${b.to}, but the next uncovered layer is ${at}`);
      if (b.total !== mine[0].total || b.ids !== mine[0].ids) throw new RunError(`page ${p.index}: its top-level layers changed between batches; capture again from start`);
      at = b.to;
      const t = JSON.parse(b.text) as { part: FactsPart };
      parts.push(t.part);
    }
    if (at !== mine[0].total) throw new RunError(`page ${p.index}: the batches cover ${at} of ${mine[0].total} top-level layers`);
  }
  return JSON.stringify(assembleFacts(mergeFactsParts(parts), defs.scope));
};

/* ── the self-test ──────────────────────────────────────────────────────────────────────────────────────────────────── */

/**
 * The author's self-check (not a CI step). Runs whole captures, script by script as `next` prints them, against a host
 * built from a snapshot, under each cache the probe can choose, and compares `join` with the one-pass `scanOpenFile` of
 * the same host. Then the byte cap over multibyte and escape-heavy text, and the refusals.
 */
const selftest = async (): Promise<void> => {
  const { snapshotFromExport } = await import('./snapshots');
  const { factsPagesSnapshot } = await import('../../packages/engine/fixtures/file-facts-pages');
  const { scanOpenFile } = await import('../../apps/plugin/src/file-facts-figma');
  type Snap = ReturnType<typeof factsPagesSnapshot>;
  type Env = { global: boolean; storage: boolean; compile: boolean };
  /** A host over a snapshot: instances answer `getMainComponentAsync`, pages count their loads, storage is a Map. */
  const hostOf = (snap: Snap, env: Env, store: Map<string, unknown>, loads: string[]) => {
    const comps = new Map((snap.components ?? []).map((c) => [c.id, c]));
    const live = (n: any): any => ({
      ...n, ...(n.children ? { children: n.children.map(live) } : {}),
      ...(n.type === 'INSTANCE' ? { getMainComponentAsync: async () => { const c = comps.get(n.mainComponentId); return c ? { ...c, parent: c.setName ? { type: 'COMPONENT_SET', name: c.setName, key: c.setKey } : null } : null; } } : {}),
    });
    const pages = snap.pages.map((p) => ({ ...live(p), loadAsync: async () => { loads.push(p.id); } }));
    const lib = { v: new Map([...snap.variables, ...(snap.library?.variables ?? [])].map((x) => [x.id, x])), c: new Map([...snap.collections, ...(snap.library?.collections ?? [])].map((x) => [x.id, x])) };
    const styles = new Map([...snap.styles.paint, ...snap.styles.text, ...snap.styles.effect, ...snap.styles.grid, ...(snap.library?.styles ?? [])].map((x) => [x.id, x]));
    const refuse = async () => { throw new Error('clientStorage is not implemented'); };
    return {
      variables: {
        getLocalVariableCollectionsAsync: async () => snap.collections, getLocalVariablesAsync: async () => snap.variables,
        getVariableByIdAsync: async (id: string) => lib.v.get(id) ?? null, getVariableCollectionByIdAsync: async (id: string) => lib.c.get(id) ?? null,
      },
      getLocalPaintStylesAsync: async () => snap.styles.paint, getLocalTextStylesAsync: async () => snap.styles.text,
      getLocalEffectStylesAsync: async () => snap.styles.effect, getLocalGridStylesAsync: async () => snap.styles.grid,
      getStyleByIdAsync: async (id: string) => styles.get(id) ?? null,
      root: { children: pages }, currentPage: Object.assign(pages[0] ?? { id: 'none', name: 'none', children: [] }, { selection: [] as { id: string }[] }),
      clientStorage: env.storage
        ? { getAsync: async (k: string) => store.get(k), setAsync: async (k: string, v: unknown) => { store.set(k, v); }, keysAsync: async () => [...store.keys()], deleteAsync: async (k: string) => { store.delete(k); } }
        : { getAsync: refuse, setAsync: refuse, keysAsync: refuse, deleteAsync: refuse },
    };
  };
  const AsyncFn = Object.getPrototypeOf(async () => {}).constructor;
  const NodeFunction = globalThis.Function;
  /** One `use_figma` call: the script as the host runs it, its return round-tripped through JSON as the tool sends it. */
  const call = async (script: string, host: unknown, env: Env): Promise<Result> => {
    if (!env.global) for (const k of Object.keys(globalThis)) if (k.startsWith('__p3ff')) delete (globalThis as Record<string, unknown>)[k];
    if (!env.compile) (globalThis as { Function: unknown }).Function = function refused() { throw new Error('not allowed'); };
    try {
      const r = await new AsyncFn('figma', script)(host);
      const sent = JSON.stringify(r);
      if (utf8Bytes(sent) > RETURN_CAP) throw new Error(`the host refuses a ${utf8Bytes(sent)}-byte return`);
      return JSON.parse(sent);
    } finally { (globalThis as { Function: unknown }).Function = NodeFunction; }
  };
  /** `heldOne`: after every call, the store held at most one kept text, the current step's, beside the fixed keys. */
  type Capture = { report: string; scripts: string[]; labels: string[]; loads: string[][]; store: Map<string, unknown>; caches: Caches | null; notes: string[]; heldOne: boolean };
  const capture = async (snap: Snap, scope: ScopeArg, env: Env, opts: Partial<Run> = {}, between?: (n: number, store: Map<string, unknown>) => void, selection?: string[]): Promise<Capture> => {
    const run: Run = { format: RUN_FORMAT, id: randomBytes(4).toString('hex'), scope, budget: 0, cache: 'auto', ...opts };
    const store = new Map<string, unknown>(), loads: string[] = [], perCall: string[][] = [];
    const host = hostOf(snap, env, store, loads);
    if (selection) host.currentPage.selection = selection.map((id) => ({ id }));
    const results: Result[] = [], scripts: string[] = [], labels: string[] = [];
    const fixed = new Set([`${KEY}/probe`, await codeKey()]), parts = `${KEY}/part/${run.id}/`;
    let heldOne = true;
    for (let n = 0; n < 2000; n++) {
      const next = await nextStep(run, results);
      if ('done' in next) return { report: joinRun(run, results), scripts, labels, loads: perCall, store, caches: replay(run, results).caches, notes: next.notes, heldOne };
      scripts.push(next.script); labels.push(next.label);
      loads.length = 0;
      const r = await call(next.script, host, env);
      results.push(r);
      perCall.push([...loads]);
      const kept = [...store.keys()].filter((k) => !fixed.has(k));
      if (kept.length > 1 || kept.some((k) => !k.startsWith(parts) || (r.name && !r.miss && k !== parts + r.name))) heldOne = false;
      between?.(n, store);
    }
    // A run that never finishes fails its arm by name rather than crash the self-test.
    return { report: 'the run did not finish in 2000 calls', scripts, labels, loads: perCall, store, caches: null, notes: [], heldOne: false };
  };
  const oneshot = async (snap: Snap, scope: ScopeArg, selection?: string[]) => {
    const host = hostOf(snap, { global: false, storage: false, compile: false }, new Map(), []);
    if (selection) host.currentPage.selection = selection.map((id) => ({ id }));
    return JSON.stringify(await scanOpenFile(host as never, scope));
  };

  const fixture = factsPagesSnapshot();
  const prism2 = snapshotFromExport(join(repo, 'reference/Prism2/tokens/raw-figma')) as Snap;
  const NONE: Env = { global: false, storage: false, compile: false };
  const STORE: Env = { global: false, storage: true, compile: true };
  const STORE_NO_COMPILE: Env = { global: false, storage: true, compile: false };
  const GLOBAL: Env = { global: true, storage: false, compile: false };
  const whole = await oneshot(fixture, { from: 'whole-file' });
  const small = { sliceBytes: 700 };
  const none = await capture(fixture, { from: 'whole-file' }, NONE, small);
  const stored = await capture(fixture, { from: 'whole-file' }, STORE, small);
  const noCompile = await capture(fixture, { from: 'whole-file' }, STORE_NO_COMPILE, small);
  const global = await capture(fixture, { from: 'whole-file' }, GLOBAL, small);
  const bigBudget = await capture(fixture, { from: 'whole-file' }, STORE, { budget: 60000 });
  const p2 = await capture(prism2, { from: 'whole-file' }, STORE);
  const p2whole = await oneshot(prism2, { from: 'whole-file' });
  const layers = await capture(fixture, { from: 'ids', ids: ['p2:dark', 'p1:sec'] }, STORE, small);
  const pages = await capture(fixture, { from: 'ids', ids: ['p:3', 'p:1'] }, NONE, small);
  const sel = await capture(fixture, { from: 'selection' }, GLOBAL, small, undefined, ['p1:cta', 'p1:card1']);
  // The cache vanishes after the third call (the defs step's), the way a host recycles its state: the run recovers.
  const forced = await capture(fixture, { from: 'whole-file' }, STORE, { ...small, cache: 'none' });
  const lost = await capture(fixture, { from: 'whole-file' }, STORE, small, (n, st) => { if (n === 3) st.clear(); });
  // The loop guard: a host that keeps state across the two probes (calls 0 and 1) and drops it after every later call.
  const amnesiac = await capture(fixture, { from: 'whole-file' }, STORE, small, (n, st) => { if (n >= 1) st.clear(); });
  const dropGlobals = () => { for (const k of Object.keys(globalThis)) if (k.startsWith('__p3ff')) delete (globalThis as Record<string, unknown>)[k]; };
  const amnesiacGlobal = await capture(fixture, { from: 'whole-file' }, GLOBAL, small, (n) => { if (n >= 1) dropGlobals(); });
  // The same, as crafted results: two code misses in a row, and `next` stops printing the install.
  const kept = { format: STEP_FORMAT, step: 'probe', run: 'r9', before: { global: 'absent', storage: 'kept' }, storage: 'ok', compile: 'ok' };
  const okInstall = { format: STEP_FORMAT, step: 'install', run: 'r9', cache: 'storage', ok: true };
  const codeMiss = { format: STEP_FORMAT, step: 'defs', miss: 'code' };
  const run9: Run = { format: RUN_FORMAT, id: 'r9', scope: { from: 'whole-file' }, budget: 0, cache: 'auto' };
  const afterOneMiss = await nextStep(run9, [kept, kept, okInstall, codeMiss]);
  const afterTwoMisses = await nextStep(run9, [kept, kept, okInstall, codeMiss, okInstall, codeMiss]);
  const big = (c: Capture) => c.scripts.filter((s) => s.length > 10000).length;
  const tiny = (c: Capture) => Math.max(...c.scripts.filter((s) => s.length <= 10000).map((s) => s.length));

  // The byte cap: escape-heavy and multibyte text, cut and enveloped, then sent as UTF-8 and as ASCII-escaped JSON.
  const asciiEscaped = (s: string) => s.replace(/[\u0080-￿]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`);
  const nasty = {
    escapes: '"\\'.repeat(30000) + '\u0001\u001f\n\t'.repeat(5000),
    cjk: '表紙書体の名前'.repeat(12000),
    emoji: '\u{1F600}\u{1F3F3}️'.repeat(9000) + 'x\u{1F600}'.repeat(4000),
    lone: '\ud800a\udc00'.repeat(15000),
    mixed: Array.from({ length: 60000 }, (_, i) => ['a', '"', 'é', '\u{1F600}', '\\', '\n', '中', ' '][i % 8]).join(''),
  };
  const capCheck = (text: string) => {
    const cuts = sliceCuts(text, SLICE_BYTES);
    // No cap passed to the envelope: the bytes are measured here, by Node's own encoder, not by the script's guard.
    const env = Array.from({ length: cuts.length - 1 }, (_, k) => JSON.stringify(envelope({ format: STEP_FORMAT, run: 'ffffffff', name: 'b9999-99999', step: 'read' }, text, k, SLICE_BYTES, Infinity)));
    const parts = env.map((e) => (JSON.parse(e) as { text: string }).text);
    return {
      utf8: env.every((e) => Buffer.byteLength(e, 'utf8') <= RETURN_CAP),
      ascii: env.every((e) => asciiEscaped(e).length <= RETURN_CAP),
      joins: parts.join('') === text,
      pairs: cuts.slice(1, -1).every((i) => !(text.charCodeAt(i) >= 0xdc00 && text.charCodeAt(i) <= 0xdfff && text.charCodeAt(i - 1) >= 0xd800 && text.charCodeAt(i - 1) <= 0xdbff)),
      many: env.length > 1,
    };
  };
  const caps = Object.fromEntries(Object.entries(nasty).map(([k, t]) => [k, capCheck(t)]));
  let over = '';
  try { envelope({}, 'x'.repeat(100), 0, 100, 120); } catch (e) { over = (e as Error).message; }

  // Refusals.
  const run0: Run = { format: RUN_FORMAT, id: 'r0', scope: { from: 'whole-file' }, budget: 0, cache: 'auto' };
  const refused = (f: () => unknown): string => { try { f(); return ''; } catch (e) { return (e as Error).message; } };
  const storedResults = async (): Promise<{ run: Run; results: Result[] }> => {
    const run: Run = { ...run0, id: 'r1', cache: 'storage', sliceBytes: 700 };
    const host = hostOf(fixture, STORE, new Map(), []);
    const results: Result[] = [];
    for (let next = await nextStep(run, results); !('done' in next); next = await nextStep(run, results)) results.push(await call(next.script, host, STORE));
    return { run, results };
  };
  const { run: run1, results: res1 } = await storedResults();
  const firstBatch = res1.findIndex((r) => r.step === 'batch');
  const dropped = res1.filter((_, i) => i !== res1.findIndex((r) => r.step === 'batch' && r.from > 0));
  // A batch that passes `replay` (its name is the one asked for) but states a `from` one layer early: only `join`'s gap check sees it.
  const laterBatch = res1.findIndex((r) => r.step === 'batch' && r.from > 0);
  const gapped = res1.map((r, i) => (i === laterBatch ? { ...r, from: r.from - 1 } : r));
  const edited = res1.map((r, i) => (i === firstBatch ? { ...r, ids: '00000000' } : r));
  const corrupt = res1.map((r) => (r.step === 'read' && r.name === 'defs' ? { ...r, text: `${r.text.slice(0, -1)}#` } : r));
  let missingId = '';
  try { await capture(fixture, { from: 'ids', ids: ['nope'] }, STORE); } catch (e) { missingId = (e as Error).message; }

  const results = [
    ['no cache: the joined report equals the one-pass scan', none.report === whole],
    ['clientStorage + compile: the joined report equals the one-pass scan', stored.report === whole && stored.caches?.code === 'storage' && stored.caches.result === 'storage'],
    ['clientStorage without compile: the joined report equals the one-pass scan', noCompile.report === whole && noCompile.caches?.code === 'none' && noCompile.caches.result === 'storage'],
    ['a kept global: the joined report equals the one-pass scan', global.report === whole && global.caches?.code === 'global'],
    ['one batch per page (a large budget) equals the one-pass scan', bigBudget.report === whole],
    ['the Prism 2 export (645,226 characters) equals the one-pass scan', p2.report === p2whole],
    ['--scope <layer ids> equals the one-pass scan', layers.report === (await oneshot(fixture, { from: 'ids', ids: ['p2:dark', 'p1:sec'] }))],
    ['--scope <page ids> equals the one-pass scan', pages.report === (await oneshot(fixture, { from: 'ids', ids: ['p:3', 'p:1'] }))],
    ['--scope selection equals the one-pass scan', sel.report === (await oneshot(fixture, { from: 'selection' }, ['p1:cta', 'p1:card1']))],
    ['a cache lost mid-run is reinstalled and recomputed, and the report still equals', lost.report === whole && lost.labels.filter((l) => l.startsWith('install')).length === 2],
    ['the bundle is pasted once with a cache, and every later script is under 2,000 characters', big(stored) === 1 && big(global) === 1 && tiny(stored) < 2000 && tiny(global) < 2000],
    ['loop guard: a host that drops clientStorage after the probes falls back to no code cache, then no result cache, and finishes', amnesiac.report === whole && amnesiac.labels.filter((l) => l.startsWith('install')).length === MISS_LIMIT && amnesiac.notes.length === 2],
    ['loop guard: a host that drops its globals after the probes falls back the same way, and finishes', amnesiacGlobal.report === whole && amnesiacGlobal.labels.filter((l) => l.startsWith('install')).length === MISS_LIMIT && amnesiacGlobal.notes.length === 2],
    ['loop guard: one code miss reinstalls; a second prints defs carrying the bundle, with a note', 'script' in afterOneMiss && afterOneMiss.label.startsWith('install') && 'script' in afterTwoMisses && afterTwoMisses.label.startsWith('defs') && afterTwoMisses.script.length > 10000 && afterTwoMisses.notes.length === 1],
    ['clientStorage holds at most one kept text at a time, the current step\'s, beside the probe and code keys', stored.heldOne && noCompile.heldOne && layers.heldOne && p2.heldOne],
    ['without a cache, every step carries the bundle and later slices rerun it', big(none) === none.labels.filter((l) => /^(defs|batch)/.test(l)).length && none.labels.some((l) => / slice 2 /.test(l))],
    ['every script fits use_figma\'s code limit', [none, stored, global, p2].every((c) => c.scripts.every((s) => s.length <= SCRIPT_CHARS))],
    ['--scope file: the defs step loads no page', [none, stored, global].every((c) => c.labels.every((l, i) => !l.startsWith('defs') || c.loads[i].length === 0))],
    ['--scope <page ids>: the defs step loads no page', pages.labels.every((l, i) => !l.startsWith('defs') || pages.loads[i].length === 0)],
    ['--scope <layer ids>: the defs step loads every page (a layer can sit on any page)', layers.labels.some((l, i) => l.startsWith('defs') && layers.loads[i].length === fixture.pages.length)],
    ['a batch loads only its own page', [none, stored, layers, pages].every((c) => c.labels.every((l, i) => !l.startsWith('batch') || c.loads[i].length <= 1))],
    ['more than one slice and more than one batch per page were exercised', stored.labels.some((l) => / slice 2 /.test(l)) && stored.labels.filter((l) => l.startsWith('batch: page 1 ')).length > 1],
    ['--cache none: the joined report equals, and no script touches clientStorage or a global', forced.report === whole && forced.store.size === 0 && forced.scripts.every((x) => !/clientStorage|globalThis/.test(x))],
    ['clear removes every key the run kept', stored.store.size === 0 && global.labels.at(-1)!.startsWith('clear')],
    ...Object.entries(caps).flatMap(([k, c]) => [
      [`byte cap/${k}: every slice's return is within ${RETURN_CAP} bytes as UTF-8`, c.utf8 && c.many],
      [`byte cap/${k}: every slice's return is within ${RETURN_CAP} bytes as ASCII-escaped JSON`, c.ascii],
      [`byte cap/${k}: the slices join back to the text, no surrogate pair split`, c.joins && c.pairs],
    ] as const),
    ['byte cap: a return over the cap fails the call by name', /serializes to \d+ bytes, over the 120-byte return cap/.test(over)],
    ['a dropped batch is refused by replay: the next result is not the one asked for', /asked for/.test(refused(() => joinRun(run1, dropped)))],
    ['join refuses a page whose batches leave a gap (a batch whose from disagrees with its name)', /a batch covers layers/.test(refused(() => joinRun(run1, gapped)))],
    ['join refuses a page whose top-level layers changed between batches', /top-level layers changed|covered other layers/.test(refused(() => joinRun(run1, edited)))],
    ['join refuses a slice that does not hash to its stated value', /does not match its stated length and hash/.test(refused(() => joinRun(run1, corrupt)))],
    ['join refuses a result from another run', /belongs to run/.test(refused(() => joinRun({ ...run1, id: 'other' }, res1)))],
    ['--scope with an id the file lacks fails the call by name', /no page or layer with id nope/.test(missingId)],
    ['--scope values parse, and a bad one does not', J(['file', 'selection', '1:2,3:4', 'a b', ''].map(parseScope)) === J([{ from: 'whole-file' }, { from: 'selection' }, { from: 'ids', ids: ['1:2', '3:4'] }, null, null])],
  ] as const;
  for (const [label, ok] of results) console.log(`${ok ? '✓' : '✗'} ${label}`);
  console.log(`bundle: ${(await bundle()).length} characters; install: ${(await installScript(run0, { code: 'storage', result: 'storage' })).length}; largest later script: ${Math.max(tiny(stored), tiny(global))}; Prism 2 capture: ${p2.scripts.length} calls`);
  if (results.some(([, ok]) => !ok)) process.exit(1);
};

/* ── the CLI ────────────────────────────────────────────────────────────────────────────────────────────────────────── */

const readRun = (dir: string): Run => JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8')) as Run;
const readResults = (dir: string): Result[] => readdirSync(dir).filter((f) => /^\d{3,}\.json$/.test(f)).sort((a, b) => Number(a.slice(0, -5)) - Number(b.slice(0, -5)))
  .map((f, i) => { if (Number(f.slice(0, -5)) !== i) throw new RunError(`${f} is out of sequence: expected ${String(i).padStart(3, '0')}.json`); return JSON.parse(readFileSync(join(dir, f), 'utf8')) as Result; });

/* ── the bridge path (#2853): the plugin's `scan-facts` command, joined here ─────────────────────────────────────────── */

/**
 * The report from the `slice` results of one `scan-facts` run over the desktop bridge (`apps/plugin/src/scan-facts.ts`).
 * Each item is a result as `figma_run` returned it (the envelope, `{ok, result: {data}}`) or its `result.data` alone.
 * Refuses, by name, a failed result, a result that is not a slice, slices of two runs or of two different texts, a
 * missing or repeated slice, and a text that does not match its stated length and hash. Returns the joined text, which
 * is `JSON.stringify` of the one-pass `scanOpenFile` of the same file (`apps/plugin/test-scan-facts.ts`).
 */
export const joinBridge = (results: readonly unknown[]): string => {
  if (!results.length) throw new RunError('no slice results: save every `slice` result of the run, unedited');
  const slices = results.map((r, i) => {
    const env = r as { ok?: boolean; error?: { message?: string }; result?: { data?: unknown } };
    if (env && typeof env === 'object' && 'ok' in env && env.ok !== true) throw new RunError(`result ${i} is a failed call (${env.error?.message ?? 'no message'}): it is not a slice`);
    const d = (env?.result?.data ?? r) as Record<string, any>;
    if (d?.op !== 'slice' || typeof d.text !== 'string' || !Number.isInteger(d.slice) || !Number.isInteger(d.slices) || !Number.isInteger(d.length) || typeof d.fnv !== 'string') {
      throw new RunError(`result ${i} is not a scan-facts slice: save each slice result as figma_run returned it`);
    }
    return d;
  });
  const first = slices[0];
  const got = new Map<number, string>();
  for (const d of slices) {
    if (d.run !== first.run) throw new RunError(`the slices come from two runs (${first.run}, ${d.run}): use one run's slices only`);
    if (d.length !== first.length || d.fnv !== first.fnv || d.slices !== first.slices) throw new RunError('the slices describe two different texts: capture again from start');
    if (got.has(d.slice)) throw new RunError(`slice ${d.slice} is saved twice`);
    got.set(d.slice, d.text);
  }
  const missing = Array.from({ length: first.slices }, (_, k) => k).filter((k) => !got.has(k));
  if (missing.length) throw new RunError(`missing slice(s) ${missing.join(', ')} of ${first.slices}: read them with op slice and save them`);
  if (got.size !== first.slices) throw new RunError(`there are slices past the stated ${first.slices}`);
  const text = Array.from({ length: first.slices }, (_, k) => got.get(k)!).join('');
  if (text.length !== first.length || fnv(text) !== first.fnv) throw new RunError('the joined slices do not match their stated length and hash: capture again from start');
  return text;
};
/** The saved slice results in a directory: `slice-000.json`, `slice-001.json`, … */
const readBridge = (dir: string): unknown[] => readdirSync(dir).filter((f) => /^slice-\d{3,}\.json$/.test(f)).sort()
  .map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as unknown);

if (isEntry(import.meta.url)) {
  const [cmd, dir, ...rest] = process.argv.slice(2);
  const flag = (name: string) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
  try {
    if (cmd === 'start' && dir) {
      const scope = parseScope(flag('--scope'));
      const budget = Number(flag('--budget') ?? DEFAULT_BUDGET_MS);
      const cache = (flag('--cache') ?? 'auto') as Run['cache'];
      if (!scope || !(budget >= 0) || !['auto', 'none', 'storage', 'global'].includes(cache)) throw new RunError('start needs --scope file|selection|<id>[,<id>…]; --budget is milliseconds; --cache is auto, none, storage or global');
      if (existsSync(join(dir, 'run.json'))) throw new RunError(`${dir} already holds a run: start a new one in an empty directory`);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'run.json'), `${J({ format: RUN_FORMAT, id: randomBytes(4).toString('hex'), scope, budget, cache } satisfies Run, null, 2)}\n`);
      console.log(`started ${dir}; now run: npx tsx tools/file-seed-comparison/scan-script.ts next ${dir}`);
    } else if (cmd === 'next' && dir) {
      const results = readResults(dir);
      const next = await nextStep(readRun(dir), results);
      for (const note of next.notes) console.error(`note: ${note}`);
      if ('done' in next) console.error(`done: every step is saved. Now: npx tsx tools/file-seed-comparison/scan-script.ts join ${dir} --out <report.json>`);
      else {
        process.stdout.write(`${next.script}\n`);
        console.error(`${next.label} (${next.script.length} characters). Run it as one use_figma call and save the returned value, unedited, as ${join(dir, `${String(results.length).padStart(3, '0')}.json`)}`);
      }
    } else if (cmd === 'join' && dir && flag('--out')) {
      const text = joinRun(readRun(dir), readResults(dir));
      writeFileSync(flag('--out')!, `${J(JSON.parse(text), null, 2)}\n`);
      console.log(`wrote ${flag('--out')} (${text.length} characters, fnv ${fnv(text)})`);
    } else if (cmd === 'bridge-join' && dir && flag('--out')) {
      const text = joinBridge(readBridge(dir));
      writeFileSync(flag('--out')!, `${J(JSON.parse(text), null, 2)}\n`);
      console.log(`wrote ${flag('--out')} (${text.length} characters, fnv ${fnv(text)})`);
    } else if (cmd === 'selftest') await selftest();
    else {
      console.error('usage: scan-script.ts start <dir> --scope file|selection|<id>[,<id>…] [--budget <ms>] [--cache auto|none|storage|global] | next <dir> | join <dir> --out <report.json> | bridge-join <dir> --out <report.json> | selftest');
      process.exit(2);
    }
  } catch (e) {
    if (!(e instanceof RunError)) throw e;
    console.error(`refused: ${e.message}`);
    process.exit(1);
  }
}
