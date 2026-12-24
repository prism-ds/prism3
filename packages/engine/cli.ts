/**
 * Prism3 engine — CLI adapter (the authoring on-ramp; docs/07 §6 + §11).
 *
 *   npx tsx packages/engine/cli.ts <design.md> [--out <dir>] [--fidelity] [--component-specs]
 *   npx tsx packages/engine/cli.ts score-consumption <design.md> <folder> [--json]
 *
 * A thin ENTRY POINT over the portable core — not a second pipeline. It accepts
 * BOTH `design.md` dialects and auto-detects which:
 *
 *   • ENGINE-NATIVE — frontmatter compiles 1:1 to BrandInput (`primary: {l,c,h}`,
 *     `neutral: {hue,chroma}`, …); see examples/*.design.md. Read by `parseDesignMd`.
 *   • STANDARD (brand-skills / google-labs) — a flat `colors:` hex map + structured
 *     type/dimension maps + an optional `x-prism3` levers block. Read by
 *     `parseStandardDesignMd`, then the colour-role classifier turns the flat map
 *     into anchors (`standardToBrandInput`). This is what makes a real brand-skills
 *     extraction a production input path, not a spike.
 *
 * Detection: a top-level `colors:` map is the standard dialect (engine-native never
 * has one); otherwise native. Both then run the same core:
 *   … → BrandInput → validate (theme-schema.json) → brandTheme → emitTheme → gate.
 *
 * `--fidelity` (standard dialect only) additionally writes `<id>-fidelity-report.md`
 * — the Decision-A regression artefact diffing every observed value against the
 * generated system (§11.3). No token logic lives here; the parser, classifier, core,
 * and report builder are all imported. This is the I/O shell: file read + argv + exit.
 *
 * `--component-specs` (#3425) also writes the brand's component contracts: `<id>.component-contracts.json` (every
 * component definition with the brand's component settings resolved, #1325), its compatibility copy
 * `<id>.component-defs.json` (the same bytes, for one release), and `<id>.component-defs.specs.json` (the same as a
 * Specs components set). The brand-neutral export is written under `out/components/` by `regen` (the same three files,
 * without the `<id>.` prefix, plus the catalog-wide `specs.json`), and not committed (#3698 R3).
 *
 * Exit codes: 0 = clean; 1 = schema violation, a broken alias, or a failed mode
 * contrast contract (so it fails CI). Errors print a readable diagnosis.
 */
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve, dirname } from 'node:path';
import { Theme, brandTheme } from './theme';
import { parseDesignMd } from './design-md';
import { parseStandardDesignMd, standardToBrandInput, isStandardDesignMd } from './standard-design-md';
import { unusedColorWarnings } from './classify-colors';
import { buildFidelityReport } from './fidelity';
import { buildTree, emitTheme, FAILS_SCHEMA, fileInDir, validateBrandInput } from './emit-dtcg';
import type { BrandInput } from './theme';
import { componentDefsFileNames, exportComponentDefs, toSpecsComponents } from './component-defs-export';
import { componentDefs } from './components/index';
import { BUILD_IDENTITY } from './build-identity';
import { brandFiles, mobileMediaFiles, overlayModes, scriptOverlayFiles, scriptWebFiles } from './emit-dtcg-overlay';
import { hexToRgb } from './color';
import { webThemeHandoff, shadcnFiles, tailwindFiles, lightOnlyNote } from './web-themes';
import { buildBrandCss, brandCssPath } from './brand-css';
import { contrastOnSurface, type ModeResult } from './modes';
import { iconCoverage } from './icon-map';
import { readFailure, writeFailure } from './fs-errors';
import { refLegacyTheme, REFERENCE_BRAND } from './ref-legacy-fixture';
import { runScoreConsumption } from './score-consumption';

// #3698 R1: the build identity a live run stamps beside the engine version (`build-identity.ts`). `--committed` drops it:
// regen passes that flag for the one committed artifact it writes through this CLI (ref-standard), whose stamp is the fold's.
let build: string | undefined = BUILD_IDENTITY;

