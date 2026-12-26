/**
 * A RELEASE'S PACKED COMPONENT DEFINITIONS ARE THE SAME DEFINITIONS (#4869) — `pack-def-text.mjs`.
 *
 *   npx tsx apps/plugin/test-pack-def-text.ts
 *
 *   same/…    every definition, bundled through the step, is the one bundled without it: the same keys in the same order,
 *             the same strings. The as-built record hashes this JSON, so a change here lists every set in every file as due.
 *   data/…    a part written as JSON holds only plain data: anything worked out, named, or that JSON would change stays code.
 *   any/…     a text can hold any character, the ones that start a code included.
 *   lazy/…    starting the plugin builds no packed section but a few, and a section read twice is one object.
 *   packed/…  neither of the release's bundles holds more than a few long texts of a definition as it is written, and `dist/` packs none.
 *
 * INDEPENDENCE (docs/34): `same/` compares two bundles, one built without the step. `packed/` looks for the sentences the
 * engine's own definitions hold, in a bundle built with the plugin list `build.mjs` names for a release, read from its text, so
 * the step left out of the build fails here.
 *
 * BY-NAME MUTATIONS (each proven red, then restored):
 *   - `packDefTextPlugin` replaced by `maintainerProsePlugin` in `build.mjs`'s main entry → `packed/sentences main.js`, in the
 *     panel's → `packed/sentences ui.html`;
 *   - a phrase put back wrong, or a lead character with no code of its own → `same/…`, `any/characters`;
 *   - a section written as a value, not a getter → `lazy/sections`;
 *   - `jsonOf` always null, so only sentences are packed → `packed/data`;
 *   - `dataOf` reading an identifier as its name, or `-0` as a number → `data/code`;
 *   - `READ_AT_LAUNCH` emptied → `lazy/launch`;
 *   - a section built again on every read → `lazy/kept`.
 */
import { build, type Plugin } from 'esbuild';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentDefs } from '@prism3/engine/components';
import { defTextPacker, packDefText, packDefTextPlugin, phrasesModule } from './pack-def-text.mjs';
import { chromeCss } from '../studio/chrome/esbuild-plugin.mjs';
import { slimReleaseIndexPlugin } from './slim-release-index.mjs';
import { stripMaintainerProse, maintainerProsePlugin } from './strip-maintainer-prose.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`); }
};
const bundle = async (entry: string, plugins: Plugin[]): Promise<string> => (await build({
  absWorkingDir: HERE, entryPoints: [entry], bundle: true, write: false, format: 'esm', target: 'es2020', logLevel: 'silent', plugins,
  minifySyntax: true, minifyWhitespace: true, loader: { '.css': 'text' }, define: { PRISM3_HOST: '"figma"', PRISM3_TEST_HOOKS: 'false', PRISM3_BUILD: '"test"', PRISM3_DEV: 'false', PRISM3_NETWORK: 'true' },
})).outputFiles[0].text;
const load = async (js: string): Promise<Record<string, unknown>> => import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);

const strip = maintainerProsePlugin as Plugin, pack = packDefTextPlugin as Plugin;
type Def = { id: string };
const REGISTRY = '../../packages/engine/components/index.ts';
const [wholeJs, packedJs] = await Promise.all([bundle(REGISTRY, [strip]), bundle(REGISTRY, [pack])]);
const [whole, packed] = await Promise.all([load(wholeJs), load(packedJs)]);
const defs = { whole: whole.componentDefs as Def[], packed: packed.componentDefs as Def[] };

