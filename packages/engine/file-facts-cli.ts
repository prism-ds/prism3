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
const SHAPE = 'a snapshot is a JSON object with collections, variables and pages lists, and styles: { paint, text, effect, grid }, each a list'; // DRAFT (#4200)
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
if (!isObject(snapshot)) failWith(`${input} is not a file facts snapshot: it holds ${snapshot === null ? 'null' : Array.isArray(snapshot) ? 'a list' : typeof snapshot}; ${SHAPE}`); // DRAFT (#4200)
const top = snapshot as unknown as Record<string, unknown>;
const missing = ['collections', 'variables', 'pages'].filter((k) => !Array.isArray(top[k]));
if (!isObject(top.styles) || ['paint', 'text', 'effect', 'grid'].some((k) => !Array.isArray((top.styles as Record<string, unknown>)[k]))) missing.push('styles');
if (missing.length) failWith(`${input} is not a file facts snapshot: it has no ${missing.length > 1 ? `${missing.slice(0, -1).join(', ')} or ${missing[missing.length - 1]}` : missing[0]}; ${SHAPE}`); // DRAFT (#4200)
// A list of the right kind can still hold an entry the scan can't read. That stops the run in one line, never a stack.
let report: Awaited<ReturnType<typeof scanFileFacts>> | undefined;
try { report = await scanFileFacts(sourceFromSnapshot(snapshot)); }
catch (e) { failWith(`the scan stopped on ${input}: ${(e as Error).message}. Check its entries against the shape: ${SHAPE}`); } // DRAFT (#4200)
const text = `${JSON.stringify(report, null, 2)}\n`;
if (out) {
  try { writeFileSync(out, text); }
  catch (e) { failWith(`cannot write the report to ${out}: ${(e as Error).message}. Pass --out a path in a directory that exists`); } // DRAFT (#4200)
}
else process.stdout.write(text);