/** `--component-specs` (#3425): the brand's component contracts and their Specs projection, beside its tokens. The export
 *  is written under its contract name and, for one release, under its old name too (#1325, Q-CC1 A). */
const writeComponentSpecs = (src: { brand: BrandInput } | { theme: Theme }, resolvedOut: string) => {
  const doc = exportComponentDefs(componentDefs, { ...src, build });
  const names = componentDefsFileNames(doc.brand!.id);
  const text = JSON.stringify(doc, null, 2) + '\n';
  // #4214: through the write guard `emitTheme` uses, all three checked before the first is written.
  let at: { contracts: string; defs: string; specs: string };
  try { at = { contracts: fileInDir(resolvedOut, names.contracts), defs: fileInDir(resolvedOut, names.defs), specs: fileInDir(resolvedOut, names.specs) }; }
  catch (e) { return fail(`could not write the component specs for '${doc.brand!.id}' to ${resolvedOut}: ${wrote(e, resolvedOut)}`); }
  try {
    writeFileSync(at.contracts, text);
    writeFileSync(at.defs, text);
    writeFileSync(at.specs, JSON.stringify(toSpecsComponents(doc), null, 2) + '\n');
  } catch (e) { return fail(`could not write the component specs for '${doc.brand!.id}' to ${resolvedOut}: ${wrote(e, resolvedOut)}`); }
  console.log(`  [written] ${at.contracts}  (${Object.keys(doc.components).length} components)`);
  console.log(`  [written] ${at.defs}  (the same file under its old name, for one release)`);
  console.log(`  [written] ${at.specs}`);
};

/** `--shadcn` and `--tailwind` (the lane after #2997): the brand's shadcn/ui theme (`shadcn/<id>.css`, and the registry
 *  item `shadcn/<id>.registry-item.json`) and its Tailwind v4 theme (`tailwind/<id>.theme.css`), at the paths regen
 *  commits them, from `web-themes.ts`, the projector regen runs. Every path is checked before the first is written. */
const writeWebThemes = (theme: Theme, resolvedOut: string, which: { shadcn: boolean; tailwind: boolean }) => {
  const h = webThemeHandoff(buildTree(theme).tree, theme.id);
  const files = [...(which.shadcn ? shadcnFiles(h) : []), ...(which.tailwind ? tailwindFiles(h) : [])];
  const planned = files.map((f) => ({ dir: resolve(resolvedOut, dirname(f.path)), name: f.path.slice(f.path.lastIndexOf('/') + 1), text: f.text }));
  try { for (const p of planned) fileInDir(p.dir, p.name); }
  catch (e) { return fail(`could not write the web themes for '${theme.id}' to ${resolvedOut}: ${wrote(e, resolvedOut)}`); }
  for (const p of planned) {
    const target = fileInDir(p.dir, p.name);
    try { mkdirSync(p.dir, { recursive: true }); writeFileSync(target, p.text); }
    catch (e) { return fail(`could not write the web themes for '${theme.id}' to ${resolvedOut}: ${wrote(e, resolvedOut)}`); }
    console.log(`  [written] ${target}`);
  }
  const note = lightOnlyNote(h);
  if (note) console.log(`  ${note}`);   // #5978
};

/** `--css` (#5117): the brand's full token CSS, `css/<id>.css`, from the stock Style Dictionary build `@prism3/tokens`
 *  ships (`brand-css.ts`). Checked through the write guard before the build runs. */
const writeBrandCss = (theme: Theme, resolvedOut: string) => {
  const rel = brandCssPath(theme.id);
  const dir = resolve(resolvedOut, dirname(rel));
  let target: string;
  try { target = fileInDir(dir, rel.slice(rel.lastIndexOf('/') + 1)); }
  catch (e) { return fail(`could not write the token CSS for '${theme.id}' to ${resolvedOut}: ${wrote(e, resolvedOut)}`); }
  let css: string;
  try { css = buildBrandCss(buildTree(theme).tree); }
  catch (e) { return fail(`could not build the token CSS for '${theme.id}': ${(e as Error).message}`); }
  try { mkdirSync(dir, { recursive: true }); writeFileSync(target, css); }
  catch (e) { return fail(`could not write the token CSS for '${theme.id}' to ${resolvedOut}: ${wrote(e, resolvedOut)}`); }
  console.log(`  [written] ${target}`);
};

