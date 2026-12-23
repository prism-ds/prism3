/**
 * One file stays a file, more than one is one ZIP, and ordinary tools open it (#4303, owner decision #2425 A).
 *
 *   npx tsx apps/studio/test-zip.ts
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). Every archive is opened by two tools that are not ours: Info-ZIP's `unzip`
 * (`test-unpack.mjs`) and Python's `zipfile`, each of which checks the CRC of what it reads. The names, texts and date
 * below are typed here. That the real exports arrive this way is `test-export-parity.mjs`'s, from both built bundles.
 *
 * MUTATIONS, each failing by name: the CRC's final complement dropped → `unzip unpacks every file` (`bad CRC`); the UTF-8
 * flag cleared → `Python reads the same names`; the date taken from the clock → `every entry carries the fixed date`.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { packaged, zipStore, type NamedText } from './src/zip';
// @ts-expect-error — a Node-only .mjs with no types: `(path, name) => Map<string, string>`.
import { filesIn } from './test-unpack.mjs';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};

const FILES: readonly NamedText[] = [
  { name: 'Größe-日本.base.tokens.json', text: '{ "ink": "é – 色 🎨" }\n' },
  { name: 'tokens/dark/Größe-日本.overlay.tokens.json', text: '{}\n' },
  { name: 'empty.css', text: '' },
  { name: 'long.txt', text: 'abcdefghij'.repeat(30_000) },
];
const same = (a: ReadonlyArray<readonly [string, string]>, b: ReadonlyArray<readonly [string, string]>): boolean =>
  JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
const typed = FILES.map((f) => [f.name, f.text] as const);

const dir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-zip-'));
try {
  const path = join(dir, 'set.zip');
  writeFileSync(path, zipStore(FILES));

  console.log('\n1. Info-ZIP unpacks it: names outside ASCII, a nested path, an empty file (#4303)');
  let got: Map<string, string> = new Map(), said = '';
  try { got = filesIn(path, 'set.zip'); } catch (e) { said = String(e); }
  ok(same([...got], typed), `unzip unpacks every file under its own name, text intact (${[...got.keys()].join(', ')}${said})`);

  console.log('\n2. Python reads it the same');
  const py = spawnSync('python3', ['-I', '-c', `
import json, sys, zipfile
z = zipfile.ZipFile(sys.argv[1])
sys.stdout.reconfigure(encoding='utf-8')
print(json.dumps([[i.filename, z.read(i).decode('utf-8'), list(i.date_time), i.compress_type] for i in z.infolist()]))`, path],
  { encoding: 'utf8', maxBuffer: 1 << 26 });
  const rows = (py.status === 0 ? JSON.parse(py.stdout) : []) as Array<[string, string, number[], number]>;
  const pySaid = py.status === 0 ? '' : ` — ${py.error?.message ?? py.stderr.trim().slice(-200)}`;
  ok(same(rows.map(([n, t]) => [n, t]), typed), `Python reads the same names and texts (${rows.map((r) => r[0]).join(', ')}${pySaid})`);
  ok(rows.length === FILES.length && rows.every((r) => r[2].join() === '1980,1,1,0,0,0'), `every entry carries the fixed date (${[...new Set(rows.map((r) => r[2].join('-')))].join(' | ')})`);
  ok(JSON.stringify(rows.map((r) => r[0])) === JSON.stringify(FILES.map((f) => f.name)), 'the entries keep the order they were given');
} finally { rmSync(dir, { recursive: true, force: true }); }

console.log('\n3. The same input is the same bytes');
{
  const now = Date.now, first = zipStore(FILES);
  Date.now = () => now() + 86_400_000 * 400;
  try { ok(Buffer.compare(first, zipStore(FILES)) === 0, 'two archives of one set, over a year apart, are byte-identical'); } finally { Date.now = now; }
}

console.log('\n4. One file stays a plain file');
{
  const json = packaged([{ name: 'a.base.tokens.json', text: '{}\n' }], 'a.tokens.zip');
  ok(json.name === 'a.base.tokens.json' && json.body === '{}\n' && json.mime === 'application/json', `one JSON file is itself (${json.name}, ${json.mime})`);
  const css = packaged([{ name: 'a.tailwind.theme.css', text: ':root {}' }], 'a.tailwind.zip');
  ok(css.name === 'a.tailwind.theme.css' && css.body === ':root {}' && css.mime === 'text/css', `one CSS file is itself (${css.name}, ${css.mime})`);
  const two = packaged([{ name: 'a: b.json', text: '1' }, { name: 'c.json', text: '2' }], 'a.tokens.zip');
  ok(two.name === 'a.tokens.zip' && two.mime === 'application/zip' && typeof two.body !== 'string', `two files are one ZIP (${two.name}, ${two.mime})`);
  const text = Buffer.from(two.body as Uint8Array).toString('latin1');
  ok(text.includes('a_ b.json') && !text.includes('a: b.json'), 'a character Windows can\'t have in a file name is an underscore inside the ZIP');
}

console.log(`\n${executed - failed}/${executed} zip assertions passed.`);
if (failed) process.exit(1);
