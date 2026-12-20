/**
 * Prism3 engine — EVERY ICON FILE HAS A PROVENANCE RECORD, AND NOTICE.md AGREES WITH IT (#4311, owner decision Q3 A on #5052).
 *
 *   npx tsx packages/engine/lint-icon-provenance.ts
 *
 * The icon set is Remix Icon glyphs plus a few drawn for this project. Which license covers a file is a fact
 * about where it came from, so each SVG under `icons/` carries one record in `icons/provenance.json`: its
 * `origin` (`remix` or `project`), its `source` and its `license`. `icons/NOTICE.md` names the glyphs that are
 * not from Remix Icon in prose; before this gate, nothing read that list, and the code comments that counted it
 * went stale twice ("the one glyph", then "three glyphs" over a list of five). This is the shape `marks/`
 * already has (`lint-mark-provenance.ts`).
 *
 * ── WHAT IT COMPARES (docs/34) ──────────────────────────────────────────────────────────────────────
 *
 * 1. The FOLDER LISTING, walked here from disk, against the RECORDS in `provenance.json`, typed by a person.
 *    Both directions: a file with no record fails, and a record naming no file fails.
 * 2. Each record's fields, against literals in this file (the field list, the two origins, the license
 *    each origin carries).
 * 3. NOTICE.md's non-Remix list against the records whose `origin` is `project`. Both sides are authored,
 *    by hand, in different files; neither is derived from the other or from the SVGs. Both directions: a
 *    project glyph NOTICE does not name fails, and a file NOTICE names that the record calls Remix (or does
 *    not record at all) fails.
 *
 * The expected side is never a scan of what the SVGs contain: nothing in an SVG says who drew it. The count of
 * icons and the count of project glyphs are asserted nowhere; what holds at any size is that the folder, the
 * record and NOTICE describe the same files.
 *
 * ── WHERE IT READS NOTICE (docs/34 shapes 9 and 13) ─────────────────────────────────────────────────
 *
 * The list is the region that starts at the line saying the glyphs are "not from Remix Icon" and runs to the
 * next `## ` heading; every backticked `<name>.svg` in it is a listed file. If that anchor sentence moves,
 * the region reads empty and the gate FAILS saying so, rather than comparing nothing.
 *
 * ── A CLEAN RUN, PROVEN LIVE (docs/34 shape 9) ──────────────────────────────────────────────────────
 *
 * The checker runs first over hand-made bad inputs and must fail on each, by its message; then over the tree.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(here, 'icons');

/** The two origins a glyph can have. A literal, the second author. */
const ORIGINS = ['remix', 'project'] as const;
/** The fields every record carries as non-empty text. */
const TEXT_FIELDS = ['source', 'license'] as const;
/** How a Remix glyph's license is named, and the words a project glyph's license must not carry. */
const REMIX_LICENSE = /Remix Icon License v1\.0/;
/** The sentence that opens NOTICE.md's non-Remix list, and the heading that closes it. */
const NOTICE_ANCHOR = /not from Remix Icon/;

type Rec = Record<string, unknown>;

/** Every problem with one record. Pure, and driven by both the self-check and the real run. */
export const recordProblems = (file: string, r: Rec | undefined): string[] => {
  if (!r || typeof r !== 'object') return [`${file}: has no record in icons/provenance.json`];
  const out: string[] = [];
  if (!ORIGINS.includes(r.origin as (typeof ORIGINS)[number])) out.push(`${file}: origin '${String(r.origin)}' is not one of ${ORIGINS.join(', ')}`);
  for (const f of TEXT_FIELDS) {
    const v = r[f];
    if (typeof v !== 'string' || !v.trim()) out.push(`${file}: record lacks '${f}'`);
  }
  if (typeof r.license === 'string' && r.license.trim()) {
    if (r.origin === 'remix' && !REMIX_LICENSE.test(r.license)) out.push(`${file}: a Remix glyph's license does not name the Remix Icon License v1.0`);
    if (r.origin === 'project' && /remix/i.test(r.license)) out.push(`${file}: a project glyph's license names Remix, and the file holds no Remix artwork`);
  }
  return out;
};

/** Both directions between the folder and the records. Pure. */
export const coverageProblems = (files: readonly string[], records: Record<string, unknown>): string[] => {
  const out: string[] = [];
  const fileSet = new Set(files);
  for (const f of files) if (!(f in records)) out.push(`${f}: is in icons/ and has no record in icons/provenance.json`);
  for (const k of Object.keys(records)) if (!fileSet.has(k)) out.push(`${k}: is recorded in icons/provenance.json and no such file is in icons/ — a stale record`);
  return out;
};

/** The files NOTICE.md lists as not from Remix Icon, or null when the list's anchor is gone. Pure. */
export const noticeList = (notice: string): string[] | null => {
  const lines = notice.split('\n');
  const start = lines.findIndex((l) => NOTICE_ANCHOR.test(l));
  if (start < 0) return null;
  const rest = lines.slice(start);
  const end = rest.findIndex((l, i) => i > 0 && l.startsWith('## '));
  const region = (end < 0 ? rest : rest.slice(0, end)).join('\n');
  return [...new Set([...region.matchAll(/`([a-z0-9-]+\.svg)`/gi)].map((m) => m[1]))].sort();
};