/** #5322: the retry a filesystem failure names, and a write's cause in words (`fs-errors.ts`), never Node's errno line. */
const CLI_AGAIN = 'run the CLI again';
const wrote = (e: unknown, outDir: string): string => writeFailure(e, outDir, { flag: '--out', again: CLI_AGAIN });

const fail = (msg: string): never => {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
};

const validateOrExit = (input: unknown, designPath: string) => {
  const errs = validateBrandInput(input);
  if (errs.length) {
    // #4200 C: the MCP tools' header, and the next step; each line below says what its field takes.
    console.error(`\n✖ ${designPath}: ${FAILS_SCHEMA} (schema/theme-schema.json). Fix each field below, then run the CLI again:`);
    errs.forEach((x) => console.error(`   · ${x}`));
    process.exit(1);
  }
};

/** #4170: every failed contrast contract, one line each: mode, pair, ratio, floor. The same three kinds `tree.ts` counts
 *  into `modeChecks` (a role against its ground, a role against its second tier, a role's `alsoAgainst` pair), so the
 *  listing accounts for the whole count it sits under. Wording is DRAFT, held for the owner's voice pass (#4200 A). */
const failedContracts = (modes: ModeResult[]): string[] => {
  const line = (mode: string, role: string, ratio: number, against: string, min: number) =>
    `${mode}: ${role} is ${Math.floor(ratio * 100) / 100}:1 against ${against}, below its ${min}:1 floor`;
  const out: string[] = [];
  for (const mr of modes) {
    for (const [k, r] of Object.entries(mr.roles)) if (r.min > 0 && !(r.ratio >= r.min)) out.push(line(mr.mode, k, r.ratio, r.against, r.min));
    for (const c of mr.tierChecks ?? []) if (!(c.ratio >= c.min)) out.push(line(mr.mode, c.role, c.ratio, c.against, c.min));
    for (const [k, r] of Object.entries(mr.roles)) if (r.alsoAgainst) {
      const partner = mr.roles[r.alsoAgainst.against];
      const ratio = partner ? contrastOnSurface(hexToRgb(r.hex), mr.roles, r.alsoAgainst.against) : 0;
      if (!partner || !(ratio >= r.alsoAgainst.min)) out.push(line(mr.mode, k, ratio, r.alsoAgainst.against, r.alsoAgainst.min));
    }
  }
  return out;
};
const LISTED_FAILURES = 10;

