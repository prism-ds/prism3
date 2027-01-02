/**
 * The Apply Theme WRITE SEQUENCE — lifted out of `main.ts` (#111 / #1553) so a second driver can run it.
 *
 * `main.ts`'s `applyTheme` used to hold the plans, the font preload, the pre-flight and the six executor
 * calls inline, bound to the global `figma`. The MCP paste harness (`mcp-paste.ts`) needs the SAME sequence
 * as the thing it proves parity against, and a test cannot call a function that reaches for a global the
 * test does not have. So the sequence moved here, unchanged, with the host passed in; `main.ts` still owns
 * everything after the write — the summary prose, the headline, the verdict post.
 *
 * BEHAVIOR-NEUTRAL BY CONSTRUCTION: every call below is the call `main.ts` made, in the order it made it,
 * with `figma` spelled `host`. The global `figma` is what `main.ts` passes, so the plugin's run is the same
 * run. The paste path does NOT call this function (it cannot — the whole sequence plus its data is several
 * times the `use_figma` ceiling); it calls the same EXECUTORS, one step per script, and
 * `test-mcp-paste.ts` compares the file each path leaves behind.
 *
 * Compiled under `tsconfig.main.json` (plugin-typings, no `dom`).
 */
import { applyWritePlan, applyFloatPlan, applyVarCollectionPlan, beginMigration, unownedCore, ownedModeIds } from './write-figma';
import { applyStylesPlan } from './write-styles';
import { applyAnimationStylesPlan } from './write-animation-styles';
import { applyGridStylePlan } from './write-grid-styles';
import { applyTextStylePlan } from './write-text-styles';
import { renameStylesForPlan, renameTextStylesForPlan } from './rename-styles';
import { guardApply, preflightApply, preflightPlanOf, bindingCollectionsOf, COLOR_NAMES } from './preflight';
import { conflictKey, resolveCollisions, type CollisionChoices, type ChoiceTally } from './collision-choice';

/** How many times one apply resolves the person's choices before the guarded pre-flight decides (#1909). Each pass needs
 *  a choice for a collision the last pass made, which only a renamed name already taken does; this bounds it. */
const RESOLVE_PASSES = 8;
import { preloadFonts, availableStylesByFamily, resolveCutPlan, fillMissingWeights, brandFamilyFaces, brandFacesByBrand, brandFontGaps, scriptFamilyFaces, followScripts, scriptTwinFaces, spellScriptTwins } from './preload-fonts';
import { retireUnusedWeights } from './retire-weights';
import { stampBuild } from './build-stamp';
import { clearPutDown } from './put-down';
import { brandMark, markOf, pendingModeRenames, persistInput, restoreInput } from './persist-figma';
import { HELD_KEY, heldAgrees, heldStamp, notedStyles, readValues, sayComing, writeNotes, type Apart, type FileValues, type WriteNotes } from './file-moved';
import { beforeStamps, recordAgrees } from './older-file';
import { beforeMoves, handModesOf, modeMovesOf, modeNamesOf, modeStyleRules, renameModes } from './rename-modes';
import { emissionOf, stampEmission } from './theme-emission';
import { clearRecord, recordOf, stampRecord } from './theme-record';
import { brandTooLarge } from './brand-size';
import { leftOutOf, stampLeftOut } from './theme-left-out';
import { fontPreloadApiOf, preflightApiOf, textApiOf } from './theme-ports';
import type { ThemeHost } from './theme-ports';
import { hostAsWritten, lostModesOf, noteModeNames, renamedModesOf, type NamedMode } from './written-modes';
import { onlyWhatDiffers, plannedLinks } from './write-differs';
import { handValues } from './hand-values';
import { keptStyles } from './styles-kept';
import { movedHere } from './theme-edits';
import { variableDetails } from './variable-details';
import { buildWritePlan, buildFloatWritePlan, buildStylesPlan, buildGridStylePlan, buildFontVarPlan, buildMotionVarPlan, buildBrandVarPlan, buildTextStylePlan, buildAnimationStylesPlan, figmaLayered, withSharedTree, STYLE_RENAMES } from '@prism3/engine/figma';
import { writeBrandTwins, bindBrandTwins, fillKeptModes, keptModesOf } from './write-brand';
import { oldModeNamesOf, staleModesOf, supersededBrandMode, supersededBrandModes, unmovedModesOf } from './prune-figma';
import { brandTheme, type BrandInput, type Theme } from '@prism3/engine';

