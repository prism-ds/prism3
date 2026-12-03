/**
 * EJECTION, BOTH MODES (#3408, plan item 3; owner decisions Q32 A and Q84 A): build a standalone client OUTSIDE the
 * repo, with the brand's tokens and all three POC components (button, text field, password field) in both delivery
 * forms (plain HTML/CSS and the custom elements), check that it builds clean and renders, and measure what it cost
 * and what it still points at.
 *
 *   npx tsx tools/poc-ejection/eject.ts --mode package      (install every package from `npm pack` tarballs)
 *   npx tsx tools/poc-ejection/eject.ts --mode source       (copy the component source in; the tokens stay a tarball)
 *   npx tsx tools/poc-ejection/eject.ts --mode <m> --keep   (leave the client in $TMPDIR and print where)
 *   npx tsx tools/poc-ejection/eject.ts --mode <m> --plant file-link|engine-import|repo-url|multiline-import   (a planted leak)
 *   npx tsx tools/poc-ejection/eject.ts --self-test         (the counter and the summary line, on planted fixtures)
 *
 * WHAT IT MEASURES, per mode:
 *   - the STEPS a client takes, each a command it runs or a file it writes by hand, in order;
 *   - the WALL-CLOCK seconds from the first step to a built client (the browser check is timed apart);
 *   - the REFERENCES LEFT TO PRISM3, in two counts kept apart (`refs.ts`): (a) references back into the repo or
 *     workspace, and (b) `@prism3/*` package names;
 *   - HOW AN UPSTREAM CHANGE ARRIVES: for each piece, the channel the client has (a package version it can bump, the
 *     version its copies carry in their provenance line, or none). A measurement only, until #3411 is built.
 *
 * WHICH COUNT IS SCORED is owner decision D1 on #3408, answered A (2026-11-23): count (a) is scored, with a target of
 * 0. Count (b), the installed `@prism3/*` names, is the delivery, not a leak: it is reported, not scored.
 *
 * WHAT FAILS (exit 1, so the scorecard's cell reads FAIL with this tool's FAIL line, never a count): a step that
 * fails, a build that warns, a bundle that reads a file outside the client, a render check that fails, or a scored
 * count above 0.
 *
 * THE BUNDLE'S INPUTS (#4471 M1). The client builds with esbuild's `--metafile`, and every input esbuild resolved must
 * lie inside the client folder ("the bundle reads N files outside the client: …"). That measures "builds outside the
 * repo" from what the bundler actually read, so it does not depend on the counter's line regexes: a multi-line import,
 * a `tsconfig` path or an alias into the repo shows here, whatever the counter matches. A `new URL('…', import.meta.url)`
 * does not: esbuild does not read it as an input, so the counter alone carries that form (#4471 S1). A measurement, not
 * a CI gate: it needs the npm registry for Lit and esbuild (the npm cache serves them when warm), and Chromium for the render check.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { localeFreeCompare } from '../../packages/engine/locale-free-order';
import { byKind, countRefs, KIND, readRepo, scanFile, type Count, type Repo } from './refs';
import { isEntry } from '@prism3/engine/harness';

const HERE = import.meta.dirname ?? '';
const REPO = resolve(HERE, '../..');

export type Mode = 'package' | 'source';
/** The `@prism3/*` packages each mode installs, as the plan states them (Q32 A), not read off the client. */
export const DELIVERED: Record<Mode, string[]> = {
  package: ['@prism3/tokens', '@prism3/css', '@prism3/web-components'],
  source: ['@prism3/tokens'],
};
/** The scored count. D1 (#3408) decided it: A, count (a) (2026-11-23). */
export const SCORED: { count: 'a' | 'b'; d1: 'pending' | 'answered' } = { count: 'a', d1: 'answered' };
/** The client's bundler, pinned to the version the repo's lockfile already holds, so a warm npm cache serves it. */
const ESBUILD = '0.24.2';
const PACKAGES: Record<string, string> = {
  '@prism3/tokens': 'packages/tokens', '@prism3/css': 'packages/css', '@prism3/web-components': 'packages/web-components',
};

type Step = { kind: 'command' | 'file'; what: string; seconds: number };
export type Result = {
  mode: Mode; steps: Step[]; seconds: number; checkSeconds: number; count: Count; upstream: string[];
  failure: string | null; client: string;
};