// Shared emit + gate + report. Returns nothing; exits non-zero on a failed gate.
const emitAndGate = (theme: Theme, resolvedOut: string, designPath: string, source: string) => {
  // A refusal can come from the modes, past `brandTheme` (#6028): say it as one, not as a file that couldn't be written.
  try { buildTree(theme); } catch (e) { return fail(`the engine refused '${theme.id}': ${(e as Error).message}`); }
  // #3875: a write that fails (the backstop above, or the file system) is a readable failure, not a stack trace.
  let emitted: ReturnType<typeof emitTheme>;
  try { emitted = emitTheme(theme, resolvedOut, { build }); }
  catch (e) { return fail(`could not write '${theme.id}' to ${resolvedOut}: ${wrote(e, resolvedOut)}`); }
  const { stats } = emitted;
  console.log(`\n[${theme.id}] ${theme.root}.* / ${theme.colorFormat}  ←  ${designPath} (${source})`);
  for (const n of theme.notes) console.log(`   · ${n}`);
  console.log(`  palettes: ${theme.palettes.map((p) => p.palette).join(', ')} (danger ← ${theme.roleToPalette.danger})`);
  console.log(`  aliases: ${stats.resolved}/${stats.aliases} resolve | mode contracts: ${stats.modePass}/${stats.modeChecks} pass`);
  // #5123 step 4: the icon coverage report, for a brand that swaps in icons. Copy approved by the owner, 2026-12-08.
  if (theme.icons) {
    const c = iconCoverage(theme.icons);
    const list = (xs: string[]): string => `${xs.slice(0, LISTED_FAILURES).join(', ')}${xs.length > LISTED_FAILURES ? ` and ${xs.length - LISTED_FAILURES} more` : ''}`;
    console.log(`  icons: ${c.covered} of ${c.of} drawn with the brand's art${c.empty.length ? ` | still Prism3's art: ${list(c.empty)}` : ''}${c.optionalEmpty.length ? ` | optional, still Prism3's art: ${list(c.optionalEmpty)}` : ''}`);
  }
  // #4153: every file `emitTheme` writes, not two of them: the full tree, the sidecar, and the base + per-mode overlay
  // set that a multi-mode build reads (skills/prism3-build-ui rule 3), the web base beside it (#4155), and the CSS-only
  // source the ship build reads (#3510), and the reduced-motion (#4146) and mobile (#4152) media overlays,
  // and in a file with an added brand the two `data-brand` ones (#4472), and with `scripts` the Arabic ones (#5510).
  for (const name of [`${theme.id}.tokens.json`, `${theme.id}.ai.json`, `${theme.id}.base.tokens.json`, `${theme.id}.web.base.tokens.json`,
    `${theme.id}.css-only.json`, `${theme.id}.reduced-motion.media.tokens.json`,
    ...mobileMediaFiles(emitted.tree, theme.id).map((f) => f.name),
    ...brandFiles(emitted.tree, theme.id).map((f) => f.name),
    ...[...scriptOverlayFiles(emitted.tree, theme.id), ...scriptWebFiles(emitted.tree, theme.id)].map((f) => f.name),
    ...overlayModes(emitted.tree).map((m) => `${theme.id}.${m}.overlay.tokens.json`)]) console.log(`  [written] ${resolve(resolvedOut, name)}`);
  const broken = stats.broken.length > 0;
  const contractsFail = stats.modePass < stats.modeChecks;
  if (broken) stats.broken.forEach((b) => console.error(`   ❌ ${b.reason === 'dangling' ? 'unresolved alias' : b.reason === 'cycle' ? 'alias cycle' : 'alias chain too deep'}: ${b.path} -> {${b.ref}}${b.mode ? ` (${b.mode})` : ''}${b.chain ? ` — ${b.chain.join(' -> ')}` : ''}`));
  if (contractsFail) {
    const failed = failedContracts(emitted.modes);
    for (const f of failed.slice(0, LISTED_FAILURES)) console.error(`   ❌ ${f}`);
    if (failed.length > LISTED_FAILURES) console.error(`   … and ${failed.length - LISTED_FAILURES} more`);
    console.error(`   ❌ ${stats.modeChecks - stats.modePass} mode contrast contract(s) failed`);
  }
  if (broken || contractsFail) process.exit(1);
  console.log(`  ✓ ${theme.id} generated cleanly — all aliases resolve, all contrast contracts hold`);
  return stats;
};