export type { ThemeHost };

/** Every plan one apply writes, built once from the brand. Exported so the paste harness slices the SAME
 *  objects the plugin writes, rather than rebuilding them by a second route. #4230: the plans share one token tree
 *  (`withSharedTree`), where each emitter built its own: about nine builds of the same tree, 129 ms of 158. */
export const themePlans = (input: BrandInput) => plansOfTheme(brandTheme(input));
/** `themePlans` over a resolved theme. */
export const plansOfTheme = (theme: Theme) => withSharedTree(() => {
  const textPlan = buildTextStylePlan(theme);
  // Hoisted rather than inlined into the calls below because the #1152 stranded-collection pass
  // needs the set of collections the plans NAME, and an axis label (`core/dimension`) is not that
  // name. `plan.name` / `$collection` are the only spellings that match what Figma holds. Built once
  // and handed to BOTH the pre-flight and the executors, so the names checked are the names written.
  // THE BRAND LAYER (#4472, docs/47 §3 step 6): the collections regrouped once, the same call `figmaArtifacts` makes, so a
  // two-brand file's rows alias their `brand` twins here exactly as the emission says. One brand: nothing regrouped.
  const layered = figmaLayered(theme);
  const colorFiles = { palette: layered.palette, color: layered.color };
  const colorPlan = buildWritePlan(colorFiles);
  const floatPlan = buildFloatWritePlan(theme, layered);
  const fontPlan = buildFontVarPlan(theme, layered);
  // `motion` (#2412): TIMING + EASING, so the mixed-type executor's, not the FLOAT one's.
  const motionPlan = buildMotionVarPlan(theme, layered);
  // The `brand` collection (#4472): empty for a file with one brand, which then gets none.
  const brandPlan = buildBrandVarPlan(theme, layered);
  // Motion phase 3 (#2857): an animation style per motion pattern and its reduced sibling, written after the preset
  // variables they bind, in the same stage.
  const animationPlan = buildAnimationStylesPlan(theme);
  const stylesPlan = buildStylesPlan(theme, layered);
  const gridPlan = buildGridStylePlan(theme);
  return { theme, textPlan, colorFiles, colorPlan, floatPlan, fontPlan, motionPlan, brandPlan, animationPlan, stylesPlan, gridPlan };
});
export type ThemePlans = ReturnType<typeof themePlans>;

/** Every mode name these plans write, in any collection (#7104). */
export const modeNamesIn = (p: ThemePlans): string[] => [...p.colorPlan.color.modes, ...[...p.floatPlan, ...p.fontPlan, ...p.motionPlan, ...p.brandPlan].flatMap((c) => c.modes)];

/** The brand a Theme write is for, with its collision choices and its modes' earlier names. */
export type ThemeWrite = { input: BrandInput; choices?: CollisionChoices; modesWere?: unknown };
/** Whether the file's values are its saved brand's: by the stamp, or, for a file from before there was one, by the record of what
 *  its last Theme wrote, wherever `next` writes (#6804, `older-file.ts`). With no `next`, wherever the saved brand would, read
 *  repaired, as every build reads it. */
export const fileAgrees = async (host: ThemeHost, mark: string, now: FileValues | null, tick?: () => Promise<void>, next?: ThemeWrite, /** #678 */ apart?: Apart): Promise<boolean> => {
  if (await heldAgrees(host.root, mark, now, tick, apart)) return true;
  if (!now || !mark) return false;
  try {
    if (!beforeStamps(host.root)) return false;
    const saved = restoreInput(host.root), write = next ?? (saved && { input: saved });
    if (!write) return false;
    // The two are of one brand most often, and each build is a pause of its own.
    const one = !!saved && markOf(saved) === markOf(write.input);
    let plans: ThemePlans | null = null;
    return await recordAgrees(host, () => (plans = saved && themePlans(saved)), (stand) => dryWrite(write, stand, tick, (one && plans) || undefined), tick, apart);
  } catch { return false; }   // a saved brand this build can't read
};
/** One Theme write over the stand-in `dry-run.ts` gives it. It saves no version, and asks the file nothing. */
export const dryWrite = ({ input, choices, modesWere }: ThemeWrite, stand: ThemeHost, tick: () => Promise<void> = async () => undefined, built?: ThemePlans): Promise<unknown> =>
  runApplyTheme(input, stand, async (notes) => notes.start(null, false), { check: () => undefined, stage: async () => undefined, tick }, choices, modesWere, built);

