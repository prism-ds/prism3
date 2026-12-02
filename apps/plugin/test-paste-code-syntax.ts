/**
 * #4741 — the CLI paste path writes each variable's WEB code syntax, as Apply Theme does since #4667.
 *
 * `packages/engine/materialise-to-figma.ts` prints the plugin-JS payloads an MCP session pastes into `figma_execute`.
 * Until #4741 none of them called `setVariableCodeSyntax`, so a file themed that way handed Figma's own MCP each
 * variable's path as a CSS variable no stylesheet defines, while the same brand applied by the plugin carried the
 * shipped `var(--pds3-…)` name. The rows the payloads read (`write-plan.ts`) already carried it; the payloads dropped it.
 *
 * WHAT THIS RUNS. The paste path's real payloads (`palette`, `color-create`, `dims-create`, `font-vars`,
 * `motion-vars`, every chunk), executed as `figma_execute` runs them, into the shared file model (`file-shim.ts`),
 * whose `setVariableCodeSyntax` holds the host's rules. Then the plugin's Apply Theme executors over the SAME plans
 * (`variablePlans`, the committed `out/figma/<brand>/` tree) into a second file.
 *
 * THE EXPECTED SIDE (`docs/34`).
 *   · The first arm is literal: the house brand's counts (857 variables, 815 with a shipped name, the 42 without that
 *     #4667 measured and the owner left unnamed, Q1 A) and a handful of names, typed here. Neither writer is consulted.
 *   · The agreement arm reads its expected value from the PLUGIN's file, never from the paste path's payloads or plan
 *     rows: the paste path is the subject, so it cannot also be the reference.
 */
import { passPayloads, variablePlans } from '@prism3/engine/harness';
import { applyWritePlan, applyFloatPlan, applyVarCollectionPlan } from './src/write-figma';
import { FileShim } from './file-shim';

let pass = 0, fail = 0;
const ok = (cond: boolean, label: string): void => {
  if (cond) { pass++; console.log(`  ✓ ${label}`); } else { fail++; console.log(`  ✗ ${label}`); }
};

const AsyncFn = Object.getPrototypeOf(async () => {}).constructor;
/** The variable passes, in `ORDER`'s relative order. Spelled here: a pass dropped from this list is a pass not measured. */
const VARIABLE_PASSES = ['palette', 'color-create', 'dims-create', 'font-vars', 'motion-vars'];
/** Every brand with a committed `out/figma` tree — the trees `variablePlans` reads. */
const BRANDS = ['prism3', 'ref-legacy', 'aurora', 'ref-standard', 'harbor'];

type Report = { codeSyntax?: number; misses?: string[]; collections?: Report[] };
const paste = async (f: FileShim, brand: string): Promise<Report[]> => {
  const out: Report[] = [];
  for (const name of VARIABLE_PASSES) for (const js of passPayloads(brand, name)) {
    const r = await new AsyncFn('figma', js)(f);
    // `dims-create` returns one report per collection; `font-vars` and `motion-vars` nest theirs under `collections`.
    out.push(...(Array.isArray(r) ? r : [r]));
  }
  return out;
};
const applyTheme = async (f: FileShim, brand: string): Promise<void> => {
  const { plan, floats, fonts, motion } = variablePlans(brand);
  // Apply Theme's variable order (`apply-theme.ts`): colour, floats, font, motion.
  await applyWritePlan(plan, f.variables);
  await applyFloatPlan(floats, f.variables);
  await applyVarCollectionPlan(fonts, f.variables);
  await applyVarCollectionPlan(motion, f.variables);
};
const webOf = (f: FileShim): Map<string, string | null> => new Map(f.vars.map((v: any) => [v.name, v.codeSyntax?.WEB ?? null]));

