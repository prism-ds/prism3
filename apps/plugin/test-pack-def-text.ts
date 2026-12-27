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
 *   panel/…   the panel packs more than the main thread (#5041): every file, and each `description`. The definitions are still the
 *             same, and launch, which lists every component, unpacks only the few that others are made from.
 *   catalog/… the panel's component catalog is the generated one, field by field, and its bundle holds no second copy of what
 *             a definition says (`slim-catalog.mjs`, #5041).
 *
 * INDEPENDENCE (docs/34): `same/` compares two bundles, one built without the step. `packed/` looks for the sentences the
 * engine's own definitions hold, in a bundle built with the plugin list `build.mjs` names for a release, read from its text, so
 * the step left out of the build fails here.
 *
 * BY-NAME MUTATIONS (each proven red, then restored):
 *   - `packDefTextPlugin` replaced by `maintainerProsePlugin` in `build.mjs`'s main entry → `packed/sentences main.js`, in the
 *     `packPanelDefTextPlugin` in the panel's → `packed/sentences ui.html`;
 *   - the panel's step without `description`, or with `READ_AT_LAUNCH` as its `plain` → `panel/packed`;
 *   - `spacingOf` reading `props` for every definition → `panel/launch`;
 *   - `slimCatalogPlugin` left out of the panel's list → `catalog/once` and `catalog/spacing`;
 *   - a field dropped by `slim-catalog.mjs` and not put back by `src/ui/component-catalog.ts` → `catalog/same`, `catalog/rtl`;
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
import { COMPONENT_CATALOG_DATA } from '../studio/src/state/component-catalog-data';
import { RTL_CATALOG_DATA } from '../studio/src/state/rtl-catalog-data';
import { defTextPacker, packDefText, packDefTextPlugin, packPanelDefTextPlugin, phrasesModule } from './pack-def-text.mjs';
import { slimCatalogPlugin } from './slim-catalog.mjs';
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
let loads = 0;
/** The bundle, run. Numbered, since the same text twice is one module, its sections already built by whoever read it first. */
const load = async (js: string): Promise<Record<string, unknown>> => import(`data:text/javascript;base64,${Buffer.from(`${js}\n//${loads++}`).toString('base64')}`);

const strip = maintainerProsePlugin as Plugin, pack = packDefTextPlugin as Plugin, packPanel = packPanelDefTextPlugin as Plugin;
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
const step = (list: string): Plugin => (/release \? packPanelDefTextPlugin :/.test(list) ? packPanel : /release \? packDefTextPlugin :/.test(list) ? pack : strip);
const lists = { 'main.js': listed('slimLeverManifestPlugin'), 'ui.html': listed('dropMarkOutlinesPlugin') };
ok(Object.values(lists).every((l) => l && !/(^|,)\s*pack(Panel)?DefTextPlugin/.test(l)), 'packed/dist: dist/ keeps the text as written, for the gates that read it');
/** The panel's own steps, each only while `build.mjs` lists it. */
const panelSteps = [step(lists['ui.html']), chromeCss() as Plugin, ...(lists['ui.html'].includes('slimCatalogPlugin') ? [slimCatalogPlugin as Plugin] : [])];
const bundles = {
  'main.js': await bundle('src/main.ts', [step(lists['main.js']), slimReleaseIndexPlugin as Plugin]),
  'ui.html': await bundle('src/ui/entry.ts', panelSteps),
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

// The panel's own definitions (#5041), built with the step `build.mjs` names for it.
const panelJs = await bundle(REGISTRY, [step(lists['ui.html'])]);
const panelDefs = (await load(panelJs)).componentDefs as Def[];
const unlike = componentDefs.filter((d, i) => JSON.stringify(panelDefs[i]) !== JSON.stringify(defs.whole[i])).map((d) => d.id);
ok(panelDefs.length === componentDefs.length && unlike.length === 0, 'panel/same: every definition in the panel is the one written, so its exports are too', unlike.join(', '));
const more = new Set<string>();
const plainOnly = (t: unknown): t is string => typeof t === 'string' && t.length >= 80 && /^[ -~]+$/.test(t) && !/["'`\\]/.test(t);
for (const d of componentDefs) if (plainOnly(d.description)) more.add(d.description);
const described = more.size;
componentDefs.filter((d) => PLAIN.has(d.id)).forEach((d) => [d.accessibility, d.docs].forEach((v) => JSON.stringify(v, (_, x) => { if (plainOnly(x)) more.add(x); return x; })));
const whole80 = [...more].filter((t) => bundles['ui.html'].includes(t));
ok(described > 20 && more.size > described + 10, `panel/premise: ${more.size} more texts to look for, ${described} of them descriptions`);
ok(whole80.length * 20 < more.size, 'panel/packed: the panel packs each description and the field definitions too', `${whole80.length} of ${more.size} are in it whole, the first "${whole80[0]?.slice(0, 60)}…"`);

// The panel's component catalog (#5041): what it provides, against the generated data and the definitions' tiles.
const provided = await load(await (async () => (await build({
  absWorkingDir: HERE, stdin: { contents: `import './src/ui/component-catalog'; export { providedCatalog, rtlEntry } from '../studio/src/state/component-catalog'; export { componentDefs } from '@prism3/engine/components';`, resolveDir: HERE, loader: 'ts' },
  bundle: true, write: false, format: 'esm', target: 'es2020', logLevel: 'silent', minifySyntax: true, plugins: panelSteps, define: { PRISM3_HOST: '"figma"', PRISM3_DEV: 'false', PRISM3_NETWORK: 'true' },
})).outputFiles[0].text)());
// What listing them read. Text field is read whole, since the other fields are made from it. Every other definition waits.
const early = (provided.componentDefs as Def[]).filter((d) => !PLAIN.has(d.id)).filter((d) => ['props', 'docs'].some((k) => !waiting(d).includes(k))).map((d) => d.id);
ok(early.length <= 3, 'panel/launch: listing the components unpacks none of them', `${early.length} have been: ${early.slice(0, 8).join(', ')}`);
const listedNow = (provided.providedCatalog as () => Record<string, unknown>[])();
const wantRows = COMPONENT_CATALOG_DATA.map((e) => ({ ...e, glyph: componentDefs.find((d) => d.id === e.id)?.tileGlyph ?? null }) as Record<string, unknown>);
const apart = wantRows.flatMap((e, i) => Object.keys(e).filter((k) => JSON.stringify(listedNow[i]?.[k]) !== JSON.stringify(e[k])).map((k) => `${String(e.id)}.${k}`));
ok(listedNow.length === wantRows.length && wantRows.length > 70 && apart.length === 0, `catalog/same: the panel lists the ${wantRows.length} generated entries, tiles added`, apart.slice(0, 6).join(', '));
// A right-to-left set, by the id it is made from, written here: `rtl/x` and `_rtl/x` are `x`.
const rtlEntry = provided.rtlEntry as (id: string) => Record<string, unknown> | undefined;
const rtlApart = RTL_CATALOG_DATA.flatMap((e) => Object.entries({ ...e, glyph: componentDefs.find((d) => d.id === e.id.replace(/^_?rtl\//, ''))?.tileGlyph ?? null })
  .filter(([k, v]) => JSON.stringify(rtlEntry(e.id)?.[k]) !== JSON.stringify(v)).map(([k]) => `${e.id}.${k}`));
ok(RTL_CATALOG_DATA.length > 10 && rtlApart.length === 0, `catalog/rtl: and the ${RTL_CATALOG_DATA.length} right-to-left ones`, rtlApart.slice(0, 6).join(', '));
const summaries = componentDefs.map((d) => d.summary).filter((t) => t.length >= 30 && /^[ -~]+$/.test(t) && !/["'`\\]/.test(t));
const times = (t: string): number => bundles['ui.html'].split(t).length - 1;
const twiceHeld = summaries.filter((t) => times(t) > 1);
ok(summaries.length > 40 && summaries.every((t) => times(t) > 0), `catalog/premise: ${summaries.length} summaries are in the panel`);
ok(twiceHeld.length === 0, 'catalog/once: the panel holds each summary once', `${twiceHeld.length} are in it twice, the first "${twiceHeld[0]}". Is slimCatalogPlugin in build.mjs's list for the panel?`);
ok(COMPONENT_CATALOG_DATA.filter((e) => e.spacing.length).length > 10 && times('spacing:[{key:') === 0, 'catalog/spacing: nor a copy of its spacing', `${times('spacing:[{key:')} lists are in the panel`);

if (failed) { console.error(`\n✗ ${failed} of ${executed} failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);
