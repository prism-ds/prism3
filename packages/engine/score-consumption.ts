/**
 * Prism3 engine — `score-consumption`, the token check on a consumer's own source folder (#5163 part 3; #5034 PR-G).
 *
 *   npx tsx packages/engine/cli.ts score-consumption <design.md> <folder> [--json]
 *
 * Reads the token references in a folder of source, scores them with `scoreConsumption` (`eval.ts`, unchanged) against
 * the brand's tree, and says in plain words which names are invented. Exit codes: 0 = no invented token, 1 = at least
 * one invented token (so a script can gate on it), 2 = the check could not run (a bad brief, an unreadable folder).
 *
 * What it reads: `var(--<root>-…)` and `var(--pds3-…)` references, and brace refs `{<root>.…}`. A custom property
 * with any other prefix is the consumer's own and is left alone, so a name written with no prefix at all (`var(--color-primary)`)
 * is not seen. A declaration (`--pds3-x: 1px`) is not a reference. A name built in code is not read either: a captured
 * name that ends in `-` or is followed by `${` (`var(--pds3-color-${x})`), and a brace ref written as `${hds.x}`, are skipped,
 * since the whole name is not in the source (#5600). With no reference found the exit code stays 0 and the report says only
 * that nothing was checked.
 *
 * `scanSource` and `formatReport` are PURE; `runScoreConsumption` is the I/O shell (file reads, exit code), called from `cli.ts`.
 * Every user-facing string here is DRAFT (#5163) until the owner approves the wording and the command name on the PR.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, extname } from 'node:path';
import { scoreConsumption, SHIPPED_CSS_PREFIX } from './eval';
import type { ConsumptionScore } from './eval';
import { parseDesignMd } from './design-md';
import { parseStandardDesignMd, standardToBrandInput, isStandardDesignMd } from './standard-design-md';
import { brandTheme } from './theme';
import { cssNameOf } from './css-name';
import { buildTree, FAILS_SCHEMA, validateBrandInput } from './emit-dtcg';
import { readFailure } from './fs-errors';

/** The source extensions read, and the folders never entered. A consumer's `node_modules` and build output are not its source. */
export const SOURCE_EXTENSIONS = new Set(['.css', '.scss', '.sass', '.less', '.html', '.htm', '.js', '.jsx', '.mjs', '.cjs', '.ts', '.tsx', '.vue', '.svelte', '.astro', '.mdx', '.json']);
export const SKIPPED_FOLDERS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.next', '.turbo']);
const MAX_FILE_BYTES = 1_000_000;

export type SourceRef = { ref: string; file: string; line: number };

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Every token reference in one file's text, in the spelling `scoreConsumption` reads: `var(--name)` (a fallback is dropped) or `{root.path}`. */
export const scanSource = (text: string, file: string, root: string): SourceRef[] => {
  const prefixes = [SHIPPED_CSS_PREFIX, cssNameOf([root])].map(escapeRe).join('|');
  const re = new RegExp(`var\\(\\s*(--(?:${prefixes})-[A-Za-z0-9_-]+)|\\{(${escapeRe(root)}\\.[A-Za-z0-9_.-]+)\\}`, 'g');
  const out: SourceRef[] = [];
  const lineStarts: number[] = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) lineStarts.push(i + 1);
  for (const m of text.matchAll(re)) {
    let lo = 0, hi = lineStarts.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if ((lineStarts[mid] ?? 0) <= (m.index ?? 0)) lo = mid; else hi = mid - 1; }
    const at = m.index ?? 0;
    if (m[1] !== undefined && (m[1].endsWith('-') || text.startsWith('${', at + m[0].length))) continue; // a templated name: the rest is built at run time
    if (m[2] !== undefined && text[at - 1] === '$') continue; // `${hds.x}`: a template placeholder over a variable, not a token ref
    out.push({ ref: m[1] !== undefined ? `var(${m[1]})` : `{${m[2]}}`, file, line: lo + 1 });
  }
  return out;
};

/** The source files under `dir`, sorted, as repo-style relative paths. */
export const listSourceFiles = (dir: string): string[] => {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const p = join(d, e.name);
      if (e.isDirectory()) { if (!SKIPPED_FOLDERS.has(e.name)) walk(p); }
      else if (e.isFile() && SOURCE_EXTENSIONS.has(extname(e.name).toLowerCase()) && statSync(p).size <= MAX_FILE_BYTES) out.push(relative(dir, p));
    }
  };
  walk(dir);
  return out;
};

