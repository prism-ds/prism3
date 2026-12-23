/**
 * THE CODE IN "USE THE TOKENS IN AN APP" RUNS (#5981) — part of `npm run -w @prism3/tokens check:shadcn`.
 *
 * `docs/public/guides/use-tokens-in-an-app.md` is what a developer copies from. This takes every code block out of the
 * guide as written and runs it in an empty folder, as `mcp-test.ts` runs the calls in `llms.txt`:
 *
 *   [COMMANDS]  the guide's commands are the ones typed below, each either run here or named as one that downloads from
 *               npm or GitHub, which a required check doesn't do. A new command fails until it is on one list.
 *   [CSS]       the command line, on a brand like one started in Studio, writes the file the guide names, and the guide's
 *               stylesheet uses only names that file sets in light and in dark.
 *   [BUILD]     the guide's Style Dictionary script, run by plain node, writes both files the guide names, dark differs
 *               from light, and each sets every name the stylesheet uses.
 *   [TAILWIND]  the guide's stylesheet compiles in the stock Tailwind CLI, every class in its component gets a rule, and
 *               the theme's dark colors are in the result.
 *   [SHADCN]    the registry item exists under the guide's name, and is a theme with light and dark colors.
 *
 * INDEPENDENCE (docs/34). The commands, file names and what each route must give are typed here. The code is the guide's.
 *
 * Mutations this fails by name: `--css` misspelled in the guide → `[COMMANDS]`; `--acme-size-md-height` misspelled in the
 * guide's stylesheet → `[CSS] … --acme-size-md-heigth`; `include` dropped from the guide's script → `[BUILD]`;
 * the engine's Tailwind theme losing its `--color-…` names → `[TAILWIND] bg-primary has no rule`.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const GUIDE = join(REPO, 'docs/public/guides/use-tokens-in-an-app.md');

let failed = 0;
let run = 0;
const ok = (cond, label, detail = '') => {
  run++;
  console.log(`  ${cond ? '✓' : '✗'} ${label}${cond || !detail ? '' : `\n      ${detail}`}`);
  if (!cond) failed++;
  return cond;
};

const guide = readFileSync(GUIDE, 'utf8');
/** The section under `## <title>`, and its code blocks of one language. */
const blocks = (title, lang) => {
  const section = guide.split(/^## /m).find((s) => s.startsWith(`${title}\n`)) ?? '';
  return [...section.matchAll(/^```(\w+)\n([\s\S]*?)\n```$/gm)].filter((m) => m[1] === lang).map((m) => m[2]);
};

const CLI = 'npx tsx packages/engine/cli.ts ../untitled.design.md --out ../tokens --css';
const BUILD = 'node build-tokens.mjs';
const RUN_HERE = [CLI, BUILD];
/** Each downloads, or starts a server, so none is run here. They were run by hand for #5981. */
const NOT_RUN = [
  'npx shadcn@latest init --template vite --base radix --preset nova --name my-app --no-monorepo', 'cd my-app',
  'npx shadcn@latest add ./untitled.shadcn.registry-item.json', 'npm run dev',
  'npm create vite@latest my-app -- --template react-ts', 'cd my-app', 'npm install',
  'npm install tailwindcss @tailwindcss/vite',
  'git clone https://github.com/prism-ds/prism3.git', 'cd prism3', 'npm ci',
  'npm install --save-dev style-dictionary',
  'npm install @fontsource/inter',
];
const commands = [...guide.matchAll(/^```bash\n([\s\S]*?)\n```$/gm)].flatMap((m) => m[1].split('\n'));
const sorted = (a) => JSON.stringify([...a].sort());
const extra = commands.filter((c) => !RUN_HERE.includes(c) && !NOT_RUN.includes(c));
console.log('The code in "Use the tokens in an app" runs (#5981)');
ok(sorted(commands) === sorted([...RUN_HERE, ...NOT_RUN]), `[COMMANDS] the guide's ${commands.length} commands are the ${RUN_HERE.length} run here and the ${NOT_RUN.length} listed`,
  `not listed: ${extra.join(' · ') || 'none'}; missing: ${RUN_HERE.filter((c) => !commands.includes(c)).join(' · ') || 'none'}`);

const work = mkdtempSync(join(realpathSync(tmpdir()), 'p3-guide-'));
process.on('exit', () => rmSync(work, { recursive: true, force: true }));
const sh = (command, cwd) => spawnSync(command, { shell: true, cwd, encoding: 'utf8' });
const read = (file) => { try { return readFileSync(file, 'utf8'); } catch { return ''; } };
const tail = (r) => `${r.stdout}${r.stderr}`.trim().slice(-500);
/** The names a stylesheet sets inside the block a selector opens. */
const namesIn = (css, selector) => {
  const at = css.indexOf(`${selector} {`);
  return new Map(at < 0 ? [] : [...css.slice(at, css.indexOf('\n}', at)).matchAll(/^\s*(--[\w-]+): ([^;]+);/gm)].map((m) => [m[1], m[2]]));
};

// A brand as Studio's Start makes one, named and with Dark on: the id stays `untitled`, the namespace is the reader's.
writeFileSync(join(work, 'untitled.design.md'), '---\nid: untitled\nroot: acme\nmodes: [light, dark]\nprimary: { l: 0.52, c: 0.25, h: 280 }\nneutral: { hue: 280, chroma: 0.006 }\nname: Acme\n---\n');

/* ── Plain CSS ── */
// The guide's `..` is the folder beside the clone. This checkout's own `..` is not ours to write to, so it is `work`.
const cli = sh(CLI.replaceAll('../', `${work}/`), REPO);
const plain = read(join(work, 'tokens/css/untitled.css'));
ok(cli.status === 0 && plain.length > 0, `[CSS] ${CLI} writes tokens/css/untitled.css`, tail(cli));
ok(cli.stdout.trim().split('\n').pop().endsWith('tokens/css/untitled.css'), '[CSS] the last line it prints names the file');
const [sheet = ''] = blocks('Plain CSS', 'css');
const used = [...new Set([...sheet.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))];
ok(used.length >= 9, `[CSS] the guide's stylesheet uses ${used.length} tokens (floor 9)`);
const missingFrom = (names) => used.filter((n) => !names.has(n)).join(', ');
for (const selector of [':root, [data-theme="light"]', '[data-theme="dark"]']) {
  const gone = missingFrom(namesIn(plain, selector));
  ok(!gone, `[CSS] ${selector} sets every name the guide's stylesheet uses`, `missing ${gone}`);
}

/* ── Your own build ── */
const app = join(work, 'app');
mkdirSync(join(app, 'tokens'), { recursive: true });
symlinkSync(join(REPO, 'node_modules'), join(app, 'node_modules'));
for (const f of ['untitled.base.tokens.json', 'untitled.dark.overlay.tokens.json']) {
  if (ok(existsSync(join(work, 'tokens', f)) && guide.includes(`\`${f}\``), `[BUILD] ${f} is written, and the guide's table names it`)) copyFileSync(join(work, 'tokens', f), join(app, 'tokens', f));
}
writeFileSync(join(app, 'build-tokens.mjs'), blocks('Your own build', 'js')[0] ?? 'process.exit(1)');
const built = sh(BUILD, app);
ok(built.status === 0 && ['light', 'dark'].every((m) => built.stdout.includes(`src/tokens/${m}.css`)), `[BUILD] ${BUILD} lists src/tokens/light.css and src/tokens/dark.css`, tail(built));
const light = namesIn(read(join(app, 'src/tokens/light.css')), ':root');
const dark = namesIn(read(join(app, 'src/tokens/dark.css')), '[data-theme="dark"]');
for (const [mode, names] of [['light', light], ['dark', dark]]) ok(!missingFrom(names), `[BUILD] ${mode}.css sets every name the guide's stylesheet uses`, `missing ${missingFrom(names)}`);
const ground = '--acme-color-background-primary';
ok(light.has(ground) && light.get(ground) !== dark.get(ground), `[BUILD] the page's color differs in dark (${light.get(ground)}, ${dark.get(ground)})`);

/* ── shadcn/ui and Tailwind ── */
const webThemes = sh(`npx tsx packages/engine/cli.ts ${work}/untitled.design.md --out ${work}/web --shadcn --tailwind`, REPO);
ok(webThemes.status === 0, '[SHADCN] [TAILWIND] the web themes are written', tail(webThemes));
// Studio's Export names each file with the format; the command line puts each format in its own folder (`export-settings.ts`).
const item = JSON.parse(read(join(work, 'web/shadcn/untitled.registry-item.json')) || '{}');
ok(item.type === 'registry:theme' && !!item.cssVars?.light?.primary && item.cssVars.light.primary !== item.cssVars.dark?.primary, '[SHADCN] the registry item is a theme whose primary color differs in dark');

const [tailwindSheet = ''] = blocks('Tailwind', 'css');
const [component = ''] = blocks('Tailwind', 'tsx');
mkdirSync(join(app, 'tw'));
cpSync(join(work, 'web/tailwind/untitled.theme.css'), join(app, 'tw/untitled.tailwind.theme.css'));
writeFileSync(join(app, 'tw/index.css'), tailwindSheet);
writeFileSync(join(app, 'tw/App.tsx'), component);
const require = createRequire(import.meta.url);
const tailwind = join(dirname(require.resolve('@tailwindcss/cli/package.json')), 'dist/index.mjs');
const compiled = sh(`"${process.execPath}" "${tailwind}" -i tw/index.css -o tw/out.css`, app);
const css = read(join(app, 'tw/out.css'));
ok(compiled.status === 0 && css.length > 0, "[TAILWIND] the guide's stylesheet compiles", tail(compiled));
const classes = (component.match(/className="([^"]+)"/g) ?? []).flatMap((c) => c.slice(11, -1).split(' '));
ok(classes.length >= 9, `[TAILWIND] the guide's component uses ${classes.length} classes (floor 9)`);
for (const c of classes) ok(css.includes(`.${c} {`), `[TAILWIND] ${c} has ${css.includes(`.${c} {`) ? 'a' : 'no'} rule`);
ok(namesIn(css, '.dark').has('--primary'), '[TAILWIND] class="dark" sets the brand\'s dark colors');

console.log(`\n${run - failed}/${run} passed`);
process.exit(failed || run < 25 ? 1 : 0);
