/**
 * THE MAIN THREAD WRITES THE SAME THEME WITHOUT THE TOKEN PROSE (#5783) — `drop-token-prose.mjs`.
 *
 *   npx tsx apps/plugin/test-token-prose-drop.ts
 *
 *   readers/…  no module `main.js` bundles reads a token's description, except the ones that write them.
 *   same/…     every plan Apply projects is byte-equal with the whole engine and the slim one, for each example brand and
 *              for settings that reach the other branches; and a refused brand is refused in the same words.
 *   refused/…  a brand with a value that isn't a number is refused as the whole engine refuses it: by the plans, for every
 *              number the brand can hold; and, for the values that were once applied, through the two bundled main threads,
 *              by the panel's Apply Theme and by an agent's, with nothing written, and by the paste scripts.
 *   cut/…      the slim theme is the whole one, its notes included, and the slim tree differs in its descriptions alone.
 *
 * INDEPENDENCE (docs/34): the reference is the engine imported here; the subject is what esbuild writes through the plugin.
 * `refused/` also types, by hand, the fields only a theme note refuses, and asks the whole engine to refuse each, so two
 * engines that both applied a malformed brand would fail.
 * `readers/` asks the type checker where each name is declared, over the files esbuild put in the real main entry's bundle.
 * That `build.mjs` uses the plugin is `lint-bundle-prose.ts` arm E, over the built `dist/main.js`.
 *
 * BY-NAME MUTATIONS (each proven red, then restored):
 *   - `rr.description` read in a main-thread module → `readers/none`, naming the file and line;
 *   - `$value` added to the emptied names → `same/plans`;
 *   - `theme-brand.ts` back in the step, its `notes.push(…)` dropped → `refused/plans`, `refused/panel`, `refused/agent`,
 *     each naming the field and what was sent.
 */
import { build } from 'esbuild';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { EXAMPLE_BRANDS_JSON, brandTheme, buildTree, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { themeScripts } from './mcp-paste';
import { themePlans } from './src/apply-theme';
import { dropTokenProsePlugin } from './drop-token-prose.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`); }
};

const common = {
  absWorkingDir: REPO, bundle: true, write: false, target: 'es2020', logLevel: 'silent',
  define: { PRISM3_BUILD: '"test"', PRISM3_DEV: 'true', PRISM3_NETWORK: 'true' },
} as const;
const plugins = [dropTokenProsePlugin];
const mainEntry = { ...common, entryPoints: ['apps/plugin/src/main.ts'], format: 'iife', outfile: 'main.js' } as const;
const [main, wholeMain, engine] = await Promise.all([
  build({ ...mainEntry, plugins, metafile: true }),
  build(mainEntry),
  build({ ...common, plugins, format: 'esm', stdin: { resolveDir: HERE, loader: 'ts', contents: `
    export { brandTheme, buildTree } from '@prism3/engine';
    export { themePlans } from './src/apply-theme';` } }),
]);

