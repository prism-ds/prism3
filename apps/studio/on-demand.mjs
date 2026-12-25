/**
 * THE WEB'S ON-DEMAND FILES (#4869): a part of Studio that `dist/main.js` leaves out and fetches when a page needs it.
 *
 * WHAT IT DOES. Each part in `PARTS` has its own file beside `main.js`. That file holds the part's own modules (`own`) and
 * nothing else: whatever else it uses, it imports from `main.js`, which is already running. So there is one store, one DOM
 * helper and one engine, no code is sent twice, and `main.js` never waits on a shared file. (`component-specs.js`, #3429,
 * shares nothing with the page, so it stays a bundle of its own.)
 *
 * HOW. The part is bundled first, with each module outside `own` left as an import. Those imports say which names the page
 * must lend, so nobody keeps a list: `src/web-entry.ts` gets one export for each, under a short name. A name the page's
 * module doesn't have stops the build.
 *
 * A PAGE LEFT OPEN OVER A DEPLOY has the old `main.js` and would fetch the new part. The two agree on one more name, made
 * from the part's own text (`seal`), so a part from another build fails to load, and Start says so, rather than running
 * against names that have moved.
 *
 * ONE COPY OF EACH MODULE. A module only a part uses belongs in its `own`. Left out, it is bundled into `main.js`, and takes a
 * second copy of whatever it imports from `own` with it, so the two halves of a page would each keep their own state. The
 * build stops there and names the module (`heldTwice`).
 *
 * WEB ONLY. The plugin has one offline file and bundles every part (`apps/plugin/src/ui/on-demand-parts.ts`).
 */
import { build as esbuild } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
const ENTRY = resolve(HERE, 'src/web-entry.ts');

/** The one module that loads the parts. */
const LOADER = 'apps/studio/src/web-on-demand.ts';
/** Each part: its file, the module it starts at, every module it holds, and any of
 *  those `main.js` may hold a copy of too: words and functions that keep nothing between calls. */
export const PARTS = [{
  file: 'start-review.js',
  entry: 'apps/studio/src/shell/start-review-view.ts',
  own: ['apps/studio/src/shell/start-review-view.ts', 'apps/studio/src/state/start-review.ts', 'packages/engine/file-seed.ts', 'packages/engine/file-review.ts'],
  twice: ['apps/studio/src/state/start-review.ts'],
}, {
  file: 'motion.js',
  entry: 'apps/studio/src/domains/motion-page.ts',
  own: [...['domains/motion-page', 'domains/motion', 'domains/motion-wall', 'domains/motion-reference', 'domains/motion-tracks', 'preview/motion', 'preview/motion-context', 'preview/sections/motion-stage',
    'preview/sections/motion-curves', 'preview/sections/duration-ramp', 'preview/sections/springs',
    'state/motion-input', 'state/motion-view', 'state/motion-default', 'state/track-input', 'state/curve-input', 'state/feel-input',
    'ui/motion-words'].map((m) => `apps/studio/src/${m}.ts`)],
}];
/** Read through, never held: the engine's public door and the preview sections', which only pass names on. */
const DOORS = ['packages/engine/index.ts', 'apps/studio/src/preview/sections/index.ts'];

/** Each part's borrowed names start with a letter of its own, since `main.js` exports them all. */
const PREFIX = 'abcdefgh';

const pathOf = (p) => relative(REPO, p).split('\\').join('/');
const LENT = 'p3-lent:';
const LENT_IMPORT = /\bimport\s*\{([^}]*)\}\s*from\s*"p3-lent:([^"]+)"/g;

