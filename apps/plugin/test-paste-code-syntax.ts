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
 * THE EXPECTED SIDE (`docs/34`). No count in this file is a number a token-adding PR must raise (#5181): a PR that adds a
 * token adds a variable, a brand twin and a code syntax, and two such PRs would each have raised one pinned line to the
 * same wrong total.
 *   · The first arm is a RULE typed here, not a total. Every variable that is not a brand twin and not in the four families
 *     #4667 measured and the owner left unnamed (Q1 A: the layout grid, the font cut names, the fluid sizes, the springs)
 *     holds `var(--<its name with / as ->)`, and each of those four families holds none. Those families are held by their
 *     counts, which move only when a person changes that family. Neither writer is consulted for the rule.
 *   · Every total (variables, with a code syntax, reported written) is read from the PLUGIN's Apply Theme file, never from
 *     the paste path's payloads or plan rows: the paste path is the subject, so it cannot also be the reference. The
 *     writes reported are compared with the stamps in the file the host holds, which is not the payload's own report.
 *   · The agreement arm reads its expected value from the PLUGIN's file the same way.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { passPayloads, variablePlans, registerFigmaTree } from '@prism3/engine/harness';
import { writeBrandTwins } from './src/write-brand';
import { applyWritePlan, applyFloatPlan, applyVarCollectionPlan } from './src/write-figma';
import { FileShim } from './file-shim';

let pass = 0, fail = 0;
const ok = (cond: boolean, label: string): void => {
  if (cond) { pass++; console.log(`  ✓ ${label}`); } else { fail++; console.log(`  ✗ ${label}`); }
};

const AsyncFn = Object.getPrototypeOf(async () => {}).constructor;
/** The variable passes, in `ORDER`'s relative order. Spelled here: a pass dropped from this list is a pass not measured. */
const VARIABLE_PASSES = ['palette', 'color-create', 'dims-create', 'brand', 'font-vars', 'motion-vars', 'brand-aliases'];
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
  const { plan, floats, fonts, motion, brand: layer } = variablePlans(brand);
  // Apply Theme's variable order (`apply-theme.ts`): the brand layer's twins (#4472), floats, colour, font, motion, then the
  // twins' aliases. A one-brand tree has no layer.
  if (layer.length) await writeBrandTwins(layer, f.variables);
  await applyFloatPlan(floats, f.variables);
  await applyWritePlan(plan, f.variables);
  await applyVarCollectionPlan(fonts, f.variables);
  await applyVarCollectionPlan(motion, f.variables);
  if (layer.length) await applyVarCollectionPlan(layer, f.variables);
};
const webOf = (f: FileShim): Map<string, string | null> => new Map(f.vars.map((v: any) => [v.name, v.codeSyntax?.WEB ?? null]));