/** #3170 Q3170.5 A: Apply Theme's seven write stages, in the order `runApplyTheme` writes them. The panel's status strip
 *  counts them (n of 7) and names each (`apps/studio/src/state/status-strip.ts`). */
export const APPLY_STAGES = ['float', 'color', 'styles', 'grid', 'type-vars', 'text-styles', 'motion'] as const;
export type ApplyStage = (typeof APPLY_STAGES)[number];
/** How an apply reports and hands the thread back (#3170, the plugin's alone: the paste harness passes none). `check`
 *  before the first read; `stage` before each write stage, `done` of 7 finished, awaited so the thread is handed back
 *  between stages; `tick` inside every stage, offered after each variable or style written (#3208, `Tick` in
 *  `write-figma.ts`), which the plugin turns into a hand-back once about `PACE_MS` of work has run. */
export type ThemePace = { check: () => void; stage: (stage: ApplyStage, done: number) => Promise<void>; tick: () => Promise<void> };

/**
 * Preload fonts, pre-flight, then the guarded write — exactly `main.ts`'s sequence before #111 moved it.
 * Returns the plans alongside so the caller's report reads the same objects that were written. `beforeWrite` runs once
 * between the two, which is where the plugin saves its named version, and starts `notes` (#6009) when it read the file itself.
 */
