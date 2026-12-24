/**
 * THE COMPONENT DEFINITIONS' TEXT IS PACKED IN A RELEASE, in the main thread and in the panel (#4869).
 *
 * The definitions under `packages/engine/components/` carry about 460 KB of sentences: prop descriptions, accessibility and
 * usage guidance, motion notes. The main thread needs them all, since the as-built record hashes the whole definition
 * (`entryFor`), so dropping one would list every set in every file as due (#5710), and the panel exports them. This esbuild step writes them smaller
 * instead. Each phrase the sentences repeat is written once, in `PHRASES`, and a two-character code stands for it.
 *
 * LAUNCH BUILDS LESS, NOT MORE. Each section of a definition (`SECTIONS`) is a getter in the same place in its object. The first
 * read builds the section, unpacks its texts and puts the plain value in the getter's place (`unpackDefText.keep`), so two reads give
 * the same object, and a spread, `JSON.stringify` or a plain read can't tell. One getter for each text instead cost about 15 ms
 * at launch, since the engine compiles every function. Text outside a section stays as written.
 *
 * THE RELEASE BUILDS ONLY, as minifying is. `dist/` keeps every sentence as written, which is what `lint-bundle-prose.ts`,
 * `lint-us-english.ts` and `lint-voice.ts` read. `test-pack-def-text.ts` holds every definition equal, and reads both
 * of the release's bundles for a sentence left whole.
 */
import ts from 'typescript';
import { readFile, readdir } from 'node:fs/promises';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripMaintainerProse } from './strip-maintainer-prose.mjs';

const DEFS = resolve(dirname(fileURLToPath(import.meta.url)), '../../packages/engine/components');
const PHRASES_MODULE = 'p3:def-phrases';
const LONG = 40;
/** The files whose definitions launch reads whole, because each is made from another. Packing them would unpack them there. */
const READ_AT_LAUNCH = new Set(['text-field.ts', 'password-field.ts', 'search-field.ts', 'card-number-field.ts']);
/** The second character of a code. Not what a string literal escapes, not `/`, which could spell a path or a URL, and not
 *  `n`, so no code can spell `node:`, which `build.mjs` refuses. */
const SECOND = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)).filter((c) => !'"\'`\\$/n'.includes(c));
/** How many characters may start a code: the least used in the text. Each gives `SECOND.length` codes. */
const LEADS = 11;

/** The parts of a definition that hold its text. Its `summary` and `description` aren't here: a getter for one sentence costs
 *  launch more than it saves. */
const SECTIONS = new Set(['props', 'anatomy', 'content', 'accessibility', 'motion', 'docs', 'ai', 'composition', 'evolution']);

const packable = (n) => ts.isStringLiteralLike(n) && n.text.length >= LONG;
const holdsText = (n) => packable(n) || !!ts.forEachChild(n, (c) => holdsText(c) || undefined);
/** A section with text to pack. An outer section holds the ones inside it. */
const isSection = (n) => ts.isPropertyAssignment(n) && SECTIONS.has(n.name.text) && holdsText(n.initializer);
const parse = (code, fileName) => ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);

/** Every text `packDefText` packs in one definition file. */
const textsIn = (code, fileName) => {
  const texts = [];
  const inside = (n) => { if (packable(n)) texts.push(n.text); ts.forEachChild(n, inside); };
  const visit = (n) => (isSection(n) ? inside(n.initializer) : ts.forEachChild(n, visit));
  visit(parse(code, fileName));
  return texts;
};

/** A character's bytes in the bundle, where esbuild escapes everything outside ASCII. */
const bytes = (c) => (c > '~' ? 6 : 1);

/** The cheapest way to write `text` with `phrases`: a list of plain characters and phrases. */
const split = (text, byStart) => {
  const cost = new Array(text.length + 1).fill(0), take = new Array(text.length);
  for (let i = text.length - 1; i >= 0; i--) {
    cost[i] = cost[i + 1] + bytes(text[i]);
    for (const p of byStart.get(text.slice(i, i + 3)) ?? []) {
      if (cost[i + p.length] + 2 < cost[i] && text.startsWith(p, i)) { cost[i] = cost[i + p.length] + 2; take[i] = p; }
    }
  }
  const parts = [];
  for (let i = 0; i < text.length; i += parts[parts.length - 1].length) parts.push(take[i] ?? text[i]);
  return parts;
};
const indexed = (phrases) => {
  const byStart = new Map();
  for (const p of phrases) { const k = p.slice(0, 3); if (byStart.has(k)) byStart.get(k).push(p); else byStart.set(k, [p]); }
  return byStart;
};

/** The phrases worth a code: every run of up to six words and of three to seven characters, cut down in rounds to the ones
 *  that save the most when the texts are written with them. The same texts always give the same phrases. */
const learnPhrases = (texts, room) => {
  const uses = new Map();
  const count = (p) => uses.set(p, (uses.get(p) ?? 0) + 1);
  for (const t of texts) {
    const words = t.match(/ ?[^ ]+/g) ?? [];
    words.forEach((_, i) => { for (let k = 1; k <= 6 && i + k <= words.length; k++) count(words.slice(i, i + k).join('')); });
    for (let i = 0; i < t.length; i++) for (let k = 3; k <= 7 && i + k <= t.length; k++) count(t.slice(i, i + k));
  }
  const best = (counts, keep) => [...counts].map(([p, n]) => [p, n * (p.length - 2) - p.length - 1])
    .filter(([p, saved]) => p.length > 2 && saved > 0).sort((a, b) => b[1] - a[1]).slice(0, keep).map(([p]) => p);
  let phrases = best(uses, 6000);
  for (const keep of [4000, 2500, 1600, room, room]) {
    const used = new Map(), byStart = indexed(phrases);
    for (const t of texts) for (const p of split(t, byStart)) if (p.length > 2) used.set(p, (used.get(p) ?? 0) + 1);
    phrases = best(used, keep);
  }
  return phrases;
};

