/**
 * test-shipped-css — both stylesheets ship minified, and minifying them changed no rule (#4869).
 *
 *   node apps/studio/test-shipped-css.mjs        (run by `npm run -w @prism3/studio lint:live-css`, beside its gate)
 *
 * `styles.css` and the generated chrome stylesheet reach every UI bundle as JS strings, so no bundle minifier touched
 * them; #4869 minifies both at build time (`chrome/minify-css.mjs`, whitespace only). Three things are held here:
 *
 *   1. THE BUILD SHIPS THEM MINIFIED. A stub entry is bundled through `chromeCss()`, the plugin every studio entry
 *      carries, with the text loader the real entries use, so what it reads is what the bundles inline. The oracle is
 *      the source file on disk and a plain property of minified CSS: no space after `{` or `;`, no indentation, and a
 *      newline only after a `}` (one top-level rule per line, below) or around a kept comment. Each arm checks the source
 *      first (it must fail the same test), so the arm cannot pass by reading a text that was never spaced.
 *   2. MINIFYING CHANGED NO RULE. Chromium parses the source and the shipped text, and every rule, at every depth,
 *      serializes to the same `cssText`, in the same order. The parser is the browser's, not esbuild's, so the check
 *      is independent of the minifier it checks (docs/34). That equality is what `lint-live-css.mjs`'s sweep needs:
 *      it finds the installed sheet by `styles.css`'s rule count and its first and last rule's `cssText`.
 *   2b. THE CLASS-NAME LAW READS THE SAME RULES. `installStyles` (`src/main.ts`) checks #770 at boot on the shipped
 *      text, finding a top-level class rule as one that starts a line; on a one-line sheet it found none and the app
 *      threw before drawing (every browser suite, on this PR's first verify). Its matcher is restated here, not
 *      imported (docs/34), and run over `styles.css` + the chrome sheet as written and as shipped, in the order
 *      `entry.ts` joins them: the same classes, each with the same property names in its body.
 *   4. THE LIVE-CSS SWEEP SEES THE SHIPPED SHEET (#4894). `lint-live-css.mjs --accept` hands its sweep a fingerprint
 *      (rule count, first and last rule's `cssText`) to recognize the frame that installed `styles.css`, by exact
 *      equality. Read from the source, the first rule (`:root{…}`, custom properties Chromium keeps as written) never
 *      matched a minified frame, and `--accept` refused with "opened no frame carrying". Held exactly, no respelling
 *      allowed: `sweepFingerprint` against this file's own parse of the text a frame installs.
 *   3. A MINIFIER WARNING IS SEEN. A known-broken sheet makes `minifyCss` return a warning, the thing both build paths
 *      fail on by name ([minify]), so a warning cannot pass as an empty list.
 *   5. THE WEB LEAVES OUT ONLY RULES IT CAN'T MATCH (#5565), and the plugin ships every rule. The oracle is not the list the build drops by: the web's real entries are bundled with
 *      both stylesheets blanked, and no class a missing rule needs may be named in that code, whole or as the start of a
 *      name built at run time.
 *
 * Mutations this fails by name (5): `PLUGIN_ONLY` widened to `docs-` → `#5565: the web's own code names no class whose
 * rules it leaves out`; `withoutRules` applied to every build → `#5565: the plugin ships every rule`; never applied →
 * `#5565: the web leaves out at least 200 rules` and `#5563: a release leaves out Remap's rules`; `DEV_ONLY` widened to `p3-re` → `#5563: … and no other`.
 *
 * Mutations this fails by name (1 to 4): `minifyCss` returning its input → `styles.css ships minified` and `the chrome
 * stylesheet ships minified`; the `styles.css` loader removed from `chromeCss()` → `styles.css ships minified`;
 * `minify: true` (syntax as well) in `minifyCss` → `styles.css: Chromium reads the same rules`; `topLevelLines`
 * returning its input → `the class-name law (#770) reads the same top-level class rules`; `sweepFingerprint` reading the
 * source file instead of the shipped text → `the live-css sweep's fingerprint … is exactly the shipped styles.css's`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { boundEvaluates } from './test-bounded.mjs';
import { buildChromeCss, chromeCss } from './chrome/esbuild-plugin.mjs';
import { maintainerProsePlugin, specsChunkExternal, webEntryPoints } from './component-specs-build.mjs';
import { minifyCss } from './chrome/minify-css.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
let failed = 0;
let executed = 0;
const ok = (cond, label, detail = '') => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

const COMMENTS = /\/\*[\s\S]*?\*\//g;
const HAS_COMMENT = /\/\*[\s\S]*?\*\//;
/** The one equivalence the comparison allows, outside strings only: the space around a comma and before a `;` or the
 *  end, and a string's quote style. Chromium keeps a custom property's value, and any value holding a `var()`, as the
 *  text it was given, so minifying respells those (`minify-css.mjs`); parsed, they are the same value. Anything else,
 *  a token, a rule or its order, still differs. */