export const runApplyTheme = async (input: BrandInput, file: ThemeHost, beforeWrite?: (notes: WriteNotes) => Promise<void>, pace?: ThemePace, choices?: CollisionChoices, modesWere?: unknown, built?: ThemePlans) => {
  pace?.check();
  const notes = writeNotes(file.root);
  const wroteModes = new Set<string>();   // #7104
  const tick = Object.assign(async () => { await pace?.tick(); }, { wrote: (node: object, modeId?: string) => { if (modeId !== undefined) wroteModes.add(modeId); notes.wrote(node, modeId); } });
  const plans = built ?? themePlans(input);
  // #7104: a mode somebody renamed, by the name Prism3 wrote it under, where this run looks for it.
  const sought = new Set([...modeNamesIn(plans), ...[...modeNamesOf(file.root, input, modesWere)].flat(2)]);
  const inFile = await file.variables.getLocalVariableCollectionsAsync();
  let host = hostAsWritten(file, inFile, sought);
  const modesBefore = new Map(inFile.flatMap((c) => c.modes.map((m) => [m.modeId, m.name] as const)));
  // THE COLLISION CHOICE (#1909, Q112 A): with the person's Skip or Rename for every collision, the plans below are the
  // ones the choice made, and the pre-flight runs again over them. Without a choice for each, they stay as built, so the
  // pre-flight refuses exactly as before: refusal is the default. The choice is this apply's alone; nothing keeps it.
  // A choice that makes a new collision (a renamed name someone else holds) is resolved again when the choices answer it
  // too, up to `RESOLVE_PASSES`; when they do not, the guarded pre-flight below refuses, naming it, and `applied` (the
  // choices already used) rides the refusal so the panel posts them back beside the new one (the review of #3518).
  let exec = { color: plans.colorPlan, float: plans.floatPlan, font: plans.fontPlan, motion: plans.motionPlan, brand: plans.brandPlan, styles: plans.stylesPlan, grid: plans.gridPlan, text: plans.textPlan };
  let names = COLOR_NAMES;
  let chose = null as ChoiceTally | null;
  const applied: Record<string, 'skip' | 'rename'> = {};
  if (choices && Object.keys(choices).length) {
    for (let pass = 0; pass < RESOLVE_PASSES; pass++) {
      const found = await preflightApply(preflightPlanOf(exec, names), preflightApiOf(host));
      if (!found.length) break;
      const r = resolveCollisions(exec, found, choices, names);
      if (!r.ok) break;
      exec = { ...r.plans, brand: r.plans.brand ?? [] }; names = r.names;
      const was: ChoiceTally = chose ?? { skipped: 0, renamed: 0 };
      chose = { skipped: was.skipped + r.tally.skipped, renamed: was.renamed + r.tally.renamed };
      for (const c of found) applied[conflictKey(c)] = choices[conflictKey(c)];
    }
  }
  const { color: colorPlan, float: floatPlan, motion: motionPlan, styles: stylesPlan, grid: gridPlan } = exec;
  // A WEIGHT THE FAMILY LACKS (#4474, owner decision A): found here, before the font preload and before any write, and
  // filled by the nearest weight the family has, so the warning can come first and no text style is skipped mid-run.
  // `weightFallbacks` is what the report names. Only the text plan and the cut values the write reads change; the
  // pre-flight, the print and the orphan reports read the plans as built, as they do after `resolveCutPlan` below.
  const stylesByFamily = await availableStylesByFamily(fontPreloadApiOf(host));
  const filled = fillMissingWeights(exec.text, exec.font, stylesByFamily);
  const textPlan = filled.text, fontPlan = filled.plans, weightFallbacks = filled.fallbacks;
  // FONTS FIRST (#680), before ANY variable write. Writing a `font/family/*` variable makes Figma
  // re-resolve every text style bound to it, and re-resolution throws `unloaded font` — which used to
  // abort the whole apply from inside a writer that touches no text. The face needed is the CROSS
  // PRODUCT of the incoming theme and what the file already has (the live failure was aurora's family
  // with harbor's style name, a pair in neither plan), so this reads the file's styles as well as the
  // plan. It never throws: a typeface this Figma genuinely lacks is reported, not fatal.
  // #4472 (JOB 137's second lesson): every brand's family, crossed with each text style's cut, so a style whose family a
  // brand switch resolves to another face never meets an unloaded cut (`brandFamilyFaces`).
  // #5510: with `scripts`, through the `script` variables each text style binds, so the same readers find the `core`
  // family and cut behind Latin, and the script's own font beside them (`followScripts`, `scriptFamilyFaces`).
  const faced = followScripts(textPlan, fontPlan);
  // #5510: a script's cut a brand moves is a `brand` twin, spelled here for the script's font before anything reads it.
  const brandPlan = spellScriptTwins(exec.brand, scriptTwinFaces(exec.brand, faced), stylesByFamily, weightFallbacks);
  const pf = await preloadFonts(textPlan, fontPreloadApiOf(host), [...brandFamilyFaces(brandPlan, faced), ...scriptFamilyFaces(fontPlan, faced)]);
  // EVERY BRAND'S FONTS, CHECKED BEFORE THE WRITE (#5355), with the brand-layer preflight: each brand's families and cuts
  // against this Figma's font list (or, with no list, the preload's own loads). Named in the run log, never refused: a
  // frame switched to that brand shows Figma's missing-font state, and the rest of the theme still applies. None for one brand.
  const brandFonts = brandFontGaps(brandFacesByBrand(brandPlan, faced), stylesByFamily, pf.unavailable);
  // THE CUT VARIABLES IN EACH FAMILY'S OWN SPELLING (#1728), resolved before the variable stage writes them, so no
  // stage writes a cut the family lacks under that name (Playfair's `SemiBold Italic`, not the engine's `Semi Bold
  // Italic`). Only the values the variable stage writes change: the pre-flight and the print read the plans as built.
  // Both plans in one call, so a brand's cut twin finds the pairing its `core` cut has, a script's included (#5974).
  const cuts = resolveCutPlan([...fontPlan, ...brandPlan], textPlan, stylesByFamily).plans;
  const cutPlans = cuts.slice(0, fontPlan.length), brandCuts = cuts.slice(fontPlan.length);
  // THE BRAND THIS APPLY REPLACES (#2695), read before the write persists the new one, so the report can say when the
  // field style moved (`field-style-note.ts`). An unreadable store reads as none, as every other restore here does.
  let before: BrandInput | null = null;
  try { before = restoreInput(host.root); } catch { /* untrusted/absent → none */ }
  // A CUSTOM MODE RENAMED AT LOAD (Q-HC2), or by the person (#5828): the file's own mode takes the new name in place, below, before any writer
  // looks for it. Found here because the capacity check counts it as the mode the file already has.
  const modeNames = modeNamesOf(host.root, input, modesWere);
  const plan = preflightPlanOf(exec, names);
  const moves = modeNames.size ? modeMovesOf(await host.variables.getLocalVariableCollectionsAsync(), plan.modes ?? [], modeNames) : [];
  const renames = [...pendingModeRenames(host.root), ...moves.filter((m) => !m.aside)];
  // THE PRE-FLIGHT (#506): read everything the write below will touch, BEFORE the first write, and on
  // any conflict — a same-named collection or style Prism3 did not create, or a variable of another
  // type — write NOTHING and report every conflict. The rename pre-pass is inside the guarded write
  // because it renames collections, so it is a write too. See `preflight.ts`.
  // #6020: and a brand the file can't store is refused with them, before the first write.
  const details = variableDetails(host.root);   // #7102
  const guarded = await guardApply(
    { ...beforeMoves(plan, moves), brandSize: brandTooLarge(input) },
    preflightApiOf(host),
    async () => { try {
      // THE NAMED VERSION (#2828), after the pre-flight passed and before the first write, so a refused apply saves none.
      // The rename pass below is a write too. A host that refuses throws here and nothing is written.
      await beforeWrite?.(notes);
      // #7104: a version takes seconds to save, and somebody may have renamed a mode in them. Not with a rename of Theme's own to make, which was found over the collections as they read then.
      // With no wait: `beforeWrite` ended on whether another window wrote, and nothing may come between that and the first write (#6009).
      if (!moves.length && inFile.some((c) => c.modes.some((m) => (modesBefore.get(m.modeId) ?? m.name) !== m.name))) host = hostAsWritten(file, inFile, sought);
      // #6009: what the file holds as the write starts, known only when it is the saved brand's (`fileAgrees`).
      if (!notes.started) {
        const { mark } = brandMark(host.root), now = await readValues(host, tick);
        const here = await movedHere(host, now, tick).catch(() => null);
        // #678: with each place the file's record can't vouch for marked as such, the rest is known.
        notes.start(now, !!here || await fileAgrees(host, mark, now, tick));
        // #678: nobody was asked, so what the file's own record knows a person changed stays.
        notes.hands = handValues(now, here?.moved ?? [], [...here?.moved ?? [], ...here?.doubt ?? []]);
      }
      // THE IN-PROGRESS MARK (#3697 M3): the print of what was written is cleared before the first write and stamped again
      // after the last. A run that throws part-way, or a plugin closed mid-run, leaves new variables under the old stored
      // brand; with the old print beside it, the recount (`themeDue`) read the file as matching that brand. With no print,
      // the file reads as due until a whole run stamps it (`theme-emission.ts`: a file with no print reads as differing).
      details.begin();   // #7102: before the print it is read against is cleared
      stampEmission(host.root, '');
      sayComing(host.root, markOf(input));   // #6009: the brand this is writing, for a window that has not its saved brand yet
      // #6013: this build is writing the theme, said before the first write so a run that stops part-way says so too.
      stampBuild(host.root, ['theme']);
      // #5198 slice 2: the record of each value written goes with the print, and is stamped again with it after the last write.
      clearRecord(host.root);
      // ONE rename pass across all four variable executors (#1013). Built here rather than inside each
      // one because the static validation must happen once, before any write, and because a designer
      // reads a single list of what moved — not four. Since #1035 constructing it also RENAMES THE
      // COLLECTIONS, in one topologically-ordered, all-or-nothing pre-pass — so it must be awaited here,
      // before the first executor, and not moved below one of them: while #1013's map held
      // `color → color.appearance` and `surface → color` it was a CHAIN, and an executor that renamed its
      // own collection on the way past would apply half of it. #1148 retired both entries, so the shipped
      // map is no longer a chain — the pre-pass stays here because the atomicity obligation stated at
      // `beginMigration` is independent of how many entries the map holds, and a future entry can
      // reintroduce a chain without a change on this line.
      const mig = await beginMigration(host.variables);
      renameModes(moves);
      // #5279: the modes a person made under a name written below, read now for the run log. Each writer steps its own aside.
      const planned = preflightPlanOf(exec, names).modes ?? [], nowCols = await host.variables.getLocalVariableCollectionsAsync();
      const handModes = handModesOf(nowCols, planned);
      const lostModes = lostModesOf(nowCols, planned);   // #7104
      // THE BINDING TARGETS' COLLECTIONS (#1904): the ones the pre-flight checked, so every style, text-style and wash
      // binding below resolves where it looked. After the rename pre-pass, so each carries the name the writers find.
      const bindIn = bindingCollectionsOf(preflightPlanOf(exec, names));
      // ONLY WHAT DIFFERS (#6595): what each variable writer below is handed, so a value the file holds already isn't written.
      const byAlias = [...cutPlans, ...motionPlan, ...brandCuts].map((p) => ({ modes: p.modes, rows: p.rows.map((r) => ({ name: r.name, targetsByMode: r.aliasByMode })) }));
      const vars = onlyWhatDiffers(host.variables, plannedLinks([{ modes: colorPlan.color.modes, rows: colorPlan.color.aliases }, ...floatPlan.map((p) => ({ modes: p.modes, rows: p.aliases })), ...byAlias]), bindIn, details, notes.hands);
      // FLOAT axes (#146): core/dimension, space/radius/size/border-width/focus/opacity + layout. FIRST, since
      // the tinted wash moved into its variable (#1614, #1646): a wash's color value aliases an `opacity/<n>`
      // variable, so the opacity collection must exist before the color pass binds it. Nothing in the FLOAT
      // axes reads a color variable, so nothing depends on the old order.
      await pace?.stage('float', 0);
      // THE BRAND LAYER'S TWINS (#4472, `write-brand.ts`): first of every variable, literal values only, so every row
      // below that aliases a twin finds it. Their own aliases bind at the end of the motion stage. A one-brand file: no-op.
      // #6937: a face only a layer uses, loaded when a font write is refused over it.
      const loadFace = (x: { family: string; style: string }): Promise<unknown> => host.loadFontAsync(x);
      const keptModes = await keptModesOf(brandPlan, host.variables);
      const bt = await writeBrandTwins(brandCuts, vars, mig, tick, bindIn, loadFace);
      const f = await applyFloatPlan(floatPlan, vars, mig, tick, bindIn);
      // Colour axis (#108): the `core` palette slice + the one `color` collection, per-mode alias-bound.
      // The pointer-tier executor that used to run next went with the tier (#1148) — there is no second
      // collection to alias into, so the cross-call ordering dependency it existed for is gone too.
      await pace?.stage('color', 1);
      const r = await applyWritePlan(colorPlan, vars, mig, tick, names, bindIn);
      // STYLE axes (shadow/gradient lane): Effect Styles (shadow/* + shadow-dark/*) + Paint Styles
      // (gradients, baked stops). The global `figma` structurally satisfies the StylesApi port.
      await pace?.stage('styles', 2);
      // THE STYLE RENAME PASS (#1040): a style the engine renamed takes its new name in place first, so the writer
      // finds it under that name and the layers using it follow. A no-op while the record is empty.
      const sr = await renameStylesForPlan(stylesPlan, host, renames.length ? [...modeStyleRules(renames), ...STYLE_RENAMES] : undefined);
      // #678: a style somebody changed is kept, by what the three writers below are handed.
      const styled = keptStyles(host, notes.hands, details);
      const noted = notedStyles(stylesPlan, styled.host, tick);
      const s = await applyStylesPlan(stylesPlan, noted.port, noted.tick, bindIn);
      // GRID STYLES (#1480): one reusable Figma Grid Style per breakpoint (`sm`, …; renamed in place from `Grid / sm`, #2467), sourced from
      // the same layout data as the numeric `layout` collection. STATIC — a grid style cannot mode-switch
      // off a variable — so N breakpoints = N styles, coexisting with the variables (the responsive source
      // of truth). The global `figma` structurally satisfies the GridStylesApi port (createGridStyle +
      // getLocalGridStylesAsync). No binding, so nothing here can miss.
      await pace?.stage('grid', 3);
      const gs = await applyGridStylePlan(gridPlan, styled.host, tick);
      // TYPOGRAPHY (#237): core/font + type-sets variables first (bound targets must exist), then Text
      // Styles.
      await pace?.stage('type-vars', 4);
      const tv = await applyVarCollectionPlan(cutPlans, vars, mig, tick, bindIn, loadFace);
      // THE WEIGHT VARIABLES THE BRAND NO LONGER USES (#4474, owner decision A), after the weight roles alias their new
      // weights. Narrow: only `…/font/weight/<n>` in the font plan's own collection (`retire-weights.ts`).
      const rw = await retireUnusedWeights(host.variables, cutPlans, notes.hands?.any);
      // The Text Style port needs figma's style/font surface + figma.variables' getter (`theme-ports.ts`).
      await pace?.stage('text-styles', 5);
      const tr = await renameTextStylesForPlan(textPlan, textApiOf(host));   // #1040, as for the styles above
      const ts = await applyTextStylePlan(textPlan, styled.text, tick, bindIn);
      // MOTION (#2412): TIMING durations + EASING curves, roles and springs, through the same mixed-type
      // executor. AFTER the FLOAT axes (#4589): a `motion/distance/*` aliases the `space/*` variable they wrote.
      await pace?.stage('motion', 6);
      const mv = await applyVarCollectionPlan(motionPlan, vars, mig, tick, bindIn);
      // The twins' own aliases, now that every primitive exists, then each twin no row reads any more removed (#5281 item 2).
      const bl = await bindBrandTwins(brandCuts, bt, vars, mig, tick, bindIn, host, loadFace, notes.hands?.any);
      bl?.refused.push(...await fillKeptModes(keptModes, brandPlan, host.variables, tick, loadFace));
      const cols = await host.variables.getLocalVariableCollectionsAsync();
      // THE OLD BRAND MODES (#5356, owner decision A): a mode on another collection that a brand in `brand` replaced (the
      // old `brand-b` on `color` and `core`). Kept, never removed here (docs/47 §2.12); the run log names them and offers
      // Clean up, which removes them on the designer's confirm. Only the engine's own modes (the stamp), as Clean up offers. None for a file with one brand.
      const old = oldModeNamesOf(plans.theme, brandPlan[0]?.modes.slice(1) ?? []);
      // A mode `brand` doesn't hold the colors of (`unmovedModesOf`) is on neither line: Clean up doesn't offer it.
      const unmoved = unmovedModesOf(plans.theme, brandPlan[0]?.modes ?? []);
      const ob = brandPlan.length ? supersededBrandModes(cols.map((c) => { const named = c.modes.filter((m) => supersededBrandMode(m.name, old)); const own = named.length ? ownedModeIds(c) : []; return { name: c.name, modes: named.filter((m) => own.includes(m.modeId)) }; }), old, brandPlan[0].name).filter((o) => !unmoved.includes(o.mode)) : [];
      // THE OTHER LEFTOVER MODES ON `core` (#5642, owner decision Q4 A): every mode an earlier theme gave it that no plan
      // here writes and `ob` doesn't name, such as a removed custom mode's, by Clean up's own rule (`staleModesOf`). Kept.
      const core = cols.find((c) => c.name === names.core);
      const corePlanned = [...floatPlan, ...cutPlans].filter((p) => p.name === names.core).flatMap((p) => p.modes);
      const lm = core ? staleModesOf(core.modes, corePlanned, ownedModeIds(core)).map((m) => m.name).filter((n) => !unmoved.includes(n) && !ob.some((o) => o.collection === core.name && o.mode === n)) : [];
      // #4472 (Q-AM1 A): and the brands `brand` still holds that this theme doesn't, a removed or renamed one's mode.
      const brandCol = cols.find((c) => c.name === brandPlan[0]?.name);
      const lb = brandCol ? staleModesOf(brandCol.modes, brandPlan[0]!.modes, ownedModeIds(brandCol)).map((m) => m.name) : [];
      // #5279: and a mode `size` or `control` still holds after its density came off. Kept, at the heights it had.
      const ld = ['size', 'control'].flatMap((name) => {
        const col = cols.find((c) => c.name === name), plan = floatPlan.find((p) => p.name === name);
        const modes = col && plan ? staleModesOf(col.modes, plan.modes, ownedModeIds(col)).map((m) => m.name) : [];
        return modes.length ? [{ collection: name, modes }] : [];
      });
      // THE ANIMATION STYLES (#2857 phase 3), after the preset variables they bind exist. A host with no animation styles
      // skips this and says so (`supportsAnimationStyles`).
      const as = await applyAnimationStylesPlan(plans.animationPlan, host, tick, bindIn);
      // THE `core` VARIABLES NO SLICE OWNS (#1109), read after the three `core` writers ran: each reports its own slice,
      // so a variable in a group none of them owns was in no report. Only here are all three slices in scope.
      const uc = await unownedCore(host.variables, names.core, [
        colorPlan.palette.map((r) => r.name),
        ...floatPlan.filter((p) => p.name === names.core).map((p) => p.create.map((r) => r.name)),
        ...fontPlan.filter((p) => p.name === names.core).map((p) => p.rows.map((r) => r.name)),
      ], mig);
      // #6009: what this window knows the file holds, so a later panel can tell whether its variables and styles are this
      // brand's. Never read back: another window's values could be in the file by now. Whole or not: a run that missed a
      // target still left these values with this brand. Left below with the brand, with nothing awaited between (#678).
      const held = notes.values(), leaveStamp = await heldStamp(held, tick, notes.hands?.marks());
      // Persist the exact knobs alongside the variables (#131) — so re-opening this file rehydrates
      // the UI to THIS brand, not the default. Only after a real materialisation (inside the try).
      persistInput(host.root, input);
      // #3422 Q44.1 A: and the print of what was written, so the recount can tell an engine update apart (`theme-emission.ts`).
      // #6017: a run that was refused a value or missed a target stamps none, so Theme stays due; a font it lacked is kept
      // with the print, so Theme is due again once the font is there (`theme-left-out.ts`).
      const skippedNames = new Set(ts.skipped.map((x) => x.name));
      const left = leftOutOf({
        misses: [r, f, s, tv, ts, mv, ...(bl ? [bl] : [])].reduce((n, x) => n + x.misses.length, 0),
        refused: [...tv.refused, ...mv.refused, ...(bl?.refused ?? [])],
        skipped: textPlan.filter((x) => skippedNames.has(x.name)).map((x) => ({ family: x.fontFamilyPrimary, style: x.fontStyle })),
        unavailable: pf.unavailable.map((x) => x.face), fallbacks: weightFallbacks,
      });
      const print = left.unfinished ? '' : emissionOf(plans);
      stampEmission(host.root, print);
      stampLeftOut(host.root, print, left.fonts, stylesByFamily);
      // #5198 slice 2 (Q5198.4 A): and each value it wrote, per collection, so the Updates drawer's Theme slide-over can say
      // what a later Theme would change (`theme-record.ts`). Taken from the plans as built, as the print is.
      if (print) stampRecord(host.root, recordOf(plans), print);
      leaveStamp(host.root, markOf(input));
      await clearPutDown(host.root, HELD_KEY, tick);   // all of it is in the stamp
      // #7104: the name each mode was written under, so the next run knows one somebody renames.
      const ofTheme = new Set(planned.map((p) => p.collection)), given = new Set([...sought, ...moves.map((m) => m.to), ...handModes.map((m) => m.to)]);
      for (const c of cols) if (ofTheme.has(c.name)) { noteModeNames(c, given, modesBefore); await tick(); }
      const renamedModes: NamedMode[] = [];
      for (const c of await file.variables.getLocalVariableCollectionsAsync()) if (ofTheme.has(c.name)) { renamedModes.push(...renamedModesOf(c, wroteModes)); await tick(); }
      const modeNames = new Map(cols.flatMap((c) => c.modes.map((m) => [m.modeId, m.name] as const)));
      return { held, handsKept: notes.hands?.kept((m) => modeNames.get(m) ?? m) ?? [], looped: [...notes.hands?.loops ?? []], details, lostModes, renamedModes, mig, r, f, s, gs, tv, ts, mv, as, uc, rw, bl, ob, lm, lb, ld, handModes, styleRenames: [...sr, ...tr], modeMoves: moves };
      // Stopped or whole: what was written is Prism3's.
      } finally { details.stamp(); }
    },
  );
  return { plans, pf, guarded, before, chose, exec, names, applied, weightFallbacks, brandFonts };
};