/** The packer for a set of texts: `pack` writes one, and `table` is what each code stands for. */
export const defTextPacker = (texts) => {
  const unique = [...new Set(texts)];
  const seen = new Map(SECOND.map((c) => [c, 0]));
  for (const t of unique) for (const c of t) if (seen.has(c)) seen.set(c, seen.get(c) + 1);
  const leads = [...seen].filter(([c]) => !/[\w!]/.test(c) || c === '_').sort((a, b) => a[1] - b[1]).slice(0, LEADS).map(([c]) => c);
  // A lead that is also text has a code for itself, so an unpacked text can hold any character.
  const codes = leads.flatMap((a) => SECOND.map((b) => a + b));
  const phrases = learnPhrases(unique, codes.length - leads.length);
  const table = new Map([...leads, ...phrases].map((p, i) => [p, codes[i]]));
  const byStart = indexed(phrases);
  return { leads, table: [...table].map(([p, code]) => [code, p]), pack: (text) => split(text, byStart).map((p) => table.get(p) ?? p).join('') };
};

/** One definition file, its maintainer text already gone, with each section a getter and the long texts in it packed. */
export const packDefText = (code, fileName, pack) => {
  const f = ts.factory;
  const $ = f.createIdentifier('$');
  // The unpacker under a local name. The engine looks an outer name up through every name in the bundle, for each use.
  const alias = f.createVariableStatement(undefined, f.createVariableDeclarationList([f.createVariableDeclaration($, undefined, undefined, f.createIdentifier('unpackDefText'))], ts.NodeFlags.Const));
  let sections = 0;
  const out = ts.transform(parse(code, fileName), [(ctx) => {
    const inside = (n) => (packable(n) ? f.createCallExpression($, undefined, [f.createStringLiteral(pack(n.text))]) : ts.visitEachChild(n, inside, ctx));
    const visit = (n) => {
      if (!isSection(n)) return ts.visitEachChild(n, visit, ctx);
      sections++;
      const value = f.createCallExpression(f.createPropertyAccessExpression($, 'keep'), undefined, [f.createThis(), f.createStringLiteral(n.name.text), ts.visitNode(n.initializer, inside)]);
      return f.createGetAccessorDeclaration(undefined, n.name, [], undefined, f.createBlock([alias, f.createReturnStatement(value)]));
    };
    return (root) => ts.visitNode(root, visit);
  }]);
  const text = ts.createPrinter({ removeComments: true }).printFile(out.transformed[0]);
  out.dispose();
  return sections ? `import { unpackDefText } from '${PHRASES_MODULE}';\n${text}` : text;
};

/** The module the packed definitions read: the phrases, in the order of their codes, the function that puts them
 *  back, and the one that keeps a section once it is built. A loop, since a regular expression with a callback took a third longer in the plugin's JavaScript engine. */
export const phrasesModule = ({ leads, table }) => `
const LEADS = ${JSON.stringify(leads.join(''))}, SECOND = ${JSON.stringify(SECOND.join(''))};
const PHRASES = ${JSON.stringify(table.map(([, p]) => p).join('\n'))}.split('\\n');
export const unpackDefText = (packed) => {
  let text = '', from = 0;
  for (let i = 0; i < packed.length; i++) {
    const lead = LEADS.indexOf(packed[i]);
    if (lead < 0) continue;
    text += packed.slice(from, i) + PHRASES[lead * SECOND.length + SECOND.indexOf(packed[++i])];
    from = i + 1;
  }
  return text + packed.slice(from);
};
unpackDefText.keep = (def, name, value) => {
  Object.defineProperty(def, name, { value, writable: true, enumerable: true, configurable: true });
  return value;
};`;

/** The esbuild plugin, for both bundles of a release build. It strips the maintainer text too, since esbuild gives a file to
 *  one plugin only. */
export const packDefTextPlugin = {
  name: 'pack-def-text',
  setup(b) {
    let files, packer;
    b.onStart(async () => {
      files = new Map();
      for (const name of (await readdir(DEFS)).filter((n) => n.endsWith('.ts') && n !== 'index.ts').sort()) {
        const path = resolve(DEFS, name);
        files.set(path, stripMaintainerProse(await readFile(path, 'utf8'), path).code);
      }
      packer = defTextPacker([...files].flatMap(([path, code]) => (READ_AT_LAUNCH.has(basename(path)) ? [] : textsIn(code, path))));
    });
    b.onLoad({ filter: /[\\/]packages[\\/]engine[\\/]components[\\/][^\\/]+\.ts$/ }, ({ path }) => (files.has(path)
      ? { contents: READ_AT_LAUNCH.has(basename(path)) ? files.get(path) : packDefText(files.get(path), path, packer.pack), loader: 'ts' } : undefined));
    b.onResolve({ filter: /^p3:def-phrases$/ }, () => ({ path: PHRASES_MODULE, namespace: 'p3-def-text' }));
    b.onLoad({ filter: /.*/, namespace: 'p3-def-text' }, () => ({ contents: phrasesModule(packer), loader: 'js' }));
  },
};