/** Both directions between NOTICE's list and the records whose origin is project. Pure. */
export const noticeProblems = (listed: readonly string[], records: Record<string, Rec>): string[] => {
  const out: string[] = [];
  const project = Object.keys(records).filter((k) => records[k]?.origin === 'project');
  for (const k of project) if (!listed.includes(k)) out.push(`${k}: the record says origin project, and icons/NOTICE.md does not list it among the glyphs not from Remix Icon`);
  for (const f of listed) {
    if (!(f in records)) out.push(`${f}: icons/NOTICE.md lists it as not from Remix Icon, and icons/provenance.json has no record of it`);
    else if (records[f]?.origin !== 'project') out.push(`${f}: icons/NOTICE.md lists it as not from Remix Icon, and its record says origin '${String(records[f]?.origin)}'`);
  }
  return out;
};

// ---- SELF-CHECK: each arm fails on a reading typed to break it -------------------------------------
const remix: Rec = { origin: 'remix', source: 's', license: 'Remix Icon License v1.0 (icons/LICENSE)' };
const project: Rec = { origin: 'project', source: 's', license: "this repository's own license" };
const self: string[] = [];
const expect = (what: string, problems: string[], needle: string): void => {
  if (!problems.some((x) => x.includes(needle))) self.push(`${what}: expected a problem naming '${needle}', got ${JSON.stringify(problems)}`);
};
for (const [f, r] of [['a.svg', remix], ['b.svg', project]] as const) if (recordProblems(f, r).length) self.push(`a complete record reads as faulty: ${recordProblems(f, r).join('; ')}`);
expect('no record', recordProblems('x.svg', undefined), 'x.svg: has no record');
expect('bad origin', recordProblems('x.svg', { ...remix, origin: 'lucide' }), "origin 'lucide'");
for (const f of TEXT_FIELDS) { const r = { ...remix }; delete r[f]; expect(`missing ${f}`, recordProblems('x.svg', r), `lacks '${f}'`); }
expect('remix glyph, other license', recordProblems('x.svg', { ...remix, license: 'MIT' }), 'does not name the Remix Icon License');
expect('project glyph, Remix license', recordProblems('x.svg', { ...project, license: 'Remix Icon License v1.0' }), 'names Remix');
expect('stray file', coverageProblems(['x.svg'], {}), 'x.svg: is in icons/ and has no record');
expect('stale record', coverageProblems([], { 'x.svg': remix }), 'x.svg: is recorded');
const sample = '# T\n\n## Scope\n\nThree glyphs are not from Remix Icon:\n\n- `a.svg`, one.\n- `b.svg`, two.\n\n## Next\n\n`c.svg` is elsewhere.\n';
if (JSON.stringify(noticeList(sample)) !== '["a.svg","b.svg"]') self.push(`noticeList reads the wrong region: ${JSON.stringify(noticeList(sample))}`);
if (noticeList('# T\n\n- `a.svg`\n') !== null) self.push('noticeList finds a list with no anchor sentence');
expect('project glyph NOTICE omits', noticeProblems(['a.svg'], { 'a.svg': project, 'b.svg': project }), 'b.svg: the record says origin project');
expect('NOTICE lists a Remix glyph', noticeProblems(['a.svg'], { 'a.svg': remix }), "a.svg: icons/NOTICE.md lists it as not from Remix Icon, and its record says origin 'remix'");
expect('NOTICE lists an unrecorded file', noticeProblems(['z.svg'], {}), 'z.svg: icons/NOTICE.md lists it');
if (noticeProblems(['b.svg'], { 'a.svg': remix, 'b.svg': project }).length) self.push('noticeProblems faults a list that agrees with the record');
if (self.length) {
  console.error("\n❌ lint-icon-provenance's own detection is broken — it cannot see what it claims to:\n");
  for (const s of self) console.error(`    ${s}`);
  process.exit(1);
}

// ---- THE REAL RUN ---------------------------------------------------------------------------------
const files = readdirSync(iconsDir).filter((f) => f.endsWith('.svg')).sort();
const failures: string[] = [];
let doc: { _note?: unknown; icons?: Record<string, Rec> } = {};
try { doc = JSON.parse(readFileSync(join(iconsDir, 'provenance.json'), 'utf8')); }
catch (err) { failures.push(`icons/provenance.json does not parse: ${(err as Error).message}`); }
const records = doc.icons ?? {};

// The floor: an empty folder, or an empty record, would pass every arm below while checking nothing.
if (files.length === 0) failures.push('icons/ holds no .svg file — the gate would pass over nothing');
if (Object.keys(records).length === 0) failures.push('icons/provenance.json holds no record — the gate would pass over nothing');
failures.push(...coverageProblems(files, records));
for (const f of files) if (f in records) failures.push(...recordProblems(f, records[f]));
let notice = '';
try { notice = readFileSync(join(iconsDir, 'NOTICE.md'), 'utf8'); } catch { failures.push('icons/NOTICE.md cannot be read'); }
const listed = noticeList(notice);
if (listed === null) failures.push(`icons/NOTICE.md: no line matches ${NOTICE_ANCHOR}, so its list of glyphs not from Remix Icon cannot be found — the comparison would read nothing`);
else failures.push(...noticeProblems(listed, records));

const projectCount = Object.values(records).filter((r) => r?.origin === 'project').length;
console.log(`Icon provenance — ${files.length} file(s) under icons/, ${Object.keys(records).length} record(s); ${projectCount} drawn for this project, ${listed?.length ?? 0} listed in NOTICE.md.`);
if (failures.length) {
  console.error(`\n❌ ${failures.length} icon provenance problem(s):\n`);
  for (const f of failures) console.error(`    ${f}`);
  console.error('\n  Every SVG under icons/ needs one record in icons/provenance.json (origin, source, license), and');
  console.error("  icons/NOTICE.md's list of glyphs not from Remix Icon names exactly the records whose origin is project.");
  process.exit(1);
}
console.log('  ✓ clean — every file has a complete record, every record a file, and NOTICE.md lists exactly the project glyphs.');