export const respelled = (cssText) => cssText.split(/("[^"]*"|'[^']*')/).map((part, i) =>
  i % 2 ? `"${part.slice(1, -1)}"` : part.replace(/\s*,\s*/g, ',').replace(/\s+(;|$)/g, '$1')).join('');
/** Where a text is still spaced: a space after `{` or `;`, an indented line, or a newline not after a `}`. A kept
 *  comment is removed with the one newline that sets it on its own lines. */
const spacing = (css) => {
  const code = css.replace(/\n?\/\*[\s\S]*?\*\/\n?/g, '');
  const at = code.search(/[{;]\s|\n\s|[^}]\n/);
  return at < 0 ? null : JSON.stringify(code.slice(Math.max(0, at - 30), at + 30));
};

// 3. The warning arm can fire.
ok(minifyCss('a{color:red}}', 'canary').warnings.some((w) => w.startsWith('canary:1: ')), 'self-check: minifyCss reports a broken sheet as a warning, by where and line');
ok(minifyCss('a { color: red }', 'canary').warnings.length === 0, 'self-check: minifyCss reports no warning on a sound sheet');

ok(respelled("a { font: 'A B', x; b: f(1, 2) ; }") === respelled('a { font: "A B",x; b: f(1,2); }'), 'self-check: a respelling (comma space, trailing space, quote style) compares equal');
ok(respelled('a { content: "x, y"; }') !== respelled('a { content: "x,y"; }') && respelled('a { b: 1 2; }') !== respelled('a { b: 12; }') && respelled('a { b: c; }') !== respelled('a { b: d; }'),
  'self-check: a change inside a string, a merged token or a new value still compares unequal');