console.log('\nreaders: who reads a description on the main thread');
const PROSE = ['description', '$description'];
/** The DTCG tree and its overlay pass the prose along. Of the overlay, the main bundle holds only what names the CSS variables. */
const WRITERS = ['packages/engine/tree.ts', 'packages/engine/emit-dtcg-overlay.ts'];
/** Where the prose is declared. */
const DECLARED = /^packages\/engine\/(modes|tree|theme-types|theme-brand)\.ts$/;
const inBundle = Object.entries(Object.values(main.metafile!.outputs)[0].inputs).filter(([f, x]) => /\.ts$/.test(f) && x.bytesInOutput > 0).map(([f]) => resolve(REPO, f));
const config = ts.getParsedCommandLineOfConfigFile(resolve(HERE, 'tsconfig.main.json'), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (d) => { throw new Error(String(d.messageText)); } })!;
const program = ts.createProgram([...inBundle, ...config.fileNames.filter((f) => f.endsWith('.d.ts'))], config.options);
const checker = program.getTypeChecker();
const rel = (f: string): string => relative(REPO, f);
const reads: string[] = [];
let writers = 0;
for (const file of inBundle) {
  const sf = program.getSourceFile(file)!;
  const visit = (n: ts.Node): void => {
    const name = ts.isPropertyAccessExpression(n) ? n.name
      : ts.isBindingElement(n) && ts.isObjectBindingPattern(n.parent) ? (n.propertyName ?? n.name) : undefined;
    if (name && PROSE.includes(name.getText(sf))) {
      const symbol = ts.isPropertyAccessExpression(n) ? checker.getSymbolAtLocation(name) : checker.getTypeAtLocation(n.parent).getProperty(name.getText(sf));
      const from = symbol?.declarations?.map((d) => rel(d.getSourceFile().fileName)) ?? [];
      // The token tree is untyped, so `$description` counts wherever it is read.
      if (name.getText(sf) === '$description' || from.some((f) => DECLARED.test(f))) {
        if (WRITERS.includes(rel(file))) writers++;
        else reads.push(`${rel(file)}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1} ${n.getText(sf)}`);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}
ok(writers >= 5 && inBundle.length > 100, `readers/the token tree is seen passing them along (${writers} times), so a read can be seen`);
ok(reads.length === 0, 'readers/none', `${reads.join('; ')}. main.js holds these empty: read figma-description.ts, or keep the text in drop-token-prose.mjs`);

type Side = { brandTheme: typeof brandTheme; buildTree: typeof buildTree; themePlans: typeof themePlans };
const slim = await import(`data:text/javascript;base64,${Buffer.from(engine.outputFiles[0].text).toString('base64')}`) as Side;
const full: Side = { brandTheme, buildTree, themePlans };

const examples = Object.entries(EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>);
const base = examples[0][1];
/** Settings that take the branches the example brands leave alone. */
const settings: [string, Partial<BrandInput>][] = [
  ['wireframe', { modes: ['light', 'dark', 'wireframe'] } as Partial<BrandInput>],
  ['compact', { density: 'compact' } as Partial<BrandInput>],
  ['no wash', { outlineInteraction: 'none' } as Partial<BrandInput>],
  ['neutral wash', { outlineInteraction: 'overlay-neutral' } as Partial<BrandInput>],
  ['opaque fill', { outlineInteraction: 'opaque-fill' } as Partial<BrandInput>],
  ['strict contrast', { strictInteractiveContrast: true } as Partial<BrandInput>],
  ['subtle inks', { statusSubtleInks: true } as Partial<BrandInput>],
];
const brands: [string, BrandInput][] = [...examples, ...settings.map(([n, s]): [string, BrandInput] => [n, { ...base, ...s }])];
/** The plans it projects, or the words it refuses in. The theme they were built from is `cut/theme`'s. */
const outcome = (f: () => object): string => { try { return JSON.stringify({ ...f(), theme: undefined }); } catch (e) { return `refused: ${(e as Error).message}`; } };
const firstDiff = (a: string, b: string): string => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return `…${a.slice(Math.max(0, i - 60), i + 60)}… became …${b.slice(Math.max(0, i - 60), i + 60)}…`; };

console.log('\nsame: what Apply writes');
const seen = new Set<string>();
const repeats: string[] = [];
for (const [name, input] of brands) {
  const [a, b] = [outcome(() => full.themePlans(input)), outcome(() => slim.themePlans(input))];
  if (seen.has(a)) repeats.push(name);
  seen.add(a);
  ok(!a.startsWith('refused') && a.length > 100_000, `same/${name} projects`, a.slice(0, 200));
  ok(a === b, `same/plans, ${name}, ${a.length} characters`, a === b ? '' : firstDiff(a, b));
}
ok(seen.size === brands.length, 'same/each brand and setting projects differently, so each is its own case', `${repeats.join(', ')} repeats another`);
const refused: [string, unknown][] = [
  ['an unknown surface palette', { ...base, surfaces: { light: { base: { palette: 'no-such-palette', step: 100 } } } }],
  ['an override of an unknown role', { ...base, overrides: { light: { 'no.such.role': { palette: 'neutral', step: 500 } } } }],
  ['no brand color', { ...base, primary: undefined }],
];
for (const [name, input] of refused) {
  const [a, b] = [outcome(() => full.themePlans(input as BrandInput)), outcome(() => slim.themePlans(input as BrandInput))];
  ok(a.startsWith('refused') && a === b, `same/refused, ${name}`, `${a.slice(0, 200)} | ${b.slice(0, 200)}`);
}

console.log('\nrefused: a value that is not a number (#5783)');
type Path = (string | number)[];
const harbor = structuredClone(examples.find(([n]) => n === 'harbor')![1]) as BrandInput;
/** A brand that sets every number the engine formats into a note, most of which the example brands leave out. No pinned
 *  colors: the pin check refuses a malformed primary in its own words first, so a lost note would not show. */
const numbers = {
  ...harbor,
  neutral: { hue: 65, chroma: 0.006, anchor: { l: 0.6, c: 0.004, h: 65 } },
  brandColors: [{ name: 'accent', oklch: { l: 0.55, c: 0.15, h: 235 } }],
  status: { ...harbor.status, info: { l: 0.55, c: 0.14, h: 240, chroma: 0.14 } },
  radiusScale: 1, baseMd: 4,
  shadow: { softness: 1.2, tint: { hue: 65, amount: 0.4 } },
  layout: { breakpoints: [0, 640, 1024], columns: 12, containerMax: 1280, containerNarrow: 720 },
  // Harbor's own page is a word, off-white (#5976), so its tint and a page set by number are given here.
  surfaces: { light: { base: 'off-white', tint: 0.01 }, dark: { base: 900 } },
  typography: { ...harbor.typography, titleFloor: 18, captionFloor: 10, sizeFloor: 8, weightRoles: { strong: 700 }, responsive: { fluid: true, minViewport: 360, maxViewport: 1440 } },
} as BrandInput;
/** The fields a note alone refused, typed here: the review's two first. */
const NOTED = ['status.success.h', 'primary.h', 'primary.l', 'brandColors.0.oklch.h', 'brandColors.0.oklch.l', 'status.warning.h', 'status.danger.h', 'status.info.h'];
const SENT: [string, (v: unknown) => unknown][] = [['as text', String], ['as null', () => null], ['missing', () => undefined], ['as an object', () => ({})]];
const at = (o: unknown, p: Path): unknown => p.reduce<unknown>((v, k) => (v as Record<string, unknown>)[k], o);
const sent = (p: Path, how: (v: unknown) => unknown): BrandInput => {
  const b = structuredClone(numbers);
  (at(b, p.slice(0, -1)) as Record<string, unknown>)[p[p.length - 1]] = how(at(b, p));
  return b;
};
const paths: Path[] = [];
const collectNumbers = (v: unknown, p: Path): void => {
  if (typeof v === 'number') paths.push(p);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) collectNumbers(x, [...p, k]);
};
collectNumbers(numbers, []);
ok(!outcome(() => full.themePlans(numbers)).startsWith('refused') && NOTED.every((f) => paths.some((p) => p.join('.') === f)), `refused/premise: the brand is applied as it stands, and holds every field listed (${paths.length} numbers)`);
for (const p of paths) {
  const field = p.join('.');
  const wrong = SENT.flatMap(([how, f]) => {
    const input = sent(p, f);
    const [a, b] = [outcome(() => full.themePlans(input)), outcome(() => slim.themePlans(input))];
    const applied = NOTED.includes(field) && !a.startsWith('refused') ? ['the whole engine applies it'] : [];
    return [...applied, ...(a === b ? [] : [`${a.slice(0, 90)} became ${b.slice(0, 90)}`])].map((w) => `${how}: ${w}`);
  });
  ok(wrong.length === 0, `refused/plans, ${field}, sent ${SENT.map(([how]) => how).join(', ')}`, wrong.join('; '));
}

/** One bundled main thread on a file of its own. */
const thread = (code: string) => {
  const file = new FileShim();
  file.faces = [...new Map(full.themePlans(numbers).textPlan.map((r) => [`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle }])).values()];
  const posted: Record<string, unknown>[] = [];
  let versions = 0;
  const ui = { postMessage: (m: Record<string, unknown>) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined };
  Object.defineProperty(file, 'root', { value: { ...file.root, name: 'refused file', type: 'DOCUMENT', children: [], findAllWithCriteria: () => [], findAll: () => [], getPluginData: () => '', setPluginData: () => undefined } });
  Object.assign(file, {
    ui, showUI: () => undefined, on: () => undefined, getNodeByIdAsync: async () => null, loadAllPagesAsync: async () => undefined,
    clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined }, saveVersionHistoryAsync: async () => ({ id: `v${++versions}` }),
  });
  new Function('figma', '__html__', 'console', code)(file, '', { ...console, log: () => undefined, info: () => undefined, warn: () => undefined, error: () => undefined });
  const send = async (msg: unknown, type: string): Promise<Record<string, unknown>> => {
    posted.length = 0;
    ui.onmessage!(msg);
    for (const t0 = Date.now(); Date.now() - t0 < 60_000; await new Promise((r) => setTimeout(r, 2))) {
      const m = posted.find((x) => x.type === type || x.type === 'refused');
      if (m) return m;
    }
    return { type: 'none', why: `no ${type} in 60 s` };
  };
  /** Everything an apply leaves in the file, and the versions it saved. */
  const written = (): string => JSON.stringify([file.collections.length, file.vars.length, Object.values(file.styles).map((s) => s.length), versions, Object.keys(file.rootRecord()).filter((k) => !/agent/i.test(k))]);
  return { send, written, post: (m: unknown): void => ui.onmessage!(m) };
};
const said = (m: Record<string, unknown>): string => JSON.stringify(m, (k, v) => (/^(at|startedAt|finishedAt|issuedAt|durationMs|ms)$/.test(k) ? undefined : v));
const threads = { whole: thread(wholeMain.outputFiles[0].text), slim: thread(main.outputFiles[0].text) };
const agent = (id: string, input: BrandInput) => ({ type: 'agent-command', command: { v: 1, id, cmd: 'apply-theme', args: { input: JSON.parse(JSON.stringify(input)) }, issuedAt: '2026-12-22T00:00:00.000Z' } });
for (const t of Object.values(threads)) t.post({ type: 'agent-link', on: true });
for (const field of NOTED) for (const [how, f] of SENT.slice(0, 3)) {
  const input = sent(paths.find((p) => p.join('.') === field)!, f);
  const why = outcome(() => full.themePlans(input)).replace('refused: ', '');
  const id = `${field}-${how.replace(/ /g, '-')}`;
  for (const [by, msg, type] of [['panel', { type: 'apply-theme', input }, 'apply-result'], ['agent', agent(id, input), 'agent-result']] as const) {
    const files = (): string => `${threads.whole.written()} and ${threads.slim.written()}`;
    const before = files();
    const [a, b] = [said(await threads.whole.send(msg, type)), said(await threads.slim.send(msg, type))];
    const clean = files() === before;
    ok(a === b && a.includes(JSON.stringify(why).slice(1, -1)) && !a.includes('✓') && clean, `refused/${by}, ${field} ${how}: the same words, and nothing written`, `${a.slice(0, 260)} became ${b.slice(0, 260)}; the two files hold ${files()}, from ${before}`);
  }
  const paste = outcome(() => themeScripts(input));
  ok(paste === `refused: ${why}`, `refused/paste, ${field} ${how}: no script is made`, paste.slice(0, 200));
}
// The threads do write a brand that is right, so an untouched file above means refused.
for (const [n, t] of Object.entries(threads)) {
  const before = t.written();
  const r = await t.send({ type: 'apply-theme', input: numbers }, 'apply-result');
  ok(r.ok === true && t.written() !== before, `refused/control, the ${n} main thread applies the brand as it stands`, `${said(r).slice(0, 300)} ${t.written()}`);
}

console.log('\ncut: what is gone');
const without = (drop: readonly string[]) => (k: string, v: unknown): unknown => (drop.includes(k) ? undefined : v);
for (const [name, input] of examples) {
  const [ft, st] = [full.brandTheme(input), slim.brandTheme(input)];
  ok(ft.notes.length > 5 && JSON.stringify(ft) === JSON.stringify(st), `cut/theme, ${name}: nothing, its ${ft.notes.length} notes included`);
  const tree = (s: Side, t: typeof ft): string => JSON.stringify(s.buildTree(t).tree, without(['$description', 'description']));
  ok(tree(full, ft) === tree(slim, st), `cut/tree, ${name}: the descriptions and nothing else`);
}

if (failed) { console.error(`\n✗ ${failed} of ${executed} failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);
process.exit(0); // the two main threads keep their timers