const main = () => {
  // ---- parse argv: <design.md> [--out <dir>] [--fidelity] ----
  const argv = process.argv.slice(2);
  // #5163: a command, not a brief. DRAFT name, held for the owner (`score-consumption.ts`).
  if (argv[0] === 'score-consumption') process.exit(runScoreConsumption(argv.slice(1)));
  let designPath: string | undefined;
  let outDir: string | undefined;
  let fidelity = false;
  let componentSpecs = false;
  const webThemes = { shadcn: false, tailwind: false };
  let css = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out' || a === '-o') {
      // L-09: consume the NEXT token as the directory — but not if it looks like a flag
      // (`--out --fidelity` would otherwise create a directory literally named `--fidelity`
      // and silently swallow the flag). A path beginning with `-` must be given as `./-name`.
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) fail(`--out needs a directory argument${next ? ` (got the flag '${next}')` : ''}`);
      outDir = argv[++i];
    }
    else if (a === '--fidelity') fidelity = true;
    else if (a === '--component-specs') componentSpecs = true;
    else if (a === '--shadcn') webThemes.shadcn = true;
    else if (a === '--tailwind') webThemes.tailwind = true;
    else if (a === '--css') css = true;
    else if (a === '--committed') build = undefined;
    else if (a === '--help' || a === '-h') {
      console.log('Usage: tsx cli.ts <design.md> [--out <dir>] [--fidelity] [--component-specs] [--shadcn] [--tailwind] [--css] [--committed]\n\n  <design.md>   a brand brief: YAML frontmatter, engine-native (examples/*.design.md) or the standard dialect (a flat colors: hex map, optional x-prism3: block);\n                or ref-legacy, the reference brand, which has no brief, with --component-specs only\n  --out <dir>   output directory (default: engine/out) for <id>.tokens.json + <id>.ai.json, and the same tokens as\n                <id>.base.tokens.json + one <id>.<mode>.overlay.tokens.json per mode beyond the base, and\n                <id>.web.base.tokens.json, the base with each typeface\'s fallback stack, for the web, and\n                <id>.css-only.json, each spring as a CSS linear() curve for the shippable token CSS, and\n                <id>.reduced-motion.media.tokens.json, each duration pointed at its reduced twin, for reduced motion, and\n                <id>.mobile.media.tokens.json, each heading style at its phone size, for screens under 768px, with\n                <id>.mobile.<mode>.media.tokens.json for a mode whose type styles differ\n  --fidelity    (standard dialect) also write <id>-fidelity-report.md — the observed-vs-generated diff\n  --component-specs  also write <id>.component-contracts.json + <id>.component-defs.specs.json — every component\n                contract with this brand\'s component settings resolved, and the same contracts as a Specs components set\n                (and <id>.component-defs.json, the same contracts under their old name, for one release)\n  --shadcn      also write shadcn/<id>.css (the shadcn/ui theme\'s light and dark variables) and\n                shadcn/<id>.registry-item.json (the registry item a shadcn/ui project installs)\n  --tailwind    also write tailwind/<id>.theme.css, the brand as a Tailwind v4 theme\n  --css         also write css/<id>.css, every token as a CSS custom property, with a block for each mode\n  --committed   (maintainers) stamp the engine version only, never the build identity, as regen does for the files the repo commits');
      process.exit(0);
    }
    else if (a.startsWith('-')) fail(`unknown flag: ${a}`);
    else if (!designPath) designPath = a;
    else fail(`unexpected extra argument: ${a}`);
  }
  if (!designPath) fail('missing <design.md> argument (try --help)');

  const here = dirname(fileURLToPath(import.meta.url));
  const resolvedOut = outDir ? resolve(process.cwd(), outDir) : resolve(here, 'out');

  // ---- #4637 (owner decision B): the reference brand by its id, which has no brief ----
  // Its tokens are committed, so the only thing written is its component specs, from the theme its committed measurement
  // builds. A file that happens to be named `ref-legacy` is still read as a brief.
  // The reference brand's id, unless a FILE of that name is there: a directory named `ref-legacy` (as under `reference/`)
  // is not a brief, so it does not take the brief path (review of #5478).
  const isFile = (p: string): boolean => { try { return statSync(p).isFile(); } catch { return false; } };
  if (designPath === REFERENCE_BRAND && !isFile(resolve(process.cwd(), designPath))) {
    // DRAFT (#4637)
    if (!componentSpecs || fidelity || css || webThemes.shadcn || webThemes.tailwind) return fail(`'${REFERENCE_BRAND}' is the reference brand, which has no brief: cli.ts writes only its component specs, with --component-specs. Its tokens are committed as packages/engine/out/${REFERENCE_BRAND}.*`);
    try { mkdirSync(resolvedOut, { recursive: true }); }
    catch (e) { return fail(`could not write the component specs for '${REFERENCE_BRAND}' to ${resolvedOut}: ${wrote(e, resolvedOut)}`); }
    return writeComponentSpecs({ theme: refLegacyTheme() }, resolvedOut);
  }

  // ---- read ----
  let text: string;
  try { text = readFileSync(resolve(process.cwd(), designPath!), 'utf8'); }
  // #4200 A: the cause, not just the path. #5322: each common cause in words, with the next step (`fs-errors.ts`).
  catch (e) { return fail(readFailure(e, designPath!, { example: 'packages/engine/examples/harbor.design.md', again: CLI_AGAIN })); }

  // ---- detect dialect: a top-level flat `colors:` map is the standard dialect ----
  let std;
  try { std = parseStandardDesignMd(text); }
  catch (e) { return fail(`parse error in ${designPath}: ${(e as Error).message}`); }
  const isStandard = isStandardDesignMd(std);

  if (isStandard) {
    // ---- STANDARD dialect: classify the flat colours into anchors ----
    // Wrapped (M-13): classifyColors can throw ("no primary" / an invalid hex), so route it
    // through fail() for a readable diagnosis + exit 1 rather than a raw stack trace.
    let classified;
    try { classified = standardToBrandInput(std); }
    catch (e) { return fail(`could not classify '${std.name}' (standard dialect): ${(e as Error).message}`); }
    const { input, classification, xApplied, xWarnings } = classified;
    console.log(`[standard] '${std.name}' → id '${input.id}' — ${classification.provided.length} colors, ${classification.provided.filter((c) => c.usedAsAnchor).length} used, ${Object.keys(std.typography).length} type tokens; x-prism3: ${xApplied.length ? xApplied.join(', ') : 'none (defaults)'}`);
    // #2678 (Q-XP1 A): an x-prism3 key the dialect does not read is named here, and so is a typography face no category
    // reads (#4137), a top-level key and a color (#6109). The file keeps compiling. The colors are listed here only: the
    // fidelity report and the MCP already carry the whole classification log.
    for (const w of [...xWarnings, ...unusedColorWarnings(classification)]) console.log(`  ⚠ ${w}`);
    validateOrExit(input, designPath!);
    let theme: Theme;
    try { theme = brandTheme(input); }
    catch (e) { return fail(`the engine refused '${input.id}': ${(e as Error).message}`); }   // #4200 B: no internal function name (DRAFT)
    const stats = emitAndGate(theme, resolvedOut, designPath!, 'standard');
    if (fidelity) {
      const { md, anchorDe } = buildFidelityReport(std, classification, input, theme, stats, xApplied, xWarnings);
      let reportPath: string;
      try { reportPath = fileInDir(resolvedOut, `${theme.id}-fidelity-report.md`); }   // #4214: the write guard
      catch (e) { return fail(`could not write the fidelity report for '${theme.id}' to ${resolvedOut}: ${wrote(e, resolvedOut)}`); }
      try { writeFileSync(reportPath, md); }
      catch (e) { return fail(`could not write the fidelity report for '${theme.id}' to ${resolvedOut}: ${wrote(e, resolvedOut)}`); }
      console.log(`  [written] ${reportPath}  (anchor ΔE00 ${anchorDe.toFixed(2)})`);
    }
    if (componentSpecs) writeComponentSpecs({ brand: input }, resolvedOut);
    if (webThemes.shadcn || webThemes.tailwind) writeWebThemes(theme, resolvedOut, webThemes);
    if (css) writeBrandCss(theme, resolvedOut);
    return;
  }

  // ---- ENGINE-NATIVE dialect ----
  // #4200 E (DRAFT): voice standard §2 bans "note"; say what happened and why.
  if (fidelity) console.error('  --fidelity ignored — it diffs a standard-dialect brief, and this one is engine-native');
  let input;
  try { input = parseDesignMd(text).input; }
  catch (e) { return fail(`parse error in ${designPath}: ${(e as Error).message}`); }
  validateOrExit(input, designPath!);
  let theme: Theme;
  try { theme = brandTheme(input); }
  catch (e) { return fail(`the engine refused '${(input as any).id}': ${(e as Error).message}`); }   // #4200 B (DRAFT)
  emitAndGate(theme, resolvedOut, designPath!, 'engine-native');
  if (componentSpecs) writeComponentSpecs({ brand: input as BrandInput }, resolvedOut);
  if (webThemes.shadcn || webThemes.tailwind) writeWebThemes(theme, resolvedOut, webThemes);
  if (css) writeBrandCss(theme, resolvedOut);
};

main();