// 1. What the bundles inline: a stub entry through the real plugin and loader.
const res = await build({
  stdin: { contents: "import S from './src/styles.css'; import C from 'p3:chrome-css'; globalThis.__shipped = { S, C };", resolveDir: HERE, loader: 'js' },
  bundle: true, format: 'iife', write: false, logLevel: 'silent', loader: { '.css': 'text' }, plugins: [chromeCss()],
});
const shipped = {};
new Function('globalThis', res.outputFiles[0].text)(shipped);
const { S, C } = shipped.__shipped;
// 5. What each host's build ships, and the web's own code with no stylesheet in it.
const sheetFor = async (host, dev) => {
  const b = await build({
    stdin: { contents: "import C from 'p3:chrome-css'; globalThis.__shipped = C;", resolveDir: HERE, loader: 'js' },
    bundle: true, format: 'iife', write: false, logLevel: 'silent', define: { PRISM3_HOST: `'${host}'`, ...(dev === undefined ? {} : { PRISM3_DEV: String(dev) }) }, plugins: [chromeCss()],
  });
  const at = {};
  new Function('globalThis', b.outputFiles[0].text)(at);
  return at.__shipped;
};
const [forWeb, forPlugin, forRelease] = [await sheetFor('web'), await sheetFor('figma', true), await sheetFor('figma', false)];
ok(forPlugin === buildChromeCss().css, '#5565: the plugin ships every rule');
const linesOf = (css) => css.split('\n');
// #5563: Remap is in development builds alone until it can match and apply. `lint-release-bundle.ts` holds that a release
// names none of its classes; here, that nothing else went with them.
const heldBack = linesOf(forPlugin).filter((l) => !new Set(linesOf(forRelease)).has(l));
ok(heldBack.length >= 10, `#5563: a release leaves out Remap's rules (${heldBack.length})`);
ok(heldBack.every((l) => /^[^{]*\.p3-remap/.test(l)) && linesOf(forPlugin).length - linesOf(forRelease).length === heldBack.length,
  '#5563: … and no other', heldBack.filter((l) => !l.includes('p3-remap')).slice(0, 3).join(' '));
const kept = new Set(linesOf(forWeb));
const missing = linesOf(C).filter((l) => !kept.has(l));
ok(missing.length >= 200, `#5565: the web leaves out at least 200 rules (${missing.length})`);
ok(linesOf(C).filter((l) => kept.has(l)).join('\n') === forWeb, '#5565: every other rule ships on the web, unchanged and in order');
const blank = { name: 'no-css', setup(b) {
  b.onResolve({ filter: /^p3:chrome-css$|\.css$/ }, () => ({ path: 'blank', namespace: 'no-css' }));
  b.onLoad({ filter: /.*/, namespace: 'no-css' }, () => ({ contents: '', loader: 'text' }));
} };
const webCode = (await build({
  entryPoints: webEntryPoints(HERE), outdir: join(HERE, 'dist'), bundle: true, format: 'esm', write: false, minify: true, logLevel: 'silent',
  define: { PRISM3_HOST: "'web'", PRISM3_BUILD: "'test'", PRISM3_TEST_HOOKS: 'false', PRISM3_NETWORK: 'true' }, plugins: [blank, specsChunkExternal(), maintainerProsePlugin],
})).outputFiles.map((f) => f.text).join('\n');
const named = new Set(webCode.match(/p3-[\w-]+/g) ?? []);
const starts = [...named].filter((n) => n.endsWith('-'));
ok(named.size >= 300 && !webCode.includes('.p3-frame{'), `control: the web's own code names at least 300 classes, and holds no stylesheet (${named.size})`);
// A selector is safe to leave out when one class it needs can't be drawn. `:is()` and `:not()` offer or refuse, so they need nothing.
const need = (sel) => { let s = sel; for (let was = ''; was !== s;) { was = s; s = s.replace(/:[\w-]+\([^()]*\)/g, ''); } return s.split(',').map((x) => x.match(/p3-[\w-]+/g) ?? []); };
const drawable = (c) => named.has(c) || starts.some((n) => c.startsWith(n));
const wrong = missing.filter((l) => need(l.slice(0, l.indexOf('{'))).some((cs) => cs.every(drawable)));
ok(!wrong.length, "#5565: the web's own code names no class whose rules it leaves out", wrong.slice(0, 4).join(' '));

const source = readFileSync(join(HERE, 'src/styles.css'), 'utf8');
const written = buildChromeCss({ minify: false });
ok(written.css !== null, 'control: buildChromeCss({ minify: false }) returns the sheet as written', written.errors.slice(0, 3).join('; '));
const chromeWritten = written.css ?? '';

ok(spacing(source) !== null, 'control: styles.css as written is spaced (the minified test can fail on it)');
ok(typeof S === 'string' && spacing(S) === null && !HAS_COMMENT.test(S), '#4869: styles.css ships minified: no comment, no space between tokens', `first spacing at ${spacing(S ?? '')}`);
ok(typeof S === 'string' && S.length < source.length * 0.6, `styles.css ships at under 60% of its source bytes (${S?.length} of ${source.length})`);
ok(spacing(chromeWritten) !== null, 'control: the chrome stylesheet as written is spaced (the minified test can fail on it)');
ok(typeof C === 'string' && spacing(C) === null, '#4869: the chrome stylesheet ships minified: no space between tokens outside its comments', `first spacing at ${spacing(C ?? '')}`);
const comments = (t) => t.match(COMMENTS) ?? [];
ok(typeof C === 'string' && comments(C).length === 3 && JSON.stringify(comments(C)) === JSON.stringify(comments(chromeWritten)),
  '#4869: the chrome stylesheet keeps its header and its font and icon license notices word for word', `${comments(C ?? '').length} comments shipped`);

// 2b. The #770 law's top-level matcher, restated from `installStyles` (src/main.ts): comments removed, then a run of
// whole `.class` selectors at a line start, followed by `{`. Classes, each with the property names its body declares.
const lawReads = (css) => {
  const owns = new Map();
  for (const m of css.replace(COMMENTS, '').matchAll(/^((?:\.[a-z][a-z0-9-]*\s*,\s*)*\.[a-z][a-z0-9-]*)\s*\{([^}]*)\}/gm)) {
    for (const sel of m[1].split(',')) owns.set(sel.trim().slice(1), m[2].split(';').map((d) => d.split(':')[0].trim()).filter(Boolean).join(','));
  }
  return owns;
};
{
  const [want, got] = [lawReads(`${source}\n${chromeWritten}`), lawReads(`${S}\n${C}`)];
  const lost = [...want.keys()].filter((k) => !got.has(k)), gained = [...got.keys()].filter((k) => !want.has(k));
  const moved = [...want.keys()].filter((k) => got.has(k) && got.get(k) !== want.get(k));
  ok(want.size >= 20, `control: the law's matcher reads at least 20 top-level class rules from the sheets as written (${want.size})`);
  ok(!lost.length && !moved.length, `#4869: the class-name law (#770) reads every top-level class rule it read from the source, with the same properties, in the shipped text (${want.size} of ${got.size})`,
    `lost ${lost.slice(0, 5).join(' ')} · changed ${moved.slice(0, 5).join(' ')}`);
  // A gain widens the boot check, never narrows it: a top-level rule the source wrote after another on the same line
  // (`.sg-g3{…}.sg-g5{…}`), which the law could not see there and does now.
  const sourceText = `${source}\n${chromeWritten}`.replace(COMMENTS, '');
  const unexplained = gained.filter((k) => !new RegExp(`\\}[ \\t]*\\.${k}\\s*[{,]`).test(sourceText));
  ok(!unexplained.length, `each rule the law gains followed another rule on its source line (${gained.join(', ') || 'none'})`, `unexplained: ${unexplained.join(' ')}`);
}