// Read before anything below reads a definition: which sections are still packed, and whose launch has already built. A
// definition with no text left waiting is one launch read whole, or one of the few the step leaves plain.
type Slots = Record<string, unknown>;
const waiting = (d: Def): string[] => Object.entries(Object.getOwnPropertyDescriptors(d)).filter(([, p]) => p.get).map(([k]) => k);
const sections = defs.packed.reduce((n, d) => n + waiting(d).length, 0);
ok(sections > 300, 'lazy/sections', `${sections} sections wait to be read`);
// `keep` runs once for each section built, so a build with it counted says what launch reads.
const counted = packedJs.replace(/Object\.defineProperty\((\w+),(\w+),\{value/, (m, def, name) => `(globalThis.__built??=[]).push(${def}.id+"."+${name}),${m}`);
await load(counted);
const built = (globalThis as { __built?: string[] }).__built ?? [];
ok(counted !== packedJs, 'lazy/premise: the count is in the bundle');
ok(built.length <= 20, 'lazy/launch', `launch builds ${built.length} sections: ${built.slice(0, 12).join(', ')}…. Add the file to READ_AT_LAUNCH`);
const twice = defs.packed.flatMap((d) => waiting(d).filter((k) => (d as unknown as Slots)[k] !== (d as unknown as Slots)[k]).map((k) => `${d.id}.${k}`));
ok(twice.length === 0, 'lazy/kept', `${twice.length} sections are a new object on each read, the first ${twice[0]}`);

ok(defs.whole.length === componentDefs.length && componentDefs.length > 70, `same/premise: ${defs.whole.length} definitions, as many as the engine has`);
defs.whole.forEach((d, i) => ok(JSON.stringify(defs.packed[i]) === JSON.stringify(d), `same/${d.id}`, 'its JSON differs, so the as-built record would list the set as due'));
const others = Object.keys(whole).filter((k) => typeof whole[k] !== 'function');
const moved = others.filter((k) => JSON.stringify(packed[k]) !== JSON.stringify(whole[k]));
ok(others.length > 5 && moved.length === 0, 'same/exports', moved.join(', '));

// `packDefText` with a packer that packs nothing, so each part's JSON can be read as it is.
const written = (value: string): string => packDefText(`const shared = [1]; export const d = { docs: ${value} };`, 'd.ts', (t: string) => t);
const PAD = `'a text that is long enough to be packed on its own'`;
const plain = written(`{ a: ${PAD}, 'b-c': [1, -2, 0.5, true, null, \`x\`], d: { e: 'f' as const } }`);
ok(plain.includes(`$.data("${JSON.stringify({ a: PAD.slice(1, -1), 'b-c': [1, -2, 0.5, true, null, 'x'], d: { e: 'f' } }).replace(/"/g, '\\"')}")`), 'data/plain: an object of plain values is written as its JSON', plain.slice(-300));
const code = ['shared', '...shared', 'undefined', '-0', '1e999', '`${shared}`', '1 + 1', '() => 1'].filter((v) => /\$\.data\(/.test(written(`{ a: ${PAD}, b: [${v}] }`)));
ok(code.length === 0, 'data/code: a value that is worked out, named, or that JSON would change stays code', code.join(' | '));

const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const texts = [ascii, [...ascii].reverse().join(''), ...[...ascii].map((c) => `${c}${c} the field and the label — ${c}é→\n${c}`), 'the field and the label, the field and the label'];
const packer = defTextPacker(texts);
const { unpackDefText } = await load(phrasesModule(packer)) as { unpackDefText: (s: string) => string };
const wrong = texts.filter((t) => unpackDefText(packer.pack(t)) !== t);
ok(packer.table.length > packer.leads.length, 'any/premise: the texts share phrases');
ok(wrong.length === 0, 'any/characters', `${wrong.length} came back different, the first ${JSON.stringify(wrong[0])}`);

const recipe = readFileSync(resolve(HERE, 'build.mjs'), 'utf8');
/** The plugins `build.mjs` names for one bundle, found by one that only it has. */
const listed = (own: string): string => new RegExp(`plugins: \\[([^\\]]*${own}[^\\]]*)\\]`).exec(recipe)?.[1] ?? '';
const step = (list: string): Plugin => (/release \? packDefTextPlugin :/.test(list) ? pack : strip);
const lists = { 'main.js': listed('slimLeverManifestPlugin'), 'ui.html': listed('dropMarkOutlinesPlugin') };
ok(Object.values(lists).every((l) => l && !/(^|,)\s*packDefTextPlugin/.test(l)), 'packed/dist: dist/ keeps the text as written, for the gates that read it');
const bundles = {
  'main.js': await bundle('src/main.ts', [step(lists['main.js']), slimReleaseIndexPlugin as Plugin]),
  'ui.html': await bundle('src/ui/entry.ts', [step(lists['ui.html']), chromeCss() as Plugin]),
};
/** The definitions `READ_AT_LAUNCH` leaves plain, by id. */
const PLAIN = new Set(['text-field', 'password-field', 'search-field', 'card-number-field', 'number-input']);
const sentences = new Set<string>();
const walk = (v: unknown): void => {
  if (v && typeof v === 'object') for (const x of Object.values(v)) { if (typeof x === 'string' && x.length >= 80 && /^[ -~]+$/.test(x) && !/["'`\\]/.test(x)) sentences.add(x); else walk(x); }
};
componentDefs.filter((d) => !PLAIN.has(d.id)).forEach((d) => walk({ props: d.props, accessibility: d.accessibility, docs: d.docs, motion: d.motion }));
const plainText = JSON.stringify(componentDefs.filter((d) => PLAIN.has(d.id)));
ok(sentences.size > 300, `packed/premise: ${sentences.size} sentences to look for`);
// A few sit in a constant outside any section, where a definition file shares them.
for (const [file, js] of Object.entries(bundles)) {
  const left = [...sentences].filter((s) => js.includes(s) && !plainText.includes(s));
  const data = js.split('$.data(').length - 1;
  ok(data > 400, `packed/data ${file}`, `only ${data} parts are written as data`);
  ok(left.length * 20 < sentences.size, `packed/sentences ${file}`, `${left.length} of ${sentences.size} are in it whole, the first "${left[0]?.slice(0, 60)}…". Is packDefTextPlugin in build.mjs's list for it?`);
}

if (failed) { console.error(`\n✗ ${failed} of ${executed} failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);