// ------------------------------------------------------------------------------------------------ the run
export const eject = (mode: Mode, opts: { plant?: string; keep?: boolean } = {}): Result => {
  const tmp = mkdtempSync(join(realpathSync(tmpdir()), `prism3-eject-${mode}-`));
  const outside = relative(REPO, tmp);
  const client = join(tmp, 'client');
  const tarballs = join(tmp, 'tarballs');
  const steps: Step[] = [];
  const res: Result = { mode, steps, seconds: 0, checkSeconds: 0, count: { a: [], b: { occurrences: 0, names: [] }, installed: [], scanned: [] }, upstream: [], failure: null, client };
  if (!(outside.startsWith('..') || isAbsolute(outside))) { res.failure = `FAIL eject (${mode}): the client folder ${tmp} is inside the repo`; return res; }
  mkdirSync(client, { recursive: true });
  mkdirSync(tarballs, { recursive: true });

  const t0 = Date.now();
  const cmd = (what: string, argv: string[], cwd: string): string => {
    const s = Date.now();
    const r = spawnSync(argv[0], argv.slice(1), { cwd, encoding: 'utf8', maxBuffer: 1 << 26 });
    steps.push({ kind: 'command', what, seconds: (Date.now() - s) / 1000 });
    if (r.status !== 0) throw new Error(`FAIL eject (${mode}): step "${what}" exited ${r.status}: ${stepError(r.stderr, r.stdout)}`);
    return `${r.stdout ?? ''}\n${r.stderr ?? ''}`;
  };
  const file = (what: string, rel: string, content: string) => {
    const s = Date.now();
    mkdirSync(join(client, rel, '..'), { recursive: true });
    writeFileSync(join(client, rel), content);
    steps.push({ kind: 'file', what, seconds: (Date.now() - s) / 1000 });
  };
  const pack = (name: string): string => {
    const out = cmd(`npm pack ${name}`, ['npm', 'pack', '--json', '--pack-destination', tarballs], resolve(REPO, PACKAGES[name]));
    const json = out.slice(out.indexOf('['), out.lastIndexOf(']') + 1);
    return join(tarballs, JSON.parse(json)[0].filename);
  };
  const npmI = ['--no-audit', '--no-fund', '--prefer-offline'];

  try {
    const tgz = DELIVERED[mode].map(pack);
    file('write package.json', 'package.json', `${JSON.stringify({
      name: 'ejected-client', version: '1.0.0', private: true,
      scripts: { build: 'esbuild src/main.js --bundle --format=iife --outdir=dist --metafile=dist/meta.json --log-level=warning && cp index.html dist/' },
    }, null, 2)}\n`);
    cmd(`npm install ${DELIVERED[mode].join(' ')} (tarballs)`, ['npm', 'install', ...tgz, ...npmI], client);
    if (mode === 'source') {
      const out = cmd('node copy-source.mjs (copy the component source in)', ['node', join(HERE, 'copy-source.mjs'), '--from', REPO, '--to', join(client, 'src', 'prism3')], client);
      const deps: Record<string, string> = JSON.parse(out.trim().split('\n').find((l) => l.startsWith('{')) ?? '{}').dependencies ?? {};
      const specs = Object.entries(deps).map(([n, v]) => `${n}@${v}`);
      if (specs.length) cmd(`npm install ${specs.join(' ')} (the copies' runtime dependencies)`, ['npm', 'install', '--save-exact', ...specs, ...npmI], client);
    }
    cmd(`npm install -D esbuild@${ESBUILD}`, ['npm', 'install', '-D', '--save-exact', `esbuild@${ESBUILD}`, ...npmI], client);
    file('write index.html (both forms of all three components)', 'index.html', readFileSync(join(HERE, 'client', 'index.html'), 'utf8'));
    file('write src/main.js (the entry)', 'src/main.js', readFileSync(join(HERE, 'client', `main.${mode}.js`), 'utf8'));
    if (opts.plant && PRE_BUILD.includes(opts.plant)) plant(opts.plant, client);
    const built = cmd('npm run build', ['npm', 'run', '--silent', 'build'], client);
    // esbuild's own warning marker (`▲ [WARNING]`), not npm's echo of the script, which names `--log-level=warning`.
    const warn = built.split('\n').filter((l) => /\[WARNING\]|▲/.test(l));
    if (warn.length) throw new Error(`FAIL eject (${mode}): the build warns: ${warn[0].trim()}`);
    const far = outsideInputs(client, JSON.parse(readFileSync(join(client, 'dist', 'meta.json'), 'utf8')));
    if (far.length) throw new Error(`FAIL eject (${mode}): ${bundleReadsOutside(far)}`);
    res.seconds = Math.round((Date.now() - t0) / 100) / 10;

    const c0 = Date.now();
    const why = renderCheck(join(client, 'dist', 'index.html'));
    res.checkSeconds = Math.round((Date.now() - c0) / 100) / 10;
    if (why) throw new Error(`FAIL eject (${mode}): the built client ${why}`);

    if (opts.plant && !PRE_BUILD.includes(opts.plant)) plant(opts.plant, client);
    res.count = countRefs(client, readRepo(REPO), DELIVERED[mode]);
    res.upstream = upstream(client, mode);
  } catch (e) {
    res.failure = (e as Error).message.startsWith('FAIL') ? (e as Error).message : `FAIL eject (${mode}): ${(e as Error).message}`;
  } finally {
    if (!opts.keep) rmSync(tmp, { recursive: true, force: true });
  }
  return res;
};

/**
 * The first line that says what went wrong: esbuild's first `✘ [ERROR]` line (its last ones are a hint and a tally,
 * #4471 N3), else npm's first `npm error` line (its last one is the debug-log path, #4471 N1), else the last line of
 * output.
 */
export const stepError = (stderr = '', stdout = ''): string => {
  const lines = `${stderr}\n${stdout}`.split('\n').map((l) => l.trim()).filter(Boolean);
  return lines.find((l) => /^(✘|X) \[ERROR\]/.test(l))
    ?? lines.find((l) => /^npm (error|ERR!)/.test(l) && !/A complete log of this run can be found in/.test(l))
    ?? (stderr || stdout || '').trim().split('\n').slice(-1)[0] ?? '';
};

/**
 * The inputs of an esbuild metafile that resolve outside the client folder, as paths relative to it. esbuild writes
 * input paths relative to its working directory, the client. A namespaced input (`<runtime>`, `(disabled):…`) is no file.
 */
