/**
 * The file facts scan (#2075 part 1) from a command line, over a plain-data snapshot instead of a live file.
 *
 *   npx tsx packages/engine/file-facts-cli.ts <snapshot.json> [--out <report.json>]
 *
 * The scan itself is `file-facts.ts`, node-free so the plugin bundles it; this file is only the Node wrapper that
 * reads the snapshot and writes the report, so the scan stays one function whichever host runs it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { scanFileFacts, sourceFromSnapshot, type FactsSnapshot } from './file-facts';

const args = process.argv.slice(2);
const input = args.find((a) => !a.startsWith('--'));
const outAt = args.indexOf('--out');
const out = outAt >= 0 ? args[outAt + 1] : undefined;
if (!input || (outAt >= 0 && !out)) {
  console.error('usage: npx tsx packages/engine/file-facts-cli.ts <snapshot.json> [--out <report.json>]');
  process.exit(2);
}
// #4200 B (DRAFT): a missing or malformed snapshot is one line naming the file and the cause, as `cli.ts`'s `fail()`
// prints, never a raw ENOENT or SyntaxError stack.
const failWith = (msg: string): never => { console.error(`✖ ${msg}`); process.exit(1); };
let raw = '';
try { raw = readFileSync(input, 'utf8'); }
catch (e) { failWith((e as NodeJS.ErrnoException).code === 'ENOENT' ? `cannot read snapshot ${input}: no such file` : `cannot read snapshot ${input}: ${(e as Error).message}`); }
let snapshot: FactsSnapshot = {} as FactsSnapshot;
try { snapshot = JSON.parse(raw) as FactsSnapshot; }
catch (e) { failWith(`${input} is not JSON: ${(e as Error).message}`); }
// #4200 B: JSON of the wrong shape (`{}`, `null`, a list) reached `sourceFromSnapshot` and printed a raw TypeError stack.
// The lists the reader walks are checked first, and a missing one is named with the shape the file takes.
const SHAPE = 'a snapshot is a JSON object with collections, variables and pages lists, and styles: { paint, text, effect, grid }, each a list';
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
if (!isObject(snapshot)) failWith(`${input} is not a file facts snapshot: it holds ${snapshot === null ? 'null' : Array.isArray(snapshot) ? 'a list' : typeof snapshot}; ${SHAPE}`);
const top = snapshot as unknown as Record<string, unknown>;
// #5330: a list that is absent and a list that is the wrong kind are different faults, so each is named as what it is,
// with its full path (`styles.grid`), never "it has no styles" over a `styles` that exists.
const absent: string[] = [], wrong: string[] = [];
// DRAFT (#5330): "styles is a list, not an object of lists" (a list, where it read "a object")
const kindOf = (v: unknown): string => (v === null ? 'null' : Array.isArray(v) ? 'a list' : isObject(v) ? 'an object' : `a ${typeof v}`);
// DRAFT (#5330): "<list> is a string, not a list"
const needList = (name: string, v: unknown): void => { if (v === undefined) absent.push(name); else if (!Array.isArray(v)) wrong.push(`${name} is ${kindOf(v)}, not a list`); };
for (const k of ['collections', 'variables', 'pages']) needList(k, top[k]);
if (top.styles === undefined) absent.push('styles');
// DRAFT (#5330): "styles is a string, not an object of lists"
else if (!isObject(top.styles)) wrong.push(`styles is ${kindOf(top.styles)}, not an object of lists`);
else for (const k of ['paint', 'text', 'effect', 'grid']) needList(`styles.${k}`, (top.styles as Record<string, unknown>)[k]);
if (absent.length || wrong.length) {
  // DRAFT (#5330): "it has no styles.grid" (the list's own path, where it said "it has no styles")
  const faults = [...(absent.length ? [`it has no ${absent.length > 1 ? `${absent.slice(0, -1).join(', ')} or ${absent[absent.length - 1]}` : absent[0]}`] : []), ...wrong];
  failWith(`${input} is not a file facts snapshot: ${faults.join('; ')}; ${SHAPE}`);
}
// A list of the right kind can still hold an entry the scan can't read. That stops the run in one line, never a stack.
let report: Awaited<ReturnType<typeof scanFileFacts>> | undefined;
try { report = await scanFileFacts(sourceFromSnapshot(snapshot)); }
catch (e) { failWith(`the scan stopped on ${input}: ${(e as Error).message}. Check its entries against the shape: ${SHAPE}`); }
const text = `${JSON.stringify(report, null, 2)}\n`;
if (out) {
  try { writeFileSync(out, text); }
  catch (e) { failWith(`cannot write the report to ${out}: ${(e as Error).message}. Pass --out a path in a directory that exists`); }
}
else process.stdout.write(text);