const stampedOf = (w: Map<string, string | null>): number => [...w.values()].filter(Boolean).length;
/** The unnamed families, by name: the only variables the house brand ships without a WEB code syntax (#4667, Q1 A). */
const UNNAMED: [string, RegExp, number][] = [
  ['grid', /^pds3\/grid\//, 3],
  ['font style', /^pds3\/core\/font\/style\//, 12],
  ['fluid font', /^pds3\/font-fluid\//, 11],
  ['spring', /^pds3\/motion\/spring\//, 4],
];
const isTwin = (n: string): boolean => n.startsWith('pds3/brand/');
const isUnnamed = (n: string): boolean => UNNAMED.some(([, re]) => re.test(n));

const main = async () => {
  // The reference totals: the house brand through Apply Theme, the plugin's own executors (see THE EXPECTED SIDE).
  const refFile = new FileShim();
  await applyTheme(refFile, 'prism3');
  const REF = webOf(refFile);
  const refStamped = stampedOf(REF);
  console.log('#4741 — the paste path stamps the house brand by the rule #4667 measured');
  {
    const f = new FileShim();
    let reports: Report[] = [];
    try { reports = await paste(f, 'prism3'); } catch (e) { ok(false, `#4741 the prism3 variable payloads run — one THREW: ${(e as Error).message}`); }
    const web = webOf(f);
    const withWeb = [...web.values()].filter(Boolean).length;
    // Since #4472 (Q-BL5 A) the house brand is two brands, so the paste also leaves its `brand` twins, which carry no
    // code syntax: they are a Figma layer, never a token (docs/47 §2.18).
    const twins = [...web.keys()].filter(isTwin);
    const none = [...web].filter(([n, w]) => !w && !isTwin(n)).map(([n]) => n);
    const strays = none.filter((n) => !isUnnamed(n));
    ok(web.size === REF.size && twins.length > 0 && twins.every((n) => !web.get(n)) && withWeb === refStamped,
      `#4741 prism3: the paste path leaves Apply Theme's ${REF.size} variables, ${refStamped} of them with a WEB code syntax, and every one of the ${twins.length} brand twins with none (got ${web.size} variables, ${withWeb} with)`);
    // Each variable outside the unnamed families holds its own name as the code syntax: the rule, typed here.
    const wrong = [...web].filter(([n, w]) => !isTwin(n) && !isUnnamed(n) && w !== `var(--${n.split('/').join('-')})`).map(([n, w]) => `${n}: want var(--${n.split('/').join('-')}), got ${w}`);
    ok(strays.length === 0 && wrong.length === 0 && withWeb > 0,
      `#4741 prism3: every shipped variable holds its own name as its WEB code syntax, and the only ones without are the unnamed families${strays.length ? ` — ${strays.length} others have none: ${strays.slice(0, 3).join('; ')}` : ''}${wrong.length ? ` — ${wrong.length} differ: ${wrong.slice(0, 3).join('; ')}` : ''}`);
    // The unnamed families, by family (#4667's progress note): the layout grid's 3, the 12 font cut names, the 11 fluid
    // sizes, the 4 springs (14 and 21 until #5205 decision 3).
    const fam = (re: RegExp) => none.filter((n) => re.test(n)).length;
    ok(UNNAMED.every(([, re, want]) => fam(re) === want),
      `#4741 prism3: the unnamed families hold none, by family (${UNNAMED.map(([label, re, want]) => `${label} ${fam(re)} of ${want}`).join(', ')})`);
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
    // The reference is the file the host holds after the paste, not the payloads' own report of it.
    ok(reported === withWeb && reported === refStamped && misses.length === 0,
      `#4741 prism3: the payloads REPORT as many code syntaxes written as the file holds (${withWeb}) and no miss, so a pasting agent can verify the write (reported ${reported}, ${misses.length} misses${misses.length ? `: ${misses.slice(0, 3).join('; ')}` : ''})`);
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
    const refusedCount = reports.flatMap((r) => (r.collections ? r.collections : [r])).reduce((s, r) => s + (r.codeSyntax ?? 0), 0);
    // #4784: the count is writes the host took, so the refused one is not in it.
    ok(refusedCount === refStamped - 1 && refusedCount === stampedOf(after),
      `#4784 a refused write is not counted: the payloads report one fewer than Apply Theme's ${refStamped}, as many as the file holds (reported ${refusedCount}, file holds ${stampedOf(after)})`);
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
    const again = await paste(g, 'prism3');
    const againCount = again.flatMap((r) => (r.collections ? r.collections : [r])).reduce((s, r) => s + (r.codeSyntax ?? 0), 0);
    // #4784: a variable already holding its value is no write, so the re-paste reports 0.
    ok(againCount === 0, `#4784 a re-paste over a stamped file reports 0 code syntaxes written (reported ${againCount})`);
    ok(!!own && own.codeSyntax.WEB === 'var(--designer-own)' && writes === 0,
      `#4741 a re-paste keeps a designer's own code syntax on an unshipped variable and rewrites none it already holds (grid/columns ${own ? own.codeSyntax.WEB : 'ABSENT'}, ${writes} writes)`);
  }

  console.log('#4784 — a code syntax that is not the spelled-back name travels whole (typed here)');
  {
    // On every committed brand each shipped code syntax is the variable's own name with `-` for `/`, so the payloads
    // carry it as `1` and the whole-string branch never runs. This synthetic brand is the house brand's committed tree
    // with one row per variable pass hand-renamed, so the plan's string differs from the spelled-back one and must
    // travel in full. The expected strings are typed here, never derived from the plan or the encoder.
    const HAND: Record<string, string> = {
      'pds3/core/palette/white': 'var(--brand-paper)',                                   // palette
      'pds3/color/background/primary': 'var(--surface-primary, #ffffff)',                // color-create
      'pds3/space/100': 'calc(var(--pds3-space-unit) * 4)',                              // dims-create
      'pds3/core/font/family/display': "var(--font-display, 'Hand Typed', serif)",       // font-vars
      'pds3/motion/duration-ms/40': 'var(--pds3-motion-duration-ms-40-renamed)',         // motion-vars: a near miss
    };
    const dir = new URL('../../packages/engine/out/figma/prism3/', import.meta.url);
    let renamed = 0;
    const artifacts = readdirSync(dir).filter((f) => f.endsWith('.json')).map((path) => {
      const file = JSON.parse(readFileSync(new URL(path, dir), 'utf8'));
      for (const v of file.variables ?? []) if (HAND[v.name]) { v.codeSyntax = { WEB: HAND[v.name] }; renamed++; }
      return { path, content: JSON.stringify(file) };
    });
    // Every mode file of a per-mode family carries the row, so the count is at least one per name.
    ok(renamed >= Object.keys(HAND).length, `#4784 the synthetic tree renames each of the ${Object.keys(HAND).length} rows at least once (${renamed} rows rewritten)`);
    registerFigmaTree('synthetic-4784', artifacts);
    const f = new FileShim();
    let reports: Report[] = [];
    try { reports = await paste(f, 'synthetic-4784'); } catch (e) { ok(false, `#4784 the synthetic brand's variable payloads run — one THREW: ${(e as Error).message}`); }
    const web = webOf(f);
    const off = Object.entries(HAND).filter(([n, w]) => web.get(n) !== w).map(([n, w]) => `${n}: want ${w}, got ${web.has(n) ? web.get(n) : 'ABSENT'}`);
    ok(off.length === 0, `#4784 each of the ${Object.keys(HAND).length} hand-typed code syntaxes lands whole, one per variable pass${off.length ? ` — ${off.join('; ')}` : ''}`);
    // The neighbors still travel as `1` and decode to their spelled-back names, so the whole-string rows did not
    // shift the encoding of the rows around them.
    const NEAR: [string, string][] = [
      ['pds3/core/palette/black', 'var(--pds3-core-palette-black)'],
      ['pds3/color/background/secondary', 'var(--pds3-color-background-secondary)'],
      ['pds3/motion/duration-ms/0', 'var(--pds3-motion-duration-ms-0)'],
    ];
    const nearOff = NEAR.filter(([n, w]) => web.get(n) !== w).map(([n, w]) => `${n}: want ${w}, got ${web.has(n) ? web.get(n) : 'ABSENT'}`);
    ok(nearOff.length === 0, `#4784 the renamed rows' neighbors still hold their spelled-back names${nearOff.length ? ` — ${nearOff.join('; ')}` : ''}`);
    const reported = reports.flatMap((r) => (r.collections ? r.collections : [r])).reduce((s, r) => s + (r.codeSyntax ?? 0), 0);
    const misses = reports.flatMap((r) => r.misses ?? []);
    ok(web.size === REF.size && reported === refStamped && misses.length === 0,
      `#4784 the synthetic brand pastes Apply Theme's ${REF.size} variables for the house brand and reports ${refStamped} code syntaxes written, no miss (got ${web.size}, reported ${reported}, ${misses.length} misses)`);
  }

  console.log(`\n${pass} passed, ${fail} failed — ${pass + fail} assertions executed`);
  if (fail) process.exit(1);
};
main();