export const outsideInputs = (client: string, meta: { inputs?: Record<string, unknown> }): string[] =>
  Object.keys(meta.inputs ?? {}).filter((i) => !/^[<(]/.test(i))
    .map((i) => resolve(client, i)).filter((p) => { const r = relative(client, p); return r.startsWith('..') || isAbsolute(r); })
    .map((p) => relative(client, p)).sort(localeFreeCompare);

export const bundleReadsOutside = (far: string[]): string =>
  `the bundle reads ${far.length} files outside the client: ${far.slice(0, 5).join(', ')}${far.length > 5 ? `, and ${far.length - 5} more` : ''}`;

/** Plants written into the client before the build, so the build reads them; the rest go in after it, before the count. */
const PRE_BUILD = ['multiline-import'];

/** A leak planted into the client, for the hand mutations the PR body lists. */
const plant = (kind: string, client: string) => {
  if (kind === 'file-link') {
    const pj = JSON.parse(readFileSync(join(client, 'package.json'), 'utf8'));
    pj.dependencies = { ...pj.dependencies, '@prism3/engine': `file:${relative(client, join(REPO, 'packages/engine'))}` };
    writeFileSync(join(client, 'package.json'), JSON.stringify(pj, null, 2));
  } else if (kind === 'engine-import') appendFileSync(join(client, 'src/main.js'), "import '@prism3/engine';\n");
  else if (kind === 'repo-url') appendFileSync(join(client, 'src/main.js'), '// https://github.com/prism-ds/prism3\n');
  else if (kind === 'multiline-import') {
    // Prettier's usual form of an import into the repo: `from` on a line of its own (#4471 M1).
    const into = relative(join(client, 'src'), join(REPO, 'packages/web-components/p3-button.js'));
    appendFileSync(join(client, 'src/main.js'), `import {\n  P3Button,\n} from '${into}';\nconsole.log(P3Button);\n`);
  } else throw new Error(`FAIL eject: unknown --plant ${kind} (file-link, engine-import, repo-url, multiline-import)`);
};

/**
 * How an upstream change reaches each piece: a `@prism3/*` dependency in the client's `package.json` arrives by a
 * package version it can bump. A copied component arrives only if the copies carry their upstream version
 * (`@prism3/<name>@x.y.z`, or a manifest naming it); otherwise the client has no channel at all.
 */
const upstream = (client: string, mode: Mode): string[] => {
  const pj = JSON.parse(readFileSync(join(client, 'package.json'), 'utf8'));
  const deps = Object.keys(pj.dependencies ?? {}).filter((n) => n.startsWith('@prism3/'));
  const out = deps.length ? [`${deps.join(', ')} by package version`] : [];
  if (mode === 'source') {
    const copies = countRefs(join(client, 'src', 'prism3'), { root: '\u0000', topDirs: [], workspaceNames: [], urls: [] }, []).scanned;
    const marked = copies.some((f) => {
      const t = readFileSync(join(client, 'src', 'prism3', f), 'utf8');
      return /@prism3\/[a-z-]+@\d+\.\d+\.\d+/.test(t) || (/"name":\s*"@prism3\//.test(t) && /"version":\s*"\d/.test(t));
    });
    out.push(marked ? 'the copied components by the version their copies carry' : `the copied components by no channel: none of the ${copies.length} copies carries an upstream version (#3411 not built)`);
  }
  return out;
};

/**
 * The built client, opened from disk in Chromium: no script error; each element defined and rendering its markup;
 * the plain HTML password field's script ran (its toggle is shown); and the token CSS applied (the filled HTML button
 * has a solid fill, not the default's, and its background, height and radius equal the element's). Returns why not, or null.
 *
 * Then, under a light and a dark system setting (#4818): the page and the components are in one mode. Each component's
 * text (both forms' field labels) and the page's own heading must reach 4.5:1 against the page's surface. The token CSS
 * follows the system setting, so a page that paints no surface of its own put dark-mode ink on a white page. And the
 * labels must be DRAWN in the brand's web face, read over CDP; the face is read from the engine's emission.
 */
const EMITTED_FONT = (role: string): string => {
  const t = JSON.parse(readFileSync(join(REPO, 'packages', 'engine', 'out', 'prism3.tokens.json'), 'utf8')).pds3.core.font;
  return t.typeface[String(t.family[role].$value).replace(/^\{pds3\.core\.font\.typeface\.|\}$/g, '')].$value;
};
/** The README's `color-scheme` rules (packages/tokens/README.md), written out here: the root's computed value with no
 *  data-theme, and with each kind of data-theme. The page writes them; the token CSS cannot (#4826). */
const PAGE_COLOR_SCHEME: Record<string, string> = { none: 'light dark', dark: 'dark', light: 'light' };
const MODE_TEXT = ['#html-form .p3-field-label__label', 'p3-text-field .p3-field-label__label', 'h1'];
export const renderCheck = (html: string): string | null => {
  const face = EMITTED_FONT('label');
  const script = `
    const { chromium } = require(${JSON.stringify(createRequire(join(REPO, 'package.json')).resolve('playwright'))});
    (async () => {
      const b = await chromium.launch();
      const p = await b.newPage({ colorScheme: 'light' });
      const errors = [];
      p.on('pageerror', (e) => errors.push(String(e)));
      p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await p.goto(${JSON.stringify(pathToFileURL(html).href)});
      await p.waitForLoadState('load');
      const r = await p.evaluate(() => {
        const cs = (el, k) => el ? getComputedStyle(el)[k] : null;
        const plain = document.createElement('button'); document.body.append(plain);
        const hb = document.querySelector('#html-form > button.p3-button');
        const eb = document.querySelector('p3-button button.p3-button');
        const out = {
          defined: ['p3-button', 'p3-text-field', 'p3-password-field'].filter((t) => !customElements.get(t)),
          rendered: ['p3-button button.p3-button', 'p3-text-field input.p3-text-field__entry', 'p3-password-field input.p3-password-field__entry'].filter((s) => !document.querySelector(s)),
          html: ['#html-form > button.p3-button', '#html-form .p3-text-field__entry', '#html-form .p3-password-field__entry'].filter((s) => !document.querySelector(s)),
          toggleShown: !document.querySelector('#html-form .p3-password-field__toggle').hidden,
          // Filled is a solid fill from a token: with no token CSS the var() is invalid and the fill computes transparent.
          styled: cs(hb, 'backgroundColor') !== cs(plain, 'backgroundColor') && cs(hb, 'backgroundColor') !== 'rgba(0, 0, 0, 0)',
          agree: ['backgroundColor', 'height', 'borderTopLeftRadius'].filter((k) => cs(hb, k) !== cs(eb, k)),
        };
        plain.remove();
        return out;
      });
      // The face the labels are drawn in, read over CDP. CSS.enable on a file: page logs its own "Unsafe attempt to
      // load URL" as it re-reads the stylesheets, so the page's errors are the ones logged before it.
      await p.evaluate(() => document.fonts.ready);
      p.removeAllListeners('console');
      const cdp = await p.context().newCDPSession(p);
      await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
      const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
      r.faces = [];
      for (const sel of ['#html-form .p3-field-label__label', 'p3-text-field .p3-field-label__label']) {
        const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
        const fonts = nodeId ? (await cdp.send('CSS.getPlatformFontsForNode', { nodeId })).fonts.sort((x, y) => y.glyphCount - x.glyphCount) : [];
        r.faces.push({ sel, font: fonts[0] || null });
      }
      // One mode: each text against the page's surface, light and dark.
      r.modes = {};
      for (const scheme of ['light', 'dark']) {
        const q = await b.newPage({ colorScheme: scheme });
        await q.goto(${JSON.stringify(pathToFileURL(html).href)});
        await q.waitForLoadState('load');
        r.modes[scheme] = await q.evaluate((sels) => {
          const cv = document.createElement('canvas'); cv.width = cv.height = 1;
          const ctx = cv.getContext('2d', { willReadFrequently: true });
          const rgb = (c, under) => { ctx.clearRect(0, 0, 1, 1); if (under) { ctx.fillStyle = under; ctx.fillRect(0, 0, 1, 1); } ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
          const lum = (c) => { const [R, G, B] = c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * R + 0.7152 * G + 0.0722 * B; };
          const root = getComputedStyle(document.documentElement);
          // A root that paints nothing shows the canvas, which is dark only where the page set a dark color-scheme:
          // read it from the Canvas system color, as the root's color-scheme resolves it.
          const probe = document.createElement('div'); probe.style.backgroundColor = 'Canvas'; document.documentElement.append(probe);
          const canvas = getComputedStyle(probe).backgroundColor; probe.remove();
          const pageCss = root.backgroundColor === 'rgba(0, 0, 0, 0)' ? canvas : root.backgroundColor;
          const page = rgb(pageCss, 'rgb(255, 255, 255)');
          // The page's color-scheme rules (README): read on the root as computed, then under each data-theme kind.
          const el = document.documentElement, was = el.getAttribute('data-theme');
          const scheme = { none: root.colorScheme };
          for (const t of ['dark', 'light']) { el.setAttribute('data-theme', t); scheme[t] = getComputedStyle(el).colorScheme; }
          if (was === null) el.removeAttribute('data-theme'); else el.setAttribute('data-theme', was);
          return { page: pageCss, scheme, texts: sels.map((sel) => {
            const el = document.querySelector(sel);
            if (!el) return { sel, missing: true };
            const c = getComputedStyle(el).color;
            const a = lum(rgb(c, 'rgb(' + page.join(', ') + ')')), z = lum(page);
            return { sel, color: c, ratio: Math.round(((Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05)) * 100) / 100 };
          }) };
        }, ${JSON.stringify(MODE_TEXT)});
        await q.close();
      }
      await b.close();
      console.log(JSON.stringify({ ...r, errors }));
    })().catch((e) => { console.log(JSON.stringify({ crash: String(e) })); });`;
  const r = spawnSync('node', ['-e', script], { encoding: 'utf8', maxBuffer: 1 << 24 });
  let o: Record<string, unknown>;
  try { o = JSON.parse(r.stdout.trim().split('\n').slice(-1)[0]); } catch { return `could not be opened in Chromium: ${(r.stderr || r.stdout).trim().split('\n')[0]}`; }
  if (o.crash) return `could not be opened in Chromium: ${o.crash}`;
  const list = (k: string) => (o[k] as string[]);
  if (list('errors').length) return `logs a script error: ${list('errors')[0]}`;
  if (list('defined').length) return `does not define ${list('defined').join(', ')}`;
  if (list('rendered').length) return `has an element that renders no markup: ${list('rendered').join(', ')}`;
  if (list('html').length) return `is missing plain HTML: ${list('html').join(', ')}`;
  if (!o.toggleShown) return 'did not run the password field\'s script (its toggle is still hidden)';
  if (!o.styled) return 'is unstyled (the filled HTML button computes a transparent or browser-default background)';
  if (list('agree').length) return `renders the two forms differently: the buttons' ${list('agree').join(', ')}`;
  type SchemeRead = { page: string; scheme: Record<string, string>; texts: { sel: string; missing?: boolean; color?: string; ratio?: number }[] };
  for (const [scheme, m] of Object.entries(o.modes as Record<string, SchemeRead>)) {
    // N1 of the #4821 review: the page's color-scheme rules, as the README gives them, held in every pass (#4826).
    for (const [theme, want] of Object.entries(PAGE_COLOR_SCHEME)) {
      if (m.scheme[theme] !== want) return `does not set the README's color-scheme in the ${scheme}-scheme pass: the root ${theme === 'none' ? 'with no data-theme' : `with data-theme="${theme}"`} computes color-scheme "${m.scheme[theme]}", not "${want}" (#4826)`;
    }
    for (const t of m.texts) {
      if (t.missing) return `has no ${t.sel} to read in the ${scheme}-scheme pass`;
      if (t.ratio! < 4.5) return `mixes modes in the ${scheme}-scheme pass: ${t.sel} is ${t.color} on the page's ${m.page}, ${t.ratio}:1, so the page and the components are not in one mode (#4818)`;
    }
  }
  for (const f of o.faces as { sel: string; font: { familyName: string; isCustomFont: boolean } | null }[]) {
    if (!f.font || f.font.familyName !== face || !f.font.isCustomFont) {
      return `does not draw the brand's web face: ${f.sel} is drawn in ${f.font ? `"${f.font.familyName}" (${f.font.isCustomFont ? 'a web font' : 'a face installed on this machine'})` : 'no font'}, not ${face} (#4818)`;
    }
  }
  return null;
};

// ------------------------------------------------------------------------------------------------ the summary line
/** The line the scorecard reads. A failure is its own line; otherwise OK, or FAIL when the scored count is above 0. */
export const summarize = (r: Pick<Result, 'mode' | 'steps' | 'seconds' | 'count' | 'upstream' | 'failure'>): string => {
  if (r.failure) return r.failure;
  const a = r.count.a.length;
  const commands = r.steps.filter((s) => s.kind === 'command').length;
  const d1 = SCORED.d1 === 'pending' ? 'D1 pending, scoring option A' : `per D1 ${SCORED.count.toUpperCase()}`;
  // Most wanted first, so a cut line keeps it: the steps and time, the upstream channel, then the other count.
  const rest = [
    `${r.steps.length} steps (${commands} commands, ${r.steps.length - commands} files written), ${r.seconds}s`,
    `upstream: ${r.upstream.join('; ')}`,
    ...(SCORED.count === 'b' ? [`count (a): ${a}`] : []),
    `count (b), @prism3 names: ${r.count.b.occurrences} occurrences of ${r.count.b.names.length} (${r.count.b.names.join(', ') || 'none'})`,
  ].join('; ');
  const scored = SCORED.count === 'a' ? a : r.count.b.occurrences;
  if (scored > 0) {
    return SCORED.count === 'a'
      ? `FAIL eject (${r.mode}): count (a) is ${a} references back into prism3, target 0 (${d1}): ${byKind(r.count.a)}; ${rest}`
      : `FAIL eject (${r.mode}): count (b) is ${scored}, target 0 (${d1}); ${rest}`;
  }
  return `OK eject (${r.mode}): ${scored} references back into prism3; scored: count (${SCORED.count}), ${d1}; ${rest}`;
};

// ------------------------------------------------------------------------------------------------ self-test
const fixture = (files: Record<string, string>): string => {
  const d = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-eject-fixture-'));
  for (const [p, t] of Object.entries(files)) { mkdirSync(join(d, p, '..'), { recursive: true }); writeFileSync(join(d, p), t); }
  return d;
};
const clean = (d: string): Record<string, string> => ({
  'package.json': JSON.stringify({ name: 'x', dependencies: { '@prism3/tokens': `file:${join(d, '..', 'outside.tgz')}`, '@prism3/css': 'file:../prism3-css-0.0.0.tgz' } }, null, 2),
  'src/main.js': "import '@prism3/tokens/prism3.css';\nimport '@prism3/css/button.css';\nimport './local.js';\n// see packages/nope-not-a-dir/x.ts, a path that names no file in the repo\n",
  'src/local.js': 'export {};\n',
  'node_modules/@prism3/css/button.css': '/* GENERATED by packages/css/generate.ts */\n',
  'dist/main.js': '// https://github.com/prism-ds/prism3 and packages/css/generate.ts, build output, not scanned\n',
});
const planted = (kind: string, d: string): [string, string] => {
  const into = relative(join(d, 'src'), join(REPO, 'packages/css/button.css'));
  return ({
    [KIND.link]: ['package.json', JSON.stringify({ name: 'x', dependencies: { '@prism3/engine': `file:${relative(d, join(REPO, 'packages/engine'))}` } })],
    [KIND.workspace]: ['package.json', JSON.stringify({ name: 'x', dependencies: { '@prism3/tokens': 'workspace:*' } })],
    [KIND.undelivered]: ['src/main.js', "import { generate } from '@prism3/engine';\n"],
    [KIND.pathInto]: ['src/main.js', `import '${into}';\n`],
    [KIND.absolute]: ['src/main.js', `// built from ${REPO}\n`],
    [KIND.repoPath]: ['src/main.js', '/* GENERATED by packages/css/generate.ts. Do not edit. */\n'],
    [KIND.url]: ['src/main.js', '// https://github.com/prism-ds/prism3/issues/1\n'],
  } as Record<string, [string, string]>)[kind];
};

export const SELF: { name: string; check: () => string | null }[] = [
  { name: 'a clean client counts 0 in (a): an outside tarball link, delivered imports, a path to no repo file; node_modules and dist are not added', check: () => {
    const d = fixture({});
    try {
      for (const [p, t] of Object.entries(clean(d))) { mkdirSync(join(d, p, '..'), { recursive: true }); writeFileSync(join(d, p), t); }
      const c = countRefs(d, readRepo(REPO), DELIVERED.package);
      if (c.a.length) return `counted ${c.a.length}: ${c.a.map((x) => `${x.file}:${x.line} ${x.kind}`).join('; ')}`;
      if (c.installed.length !== 1 || c.installed[0].kind !== KIND.repoPath) return `the installed package's repo path read ${JSON.stringify(c.installed)}, expected one ${KIND.repoPath}`;
      if (c.b.occurrences !== 4 || c.b.names.join() !== '@prism3/css,@prism3/tokens') return `count (b) read ${c.b.occurrences} of ${c.b.names.join()}, expected 4 of @prism3/css,@prism3/tokens`;
      return null;
    } finally { rmSync(d, { recursive: true, force: true }); }
  } },
  ...Object.values(KIND).map((kind) => ({ name: `a planted "${kind}" counts 1 in (a), by that kind`, check: () => {
    const d = fixture({});
    try {
      for (const [p, t] of Object.entries(clean(d))) { mkdirSync(join(d, p, '..'), { recursive: true }); writeFileSync(join(d, p), t); }
      const [p, t] = planted(kind, d);
      writeFileSync(join(d, p), t);
      const c = countRefs(d, readRepo(REPO), DELIVERED.package);
      return c.a.length === 1 && c.a[0].kind === kind ? null : `counted ${c.a.length}: ${c.a.map((x) => `${x.kind} (${x.text})`).join('; ') || 'nothing'}`;
    } finally { rmSync(d, { recursive: true, force: true }); }
  } })),
  // #4471 M1: the specifier forms the line regexes once missed. Each counts exactly 1, by kind, on the line of the specifier.
  ...(() => {
    const into = relative(join('/', 'x', 'src'), join(REPO, 'packages/web-components/p3-button.js'));
    const forms: [string, string, string, number][] = [
      ['a multi-line import {…} from a relative path into the repo', `import {\n  P3Button,\n} from '${into}';\n`, KIND.pathInto, 3],
      ['a multi-line export {…} from a relative path into the repo', `export {\n  P3Button,\n} from '${into}';\n`, KIND.pathInto, 3],
      ['a multi-line import {…} from @prism3/engine', "import {\n  generate,\n} from '@prism3/engine';\n", KIND.undelivered, 3],
      ['a relative new URL(…, import.meta.url) into the repo', `const u = new URL('${into}', import.meta.url);\n`, KIND.pathInto, 1],
      ['a relative new URL(…) into the repo with its string on the next line', `const u = new URL(\n  '${into}',\n  import.meta.url,\n);\n`, KIND.pathInto, 1],
    ];
    return forms.map(([what, text, kind, line]) => ({ name: `${what} counts 1 in (a), by kind`, check: () => {
      const r = scanFile('/x/src/main.js', text, readRepo(REPO), DELIVERED.package, '/x', 'src/main.js');
      return r.a.length === 1 && r.a[0].kind === kind && r.a[0].line === line ? null : `counted ${r.a.length}: ${r.a.map((x) => `${x.line} ${x.kind} (${x.text})`).join('; ') || 'nothing'}`;
    } }));
  })(),
  { name: 'the bundle\'s metafile: an input outside the client is named; inputs inside it, and namespaced ones, are not', check: () => {
    const client = join('/', 'tmp', 'e', 'client');
    const repoFile = relative(client, join(REPO, 'packages/web-components/p3-button.js'));
    const far = outsideInputs(client, { inputs: { 'src/main.js': {}, 'node_modules/lit/index.js': {}, '<runtime>': {}, [repoFile]: {}, '../../../etc/x.js': {} } });
    if (far.join() !== [repoFile, '../../../etc/x.js'].sort(localeFreeCompare).join()) return `named ${JSON.stringify(far)}`;
    if (outsideInputs(client, { inputs: { 'src/main.js': {}, 'node_modules/@prism3/css/button.css': {} } }).length) return 'a clean bundle named an input';
    const line = bundleReadsOutside(far);
    return /^the bundle reads 2 files outside the client: .*packages\/web-components\/p3-button\.js/.test(line) ? null : line;
  } },
  { name: 'a failed npm step quotes npm\'s first error line, not its debug-log path', check: () => {
    const err = 'npm error code ETARGET\nnpm error notarget No matching version found for esbuild@0.0.0-nope.\nnpm error A complete log of this run can be found in: /root/.npm/_logs/x.log\n';
    const got = stepError(err, '');
    if (got !== 'npm error code ETARGET') return `quoted "${got}"`;
    return stepError('', 'just this\n') === 'just this' ? null : 'a non-npm failure lost its last line';
  } },
  { name: 'a build that fails to resolve quotes esbuild\'s first [ERROR] line, not its last hint', check: () => {
    const err = '\u2718 [ERROR] Could not resolve "@prism3/engine"\n\n    src/main.js:14:7:\n      14 \u2502 } from \'@prism3/engine\';\n         \u2575        ~~~~~~~~~~~~~~~~\n\n  You can mark the path "@prism3/engine" as external to exclude it from the bundle, which will remove this error and leave the unresolved path in the bundle.\n\n1 error\n';
    const got = stepError(err, '> client@0.0.0 build\n> esbuild src/main.js --bundle\n');
    return got === '\u2718 [ERROR] Could not resolve "@prism3/engine"' ? null : `quoted "${got}"`;
  } },
  { name: 'in source mode an import of @prism3/css is a package the client was not given', check: () => {
    const repo = readRepo(REPO);
    const r = scanFile('/x/src/main.js', "import '@prism3/css/button.css';\nimport '@prism3/tokens/prism3.css';\n", repo, DELIVERED.source, '/x', 'src/main.js');
    return r.a.length === 1 && r.a[0].kind === KIND.undelivered && r.a[0].line === 1 ? null : JSON.stringify(r.a);
  } },
  { name: 'a usage example in a comment is a mention, in (b), not an import in (a)', check: () => {
    const text = "/*\n *   <script src=\"@prism3/css/password-field.js\" defer></script>\n */\n//   import '@prism3/engine';\n";
    const r = scanFile('/x/src/a.js', text, readRepo(REPO), DELIVERED.source, '/x', 'src/a.js');
    return r.a.length === 0 && r.b.length === 2 ? null : `(a) ${JSON.stringify(r.a)}, (b) ${r.b.length}`;
  } },
  { name: 'the counter knows the repo from the repo: its folders, its workspaces and its URL', check: () => {
    const r: Repo = readRepo(REPO);
    const miss = [['packages', r.topDirs], ['@prism3/engine', r.workspaceNames], ['@prism3/css', r.workspaceNames], ['prism-ds/prism3', r.urls]].filter(([x, l]) => !(l as string[]).includes(x as string));
    return miss.length ? `missing: ${miss.map(([x]) => x).join(', ')}` : null;
  } },
  { name: 'a scored count above 0 is a FAIL line that names each kind, never an OK count', check: () => {
    const ref = { file: 'package.json', line: 3, kind: KIND.link, text: 'file:../prism3/packages/engine' };
    const base = { mode: 'package' as Mode, steps: [{ kind: 'command' as const, what: 'x', seconds: 1 }], seconds: 9, upstream: ['x by package version'], failure: null };
    const bad = summarize({ ...base, count: { a: [ref], b: { occurrences: 4, names: ['@prism3/css'] }, installed: [], scanned: [] } });
    const good = summarize({ ...base, count: { a: [], b: { occurrences: 4, names: ['@prism3/css'] }, installed: [], scanned: [] } });
    if (!/^FAIL eject \(package\): count \(a\) is 1 references back into prism3, target 0 .*file: or link: into the repo ×1/.test(bad)) return `with one reference: ${bad}`;
    if (!/^OK eject \(package\): 0 references back into prism3; scored: count \(a\)/.test(good)) return `with none: ${good}`;
    if (/D1 pending/.test(bad + good)) return `D1 is answered (A), but the line says "D1 pending": ${good}`;
    return null;
  } },
  // Owner decision 3 on #4471 (2026-11-23): the copy script replaces a copy's "GENERATED by packages/…" header with a
  // provenance line. #4494: the whole copy, not just that line, names no repo path (the CSS header's "Markup contract:
  // packages/css/README.md" was the five left). Run against the real packages: the expectation comes from the sources
  // (which files open with that header, which of their lines the counter flags) and from the counter, never from the
  // copy script's own patterns.
  { name: 'source mode\'s copies open with a provenance line naming the package and version, and name no repo path', check: () => {
    const to = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-eject-copies-'));
    try {
      const r = spawnSync('node', [join(HERE, 'copy-source.mjs'), '--from', REPO, '--to', to], { encoding: 'utf8' });
      if (r.status !== 0) return `the copy script exited ${r.status}: ${stepError(r.stderr, r.stdout)}`;
      const repo = readRepo(REPO);
      const bad: string[] = [];
      let headed = 0;
      for (const [dest, dir] of [['css', 'packages/css'], ['web-components', 'packages/web-components']]) {
        const pj = JSON.parse(readFileSync(join(REPO, dir, 'package.json'), 'utf8'));
        for (const f of (pj.files as string[]).filter((x) => x !== 'README.md')) {
          const src = readFileSync(join(REPO, dir, f), 'utf8');
          const copy = readFileSync(join(to, dest, f), 'utf8');
          if (!/^\W*.*GENERATED by packages\//.test(src.split('\n')[0])) {
            if (copy !== src) bad.push(`${dest}/${f}: has no generated header, but is not byte for byte its source`);
            continue;
          }
          headed++;
          const first = copy.split('\n')[0];
          if (!first.includes(`${pj.name}@${pj.version}`)) bad.push(`${dest}/${f}: its first line names no ${pj.name}@${pj.version}: ${first}`);
          // The header, through the line that ends the stale "do not edit; regenerate" instruction in the source.
          const srcLines = src.split('\n');
          const copyLines = copy.split('\n');
          const end = srcLines.findIndex((l) => /regenerate/i.test(l));
          const head = copyLines.slice(0, copyLines.length - (srcLines.length - end - 1)).join('\n');
          // The whole copy, by the counter: no line of it may point back into the repo.
          const refs = scanFile(join(to, dest, f), copy, repo, DELIVERED.source, to, `${dest}/${f}`).a;
          if (refs.length) bad.push(`${dest}/${f}: the copy still points into the repo: ${refs.map((x) => `line ${x.line}: ${x.kind} (${x.text})`).join('; ')}`);
          if (/GENERATED|do not edit/i.test(head)) bad.push(`${dest}/${f}: its header still says GENERATED or "do not edit": ${head.split('\n')[0]}`);
          // What follows the header is byte for byte its source, except where the counter flags the package's own
          // README path (#4494) in a source line: there, only that span may change, to the package-README phrase, and
          // the text before and after it stays byte for byte. The span comes from the counter, the path from the
          // package's directory, never from the copy script.
          const readme = `${dir}/README.md`;
          const phrase = `the ${pj.name} README`;
          const flagged = new Map<number, string[]>();
          for (const x of scanFile(join(to, dest, f), src, repo, DELIVERED.source, to, `${dest}/${f}`).a) flagged.set(x.line - 1, [...(flagged.get(x.line - 1) ?? []), x.text]);
          const tail = srcLines.slice(end + 1);
          const copyTail = copyLines.slice(copyLines.length - tail.length);
          if (copyLines.length !== 1 + tail.length) bad.push(`${dest}/${f}: the copy has ${copyLines.length} lines, not the provenance line plus the source's ${tail.length} after its header`);
          else tail.forEach((l, i) => {
            const spans = flagged.get(end + 1 + i) ?? [];
            const at = l.indexOf(readme);
            if (spans.length === 1 && spans[0] === readme && at >= 0 && l.indexOf(readme, at + 1) < 0) {
              const want = l.slice(0, at) + phrase + l.slice(at + readme.length);
              if (copyTail[i] !== want) bad.push(`${dest}/${f}: line ${i + 2} changes more than its README path (${readme} to "${phrase}"): want ${JSON.stringify(want)}, got ${JSON.stringify(copyTail[i])}`);
            } else if (copyTail[i] !== l) bad.push(`${dest}/${f}: line ${i + 2} is not byte for byte its source, and the counter flags no README path there`);
          });
        }
      }
      // Represented, not counted: the real packages carry the header, so a run that met none checked nothing.
      if (headed === 0) bad.push('no source opens with a "GENERATED by packages/" header, so nothing was checked');
      return bad.length ? bad.join('; ') : null;
    } finally { rmSync(to, { recursive: true, force: true }); }
  } },
  { name: 'a failed step is the summary line itself, with no count', check: () => {
    const s = summarize({ mode: 'source', steps: [], seconds: 0, upstream: [], failure: 'FAIL eject (source): step "npm run build" exited 1: x', count: { a: [], b: { occurrences: 0, names: [] }, installed: [], scanned: [] } });
    return s === 'FAIL eject (source): step "npm run build" exited 1: x' ? null : s;
  } },
];

// ------------------------------------------------------------------------------------------------ CLI
if (isEntry(import.meta.url)) {
  const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
  if (process.argv.includes('--self-test')) {
    let bad = 0;
    for (const t of SELF) { const why = t.check(); if (why === null) console.log(`OK self-test: ${t.name}`); else { bad++; console.error(`FAIL self-test: ${t.name}: ${why}`); } }
    process.exit(bad ? 1 : 0);
  }
  const mode = arg('--mode') as Mode;
  if (mode !== 'package' && mode !== 'source') { console.error('usage: eject.ts --mode package|source [--keep] [--plant <kind>] | --self-test'); process.exit(2); }
  const r = eject(mode, { plant: arg('--plant'), keep: process.argv.includes('--keep') });
  console.log(`eject (${mode}), client at ${r.client}${process.argv.includes('--keep') ? ' (kept)' : ' (removed)'}`);
  for (const s of r.steps) console.log(`  step: ${s.kind === 'file' ? 'file   ' : 'command'} ${s.what} [${s.seconds.toFixed(1)}s]`);
  if (!r.failure) {
    console.log(`  render check: ${r.checkSeconds}s, outside the timed steps`);
    for (const x of r.count.a) console.log(`  (a) ${x.file}:${x.line} ${x.kind}: ${x.text}`);
    console.log(`  installed packages, not in (a): ${r.count.installed.length} references back into prism3${r.count.installed.length ? ` (${byKind(r.count.installed)})` : ''}`);
    console.log(`  scanned: ${r.count.scanned.length} files the client owns`);
  }
  const line = summarize(r);
  if (line.startsWith('FAIL')) { console.error(line); console.log(line); process.exit(1); }
  console.log(line);
}