// 2. Chromium reads the same rules from each pair.
const browser = await chromium.launch();
try {
  await boundEvaluates(browser, { ms: 60000, where: () => 'the shipped-CSS parse' });
  const page = await browser.newPage();
  const read = (text) => page.evaluate((t) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(t);
    const out = [];
    const walk = (list, depth) => { for (const r of list) { out.push(`${depth}|${r.cssText}`); if (r.cssRules) walk(r.cssRules, depth + 1); } };
    walk(sheet.cssRules, 0);
    return out;
  }, text);
  for (const [name, a, b, floor] of [['styles.css', source, S, 300], ['the chrome stylesheet', chromeWritten, C, 1000]]) {
    const [want, got] = [await read(a), await read(b ?? '')];
    const diff = want.findIndex((r, i) => respelled(r) !== respelled(got[i] ?? ''));
    const respelt = want.filter((r, i) => r !== got[i]).length;
    ok(want.length >= floor, `control: Chromium reads at least ${floor} rules from ${name} as written (${want.length})`);
    ok(want.length === got.length && diff < 0, `#4869: ${name}: Chromium reads the same rules, in order, each to the same cssText, from the shipped text as from the source (${respelt} respelled only)`,
      `${want.length} rules written, ${got.length} shipped; first difference at ${diff}: ${JSON.stringify(want[diff])?.slice(0, 160)} vs ${JSON.stringify(got[diff])?.slice(0, 160)}`);
  }
  // 4. The live-css sweep recognizes the sheet a frame installs (#4894). `live-css-sweep.mjs` finds the frame by exact
  // `cssText` equality of `sweepFingerprint`'s rule count, first and last rule against the frame's sheet. The bundle
  // side is read here, by this file's own walk, from the text `entry.ts` installs (`${STYLE}\n${CHROME}`, styles.css
  // first), so the arm compares what the sweep expects with what a frame carries, and nothing the sweep computes.
  const { sweepFingerprint } = await import('./lint-live-css.mjs');
  const expected = await sweepFingerprint(source);
  const top = (await read(S ?? '')).filter((r) => r.startsWith('0|')).map((r) => r.slice(2));
  const frame = (await read(`${S}\n${C}`)).filter((r) => r.startsWith('0|')).map((r) => r.slice(2));
  ok(top.length >= 300 && frame.length > top.length, `control: the shipped styles.css has at least 300 top-level rules, and the installed sheet more (${top.length}, ${frame.length})`);
  const same = expected.n === top.length && expected.first === top[0] && expected.last === top[top.length - 1]
    && expected.first === frame[0] && expected.last === frame[expected.n - 1];
  ok(same, `#4894: the live-css sweep's fingerprint (rule count, first and last rule) is exactly the shipped styles.css's, as a frame installs it (${expected.n} rules)`,
    `expected n=${expected.n} first=${JSON.stringify(expected.first).slice(0, 120)} · shipped n=${top.length} first=${JSON.stringify(top[0]).slice(0, 120)} · last equal: ${expected.last === top[top.length - 1]}`);
} finally { await browser.close(); }

console.log(`\n${executed - failed}/${executed} shipped-CSS assertions passed.`);
if (failed) process.exit(1);