/** The plain-language report. DRAFT (#5163): every string below is the owner's to approve. */
export const formatReport = (score: ConsumptionScore, refs: SourceRef[], where: { folder: string; files: number; brand: string; root: string }): string => {
  const lines: string[] = [];
  const named = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
  lines.push(`Checked ${named(where.files, 'file', 'files')} in ${where.folder} against the brand '${where.brand}': ${named(score.total, 'token reference', 'token references')} (names starting --${where.root}- or --${SHIPPED_CSS_PREFIX}-, and {${where.root}.…}).`);
  lines.push('A name built in code, such as var(--' + SHIPPED_CSS_PREFIX + '-color-${x}), is skipped: only whole names written in the source are checked.'); // DRAFT (#5600)
  if (score.total === 0) lines.push('No token references found, so nothing was checked.');
  else lines.push(`${score.valid} of ${score.total} name a real token.`);
  if (score.invented.length) {
    lines.push('', `${named(score.invented.length, 'name is', 'names are')} not a token of this brand:`);
    for (const name of score.invented) {
      const at = refs.find((r) => (r.ref.startsWith('var(') ? r.ref.slice(4, -1) : r.ref.slice(1, -1).replace(new RegExp(`^${escapeRe(where.root)}\\.`), '')) === name || r.ref === name);
      const hit = score.suggestions[name];
      const several = score.alternatives[name];
      lines.push(`  ${name}${at ? `  (${at.file}:${at.line})` : ''}`, hit ? `    Closest real token: ${hit}` : several ? `    Several real tokens fit. Pick by what it is for: ${several.join(', ')}` : '    No real token is close. Look the role up in the brand\'s .ai.json.');
    }
    lines.push('', 'Replace each invented name with a real one, then run this check again.');
  }
  if (score.primitiveLeaks.length) lines.push('', `${named(score.primitiveLeaks.length, 'reference reaches', 'references reach')} a raw primitive (core.*), where a semantic role exists: ${score.primitiveLeaks.join(', ')}`);
  if (score.total > 0 && !score.invented.length) lines.push('', 'No invented token names.'); // DRAFT (#5600): with nothing checked, the line above is all the report says
  return lines.join('\n');
};

const briefTheme = (text: string, path: string) => {
  const std = parseStandardDesignMd(text);
  const input: unknown = isStandardDesignMd(std) ? standardToBrandInput(std).input : parseDesignMd(text).input;
  const errs = validateBrandInput(input);
  if (errs.length) throw new Error(`${path}: ${FAILS_SCHEMA} (schema/theme-schema.json). Fix each field, then run this check again:\n${errs.map((e) => `   · ${e}`).join('\n')}`);
  return brandTheme(input as never);
};

/** The command: returns the exit code. `out` and `err` are the writers, so a test can read them. */
export const runScoreConsumption = (argv: string[], out: (s: string) => void = console.log, err: (s: string) => void = console.error): number => {
  const usage = 'Usage: tsx cli.ts score-consumption <design.md> <folder> [--json]\n\n  <design.md>   the brand brief the folder\'s tokens should come from (the same file the CLI compiles)\n  <folder>      the source folder to check; node_modules, dist and build are skipped\n  --json        print the full score as JSON (total, valid, invented, canonical, suggestions, alternatives) instead of the report\n\nExit codes: 0 = no invented token, 1 = at least one invented token, 2 = the check could not run.';
  const pos: string[] = [];
  let json = false;
  for (const a of argv) {
    if (a === '--help' || a === '-h') { out(usage); return 0; }
    if (a === '--json') json = true;
    else if (a.startsWith('-')) { err(`\n✖ unknown flag: ${a} (try --help)\n`); return 2; }
    else pos.push(a);
  }
  if (pos.length !== 2) { err(`\n✖ score-consumption takes a brief and a folder: ${usage.split('\n')[0]}\n`); return 2; }
  const [briefPath, folderArg] = pos as [string, string];
  const folder = resolve(process.cwd(), folderArg);
  let text: string;
  try { text = readFileSync(resolve(process.cwd(), briefPath), 'utf8'); }
  catch (e) { err(`\n✖ ${readFailure(e, briefPath, { example: 'packages/engine/examples/harbor.design.md', again: 'run the check again' })}\n`); return 2; }
  let theme, tree;
  try { theme = briefTheme(text, briefPath); tree = buildTree(theme).tree; }
  catch (e) { err(`\n✖ could not build the brand from ${briefPath}: ${(e as Error).message}\n`); return 2; }
  let files: string[];
  try { if (!statSync(folder).isDirectory()) throw new Error('not a folder'); files = listSourceFiles(folder); }
  catch { err(`\n✖ ${folderArg} is not a folder this check can read. Give the path to the folder that holds your source.\n`); return 2; }
  const refs: SourceRef[] = [];
  for (const f of files) {
    try { refs.push(...scanSource(readFileSync(join(folder, f), 'utf8'), f, theme.root)); }
    catch { err(`\n✖ could not read ${f}. Check its permissions, then run the check again.\n`); return 2; }
  }
  const score = scoreConsumption(refs.map((r) => r.ref), tree, theme.root);
  out(json ? JSON.stringify(score, null, 2) : formatReport(score, refs, { folder: folderArg, files: files.length, brand: theme.id, root: theme.root }));
  return score.invented.length ? 1 : 0;
};