const main = async () => {
  console.log('#4741 — the paste path stamps the house brand as #4667 counted it (literal)');
  {
    const f = new FileShim();
    let reports: Report[] = [];
    try { reports = await paste(f, 'prism3'); } catch (e) { ok(false, `#4741 the prism3 variable payloads run — one THREW: ${(e as Error).message}`); }
    const web = webOf(f);
    const withWeb = [...web.values()].filter(Boolean).length;
    ok(web.size === 857 && withWeb === 815 && web.size - withWeb === 42,
      `#4741 prism3: the paste path leaves 857 variables, 815 with a WEB code syntax and the 42 without a shipped name with none (got ${web.size}, ${withWeb} with, ${web.size - withWeb} without)`);
    // The 42, by family (#4667's progress note): the layout grid's 3, the 14 font cut names, the 21 fluid sizes, the 4 springs.
    const none = [...web].filter(([, w]) => !w).map(([n]) => n);
    const fam = (re: RegExp) => none.filter((n) => re.test(n)).length;
    ok(fam(/^pds3\/grid\//) === 3 && fam(/^pds3\/core\/font\/style\//) === 14 && fam(/^pds3\/font-fluid\//) === 21 && fam(/^pds3\/motion\/spring\//) === 4,
      `#4741 prism3: the 42 without are 3 grid, 14 font style, 21 fluid font and 4 spring variables (got ${fam(/^pds3\/grid\//)}, ${fam(/^pds3\/core\/font\/style\//)}, ${fam(/^pds3\/font-fluid\//)}, ${fam(/^pds3\/motion\/spring\//)})`);
    const NAMED: [string, string | null][] = [
      ['pds3/color/background/primary', 'var(--pds3-color-background-primary)'],   // color-create
      ['pds3/core/palette/white', 'var(--pds3-core-palette-white)'],               // palette
      ['pds3/space/100', 'var(--pds3-space-100)'],                                 // dims-create
      ['pds3/radius/sm', 'var(--pds3-radius-sm)'],                                 // dims-create
      ['pds3/motion/duration-ms/40', 'var(--pds3-motion-duration-ms-40)'],         // motion-vars, TIMING
      ['pds3/grid/columns', null],
      ['pds3/motion/spring/snappy', null],
      ['pds3/core/font/style/body/default', null],                                 // font-vars
    ];
    const off = NAMED.filter(([n, w]) => !web.has(n) || web.get(n) !== w).map(([n, w]) => `${n}: want ${w}, got ${web.has(n) ? web.get(n) : 'ABSENT'}`);
    ok(off.length === 0, `#4741 prism3: ${NAMED.length} variables typed here hold exactly their code syntax, or none, one per pass that writes variables${off.length ? ` — ${off.join('; ')}` : ''}`);
    // A font-vars row with a shipped name, so that pass is held to writing one and not only to leaving one out.
    const fontStamped = [...web].filter(([n, w]) => /^pds3\/core\/font\/(family|size|weight)/.test(n) && w === `var(--${n.split('/').join('-')})`).length;
    ok(fontStamped > 0, `#4741 prism3: font-vars stamps its shipped font primitives (${fontStamped} family, size and weight variables)`);
    const flat = reports.flatMap((r) => (r.collections ? r.collections : [r]));
    const reported = flat.reduce((s, r) => s + (r.codeSyntax ?? 0), 0);
    const misses = reports.flatMap((r) => r.misses ?? []);
    ok(reported === 815 && misses.length === 0,
      `#4741 prism3: the payloads REPORT 815 code syntaxes stamped and no miss, so a pasting agent can verify the write (reported ${reported}, ${misses.length} misses${misses.length ? `: ${misses.slice(0, 3).join('; ')}` : ''})`);
    // #4667, Q of 2026-11-30: the code name goes in the code syntax field, never into the description.
    const codeNamed = f.vars.filter((v: any) => String(v.description ?? '').includes(`--${String(v.name).split('/').join('-')}`)).map((v: any) => v.name);
    ok(f.vars.length > 0 && codeNamed.length === 0,
      `#4741 prism3: none of the ${f.vars.length} pasted descriptions carries the variable's own code name${codeNamed.length ? ` — ${codeNamed.slice(0, 3).join('; ')}` : ''}`);
  }

  console.log('#4741 — the paste path and Apply Theme agree, variable by variable (expected from the plugin)');
  for (const brand of BRANDS) {
    const plugin = new FileShim();
    const pasted = new FileShim();
    try {
      await applyTheme(plugin, brand);
      await paste(pasted, brand);
    } catch (e) {
      ok(false, `#4741 ${brand}: Apply Theme and the paste payloads run — one THREW: ${(e as Error).message}`);
      continue;
    }
    const want = webOf(plugin), got = webOf(pasted);
    const off = [...new Set([...want.keys(), ...got.keys()])].sort().filter((n) => want.get(n) !== got.get(n))
      .map((n) => `${n}: Apply Theme ${want.has(n) ? want.get(n) : 'ABSENT'}, paste ${got.has(n) ? got.get(n) : 'ABSENT'}`);
    const stamped = [...want.values()].filter(Boolean).length;
    ok(stamped > 0 && off.length === 0,
      `#4741 ${brand}: each of Apply Theme's ${want.size} variables holds the same WEB code syntax after the paste path (${stamped} with one)${off.length ? ` — ${off.length} differ: ${off.slice(0, 3).join('; ')}` : ''}`);
  }

  console.log('#4741 — the paste path keeps writeCodeSyntax\'s rules');
  {
    // A HOST REFUSAL IS RECORDED BY NAME, NEVER THROWN: one refused write costs one name, not the rest of the pass.
    const f = new FileShim();
    const REFUSED = 'pds3/color/background/primary';
    const create = f.createVariable.bind(f);
    (f as any).createVariable = (name: string, col: any, type: any) => {
      const v = create(name, col, type);
      if (name === REFUSED) v.setVariableCodeSyntax = () => { throw new Error('refused'); };
      return v;
    };
    let reports: Report[] = [];
    let threw = '';
    try { reports = await paste(f, 'prism3'); } catch (e) { threw = (e as Error).message; }
    const misses = reports.flatMap((r) => r.misses ?? []);
    const after = webOf(f);
    ok(!threw && misses.length === 1 && misses[0] === `code syntax ${REFUSED}` && after.get('pds3/color/background/secondary') === 'var(--pds3-color-background-secondary)',
      `#4741 a refused write is the one miss 'code syntax ${REFUSED}', and the pass goes on to the next variable (${threw ? `THREW: ${threw}` : `misses ${JSON.stringify(misses)}`})`);

    // A code syntax a designer set on a variable Prism3 ships no name for is theirs: the paste neither clears it nor
    // overwrites it. And a second paste over a stamped file writes nothing it already holds.
    const g = new FileShim();
    await paste(g, 'prism3');
    const own = g.vars.find((v: any) => v.name === 'pds3/grid/columns');
    own?.setVariableCodeSyntax('WEB', 'var(--designer-own)');
    let writes = 0;
    for (const v of g.vars) {
      const set = v.setVariableCodeSyntax.bind(v);
      v.setVariableCodeSyntax = (p: string, w: string) => { writes++; set(p, w); };
    }
    await paste(g, 'prism3');
    ok(!!own && own.codeSyntax.WEB === 'var(--designer-own)' && writes === 0,
      `#4741 a re-paste keeps a designer's own code syntax on an unshipped variable and rewrites none it already holds (grid/columns ${own ? own.codeSyntax.WEB : 'ABSENT'}, ${writes} writes)`);
  }

  console.log(`\n${pass} passed, ${fail} failed — ${pass + fail} assertions executed`);
  if (fail) process.exit(1);
};
main();