/** One part, bundled: its text, the exports `main.js` owes it, and the files it was made from. */
export const bundlePart = async (part, options = {}) => {
  const inside = new Set([...part.own, ...DOORS]);
  const lend = {
    name: 'p3-lent',
    setup(b) {
      b.onResolve({ filter: /.*/ }, async (args) => {
        if (args.pluginData === 'asked' || args.kind === 'entry-point') return undefined;
        const at = await b.resolve(args.path, { kind: args.kind, importer: args.importer, resolveDir: args.resolveDir, pluginData: 'asked' });
        if (at.errors.length || inside.has(pathOf(at.path))) return at;
        return { path: LENT + pathOf(at.path), external: true, sideEffects: false };
      });
    },
  };
  const out = await esbuild({
    entryPoints: [resolve(REPO, part.entry)], outfile: resolve(HERE, 'dist', part.file), bundle: true, format: 'esm', write: false, metafile: true,
    minify: options.minify, define: options.define, sourcemap: 'inline', logLevel: 'silent', plugins: [lend],
  });
  // Once more over the result, since only then does esbuild drop the names the engine's door passes on and the part never uses.
  const lean = await esbuild({
    stdin: { contents: out.outputFiles[0].text, loader: 'js', resolveDir: HERE, sourcefile: part.file }, outfile: resolve(HERE, 'dist', part.file), bundle: true, format: 'esm',
    write: false, minify: options.minify, sourcemap: 'inline', logLevel: 'silent',
    plugins: [{ name: 'p3-lent', setup(b) { b.onResolve({ filter: /^p3-lent:/ }, ({ path }) => ({ path, external: true, sideEffects: false })); } }],
  });
  const names = new Map();   // "module name" → its short name on main.js
  const short = (module, name) => {
    const key = `${module} ${name}`;
    if (!names.has(key)) names.set(key, `$${PREFIX[PARTS.indexOf(part)]}${names.size}`);
    return names.get(key);
  };
  const text = lean.outputFiles[0].text.replace(LENT_IMPORT, (_, list, module) => {
    const borrowed = list.split(',').map((x) => x.trim()).filter(Boolean).map((x) => {
      const [name, , as = name] = x.split(/\s+/);
      return `${short(module, name)} as ${as}`;
    });
    return `import{${borrowed.join(',')}}from"./main.js"`;
  });
  const [code] = text.split('\n//# sourceMappingURL=');
  const at = code.indexOf(`"${LENT}`);
  if (at >= 0) throw new Error(`${part.file}: an import from the page this build can't lend: ${code.slice(at - 60, at + 100)}`);
  const seal = `$${createHash('sha256').update(code).update([...names.keys()].join()).digest('hex').slice(0, 12)}`;
  const lent = [...names].map(([key, as]) => {
    const [module, name] = key.split(' ');
    return `export { ${name} as ${as} } from ${JSON.stringify(resolve(REPO, module))};`;
  });
  return {
    contents: `import{${seal}}from"./main.js";if(!${seal})throw 0;${text}`,   // read, so no build drops the import
    exports: [...lent, `export const ${seal} = 1;`].join('\n'),
    files: Object.keys(out.metafile.inputs).map((f) => resolve(process.cwd(), f)),
  };
};

/** The modules `main.js` holds that a part holds too, each as a build error. */
const heldTwice = (metafile) => {
  const main = Object.values(metafile.outputs).find((o) => o.entryPoint && resolve(process.cwd(), o.entryPoint) === ENTRY);
  const held = new Set(Object.entries(main?.inputs ?? {}).filter(([, i]) => i.bytesInOutput > 0).map(([f]) => pathOf(resolve(process.cwd(), f))));
  const users = (m) => Object.entries(metafile.inputs).filter(([f, i]) => held.has(pathOf(resolve(process.cwd(), f))) && i.imports.some((x) => pathOf(resolve(process.cwd(), x.path)) === m)).map(([f]) => pathOf(resolve(process.cwd(), f)));
  return PARTS.flatMap((p) => p.own.filter((m) => held.has(m) && !p.twice?.includes(m)).map((m) => ({
    text: `${m} is in main.js and in ${p.file}, so the page would run two copies of it. Add what imports it to the part's \`own\` in on-demand.mjs, or import it through its slot: ${users(m).join(', ')}`,
  })));
};

/** The esbuild plugin for every web build. */
export const onDemand = () => ({
  name: 'p3-on-demand',
  setup(b) {
    const made = new Map();
    b.initialOptions.metafile = true;
    b.onEnd((r) => ({ errors: r.metafile ? heldTwice(r.metafile) : [] }));
    b.onStart(async () => { for (const p of PARTS) made.set(p.entry, await bundlePart(p, b.initialOptions)); });
    b.onResolve({ filter: /.*/ }, (args) => {
      if (args.kind === 'entry-point') {
        const part = PARTS.find((p) => resolve(args.path) === resolve(REPO, p.entry));
        return part ? { path: part.entry, namespace: 'p3-part' } : undefined;
      }
      if (args.namespace === 'p3-part') return { path: './main.js', external: true };
      const part = args.kind === 'dynamic-import' && pathOf(args.importer) === LOADER && PARTS.find((p) => resolve(args.resolveDir, args.path).replace(/\.js$/, '.ts') === resolve(REPO, p.entry));
      return part ? { path: `./${part.file}`, external: true } : undefined;
    });
    b.onLoad({ filter: /.*/, namespace: 'p3-part' }, ({ path }) => ({ contents: made.get(path).contents, loader: 'js', resolveDir: HERE, watchFiles: made.get(path).files }));
    b.onLoad({ filter: /[\\/]src[\\/]web-entry\.ts$/ }, ({ path }) => {
      if (path !== ENTRY) return undefined;
      const parts = [...made.values()];
      return { contents: [readFileSync(path, 'utf8'), ...parts.map((m) => m.exports)].join('\n'), loader: 'ts', watchFiles: parts.flatMap((m) => m.files) };
    });
  },
});

/** The parts' entry points, for `webEntryPoints`, and the files they write. */
export const partEntryPoints = () => PARTS.map((p) => ({ in: resolve(REPO, p.entry), out: p.file.replace(/\.js$/, '') }));
export const PART_FILES = PARTS.map((p) => p.file);
