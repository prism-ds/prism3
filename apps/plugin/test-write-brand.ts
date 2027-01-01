/**
 * THE BRAND LAYER WRITER (#4472, docs/47 §2.16–§2.18, §3 step 6; #5281 item 2) — Apply Theme puts a two-brand file's
 * `brand` collection into Figma, converts a file that held one brand, and keeps the layer right as brands are added and
 * re-imported.
 *
 *   npx tsx apps/plugin/test-write-brand.ts
 *
 * Every arm runs the plugin's real `runApplyTheme` (`src/apply-theme.ts`) into `FileShim` (`file-shim.ts`, the one file
 * model). The brand files are built the way the engine builds them: the prism3 example (two brands since Q-BL5 A), and
 * prism3 with harbor and aurora added through `addBrandAsModes`. Expected values are names and modes typed here, or read
 * from the one-brand file the apply wrote before, never from the writer's own plan (docs/34).
 *
 *   A  CONVERSION — a file themed with the old prism3 (Brand B a plain `brand-b` custom mode) takes the two-brand prism3:
 *      `brand` is created with `prism3` then `brand-b`; every color role and font family keeps its variable id and now
 *      aliases its twin in every appearance, high contrast included, and the file's own brand resolves to the same color in all
 *      four; the old `brand-b` color mode stays with its values
 *      (§2.12); every twin is hidden from publishing with no scopes or code syntax (§2.18). #5356: the old `brand-b` modes
 *      on `core` and `color` stay after Apply, and the run log names them and offers Clean up.
 *   B  A THIRD BRAND MOVES ROWS IN — prism3 + harbor leaves `radius/md` plain; adding aurora gives it a twin, the row keeps
 *      its id and aliases the twin, harbor's twin holds prism3's value and aurora's its own.
 *   C  A RE-IMPORT MOVES ROWS OUT — aurora re-imported with prism3's radius makes the radius rows plain again and removes
 *      their twins; a twin some variable still aliases is kept and named, never removed.
 *   D  THE COMPONENT'S FAMILY FOLLOWS THE BRAND (JOB 137's third lesson) — a text style's `fontFamily` binding resolves
 *      through `core/font/family/display` to its twin, which holds Instrument Serif in `brand-b` and the file's face in
 *      `prism3`.
 *   E  CAPACITY — a plan allowing one mode refuses the layer before any write, naming the brand collection; a `brand`
 *      collection that would pass Figma's 5,000-variable cap refuses too, before any write.
 *   G  ORDER — the read-only variable cap refuses before the mode probe (which writes a scratch collection) is asked,
 *      and the paste path's capacity step refuses the same file.
 *   F  FONTS (JOB 137's second lesson) — every brand's family is crossed with the cut of each text style bound to it and
 *      preloaded: with Instrument Serif installed its cuts load, without it the run names it. #5355: Apply Theme checks every
 *      brand's families and cuts against this Figma (or, with no font list, the preload's loads), names the missing ones
 *      with their brand, and still writes; a brand cut the file's own styles also cross is still named by the preload.
 *      Mutations: the check skipped (`brandFonts` always []) → `#5355 F: without Instrument Serif…`; a crossed brand face's
 *      failed load swallowed (the promotion dropped) → `#5355 F: a brand cut the file's own styles also cross…`.
 *   K  A FONT FAMILY IS A TYPEFACE TOKEN (#5642, Q2 A) — a file as the plugin before #5642 left it (no typeface variables,
 *      each family or twin holding its font as text) takes the theme again, by Apply Theme and by the agent paste: the
 *      typefaces are created, every family and twin keeps its id, and the chain ends on the font each brand names. A host
 *      that spells cuts its own way still gets its own spelling, and a custom mode's own family is still loaded first.
 *      Mutations: `isTypefaceVar` always false → `#5642 K: … spelling` and `#5642 K: … custom mode`; the engine's family
 *      alias back to null → `#5642 K: … chain`.
 *   L  A TWO-BRAND FILE FROM BEFORE HIGH CONTRAST PER BRAND (#4472 phase 3) — the same theme applied over it adds each
 *      brand's high contrast and nothing else moves: every variable keeps its id, the file's own brand resolves the same
 *      in all four appearances, Brand B's light and dark hold, its high contrast becomes its own, and a second run changes
 *      nothing. Mutation: APPEARANCES in `emit-figma-brand.ts` back to light and dark → `#4472 L: the update adds …`.
 *   M  A BRAND'S OWN GRAYS AND STATUS COLORS (#4472 phase 3) — a file whose harbor was added before they came in is
 *      updated by adding harbor again: 80 palette variables join `core`, two washes take a twin and nothing else is added, every variable keeps its
 *      id, a designer's edits hold, prism3 and Brand B look the same, and harbor's page is its own. Applying the theme as
 *      it was saved moves nothing. Mutation: the grays never taken in `addBrandAsModes` → `#4472 M: adding harbor again …`.
 *   N  A CUSTOM MODE RENAMED AT LOAD (#4472, Q-HC2 A) — a file saved before #5779 whose custom mode holds a name generated high
 *      contrast takes now: the update renames its Figma modes and its shadow styles in place, so every id and value stays, a
 *      plan at its mode limit still fits, and the Updates drawer lists nothing as added. Mutations: the `renameMode` loop
 *      dropped from Apply Theme → `#4472 N: the update renames …`; `beforeMoves` returning the plan → `#4472 N: … mode limit`;
 *      `recordAsRenamed` returning the record → `#4472 N: … drawer`.
 *   O  A BRAND'S CUT IN ITS FONT'S OWN SPELLING (#5974) — Brand B limits its heaviest weight, and its font spells the cut
 *      `SemiBold` where the engine writes `Semi Bold`: every write of a cut twin names a style the font has, with and
 *      without Arabic, and the file ends as the agent paste leaves it. Mutation: either `writeBrandTwins` or
 *      `bindBrandTwins` given `brandPlan` → `#5974 O: … writes`.
 *   P  A FILE THAT STILL HOLDS THE TERTIARY TEXT COLOR (#6693) — an update keeps both old variables and their twins, ids and
 *      colors, and names them. Mutation: `read.has(v.id)` dropped from `removeOrphanTwins` → `#6693 P: an update keeps …, two
 *      brands`.
 *   Q  A FILE THAT HOLDS THE OLD RESTING LINK NAMES (#4165) — an update and the agent paste rename the four variables, and a
 *      two-brand file's sixteen twins, in place. Mutations: every `DEPRECATIONS` row onto a `link.rest` dropped from
 *      `deriveVariableRenames` → `#4165 Q: … four link variables`; `link-rest-brand-twins-4165` dropped → `#4165 Q: … hidden twins`.
 *   R  A BRAND REMOVED IN STUDIO (#4472, Q-AM1 A) — what the Theme line in Update file says, held against the file: the last
 *      added brand's frames show the file's own; one of several keeps its colors and fonts; its mode is named in the log
 *      and taken back by name; and Clean up keeps a pinned mode's colors. Mutation: `keepUsedByKeptModes` returning the plan
 *      → `#4472 R: while a layer pins …`.
 *   S  A MODE'S OWN DENSITY (#5279) — over a file that exists, Dark's heights land in a new `dark` mode and Brand B's in its
 *      twins; every id holds, and so do a mode and a variable a person added. A `dark` mode a person made steps aside. Mutations: `size` left
 *      out of `figmaLayered` → `#5279 S: … Brand B's spacious`; the step aside dropped from `reconcileModes` → `#5279 S: … keeps
 *      its id and values`; `runStepAside` renaming nothing → the same, with a ledger; `baked`
 *      not set → `#5279 S: the paste with a ledger: … once`; the stamp taken out of its `finally` → `#5279 S: a run stopped …`.
 *   T  A MODE A PERSON ADDED TO `core` (#6782) — by Update file, the agent paste and the paste with a ledger: what they set holds,
 *      a variable the run makes has a value there, and a leftover mode of Prism3's own is filled. Mutations: `isNew` true for
 *      every row → `#6782 T: … a person set …`; false → `#6782 T: … this run made …`; the palette's first mode by position →
 *      `#6782 T: … first mode too`; `provenModeIds` returning the whole stamp → `#6782 T: … with no stamp …`; `modes:presumed` dropped
 *      in `mergeLedgers` → the same, with a ledger; `presumed` not set in `modesAsideOf` → `#6782 T: … doesn't say a person …`; the
 *      palette compared in the first mode → `#6782 T: … the paste's report …`.
 */
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { pendingModeRenames, persistInput, restoreInput } from './src/persist-figma';
import { modeNamesOf, modesAsideNote, recordAsRenamed, renameModes, resolveModes } from './src/rename-modes';
import { detailOf, recordOf } from './src/theme-record';
import { staleModesOf } from './src/prune-figma';
import { ownedModeIds } from './src/write-figma';
import { brandFamilyFaces, brandFontGapLines, modeFamilyFaces } from './src/preload-fonts';
import { modeLimitLine, variableLimitLine } from './src/preflight';
import { brandLayerItem, brandLayerChangeNotes, removeOrphanTwins } from './src/write-brand';
import { keepUsedByKeptModes, leftoverCoreModesItem, supersededBrandModesItem } from './src/prune-figma';
import { plansOfTheme } from './src/apply-theme';
import { plainTheme, writeOld } from './plain-modes';
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { addBrandAsModes } from '@prism3/engine/harness';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const J = (x: unknown): string => { const s = JSON.stringify(x); return s && s.length > 220 ? `${s.slice(0, 220)}…` : String(s); };

const ex = exampleBrands as Record<string, BrandInput>;
const prism3 = structuredClone(ex.prism3), harbor = structuredClone(ex.harbor), aurora = structuredClone(ex.aurora);
/** The prism3 example as it was before Q-BL5 A: Brand B as one plain custom mode, `brand-b`, on light. */
const oldPrism3 = (): BrandInput => {
  const p = structuredClone(prism3) as BrandInput & Record<string, any>;
  const rename = (o: Record<string, unknown> | undefined) => {
    if (!o) return o;
    const { 'brand-b-light': light, 'brand-b-dark': _dark, ...rest } = o;
    return light === undefined ? rest : { ...rest, 'brand-b': light };
  };
  return { ...p, customModes: [{ name: 'brand-b', base: 'light' }], modePalettes: rename(p.modePalettes), modeLevers: rename(p.modeLevers), overrides: rename(p.overrides), surfaces: rename(p.surfaces) } as BrandInput;
};
/** prism3 with Brand B taken out: one brand, the house brand alone. */
const prism3Alone = (): BrandInput => {
  const { customModes: _c, modePalettes: _p, modeLevers: _l, ...rest } = structuredClone(prism3) as BrandInput & Record<string, any>;
  const drop = (o: Record<string, unknown> | undefined) => o && Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('brand-b')));
  return { ...rest, overrides: drop(rest.overrides), surfaces: drop(rest.surfaces) } as BrandInput;
};

/** Every face any text style of these brands sets, installed in the file, plus `extra`. */
const facesFor = (inputs: BrandInput[], extra: { family: string; style: string }[] = []) => {
  const out = new Map<string, { family: string; style: string }>();
  for (const i of inputs) {
    const p = themePlans(i);
    for (const r of p.textPlan) out.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
    for (const f of brandFamilyFaces(p.brandPlan, p.textPlan)) out.set(`${f.family}|${f.style}`, f);
  }
  for (const f of extra) out.set(`${f.family}|${f.style}`, f);
  return [...out.values()];
};
const fileFor = (inputs: BrandInput[]): FileShim => { const f = new FileShim(); f.faces = facesFor(inputs); return f; };
const apply = async (input: BrandInput, f: FileShim, modesWere?: unknown) => runApplyTheme(input, f as any, undefined, undefined, undefined, modesWere);
/** An apply whose throw is a named failure, not a crash: a refused `addMode` mid-write throws (#4157's whole point). */
const tryApplyWere = async (input: BrandInput, f: FileShim, modesWere?: unknown): Promise<{ ok: false; threw: string; limit?: undefined; variableLimit?: undefined } | Awaited<ReturnType<typeof runApplyTheme>>['guarded']> => {
  try { return (await apply(input, f, modesWere)).guarded; } catch (e) { return { ok: false, threw: (e as Error).message }; }
};
const tryApply = (input: BrandInput, f: FileShim) => tryApplyWere(input, f);

const col = (f: FileShim, name: string): any => f.collections.find((c: any) => c.name === name);
const v = (f: FileShim, name: string): any => f.vars.find((x: any) => x.name === name);
const modeId = (c: any, name: string): string | undefined => c?.modes.find((m: any) => m.name === name)?.modeId;
const nameOf = (f: FileShim, x: unknown): string | null => {
  const a = x as { type?: string; id?: string } | null;
  return a && typeof a === 'object' && a.type === 'VARIABLE_ALIAS' ? (f.vars.find((y: any) => y.id === a.id)?.name ?? `?${a.id}`) : null;
};
/** What a variable holds in a mode of its collection: an alias by its target's name, else the value. */
const at = (f: FileShim, name: string, mode: string): unknown => {
  const x = v(f, name);
  const c = x && f.collections.find((k: any) => k.id === x.variableCollectionId);
  const raw = x?.valuesByMode[modeId(c, mode) ?? ''];
  return nameOf(f, raw) ?? raw;
};
const brandVars = (f: FileShim): any[] => { const b = col(f, 'brand'); return b ? f.vars.filter((x: any) => x.variableCollectionId === b.id) : []; };

const ROLE = 'pds3/color/background/primary';
const FAMILY = 'pds3/core/font/family/display';
const RADIUS = 'pds3/radius/md';

const main = async () => {
  // ── A  CONVERSION ─────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('A — a file with one brand converts to the brand layer');
  {
    const f = fileFor([oldPrism3(), prism3]);
    await writeOld(oldPrism3(), f);
    const roleId = v(f, ROLE)?.id, familyId = v(f, FAMILY)?.id;
    const oldBrandB = at(f, ROLE, 'brand-b');
    ok(!col(f, 'brand') && JSON.stringify(col(f, 'color')?.modes.map((m: any) => m.name)) === '["light","dark","hc-light","hc-dark","brand-b"]',
      `A premise: the old prism3 writes Brand B as a fifth color mode and no brand collection (${J(col(f, 'color')?.modes.map((m: any) => m.name))})`);
    const APPS = ['light', 'dark', 'hc-light', 'hc-dark'];
    // Every color role's end of chain in each appearance, the file's own brand picked: what a designer sees.
    const seen = (): Record<string, unknown> => Object.fromEntries(f.vars.filter((x: any) => x.name.startsWith('pds3/color/')).flatMap((x: any) => APPS.map((m) => {
      let name = x.name as string, val: unknown = at(f, name, m);
      while (typeof val === 'string' && v(f, val)) { name = val; val = at(f, name, name.startsWith('pds3/brand/') ? 'prism3' : name.startsWith('pds3/color/') ? m : 'Default'); }
      return [`${x.name} @${m}`, val] as const;
    })));
    const seenBefore = seen();
    const idsBefore = new Map(f.vars.map((x: any) => [x.name as string, x.id as string]));
    const r = await apply(prism3, f);
    const g = r.guarded;
    ok(g.ok, `A: the two-brand prism3 applies over it${g.ok ? '' : ` — ${J(g)}`}`);
    ok(JSON.stringify(col(f, 'brand')?.modes.map((m: any) => m.name)) === '["prism3","brand-b"]',
      `A: the brand collection is created with prism3 first, then brand-b (${J(col(f, 'brand')?.modes.map((m: any) => m.name))})`);
    ok(v(f, ROLE)?.id === roleId && v(f, FAMILY)?.id === familyId,
      'A: the color role and the font family keep their variable ids, so every binding to them holds');
    ok(at(f, ROLE, 'light') === 'pds3/brand/light/color/background/primary' && at(f, ROLE, 'dark') === 'pds3/brand/dark/color/background/primary',
      `A: the role is re-pointed: light and dark alias their twins (${J([at(f, ROLE, 'light'), at(f, ROLE, 'dark')])})`);
    ok(at(f, 'pds3/brand/light/color/background/primary', 'prism3') === 'pds3/core/palette/white',
      `A: the light twin's prism3 mode lands on the file's own color (${J(at(f, 'pds3/brand/light/color/background/primary', 'prism3'))})`);
    ok(JSON.stringify(['hc-light', 'hc-dark'].map((m) => at(f, ROLE, m))) === '["pds3/brand/hc-light/color/background/primary","pds3/brand/hc-dark/color/background/primary"]',
      `A: high contrast is re-pointed too, each to its own twin (${J(['hc-light', 'hc-dark'].map((m) => at(f, ROLE, m)))})`);
    const seenAfter = seen(), movedColors = Object.keys(seenBefore).filter((k) => JSON.stringify(seenBefore[k]) !== JSON.stringify(seenAfter[k]));
    ok(Object.keys(seenBefore).length > 1000 && !movedColors.length,
      `A: with prism3 picked, all ${Object.keys(seenBefore).length} role colors are what they were, in all four appearances (moved: ${J(movedColors.slice(0, 3))})`);
    const lostIds = [...idsBefore].filter(([n, id]) => v(f, n)?.id !== id).map(([n]) => n);
    ok(!lostIds.length, `A: all ${idsBefore.size} variables the file had keep their ids (lost: ${J(lostIds.slice(0, 3))})`);
    ok(at(f, FAMILY, 'Default') === 'pds3/brand/core/font/family/display' && at(f, 'pds3/brand/core/font/family/display', 'brand-b') === 'pds3/core/font/typeface/instrument-serif'
      && at(f, 'pds3/core/font/typeface/instrument-serif', 'Default') === 'Instrument Serif',
      `A: the display family aliases its twin, which aliases the Instrument Serif typeface for brand-b (#5642) (${J([at(f, FAMILY, 'Default'), at(f, 'pds3/brand/core/font/family/display', 'brand-b')])})`);
    ok(col(f, 'color')?.modes.some((m: any) => m.name === 'brand-b') && JSON.stringify(at(f, ROLE, 'brand-b')) === JSON.stringify(oldBrandB),
      'A: the old brand-b color mode stays, holding what it held (§2.12: nothing renamed or removed)');
    // #5356 (owner decision A): the old modes are offered, never removed by Apply. Their names and the line are typed here.
    const OFFER = 'Old brand modes: brand-b on core and color. The brand collection holds that brand now. Nothing was removed — Update file › Clean up offers to remove them';
    ok(g.ok && JSON.stringify(g.result.ob) === '[{"collection":"core","mode":"brand-b"},{"collection":"color","mode":"brand-b"}]'
      && ['core', 'color'].every((c) => col(f, c)?.modes.some((m: any) => m.name === 'brand-b')) && supersededBrandModesItem(g.ok ? g.result.ob : []) === OFFER,
      `#5356 A: the old brand-b modes stay on core and color, and the run log offers Clean up for them (${J(g.ok ? g.result.ob : g)}, "${supersededBrandModesItem(g.ok ? g.result.ob : [])}")`);
    const twins = brandVars(f);
    const loud = twins.filter((x: any) => x.hiddenFromPublishing !== true || x.scopes.length !== 0 || Object.keys(x.codeSyntax ?? {}).length).map((x: any) => x.name);
    ok(twins.length > 100 && !loud.length, `A: all ${twins.length} brand variables are hidden from publishing, with no scopes or code syntax (${J(loud.slice(0, 3))})`);
    const bl = g.ok ? g.result.bl : null;
    ok(!!bl && bl.created === twins.length && bl.total === twins.length && !bl.misses.length && !bl.refused.length
      && brandLayerItem(bl) === `Brands: 2 (prism3, brand-b), ${twins.length} brand variables (+${twins.length})`,
      `A: the run reports the layer, every twin created and bound with no miss ("${brandLayerItem(bl)}", misses ${J(bl?.misses)})`);
    ok(g.ok && !g.result.r.misses.length && !g.result.tv.misses.length && !g.result.f.misses.length,
      `A: every row found its twin: no color, float or font miss (${J(g.ok ? [...g.result.r.misses, ...g.result.f.misses, ...g.result.tv.misses].slice(0, 3) : null)})`);
    const again = await apply(prism3, f);
    ok(JSON.stringify(seen()) === JSON.stringify(seenAfter), 'A: applying the same file again changes no color');
    ok(again.guarded.ok && again.guarded.result.bl?.created === 0 && brandVars(f).length === twins.length && !again.guarded.result.bl?.removed.length,
      'A: applying the same file again creates nothing and removes nothing');
    const alone = await tryApply(prism3Alone(), fileFor([prism3Alone()]));
    ok(alone.ok && !alone.result.ob.length, `#5356 A: a file with one brand has no old brand mode to offer (${J(alone.ok ? alone.result.ob : alone)})`);
    // #5356 (R1): phase 2 named a brand's appearances `<brand>-light` and `<brand>-dark`; those modes are old brand modes too.
    // A mode that only shares the prefix is not. A designer's own collection (no engine stamp) is never offered, as Clean up never offers it.
    {
      const mine = f.createVariableCollection('Designer');
      mine.addMode('brand-b');
      const own = col(f, 'color');
      const stamped = JSON.parse(own.getSharedPluginData('prism3', 'modes:owned') || '[]') as string[];
      for (const n of ['brand-b-light', 'brand-b-dark', 'brand-bold']) stamped.push(own.addMode(n)); // engine-written, so stamped
      own.setSharedPluginData('prism3', 'modes:owned', JSON.stringify(stamped));
      const again2 = await apply(prism3, f);
      const names = again2.guarded.ok ? again2.guarded.result.ob.map((x: any) => `${x.collection}/${x.mode}`) : null;
      ok(JSON.stringify(names) === JSON.stringify(['core/brand-b', 'color/brand-b', 'color/brand-b-light', 'color/brand-b-dark']),
        `#5356 A: the <brand>-light and -dark modes are offered as old brand modes, a name sharing only the prefix and a designer's own collection are not (${J(names)})`);
    }
  }

  // ── B  A THIRD BRAND MOVES ROWS IN; C  A RE-IMPORT MOVES THEM OUT ───────────────────────────────────────────────
  console.log('B — a third brand that differs gives a plain row a twin');
  const two = addBrandAsModes(prism3, harbor).input;
  const three = addBrandAsModes(two, aurora).input;
  const f = fileFor([two, three, aurora]);
  {
    await apply(two, f);
    const radiusId = v(f, RADIUS)?.id;
    const plain = at(f, RADIUS, 'Default');
    ok(plain === 'pds3/core/dimension/4' && !v(f, 'pds3/brand/radius/md'),
      `B premise: with prism3, Brand B and harbor, radius/md is plain and has no twin (${J(plain)})`);
    const r = await apply(three, f);
    ok(r.guarded.ok, 'B: prism3 + harbor + aurora applies over it');
    ok(JSON.stringify(col(f, 'brand')?.modes.map((m: any) => m.name)) === '["prism3","brand-b","harbor","aurora"]',
      `B: aurora joins the brand collection as its fourth mode (${J(col(f, 'brand')?.modes.map((m: any) => m.name))})`);
    const tw = (m: string) => at(f, 'pds3/brand/radius/md', m);
    ok(v(f, RADIUS)?.id === radiusId && at(f, RADIUS, 'Default') === 'pds3/brand/radius/md',
      `B: radius/md keeps its id and now aliases its twin (${J(at(f, RADIUS, 'Default'))})`);
    ok(tw('prism3') === plain && tw('harbor') === plain && tw('brand-b') === plain && tw('aurora') !== plain && typeof tw('aurora') === 'string',
      `B: the twin holds prism3's value for prism3, Brand B and harbor, and aurora's own (${J(['prism3', 'brand-b', 'harbor', 'aurora'].map(tw))})`);
  }
  console.log('C — a re-import that makes a brand match moves the rows back out');
  {
    // A variable a designer made that reads one radius twin: that twin must be kept.
    const other = f.createVariableCollection('designer');
    const keeper = f.createVariable('mine/corner', other, 'FLOAT');
    keeper.setValueForMode(other.modes[0].modeId, f.createVariableAlias(v(f, 'pds3/brand/radius/sm')));
    const radiusTwins = brandVars(f).filter((x: any) => x.name.startsWith('pds3/brand/radius/')).map((x: any) => x.name).sort();
    const aurora2 = { ...aurora, radiusScale: prism3.radiusScale } as BrandInput;
    const again = addBrandAsModes(three, aurora2);
    const r = await apply(again.input, f);
    const g = r.guarded;
    const left = brandVars(f).filter((x: any) => x.name.startsWith('pds3/brand/radius/')).map((x: any) => x.name);
    ok(JSON.stringify(again.updated) === '["aurora-light","aurora-dark"]' && g.ok && radiusTwins.length >= 3,
      `C premise: aurora is re-imported in place with prism3's radius, over ${radiusTwins.length} radius twins (${J(again.updated)})`);
    ok(at(f, RADIUS, 'Default') === 'pds3/core/dimension/4',
      `C: radius/md is plain again, aliasing the file's own step (${J(at(f, RADIUS, 'Default'))})`);
    ok(JSON.stringify(left) === '["pds3/brand/radius/sm"]',
      `C: every orphaned radius twin is removed but the one a variable still reads (${J(left)})`);
    const bl = g.ok ? g.result.bl : null;
    // #6768: aurora's radius moved the large control's corner too, so its twin goes with the others.
    ok(!!bl && JSON.stringify(bl.removed) === JSON.stringify(['pds3/brand/control/size/lg/radius', ...radiusTwins.filter((n: string) => n !== 'pds3/brand/radius/sm')]) && JSON.stringify(bl.kept) === '["pds3/brand/radius/sm"]',
      `C: the run names what it removed and what it kept (removed ${J(bl?.removed)}, kept ${J(bl?.kept)})`);
    const notes = brandLayerChangeNotes(bl);
    ok(notes.length === 2 && notes[0]!.startsWith(`Removed ${bl!.removed.length} brand variables no brand needs now (`) && notes[1]!.startsWith('⚠ Kept 1 brand variable no brand needs now, because a variable still uses it (pds3/brand/radius/sm'),
      `C: the run log says both (${J(notes)})`);
    ok(nameOf(f, keeper.valuesByMode[other.modes[0].modeId]) === 'pds3/brand/radius/sm', 'C: the designer\'s variable still reads the twin it was bound to');
  }

  // ── D  THE COMPONENT'S FAMILY FOLLOWS THE BRAND ──────────────────────────────────────────────────────────────────
  console.log('D — a text style\'s family follows the brand switch');
  {
    const f2 = fileFor([prism3]);
    await apply(prism3, f2);
    const styles = f2.styles.text.filter((s: any) => nameOf(f2, s.boundVariables.fontFamily) === FAMILY);
    const twin = at(f2, FAMILY, 'Default');
    // Since #5642 the twin aliases a typeface in each brand's mode, and the typeface holds the font.
    const faceIn = (m: string) => at(f2, String(at(f2, String(twin), m)), 'Default');
    ok(styles.length >= 2 && twin === 'pds3/brand/core/font/family/display' && faceIn('brand-b') === 'Instrument Serif' && faceIn('prism3') === 'DM Sans',
      `D: ${styles.length} text styles bind ${FAMILY}, which aliases its twin: ${J(faceIn('prism3'))} in prism3, ${J(faceIn('brand-b'))} in brand-b`);
  }

  // ── E  CAPACITY ──────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('E — the capacity preflight refuses a file that cannot hold the layer');
  {
    const f3 = fileFor([prism3Alone(), prism3]);
    await apply(prism3Alone(), f3);
    ok(!col(f3, 'brand'), 'E premise: prism3 alone writes no brand collection');
    // The plan now allows one mode per collection (a file moved to a team on a smaller plan): every new mode is refused,
    // as Figma refuses it (`Limited to N modes only`).
    const make = f3.createVariableCollection.bind(f3);
    (f3 as any).createVariableCollection = (name: string) => {
      const c = make(name);
      const add = c.addMode.bind(c);
      c.addMode = (n: string) => { if (c.modes.length >= 1) throw new Error('in addMode: Limited to 1 modes only'); return add(n); };
      return c;
    };
    const before = JSON.stringify([f3.collections.map((c: any) => c.name), f3.vars.length]);
    const g = await tryApply(prism3, f3);
    const limit = !g.ok ? g.limit : undefined;
    ok(!g.ok && !!limit && limit.collection === 'brand' && limit.needed === 2 && limit.allowed === 1,
      `E: the two-brand prism3 is refused, naming the brand collection's 2 modes against the plan's 1 (${J(limit ?? g)})`);
    ok(JSON.stringify([f3.collections.map((c: any) => c.name), f3.vars.length]) === before, 'E: nothing was written: no collection and no variable');
    ok(!!limit && modeLimitLine(limit) === 'This file\'s Figma plan allows 1 mode per collection, and its brands need 2 in the brand collection. Nothing was written. Move the file to a team on a plan with more modes.',
      `E: the refusal says so in one line ("${limit ? modeLimitLine(limit) : ''}")`);

    const f4 = fileFor([prism3]);
    await apply(prism3, f4);
    const b = col(f4, 'brand');
    const twins = brandVars(f4).length;
    for (let i = 0; i < 5000 - twins + 1; i++) f4.createVariable(`designer/extra-${i}`, b, 'FLOAT');
    const count = f4.vars.length;
    const g4 = await tryApply(prism3, f4);
    const vl = !g4.ok ? g4.variableLimit : undefined;
    ok(!g4.ok && !!vl && vl.collection === 'brand' && vl.needed === 5001 && vl.allowed === 5000 && f4.vars.length === count,
      `E: a brand collection that would hold 5,001 variables is refused before any write (${J(vl)})`);
    ok(!!vl && variableLimitLine(vl) === 'Figma allows 5,000 variables in a collection, and "brand" would need 5,001. Nothing was written. Remove variables from that collection, then apply again.',
      `E: the refusal says so in one line ("${vl ? variableLimitLine(vl) : ''}")`);
  }

  // ── G  THE ORDER OF THE TWO CAPACITY CHECKS, AND THE PASTE PATH'S ────────────────────────────────────────────────
  console.log('G — the read-only variable cap runs before the mode probe, which writes; the paste path checks both');
  {
    // A file whose color collection lost two of its modes (so the apply would add modes, and the probe would be asked)
    // and whose brand collection is one variable from Figma's cap. The variable cap must refuse first: the probe makes
    // and removes a scratch collection, a write a refused apply must never make.
    const f5 = fileFor([prism3]);
    await apply(prism3, f5);
    const twins = brandVars(f5).length;
    for (let i = 0; i < 5000 - twins + 1; i++) f5.createVariable(`designer/extra-${i}`, col(f5, 'brand'), 'FLOAT');
    col(f5, 'color').modes = col(f5, 'color').modes.slice(0, 2);
    const made: string[] = [];
    const make = f5.createVariableCollection.bind(f5);
    (f5 as any).createVariableCollection = (name: string) => { made.push(name); return make(name); };
    const g = await tryApply(prism3, f5);
    ok(!g.ok && g.variableLimit?.collection === 'brand' && !made.length,
      `G: the variable cap refuses before the mode probe runs, so no scratch collection is ever made (${J({ variableLimit: !g.ok ? g.variableLimit : null, made })})`);

    // The paste path's capacity step, run as `use_figma` runs it, on the same file.
    const { themeScripts, number } = await import('./mcp-paste');
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
    const cap = number(themeScripts(prism3)).find((x) => x.label === 'capacity');
    const r = cap ? await new AsyncFunction('figma', cap.js)(f5) : null;
    ok(!!cap && cap.phase === 'preflight' && r?.ok === false && (r.variableLimit as any)?.collection === 'brand' && (r.variableLimit as any)?.needed === 5001 && !made.length,
      `G: the paste path's capacity step refuses the same file, naming the brand collection's 5,001, before any write (${J(r && { ok: r.ok, variableLimit: r.variableLimit, limit: r.limit, threw: r.threw })})`);
    const fresh = fileFor([prism3]);
    const r2 = cap ? await new AsyncFunction('figma', cap.js)(fresh) : null;
    ok(r2?.ok === true, `G: on a fresh file the paste path's capacity step passes (${J(r2 && { ok: r2.ok, threw: r2.threw })})`);
    // #5355: the same step reports the added brands' fonts this Figma lacks, and only theirs, as a warning that never sets `ok`.
    // The brand, family and cuts are typed here (docs/34); prism3's own faces are installed, so the own brand is left out.
    // #5204: Brand B's italic heading cut (its display/title twin) is the cut it draws. #5526: the display styles' base
    // cut, Bold (Regular before #5384), has that twin, so Brand B never draws Instrument Serif Bold, and it is not named.
    const noSerif = fileFor([prism3]);
    noSerif.faces = noSerif.faces.filter((x: any) => x.family !== 'Instrument Serif');
    const r3 = cap ? await new AsyncFunction('figma', cap.js)(noSerif) : null;
    ok(r3?.ok === true && JSON.stringify(r3.brandFonts) === JSON.stringify([{ brand: 'brand-b', family: 'Instrument Serif', styles: ['Italic'] }]),
      `#5355 G: without Instrument Serif the paste path's capacity step reports brand-b's missing family and cut, and ok stays true (${J(r3 && { ok: r3.ok, brandFonts: r3.brandFonts, threw: r3.threw })})`);
  }

  // ── F  FONTS ─────────────────────────────────────────────────────────────────────────────────────────────────────
  console.log('F — every brand\'s faces are loaded before the write');
  {
    const p = themePlans(prism3);
    const faces = brandFamilyFaces(p.brandPlan, p.textPlan);
    const display = [...new Set(p.textPlan.filter((r) => r.fontFamilyVar === FAMILY).map((r) => r.fontStyle))];
    ok(display.length > 0 && display.every((style) => faces.some((x) => x.family === 'Instrument Serif' && x.style === style)),
      `F: Instrument Serif is crossed with each display text style's cut (${J(display)})`);
    const with_ = fileFor([prism3]);
    const r1 = await apply(prism3, with_);
    const loadedSerif = [...with_.loaded].filter((k) => k.startsWith('Instrument Serif|'));
    ok(r1.guarded.ok && display.every((s) => loadedSerif.includes(`Instrument Serif|${s}`)),
      `F: with Instrument Serif installed, each of its cuts is loaded before the write (${J(loadedSerif)})`);
    // #5204: Brand B sets display and title italic (`modeLevers.<mode>.italicDefault`), so a brand switch sets their
    // styles' cut, through its `brand` twin, to Instrument Serif's italic. Expected is typed here: the cut Brand B's display
    // twin holds, read off the brand plan, is Italic, and that face is planned and loaded before the write.
    const cutTwin = p.brandPlan.flatMap((b) => b.rows).find((r) => r.name === 'pds3/brand/core/font/style/display/max');
    ok(JSON.stringify(cutTwin?.valuesByMode) === '["Bold","Italic"]',
      `F: #5204 premise: display's cut has a brand twin, Bold in prism3 (#5384) and Italic in Brand B (${J(cutTwin?.valuesByMode)})`);
    ok(faces.some((x) => x.family === 'Instrument Serif' && x.style === 'Italic') && loadedSerif.includes('Instrument Serif|Italic'),
      `F: #5204 Brand B's italic heading cut, Instrument Serif Italic, is planned and loaded before the write (${J(loadedSerif)})`);
    const without = new FileShim();
    without.faces = facesFor([prism3Alone()]).filter((x) => x.family !== 'Instrument Serif');
    const r2 = await apply(prism3, without);
    const named = r2.pf.unavailable.filter((u) => u.face.startsWith('Instrument Serif|')).map((u) => u.face);
    ok(named.length > 0 && r2.pf.unavailable.every((u) => u.origin === 'theme' || u.origin === 'file' || u.origin === 'crossed'),
      `F: without it, the run names each Instrument Serif cut it could not load (${J(named)})`);

    // #5355: every brand's families and cuts are checked against this Figma before the write, named with the brand, and the
    // theme is still written. The brand, family, cuts and line are typed here (docs/34), the cuts read off the text plan
    // and, since #5204, Brand B's italic cut twin. #5526: only the cut Brand B draws, Italic; the base cut, Bold since #5384, has
    // that twin, so it is loaded (arm F above) but not named.
    const GAP = [{ brand: 'brand-b', family: 'Instrument Serif', styles: ['Italic'] }];
    const LINE = "⚠ brand-b uses a font this Figma doesn't have: Instrument Serif (Italic). Text in brand-b shows Figma's missing-font state until it's installed. The theme was still written";
    ok(JSON.stringify(display) === '["Bold"]' && r2.guarded.ok && JSON.stringify(r2.brandFonts) === JSON.stringify(GAP) && JSON.stringify(brandFontGapLines(r2.brandFonts)) === JSON.stringify([LINE]),
      `#5355 F: without Instrument Serif, Apply Theme names brand-b's missing family and cuts, and still writes (${J(r2.brandFonts)}, ${J(brandFontGapLines(r2.brandFonts))})`);
    ok(r1.guarded.ok && JSON.stringify(r1.brandFonts) === '[]',
      `#5355 F: with every brand's fonts installed, nothing is named (${J(r1.brandFonts)})`);
    // #5526: the family is here with only the cut Brand B draws. Instrument Serif in Italic alone: Brand B's display resolves
    // to Italic (its cut twin), so nothing is named. Before #5526 the base cut, Regular, was crossed with Brand B's family
    // and named, a face Brand B never draws. Typed here (docs/34): the faces kept and the empty result.
    const italicOnly = new FileShim();
    italicOnly.faces = [...without.faces, { family: 'Instrument Serif', style: 'Italic' }];
    const r5 = await apply(prism3, italicOnly);
    ok(r5.guarded.ok && JSON.stringify(r5.brandFonts) === '[]',
      `#5526 F: with Instrument Serif in Italic only, the cut Brand B draws, nothing is named (${J(r5.brandFonts)})`);
    // The preload's own report names it too unless the transient face loads unreported: its failed load must land in
    // `crossedMisses`, not `unavailable` (the run summary's typeface-unavailable note reads that list). Typed here (docs/34).
    ok(!r5.pf.unavailable.some((u: { face: string }) => u.face === 'Instrument Serif|Bold') && r5.pf.crossedMisses > 0,
      `#5526 F: the preload does not report the transient Instrument Serif Bold as unavailable (${J(r5.pf.unavailable)}, crossedMisses ${r5.pf.crossedMisses})`);
    const italicOnlyPaste = fileFor([prism3]);
    italicOnlyPaste.faces = [...italicOnlyPaste.faces.filter((x: any) => x.family !== 'Instrument Serif'), { family: 'Instrument Serif', style: 'Italic' }];
    const { themeScripts: ts5526, number: n5526 } = await import('./mcp-paste');
    const cap5526 = n5526(ts5526(prism3)).find((x) => x.label === 'capacity');
    const r6 = cap5526 ? await new (Object.getPrototypeOf(async () => {}).constructor)('figma', cap5526.js)(italicOnlyPaste) : null;
    ok(r6?.ok === true && r6.brandFonts === undefined,
      `#5526 G: the paste path's capacity step names nothing for the same file (${J(r6 && { ok: r6.ok, brandFonts: r6.brandFonts, threw: r6.threw })})`);
    // #5526: the paste path's own preload report. Each paste step that carries the brand's faces hands them to the preload with
    // the `transient` mark, so the base cut Brand B never draws loads unreported there too: no step's `fonts.unavailable` names it.
    const pasteFonts: { face: string }[] = [];
    let pasteFontReports = 0;
    for (const sc of n5526(ts5526(prism3))) {
      const rs = await new (Object.getPrototypeOf(async () => {}).constructor)('figma', sc.js)(italicOnlyPaste);
      if (rs?.fonts) { pasteFontReports++; pasteFonts.push(...rs.fonts.unavailable); }
    }
    ok(pasteFontReports > 0 && !pasteFonts.some((u) => u.face === 'Instrument Serif|Bold'),
      `#5526 H: the paste's font preload does not name the transient Instrument Serif Bold as unavailable (${pasteFontReports} reports, ${J(pasteFonts)})`);
    // A real face with the same key as a transient one still names it: the transient mark never silences a drawn face. Typed here (docs/34).
    {
      const { preloadFonts } = await import('./src/preload-fonts');
      const { fontPreloadApiOf } = await import('./src/theme-ports');
      const host = new FileShim();
      host.faces = host.faces.filter((x: any) => x.family !== 'Instrument Serif');
      const { themePlans } = await import('./src/apply-theme');
      const plan = themePlans(prism3).textPlan;
      const pf = await preloadFonts(plan, fontPreloadApiOf(host), [{ family: 'Instrument Serif', style: 'Bold', transient: true }, { family: 'Instrument Serif', style: 'Bold' }]);
      ok(pf.unavailable.some((u: any) => u.face === 'Instrument Serif|Bold' && u.origin === 'theme') && pf.crossedMisses === 0,
        `#5526 I: a real face after a transient one with the same key is still named unavailable (${J(pf.unavailable)}, crossedMisses ${pf.crossedMisses})`);
    }
    // When the host's font list can't be read, the check reads the preload's own loads, so it still names the family.
    const nolist = new FileShim();
    nolist.faces = without.faces;
    (nolist as any).listAvailableFontsAsync = async () => { throw new Error('font list unavailable'); };
    const r3 = await apply(prism3, nolist);
    ok(r3.guarded.ok && JSON.stringify(r3.brandFonts) === JSON.stringify(GAP),
      `#5355 F: when the font list can't be read, the failed loads name the same family and cuts (${J(r3.brandFonts)})`);
    // THE SILENCE (#5355): a file whose own text style already uses the brand's family puts each brand cut in the cross
    // product as a `crossed` pair, where a failed load was counted and never named. Each brand cut is named, as the brand's.
    const crossed = new FileShim();
    crossed.faces = without.faces;
    const hand = crossed.createTextStyle() as any;
    hand.name = 'hero/hand';
    // Medium, a cut no theme style sets (#5384: Bold is display's own cut now, so the hand style would hold it as a file face).
    hand.fontName = { family: 'Instrument Serif', style: 'Medium' };
    const r4 = await apply(prism3, crossed);
    const brandNamed = r4.pf.unavailable.filter((u) => u.origin === 'theme' && u.face.startsWith('Instrument Serif|')).map((u) => u.face);
    // #5526: the cut Brand B draws, Italic, is named; the base cut, Bold since #5384, is transient and so is not. Typed here (docs/34).
    ok(JSON.stringify(brandNamed) === '["Instrument Serif|Italic"]',
      `#5355 F: a brand cut the file's own styles also cross is still named by the preload, not counted as a crossed miss (named ${J(brandNamed)}, crossed misses ${r4.pf.crossedMisses})`);
  }

  // ── H  SHADOWS FOLLOW THE BRAND (#5278) ──────────────────────────────────────────────────────────────────────────
  // Each layer of `shadow/*`, `shadow-dark/*` and `shadow-hc-dark/*` binds its color and blur to `brand` twins, by variable id, and no style is
  // named after an internal brand mode. aurora's shadow is tinted differently from prism3's, so its twins hold other
  // colors. The twin names and the internal names are spelled here. A shadow twin is bound by its effect style and
  // aliased by no variable, so the paste path's orphan rule (nothing aliases it) must count the style's binding, or the
  // last brand step deletes every shadow twin. Mutation: `effectBoundIds` dropped from `removeOrphanTwins` → the H arm on
  // the paste form, by name.
  console.log('H — each shadow layer binds its color and blur through the brand layer');
  {
    const pa = addBrandAsModes(prism3Alone(), aurora).input;
    const f = fileFor([pa]);
    const r = await apply(pa, f);
    const g = r.guarded;
    ok(g.ok && !g.result.s.misses.length, `H: prism3 + aurora applies, and every effect binding found its variable (${J(g.ok ? g.result.s.misses.slice(0, 3) : g)})`);
    const nameById = (id: unknown): string | undefined => f.vars.find((x: any) => x.id === id)?.name;
    const lg = f.styles.effect.find((st: any) => st.name === 'shadow/lg'), darkInset = f.styles.effect.find((st: any) => st.name === 'shadow-dark/inset');
    const binds = (st: any): string[] => (st?.effects ?? []).flatMap((e: any) => [nameById(e.boundVariables?.color?.id), nameById(e.boundVariables?.radius?.id)].map(String));
    ok(JSON.stringify(binds(lg)) === JSON.stringify(['pds3/brand/light/shadow/lg/1/color', 'pds3/brand/light/shadow/lg/1/blur', 'pds3/brand/light/shadow/lg/2/color', 'pds3/brand/light/shadow/lg/2/blur'])
      && JSON.stringify(binds(darkInset)) === JSON.stringify(['pds3/brand/dark/shadow/inset/1/color', 'pds3/brand/dark/shadow/inset/1/blur']),
      `H: shadow/lg and shadow-dark/inset bind each layer's color and blur to their twins by id (${J([binds(lg), binds(darkInset)])})`);
    const sets = f.styles.effect.map((st: any) => st.name as string);
    const unbound = f.styles.effect.filter((st: any) => /^shadow(-dark|-hc-dark)?\//.test(st.name)).flatMap((st: any) => st.effects).filter((e: any) => !e.boundVariables?.color?.id || !e.boundVariables?.radius?.id);
    ok(!sets.some((n) => /aurora-(hc-)?(light|dark)/.test(n)) && sets.filter((n) => /^shadow(-dark|-hc-dark)?\//.test(n)).length === 21 && !unbound.length,
      `H: the 21 light, dark and HC dark shadow styles all bind, and no style is named after an aurora mode (${J(sets.filter((n) => !/^shadow(-dark|-hc-dark)?\/|^glass$/.test(n)))}, unbound ${unbound.length})`);
    const twin = 'pds3/brand/light/shadow/lg/1/color';
    const c = (mode: string): any => { const b = col(f, 'brand'); return v(f, twin)?.valuesByMode?.[modeId(b, mode)!]; };
    ok(!!c('prism3') && !!c('aurora') && JSON.stringify(c('prism3')) !== JSON.stringify(c('aurora')),
      `H: the twin holds each brand's own shadow color (prism3 ${J(c('prism3'))}, aurora ${J(c('aurora'))})`);
    const shadowTwins = brandVars(f).filter((x: any) => x.name.includes('/shadow/')).map((x: any) => x.name);
    const cleaned = await removeOrphanTwins(f.variables, 'brand', 'pds3', null, undefined, f);
    ok(shadowTwins.length === 78 && !cleaned.removed.length && brandVars(f).filter((x: any) => x.name.includes('/shadow/')).length === 78,
      `H: the paste form of the orphan rule keeps all ${shadowTwins.length} shadow twins, which effect styles bind and no variable aliases (removed ${J(cleaned.removed.slice(0, 3))})`);
  }

  // ── L  A TWO-BRAND FILE FROM BEFORE HIGH CONTRAST PER BRAND (#4472 phase 3) ─────────────────────────────────────
  // The old file, made from the new one: each high-contrast role holds the file's own color directly, each HC dark shadow
  // its own literal, and no `brand/hc-*` variable exists, which is what the plugin wrote before phase 3. The count
  // is worked out from the `color` collection, never from `brand`: each role but a tinted wash in two appearances, and
  // the 13 shadow layers' color and blur, typed.
  console.log('L — a two-brand file from before high contrast per brand is updated in place');
  {
    const f = fileFor([prism3]);
    await apply(prism3, f);
    const brand = col(f, 'brand'), color = col(f, 'color');
    const own = modeId(brand, 'prism3')!;
    const byId = (id: string): any => f.vars.find((x: any) => x.id === id);
    const isHc = (x: any): boolean => /^pds3\/brand\/hc-/.test(x?.name ?? '');
    for (const x of f.vars.filter((y: any) => y.variableCollectionId === color.id)) for (const m of color.modes) {
      const a: any = x.valuesByMode[m.modeId];
      if (a?.type === 'VARIABLE_ALIAS' && isHc(byId(a.id))) x.valuesByMode[m.modeId] = byId(a.id).valuesByMode[own];
    }
    for (const st of f.styles.effect as any[]) st.effects = st.effects.map((e: any) => {
      if (!isHc(byId(e.boundVariables?.color?.id))) return e;
      const { boundVariables, ...plain } = e;
      return { ...plain, color: byId(boundVariables.color.id).valuesByMode[own], radius: byId(boundVariables.radius.id).valuesByMode[own] };
    });
    // Each role twins once per high contrast mode it holds a solid color in: a status background is a wash in dark alone (#5792).
    const roles = f.vars.filter((y: any) => y.variableCollectionId === color.id).flatMap((y: any) => color.modes.filter((m: any) => /^hc-/.test(m.name) && !y.valuesByMode[m.modeId]?.opacity)).length;
    const want = roles + 13 * 2;
    const dropped = f.vars.filter(isHc).length;
    f.vars = f.vars.filter((x: any) => !isHc(x));
    const canon = (x: any): string => JSON.stringify(x, (_, y) => (y && typeof y === 'object' && !Array.isArray(y) ? Object.fromEntries(Object.entries(y).sort(([a], [b]) => (a < b ? -1 : 1))) : y));
    /** What a designer sees with `name` picked: every role in every appearance, and every shadow layer. */
    const seen = (name: string): Map<string, string> => {
      const pick = modeId(brand, name)!, out = new Map<string, string>();
      for (const x of f.vars.filter((y: any) => y.variableCollectionId === color.id)) for (const m of color.modes) {
        let val: any = x.valuesByMode[m.modeId], wash = '';
        while (val?.type === 'VARIABLE_ALIAS') {
          if (val.opacity) wash += canon(val.opacity);
          const t = byId(val.id), c = f.collections.find((k: any) => k.id === t.variableCollectionId)!;
          val = t.valuesByMode[c === brand ? pick : c === color ? m.modeId : c.modes[0]!.modeId];
        }
        out.set(`${m.name} ${x.name}`, canon(val) + wash);
      }
      for (const st of f.styles.effect as any[]) st.effects.forEach((e: any, i: number) => {
        for (const k of ['color', 'radius']) { const b = e.boundVariables?.[k]; out.set(`${st.name} ${i} ${k}`, canon(b ? byId(b.id).valuesByMode[pick] ?? byId(b.id).valuesByMode[Object.keys(byId(b.id).valuesByMode)[0]!] : e[k])); }
      });
      return out;
    };
    const moved = (a: Map<string, string>, b: Map<string, string>): string[] => [...a.keys()].filter((k) => a.get(k) !== b.get(k));
    const was = seen('prism3'), wasB = seen('brand-b'), ids = new Map(f.vars.map((x: any) => [x.name as string, x.id as string]));
    const oldHc = [...wasB].filter(([k, x]) => k.startsWith('hc-') && x !== was.get(k)).length;
    ok(roles > 400 && dropped === want && ids.size > 1000 && oldHc === 0, `L premise: the old file has no high contrast of Brand B's own, and shows prism3's (${dropped} variables taken out, ${oldHc} colors differ)`);
    const modesBefore = J(f.collections.map((c: any) => [c.name, c.modes.map((m: any) => m.name)]));
    const g = (await apply(prism3, f)).guarded;
    ok(g.ok && f.vars.length === ids.size + want && [...ids].every(([n, id]) => v(f, n)?.id === id),
      `#4472 L: the update adds ${want} variables and every one of the ${ids.size} the file had keeps its id (${f.vars.length - ids.size} added)`);
    ok(J(f.collections.map((c: any) => [c.name, c.modes.map((m: any) => m.name)])) === modesBefore, 'L: no mode is added or removed');
    const now = seen('prism3'), nowB = seen('brand-b');
    ok(was.size > 1000 && !moved(was, now).length, `L: with prism3 picked, all ${was.size} colors and shadow values are what they were, in all four appearances (moved: ${J(moved(was, now).slice(0, 3))})`);
    const movedB = moved(wasB, nowB);
    ok(movedB.length > 100 && movedB.every((k) => /^(hc-light|hc-dark) /.test(k)), `L: Brand B's light, dark and shadows hold, and ${movedB.length} of its high-contrast colors become its own (else: ${J(movedB.filter((k) => !/^hc-/.test(k)).slice(0, 3))})`);
    const whole = (): string => canon([f.vars.map((x: any) => [x.id, x.name, x.valuesByMode]), (f.styles.effect as any[]).map((st) => [st.name, st.effects])]);
    const once = whole();
    await apply(prism3, f);
    ok(whole() === once, 'L: a second run changes nothing');
  }

  // ── M  A BRAND'S OWN GRAYS AND STATUS COLORS (#4472 phase 3) ─────────────────────────────────────────────────────
  // The old input is what the plugin stored before: harbor's modes swap its primary alone and take the file's shadow tint,
  // with no record of what the add gave them.
  console.log('M — a brand added before its grays came in gets them when it is added again');
  {
    const now = addBrandAsModes(prism3, harbor).input as BrandInput & Record<string, any>;
    const OWN = ['harbor-neutral', 'harbor-success', 'harbor-warning', 'harbor-danger'];   // typed: what harbor's design.md sets
    const old = structuredClone(now);
    old.brandColors = old.brandColors.filter((c: any) => !OWN.includes(c.name));
    for (const c of old.customModes!) delete c.imported;   // such a file holds no record of the add (#6876)
    for (const m of ['harbor-light', 'harbor-dark']) { old.modePalettes[m] = { primary: 'harbor-primary' }; delete old.modeLevers[m].shadow; }
    const f = fileFor([now]);
    await apply(old, f);
    // A designer's own variable, on one of the file's grays.
    const mine = f.createVariableCollection('designer'), line = f.createVariable('mine/line', mine, 'COLOR');
    line.setValueForMode(mine.modes[0].modeId, f.createVariableAlias(v(f, 'pds3/core/palette/neutral/300')));
    const byId = (id: string): any => f.vars.find((x: any) => x.id === id);
    const brand = col(f, 'brand'), color = col(f, 'color');
    const end = (val: any, name: string, m: any): any => {
      while (val?.type === 'VARIABLE_ALIAS') { const t = byId(val.id); val = t.valuesByMode[t.variableCollectionId === brand.id ? modeId(brand, name)! : t.variableCollectionId === color.id ? m.modeId : Object.keys(t.valuesByMode)[0]!]; }
      return val;
    };
    /** What a value paints, in 8 bits: a see-through color reads the same held as a color at an opacity or as its own literal. */
    const painted = (val: any, name: string, m: any): string => {
      if (typeof val !== 'object') return String(val);
      const c = val.color ? end(val.color, name, m) : val, a = val.color ? end(val.opacity, name, m) : val.a ?? 1;
      return [c.r, c.g, c.b, a > 1 ? a / 100 : a].map((n) => Math.round(255 * n)).join(' ');
    };
    /** Every color role in every appearance with `name` picked, to its end. */
    const seen = (name: string): Map<string, string> => new Map(f.vars.filter((x: any) => x.variableCollectionId === color.id).flatMap((x: any) => color.modes.map((m: any): [string, string] => [`${m.name} ${x.name}`, painted(end(x.valuesByMode[m.modeId], name, m), name, m)])));
    const whole = (): string => JSON.stringify([f.vars.map((x: any) => [x.id, x.name, x.valuesByMode]), (f.styles.effect as any[]).map((st) => [st.name, st.effects])]);
    const before = whole();
    await apply(old, f);
    ok(whole() === before, 'M: the theme as it was saved moves nothing');
    const ids = new Map(f.vars.map((x: any) => [x.id as string, x.name as string])), was = { p: seen('prism3'), b: seen('brand-b'), h: seen('harbor') };
    const modes = J(f.collections.map((c: any) => [c.name, c.modes.map((m: any) => m.name)]));
    const again = addBrandAsModes(old, harbor).input;
    const g = (await apply(again, f)).guarded;
    const added = f.vars.filter((x: any) => !ids.has(x.id)).map((x: any) => x.name as string);
    // Harbor's lighter grays need a stronger wash in light (40 and 50%, where prism3 has 30 and 40), so these two rows take a twin (#3928).
    const WASHES = ['hover', 'pressed'].map((s) => `pds3/brand/light/color/interactive/neutral/subtle-fill/${s}`);
    ok(g.ok && added.length === 82 && WASHES.every((n) => added.includes(n)) && OWN.every((p) => added.filter((n) => n.startsWith(`pds3/core/palette/${p}/`)).length === 20) && [...ids].every(([id, n]) => byId(id)?.name === n),
      `#4472 M: adding harbor again adds its 80 gray and status variables and two washes' twins, and each of the ${ids.size} the file had keeps its id (${added.length} added)`);
    ok(J(f.collections.map((c: any) => [c.name, c.modes.map((m: any) => m.name)])) === modes && nameOf(f, line.valuesByMode[mine.modes[0].modeId]) === 'pds3/core/palette/neutral/300',
      'M: no mode is added or removed, and a designer\'s own variable still reads the gray it was bound to');
    const same = (a: Map<string, string>, b: Map<string, string>): boolean => a.size > 1000 && [...a].every(([k, x]) => b.get(k) === x);
    const h = seen('harbor'), movedH = [...h].filter(([k, x]) => was.h.get(k) !== x).map(([k]) => k);
    const twin = ['light', 'dark', 'hc-light', 'hc-dark'].map((a) => at(f, `pds3/brand/${a}/color/text/danger`, 'harbor'));
    ok(same(was.p, seen('prism3')) && same(was.b, seen('brand-b')), 'M: prism3 and Brand B look as they did in all four appearances');
    ok(movedH.length > 200 && twin.every((t) => String(t).startsWith('pds3/core/palette/harbor-danger/')), `M: harbor's own grays and status colors show, high contrast included (${movedH.length} colors move; ${J(twin)})`);
    const once = whole();
    await apply(again, f);
    ok(whole() === once, 'M: a second run changes nothing');
  }

  // ── N  A CUSTOM MODE RENAMED AT LOAD (#4472, Q-HC2 A) ──────────────────────────────────────────────────────────────
  // The old file: the theme written with the mode under a free name, then that name swapped for the clashing one in the
  // file's modes, shadow styles and stored brand, which is what the plugin wrote before #5779.
  console.log('N — a custom mode on a name generated high contrast takes is renamed in place');
  {
    const OLD = 'brand-b-hc-light', NEW = 'brand-b-hc-light-2';
    const withMode = (n: string) => ({ ...structuredClone(prism3), customModes: [...prism3.customModes!, { name: n, base: 'light' }], surfaces: { ...prism3.surfaces, [n]: { base: 100 } },
      modeLevers: { ...prism3.modeLevers, [n]: { radius: 2, shadow: { softness: 0.9 } } } }) as BrandInput;
    const f = fileFor([prism3]);
    await writeOld(withMode('promo'), f);
    for (const c of f.collections) for (const m of c.modes) if (m.name === 'promo') m.name = OLD;
    for (const s of f.styles.effect as any[]) s.name = s.name.replace('shadow-promo/', `shadow-${OLD}/`);
    persistInput(f.root as any, withMode(OLD));
    const holds = (name: string): string[] => f.collections.flatMap((c: any) => c.modes.filter((m: any) => m.name === name).map((m: any) => `${c.name} ${m.modeId}`));
    const shadows = (name: string): string[] => (f.styles.effect as any[]).filter((s) => s.name.startsWith(`shadow-${name}/`)).map((s) => `${s.id} ${s.name.split('/')[1]}`);
    const modes0 = holds(OLD), shadows0 = shadows(OLD), ids = modes0.map((m) => m.split(' ')[1]!);
    const keptNow = (): string[] => f.vars.flatMap((x: any) => ids.filter((m) => m in x.valuesByMode).map((m) => `${x.id} ${m} ${JSON.stringify(x.valuesByMode[m])}`));
    const kept0 = keptNow();
    const pending = pendingModeRenames(f.root as any), next = restoreInput(f.root as any)!;
    const drawer = detailOf(recordAsRenamed(recordOf(plansOfTheme(plainTheme(withMode('promo')))), new Map([[NEW, ['promo']]]), next.customModes!.map((c) => c.name)), recordOf(themePlans(next)));
    ok(drawer.collections.length === 1 && drawer.collections[0]!.name === 'brand',
      `#4472 N: in the Updates drawer the rename itself lists nothing: only the new brand's values do (${J(drawer.collections.map((c) => c.name))})`);
    // A Figma plan that allows as many modes as the largest collection has now, and no more, on every collection.
    const most = Math.max(...f.collections.map((c: any) => c.modes.length)), make = f.createVariableCollection.bind(f);
    f.createVariableCollection = (n: string) => { const c = make(n), add = c.addMode.bind(c); c.addMode = (x: string) => { if (c.modes.length >= most) throw new Error(`in addMode: Limited to ${most} modes only`); return add(x); }; return c; };
    const g = await tryApply(next, f);
    ok(g.ok, `#4472 N: a file at its plan's mode limit takes the update (${J(g.ok ? 'ok' : g)})`);
    ok(modes0.length >= 2 && shadows0.length > 0 && pending.length === 1 && J(holds(NEW).filter((x) => !x.startsWith('brand '))) === J(modes0) && holds(NEW).length === modes0.length + 1 && !holds(OLD).length && J(shadows(OLD)) === J(shadows0),
      `#4472 N: the update renames the mode in place under its own id, beside the brand's own mode (#5642), and keeps its shadow styles (${J([modes0, holds(NEW)])})`);
    // The renamed modes keep every value, so a layer on one looks as it did; the run log names them as old brand modes.
    ok(kept0.length > 250 && J(keptNow()) === J(kept0) && g.ok && J(g.result.ob.map((o) => `${o.collection}/${o.mode}`)) === J([`radius/${NEW}`, `control/${NEW}`, `color/${NEW}`]),
      `#4472 N: the renamed mode's ${kept0.length} values don't move, and the run log offers it to Clean up (${J(g.ok ? g.result.ob : g)})`);
    ok(!pendingModeRenames(f.root as any).length && J(restoreInput(f.root as any)) === J(next), '#4472 N: the file then stores the new name, so nothing is left to rename');
  }

  // ── O  A CUSTOM MODE A PERSON RENAMED (#5828, owner decision A) ────────────────────────────────────────────────────
  // The file holds `promo`, its own surfaces and shadow, all of it in the `brand` collection (#5642: a mode has no shadow styles of its own now); the panel then renames it, and Update file writes with the earlier
  // names the panel sends. Typed here: a layer set to the mode follows only if the Figma mode keeps its id.
  // Mutations: `modesWere` not passed on by Apply Theme → `#5828 O: renamed`; the modes left over not stepping aside →
  // `#5828 O: replaced`; the brand's own word for a mode's name read before the panel's → the same; `beforeMoves` counting a
  // re-added name once → `… mode limit`; no spare name → `#5828 O: swapped`.
  console.log('O — a custom mode a person renamed keeps its Figma mode');
  {
    const withModes = (...names: string[]) => ({ ...structuredClone(prism3), customModes: [...prism3.customModes!, ...names.map((name) => ({ name, base: 'light' as const }))],
      surfaces: { ...prism3.surfaces, ...Object.fromEntries(names.map((n) => [n, { base: 100 }])) }, modeLevers: { ...prism3.modeLevers, ...Object.fromEntries(names.map((n) => [n, { radius: 2, shadow: { softness: 0.9 } }])) } }) as BrandInput;
    const start = async (...names: string[]) => {
      const f = fileFor([prism3]);
      await apply(withModes(...names), f);
      const holds = (n: string): string[] => f.collections.flatMap((c: any) => c.modes.filter((m: any) => m.name === n).map((m: any) => `${c.name} ${m.modeId}`));
      return { f, holds, modes: holds(names[0]!), own: (f.styles.effect as any[]).filter((s) => s.name.startsWith(`shadow-${names[0]}/`)).length };
    };
    const a = await start('promo');
    const drawer = detailOf(recordAsRenamed(recordOf(themePlans(withModes('promo'))), modeNamesOf(a.f.root as any, withModes('sale'), { sale: ['promo'] }), withModes('sale').customModes!.map((c) => c.name)), recordOf(themePlans(withModes('sale'))));
    await apply(withModes('sale'), a.f, { sale: ['promo'] });
    ok(a.modes.length > 0 && a.own === 0 && J(a.holds('sale')) === J(a.modes) && !a.holds('promo').length,
      `#5828 O: renamed: promo is now sale under the same id (${J([a.modes, a.holds('sale'), a.holds('promo')])})`);
    ok(!drawer.collections.length, `#5828 O: the Updates drawer lists no variable for a rename alone (${J(drawer.collections.map((c) => c.name))})`);
    // The write stopped after the rename, so the file's brand still says promo; renamed again, the mode is found by the name
    // the stopped run gave it.
    persistInput(a.f.root as any, withModes('promo'));
    await apply(withModes('deal'), a.f, { deal: ['sale', 'promo'] });
    ok(J(a.holds('deal')) === J(a.modes) && !a.holds('sale').length, `#5828 O: stopped: renamed again after a run that stopped part-way, it is still found (${J(a.holds('deal'))})`);
    // Renamed, and another added under its old name: the first keeps its Figma mode, the second gets a new one, on a plan
    // with room for exactly that.
    const b = await start('promo');
    const most = Math.max(...b.f.collections.map((c: any) => c.modes.length));
    const cap = (f: any, n: number): void => {
      const limit = (c: any): any => { const add = c.addMode.bind(c); c.addMode = (x: string) => { if (c.modes.length >= n) throw new Error(`in addMode: Limited to ${n} modes only`); return add(x); }; return c; };
      const make = f.createVariableCollection.bind(f);
      f.createVariableCollection = (name: string) => limit(make(name));
      for (const c of f.collections) limit(c);
    };
    cap(b.f, most + 1);
    const g = await tryApplyWere(withModes('sale', 'promo'), b.f, { sale: ['promo'], promo: [] });
    ok(g.ok && J(b.holds('sale')) === J(b.modes) && b.holds('promo').length === b.modes.length && !b.holds('promo').some((x) => b.modes.includes(x)),
      `#5828 O: another added under its old name is told apart: sale has the old mode, promo a new one (${J(g.ok ? [b.holds('sale'), b.holds('promo')] : g)})`);
    const full = await start('promo');
    cap(full.f, col(full.f, 'brand').modes.length);   // no room for one more brand
    const lim = await tryApplyWere(withModes('sale', 'promo'), full.f, { sale: ['promo'], promo: [] });
    ok(!lim.ok && !!lim.limit && J(full.holds('promo')) === J(full.modes), `#5828 O: another added, at the plan's mode limit: refused for the one new mode, before anything is written (${J(lim)})`);
    // Removed, and another added. Under a new name: promo stays and sale is new. Under its own name: the old one steps aside
    // with its id, and promo is new. Every value left keeps its own there; a variable only the old mode changed is removed, as
    // it is for any removed mode, and named in the run log.
    const c = await start('promo');
    await apply(withModes('sale'), c.f, { sale: [] });
    ok(J(c.holds('promo')) === J(c.modes) && c.holds('sale').length === c.modes.length, `#5828 O: removed and another added: promo stays and sale is new (${J([c.holds('promo'), c.holds('sale')])})`);
    const d = await start('promo'), id = d.modes[0]!.split(' ')[1]!;
    const look = (): Map<string, string> => new Map(d.f.vars.filter((x: any) => id in x.valuesByMode).map((x: any) => [x.id, J(x.valuesByMode[id])]));
    const was = look(), other = { ...withModes('promo'), surfaces: { ...prism3.surfaces, promo: { base: 300 } }, modeLevers: { ...prism3.modeLevers, promo: { density: 'compact', weights: { strong: 500 }, radius: 0.5 } } } as BrandInput;
    const had = new Set(d.f.vars.map((x: any) => x.id));
    const r = await tryApplyWere(other, d.f, { promo: [] });
    const moved = [...was].filter(([v0, x]) => look().get(v0) !== x).map(([v0, x]) => [d.f.vars.find((y: any) => y.id === v0)?.name, x, look().get(v0)]);
    ok(J(d.holds('promo-2')) === J(d.modes) && d.holds('promo').length === 1 && d.holds('promo')[0] !== d.modes[0] && was.size > 100 && moved.every(([n]) => n === undefined) && r.ok && moved.length === (r.result.bl?.removed.length ?? 0),
      `#5828 O: replaced: the removed mode steps aside as promo-2, under its own id, no value on it moved but the ${moved.length} the run log says no brand needs now, and promo is new (${J([d.holds('promo-2'), d.holds('promo'), was.size, moved.slice(0, 3)])})`);
    // A brand variable that run made: on the old mode Figma leaves it blank, so it takes the file's own brand's value there.
    const house = col(d.f, 'brand').modes[0].modeId, made = d.f.vars.filter((x: any) => !had.has(x.id) && house in x.valuesByMode);
    ok(made.length > 0 && made.every((x: any) => J(x.valuesByMode[id]) === J(x.valuesByMode[house])), `#5828 O: replaced: each of the ${made.length} brand variables the run made has a value on the old mode, never a blank (${J(made.filter((x: any) => J(x.valuesByMode[id]) !== J(x.valuesByMode[house])).slice(0, 2).map((x: any) => [x.name, x.valuesByMode[id]]))})`);
    ok(r.ok && modesAsideNote(r.result.modeMoves) === '1 removed mode renamed, since a new one has the name (promo→promo-2). Layers set to it stay on it', `#5828 O: replaced: the run says so (${r.ok ? modesAsideNote(r.result.modeMoves) : J(r)})`);
    const brandCol = col(d.f, 'brand');
    ok(staleModesOf(brandCol.modes, themePlans(other).brandPlan.flatMap((p) => p.modes), ownedModeIds(brandCol)).some((m) => m.name === 'promo-2'), '#5828 O: replaced: Clean up offers promo-2');
    // Two modes that swap names, on a host that refuses a name another mode has, as Figma does.
    const e = await start('promo', 'sale'), sales = e.holds('sale');
    for (const c of e.f.collections as any[]) { const rename = c.renameMode.bind(c); c.renameMode = (m: string, n: string) => { if (c.modes.some((x: any) => x.name === n && x.modeId !== m)) throw new Error(`in renameMode: "${n}" is taken`); rename(m, n); }; }
    const sw = await tryApplyWere(withModes('sale', 'promo'), e.f, { sale: ['promo'], promo: ['sale'] });
    ok(sw.ok && J(e.holds('sale')) === J(e.modes) && J(e.holds('promo')) === J(sales) && !e.f.collections.some((c: any) => c.modes.some((m: any) => /moving/.test(m.name))), `#5828 O: swapped: each keeps its own Figma mode (${J(sw.ok ? [e.modes, e.holds('sale'), sales, e.holds('promo')] : sw)})`);
    // A file from before every added mode was a brand (#5642) still holds both modes on `color`, where the plan names neither.
    // The review's case: `sale` removed, `promo` renamed to it. Each step asks for a name, so the count is held down here.
    const h = await start('promo', 'sale');
    const color = col(h.f, 'color'), oldPromo = color.addMode('promo'), oldSale = color.addMode('sale');
    let renamed = 0;
    for (const c of h.f.collections as any[]) { const rename = c.renameMode.bind(c); c.renameMode = (m: string, n: string) => { if (++renamed > 20) throw new Error('renamed without end'); if (c.modes.some((x: any) => x.name === n && x.modeId !== m)) throw new Error(`in renameMode: "${n}" is taken`); rename(m, n); }; }
    const old = await tryApplyWere(withModes('sale'), h.f, { sale: ['promo'] });
    const named = (id: string): string => color.modes.find((m: any) => m.modeId === id)?.name;
    ok(old.ok && named(oldPromo) === 'sale' && named(oldSale) === 'sale-2' && J(h.holds('sale').filter((x) => x.startsWith('brand '))) === J(h.modes) && h.holds('sale-2').length === 2,
      `#5828 O: an older file: on color too, promo becomes sale and the removed sale steps aside (${J(old.ok ? [named(oldPromo), named(oldSale), renamed] : old)})`);
    // A name that never comes free stops with an error, after one spare name at most.
    const two = { name: 'c', modes: [{ modeId: '1', name: 'a' }, { modeId: '2', name: 'b' }], tries: 0, renameMode(m: string, n: string) { if (++this.tries > 10) throw new Error('renamed without end'); this.modes.find((x) => x.modeId === m)!.name = n; } };
    let stuck = '';
    try { renameModes([{ from: 'a', to: 'b', modeId: '1', collection: two as any }]); } catch (e) { stuck = (e as Error).message; }
    ok(stuck === 'no free name for the mode "a" in "c"' && two.tries === 1, `#5828 O: no free name: it stops, and says which mode (${stuck}, ${two.tries} renames)`);
    // The rule alone. A mode with no word of its own keeps its name; two never take one; a file that holds promo-2 gives -3.
    const said = (held: string[], now: string[], names: Record<string, string[]>): string => resolveModes(held, now, new Map(Object.entries(names))).map((x) => `${x.from}>${x.to}`).join();
    ok(said(['promo'], ['promo'], {}) === '' && said(['promo'], ['a', 'b'], { a: ['promo'], b: ['promo'] }) === 'promo>a' && said(['promo', 'promo-2'], ['promo'], { promo: [] }) === 'promo>promo-3'
      && said(['promo', 'sale'], ['sale'], { sale: ['promo'] }) === 'sale>sale-2,promo>sale' && said(['promo'], ['promo', 'sale'], { sale: ['promo'] }) === '',
      `#5828 O: the rule: ${[said(['promo'], ['a', 'b'], { a: ['promo'], b: ['promo'] }), said(['promo', 'promo-2'], ['promo'], { promo: [] }), said(['promo', 'sale'], ['sale'], { sale: ['promo'] })].join(' · ')}`);
    ok([...modeNamesOf(e.f.root as any, withModes('sale'), { sale: 'promo' })].length === 0 && J([...modeNamesOf(e.f.root as any, withModes('sale'), { sale: [1, 'promo'] })]) === '[["sale",["promo"]]]' && !modeNamesOf(e.f.root as any, withModes('sale'), null).size, '#5828 O: a malformed record names nothing');
  }

  // ── I  A CUSTOM MODE'S OWN FAMILY, IN THE ONE-COLLECTION LAYOUT (#5376) ─────────────────────────────────────────
  // The old layout: Brand B a custom mode in `core`, no `brand` layer, its display and title on a face no other brand in
  // the file uses (Urbanist, typed here, so the arm doesn't lean on the example's face, docs/34). The house brand alone is
  // applied first, so text styles bind the family; then the old layout writes Urbanist into Brand B's mode of that row,
  // which re-resolves the bound styles. Before #5376 nothing preloaded Urbanist, and Figma refused the write.
  // Mutation: `modeFamilyFaces` dropped from Apply Theme's preload → `#5376 I: the old layout's apply …`.
  console.log('I — a custom mode\'s own family is loaded before the write (#5376)');
  {
    const OLD = oldPrism3() as BrandInput & Record<string, any>;
    OLD.modeLevers = { ...OLD.modeLevers, 'brand-b': { ...OLD.modeLevers?.['brand-b'], families: { display: 'Urbanist', title: 'Urbanist' } } };
    const p = plansOfTheme(plainTheme(OLD));
    const FAM = 'pds3/core/font/family/display';
    // The cut Brand B's display resolves to IN ITS OWN MODE, typed from the input (#5204 × #5385): where Brand B sets display
    // italic (`modeLevers['brand-b'].italicDefault`, the example's since #5204), each style's default-mode cut takes its
    // italic, `Regular` → `Italic` and `Medium` → `Medium Italic`; otherwise the cut stays. `modeFamilyFaces` reads the
    // mode's own cut variable since #5385, so the default mode's baked `fontStyle` alone was the wrong oracle here.
    const italicThere = ((OLD.modeLevers?.['brand-b']?.italicDefault ?? []) as string[]).includes('display');
    // #5384: Brand B also moves the heading weight (`modeLevers['brand-b'].weights.max`, 400 in the example), and display
    // ships `max` alone, so its cut there is that weight's cut, typed here, before the italic.
    const CUT: Record<number, string> = { 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold' };
    const maxThere = (OLD.modeLevers?.['brand-b']?.weights as Record<string, number> | undefined)?.max;
    const own = (base: string): string => { const st = maxThere ? CUT[maxThere] ?? base : base; return !italicThere ? st : st === 'Regular' ? 'Italic' : `${st} Italic`; };
    // Both are loaded: the default mode's cut, which Brand B's new mode still holds when the family row is written (the
    // shim re-resolves in the mode written), and the mode's own cut, which follows with the cut row.
    const cuts = [...new Set(p.textPlan.filter((r) => r.fontFamilyVar === FAM).flatMap((r) => [r.fontStyle, own(r.fontStyle)]))];
    const mine = modeFamilyFaces(p.fontPlan, p.textPlan).filter((x) => x.family === 'Urbanist');
    ok(cuts.length > 0 && cuts.every((st) => mine.some((x) => x.style === st)),
      `#5376 I: modeFamilyFaces crosses Brand B's own display family with each display style's cut and its cut in Brand B's mode${italicThere ? ' (italic there, #5204)' : ''} (${J(cuts)}, ${J(mine)})`);
    const f = new FileShim();
    f.faces = facesFor([prism3Alone(), OLD], cuts.map((style) => ({ family: 'Urbanist', style })));
    const r0 = await apply(prism3Alone(), f);
    const r1 = await apply(OLD, f);
    // The type-variable stage's refusals, the list main.ts reports as "variable writes refused by Figma".
    const refused = r1.guarded.ok ? r1.guarded.result.tv.refused.map((x: { name: string }) => x.name) : ['(the apply was refused)'];
    ok(r0.guarded.ok && r1.guarded.ok && refused.length === 0 && cuts.every((st) => f.loaded.has(`Urbanist|${st}`)),
      `#5376 I: the old layout's apply over bound styles loads Brand B's own family first, and Figma refuses no write (ok ${r1.guarded.ok}, refused ${J(refused)}, loaded ${J([...f.loaded].filter((k) => k.startsWith('Urbanist|')))})`);
  }

  // ── J  A CUSTOM MODE'S OWN CUT, NOT THE DEFAULT'S (#5385) ───────────────────────────────────────────────────────
  // A custom mode that moves a weight holds another cut in the bound cut variable (`core/font/style/…`), but the style's
  // baked cut is the default mode's. The mode's own family must be crossed with the mode's own cut, or Figma can refuse
  // the write that re-resolves the bound styles. The default's cut stays crossed too: a mode the apply just added still
  // holds it when the family row is written (#5204 × #5385, arm I). This reads the plan: Brand B's display family on
  // Urbanist, its `strong` weight moved to 500 (body/strong is Semi Bold by default).
  // Mutation: `modeFamilyFaces` back to the style's baked `fontStyle` alone → `#5385 J: …`.
  console.log('J — a custom mode\'s family is crossed with that mode\'s own cut (#5385)');
  {
    const MOVED = oldPrism3() as BrandInput & Record<string, any>;
    MOVED.modeLevers = { ...MOVED.modeLevers, 'brand-b': { ...MOVED.modeLevers?.['brand-b'], families: { body: 'Urbanist' }, weights: { strong: 500 } } };
    const p = plansOfTheme(plainTheme(MOVED));
    const styleRow = p.fontPlan.flatMap((c) => c.rows).find((r) => /\/font\/style\/body\/strong$/.test(r.name))!;
    const own = new Set(styleRow.valuesByMode.map(String)), baked = p.textPlan.find((r) => r.fontStyleVar === styleRow.name)!.fontStyle;
    const mine = modeFamilyFaces(p.fontPlan, p.textPlan).filter((x) => x.family === 'Urbanist').map((x) => x.style);
    ok(own.size === 2 && mine.includes('Medium') && own.has(baked),
      `#5385 J: Urbanist is crossed with Brand B's own Medium cut, not the default mode's ${baked} alone (cut variable ${J(styleRow.valuesByMode)}, crossed ${J(mine)})`);
  }

  // ── K  A FONT FAMILY IS A TYPEFACE TOKEN (#5642) ─────────────────────────────────────────────────────────────────
  console.log('K — an older file gains the typeface variables, and every family keeps its id');
  {
    const { themeScripts, number } = await import('./mcp-paste');
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
    /** The file as the plugin before #5642 left it: each family, or its twin, holds its font as text. */
    const asBefore = (f: FileShim): Map<string, string> => {
      const typefaces = new Map(f.vars.filter((x: any) => /\/core\/font\/typeface\//.test(x.name)).map((x: any) => [x.id, x]));
      const kept = new Map<string, string>();
      for (const x of f.vars as any[]) {
        if (!/\/core\/font\/family\//.test(x.name)) continue;
        kept.set(x.name, x.id);
        for (const [m, val] of Object.entries(x.valuesByMode as Record<string, any>)) if (typefaces.has(val?.id)) x.valuesByMode[m] = Object.values(typefaces.get(val.id).valuesByMode)[0];
      }
      for (const x of typefaces.values()) x.remove();
      return kept;
    };
    /** The font a family ends on in one brand, following every alias: the family's own mode, then the brand's. */
    const endsOn = (f: FileShim, name: string, brand: string): { font: unknown; via: string[] } => {
      const via: string[] = [];
      let here: string = name;
      for (let i = 0; i < 6; i++) {
        const c = f.collections.find((k: any) => k.id === v(f, here)?.variableCollectionId) as any;
        const next = at(f, here, c?.name === 'brand' ? brand : 'Default');
        if (typeof next !== 'string' || !v(f, next)) return { font: next, via };
        via.push(next); here = next;
      }
      return { font: null, via };
    };
    const CASES: [string, BrandInput, string, string, string, string[]][] = [
      ['harbor, one brand', harbor, 'hds/core/font/family/display', 'harbor', 'Inter', ['hds/core/font/typeface/inter']],
      ['prism3 in its own brand', prism3, FAMILY, 'prism3', 'DM Sans', ['pds3/brand/core/font/family/display', 'pds3/core/font/typeface/dm-sans']],
      ['prism3 in brand-b', prism3, FAMILY, 'brand-b', 'Instrument Serif', ['pds3/brand/core/font/family/display', 'pds3/core/font/typeface/instrument-serif']],
    ];
    const ROUTES: [string, (b: BrandInput, f: FileShim) => Promise<string>][] = [
      ['Apply Theme', async (b, f) => { const g = await tryApply(b, f); return g.ok ? '' : J(g); }],
      ['the agent paste', async (b, f) => {
        for (const st of number(themeScripts(b))) { const r = await new AsyncFunction('figma', st.js)(f); if (r?.ok === false || r?.threw || r?.misses?.length) return `${st.label}: ${J(r)}`; }
        return '';
      }],
    ];
    for (const [route, run] of ROUTES) for (const [what, input, family, brand, font, chain] of CASES) {
      const f = fileFor([input]);
      await apply(input, f);
      const kept = asBefore(f);
      const premise = kept.size > 0 && !f.vars.some((x: any) => /\/font\/typeface\//.test(x.name)) && endsOn(f, family, brand).font === font;
      const err = await run(input, f);
      const moved = [...kept].filter(([n, id]) => v(f, n)?.id !== id).map(([n]) => n);
      const end = endsOn(f, family, brand);
      ok(premise && !err && !moved.length && end.font === font && JSON.stringify(end.via) === JSON.stringify(chain),
        `#5642 K: ${route}, ${what}: the chain ends on ${font}, and all ${kept.size} families keep their ids (${J({ premise, err, moved, end })})`);
      const hidden = f.vars.filter((x: any) => /\/core\/font\/typeface\//.test(x.name)) as any[];
      ok(hidden.length > 0 && hidden.every((x) => x.hiddenFromPublishing === true && JSON.stringify(x.scopes) === '[]'),
        `#5642 K: ${route}, ${what}: its typefaces are hidden from publishing with no scopes (${hidden.length})`);
    }
    // THE FONT PRELOAD AND THE CUTS read a family's font beside its typeface alias, in a one-brand file too.
    const old = oldPrism3() as BrandInput & Record<string, any>;
    old.modeLevers = { ...old.modeLevers, 'brand-b': { ...old.modeLevers?.['brand-b'], families: { display: 'Urbanist', title: 'Urbanist' } } };
    const p = plansOfTheme(plainTheme(old));
    ok(modeFamilyFaces(p.fontPlan, p.textPlan).some((x) => x.family === 'Urbanist'),
      `#5642 K: a custom mode's own family is still loaded before the write (${J(modeFamilyFaces(p.fontPlan, p.textPlan).map((x) => x.family))})`);
    const tight = { ...harbor, typography: { ...harbor.typography, weights: { ...harbor.typography?.weights, body: ['default', 'emphasis'] }, weightRoles: { ...harbor.typography?.weightRoles, emphasis: 600 } } } as BrandInput;
    const f6 = new FileShim();
    f6.faces = facesFor([tight]).map((x) => ({ ...x, style: x.style.replace('Semi Bold', 'SemiBold') }));
    const g6 = await tryApply(tight, f6);
    const cuts = f6.vars.filter((x: any) => /^hds\/core\/font\/style\/body\/emphasis$/.test(x.name)).map((x: any) => Object.values(x.valuesByMode)[0]);
    const { resolveCutPlan } = await import('./src/preload-fonts');
    const tp = themePlans(tight);
    const early = resolveCutPlan(tp.fontPlan, tp.textPlan, new Map([['Inter', ['Regular', 'SemiBold', 'Bold', 'Medium', 'Light', 'Black']]])).plans.flatMap((c) => c.rows).find((r) => r.name === 'hds/core/font/style/body/emphasis')?.valuesByMode;
    ok(g6.ok && J(cuts) === '["SemiBold"]' && J(early) === '["SemiBold"]',
      `#5642 K: a cut is still written in the font's own spelling, SemiBold, before the variable stage (${J([cuts, early])})`);
  }

  // ── L  A CUSTOM MODE'S EDITED SURFACES REACH THE FILE (#4274) ────────────────────────────────────────────────────────
  // Studio edits a custom mode's own `surfaces.<name>`; a second Apply writes them. A plain custom mode is a mode of
  // `color`; an added brand's mode is the brand collection's, through the dark twin. Steps typed here; the file is read back.
  // Mutation: `modes.ts` reading a custom mode's surfaces from its family's key again → both `#4274 L` write arms, by name.
  console.log('L — a custom mode\'s edited surfaces reach the file (#4274)');
  {
    const own = { ...prism3Alone(), customModes: [{ name: 'night', base: 'dark' }] } as BrandInput & Record<string, any>;
    own.surfaces = { ...(own.surfaces ?? {}), night: {} };
    const f = fileFor([own]);
    await apply(own, f);
    // Every added mode is a brand (#5642): `night`'s dark page is its own mode of the dark twin, and its light is generated.
    const twinIn = (a: string, b: string) => at(f, `pds3/brand/${a}/color/background/primary`, b);
    const read = () => [twinIn('light', 'prism3'), twinIn('dark', 'prism3'), twinIn('dark', 'night'), twinIn('light', 'night')];
    const [l0, d0, n0, g0] = read();
    own.surfaces.night = { base: 850 };
    const r = await apply(own, f);
    const [l1, d1, n1, g1] = read();
    ok(r.guarded.ok && n0 === d0 && n1 === 'pds3/core/palette/neutral/850', `#4274 L: a custom mode's page moved to neutral 850 is written to its own mode of the dark twin (${J(n0)} -> ${J(n1)})`);
    ok(l1 === l0 && d1 === d0 && g1 === g0 && !!g0, `#4274 L: and Light's and Dark's pages, and its generated light, stay as they were (${J([l0, d0])} -> ${J([l1, d1])})`);
    const two = structuredClone(prism3) as BrandInput & Record<string, any>;
    const g = fileFor([two]);
    await apply(two, g);
    const twin = (m: string) => ['light', 'dark'].map((k) => at(g, `pds3/brand/${k}/color/background/primary`, m));
    const house = twin('prism3');
    two.surfaces = { ...(two.surfaces ?? {}), 'brand-b-dark': { ...(two.surfaces?.['brand-b-dark'] ?? {}), base: 800 } };
    const r2 = await apply(two, g);
    ok(r2.guarded.ok && twin('brand-b')[1] === 'pds3/core/palette/neutral/800' && JSON.stringify(twin('prism3')) === JSON.stringify(house),
      `#4274 L: an added brand's dark page moved to neutral 800 is written to its own mode of the dark twin, and the house brand's stays (${J(twin('brand-b'))}, house ${J(twin('prism3'))})`);
  }

  // ── O  A BRAND'S CUT IN ITS FONT'S OWN SPELLING (#5974) ─────────────────────────────────────────────────────────────
  console.log('O — a brand\'s cut is written in its font\'s own spelling (#5974)');
  {
    const { themeScripts, number } = await import('./mcp-paste');
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
    const INSTALLED: Record<string, string[]> = {
      'DM Sans': ['Regular', 'Medium', 'SemiBold', 'Bold'], Inter: ['Regular', 'Italic', 'Medium', 'Semi Bold', 'Semi Bold Italic', 'Bold'],
      'JetBrains Mono': ['Regular'], 'Noto Sans Arabic': ['Regular', 'Medium', 'SemiBold', 'Bold'],
    };
    const own = { weights: { max: 600 }, families: {}, italicDefault: [] };
    const latin = { ...structuredClone(prism3), modeLevers: { ...prism3.modeLevers, 'brand-b-light': own, 'brand-b-dark': own } } as BrandInput;
    const arabic = { ...latin, typography: { ...latin.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } } } as BrandInput;
    const CUT = 'pds3/brand/core/font/style/display/max';
    const twinsOf = (f: FileShim): Record<string, unknown[]> => Object.fromEntries(brandVars(f).filter((x: any) => /\/font\/style\//.test(x.name)).map((x: any) => [x.name, Object.values(x.valuesByMode)]));
    for (const [what, input] of [['', latin], [', with Arabic', arabic]] as const) {
      const fileOf = (): FileShim => { const f = new FileShim(); f.faces = Object.entries(INSTALLED).flatMap(([family, styles]) => styles.map((style) => ({ family, style }))); return f; };
      const f = fileOf();
      // Every value the apply gives the cut, not only the last one: a run can stop between the two writers.
      const given: unknown[] = [], create = f.createVariable.bind(f);
      f.createVariable = (name: string, collection: any, type: any) => {
        const made = create(name, collection, type), set = made.setValueForMode.bind(made);
        if (name === CUT) made.setValueForMode = (m: string, value: any) => { given.push(value); set(m, value); };
        return made;
      };
      const r = await tryApply(input, f);
      ok(r.ok && given.length >= 2 && given.every((x) => x === 'Bold' || x === 'SemiBold') && J(twinsOf(f)[CUT]) === '["Bold","SemiBold"]',
        `#5974 O: Brand B's heaviest cut is SemiBold, as DM Sans spells it, in all ${given.length} of Apply Theme's writes${what} (${J([twinsOf(f)[CUT], given])})`);
      const p = fileOf();
      for (const st of number(themeScripts(input))) await new AsyncFunction('figma', st.js)(p);
      ok(Object.keys(twinsOf(f)).length > 0 && JSON.stringify(twinsOf(f)) === JSON.stringify(twinsOf(p)), `#5974 O: and every cut a brand moves is what the agent paste writes${what} (${J(twinsOf(f))} / ${J(twinsOf(p))})`);
    }
  }

  // ── P  A FILE THAT STILL HOLDS THE TERTIARY TEXT COLOR ─────────────────────────────────────────────────────────
  console.log('P — a file themed before the tertiary text color was removed (#6693)');
  for (const [what, input, brands] of [['one brand', prism3Alone(), false], ['two brands', prism3, true]] as const) {
    const f = fileFor([input]);
    await apply(input, f);
    // The two names as the engine before #6693 wrote them: a color row, and in a two-brand file a hidden twin per appearance.
    // Built from the tertiary icon beside each, which held the same colors.
    const APPEARANCES = ['light', 'dark', 'hc-light', 'hc-dark'], OLD = ['color/text/tertiary', 'color/inverse/text/tertiary'];
    const copyOf = (from: string, to: string): any => {
      const src = v(f, from), made = f.createVariable(to, f.collections.find((c: any) => c.id === src.variableCollectionId), 'COLOR');
      for (const [m, value] of Object.entries(src.valuesByMode)) made.setValueForMode(m, value);
      return made;
    };
    for (const n of OLD) {
      const icon = n.replace('/text/', '/icon/').replace('color/text', 'color/icon');
      const row = copyOf(`pds3/${icon}`, `pds3/${n}`);
      if (brands) for (const m of APPEARANCES) row.setValueForMode(modeId(col(f, 'color'), m)!, f.createVariableAlias(copyOf(`pds3/brand/${m}/${icon}`, `pds3/brand/${m}/${n}`)));
    }
    const held = (): string => JSON.stringify(f.vars.filter((x: any) => OLD.some((n) => x.name.endsWith(`/${n}`))).map((x: any) => [x.id, x.name, x.valuesByMode]));
    const before = held(), count = JSON.parse(before).length;
    ok(count === (brands ? 10 : 2), `#6693 P premise: the file holds the two old colors${brands ? ' and their eight hidden twins' : ''}, ${what} (${count})`);
    const g = (await apply(input, f)).guarded;
    ok(g.ok && held() === before, `#6693 P: an update keeps every one of the ${count}, with its id, so a layer bound to one stays bound, and with its colors, ${what}`);
    const orphans = g.ok ? g.result.r.orphans.flatMap((o: any) => o.names).filter((n: string) => OLD.some((o) => n === `pds3/${o}`)) : [];
    ok(orphans.length === 2, `#6693 P: and names both among the variables the brand no longer writes, ${what} (${J(orphans)})`);
    if (brands) {
      ok(g.ok && g.result.bl?.kept.length === 8 && g.result.bl.removed.length === 0, `#6693 P: the run log says the eight twins are kept because a variable uses them (${J(g.ok ? brandLayerChangeNotes(g.result.bl) : g)})`);
      for (const n of OLD) v(f, `pds3/${n}`).remove();
      const after = (await apply(input, f)).guarded;
      ok(after.ok && after.result.bl?.removed.length === 8 && held() === '[]', `#6693 P: once a person removes the two in Clean up, the next update removes the eight twins nothing reads (${J(after.ok ? after.result.bl?.removed.length : after)})`);
    }
  }

  // ── Q  A FILE THAT HOLDS THE OLD RESTING LINK NAMES ─────────────────────────────────────────────────────────────
  console.log('Q — a file themed before the resting link was named rest (#4165)');
  const { themeScripts, number } = await import('./mcp-paste');
  const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
  const PASTE = async (input: BrandInput, f: FileShim): Promise<void> => { for (const st of number(themeScripts(input))) await new AsyncFunction('figma', st.js)(f); };
  for (const [what, input, twins] of [['one brand', prism3Alone(), 0], ['two brands', prism3, 16]] as const) {
    for (const [path, run] of [['Update file', async (f: FileShim) => { await apply(input, f); }], ['the agent paste', (f: FileShim) => PASTE(input, f)]] as const) {
      const f = fileFor([input]);
      await run(f);
      const REST = /\/color\/(?:inverse\/)?(?:text|icon)\/link\/rest$/, isTwin = (x: any): boolean => x.name.startsWith('pds3/brand/');
      // Followed by id: a removed variable is dead, and any other read of it throws.
      const held = (ids: string[]): any[] => ids.map((id) => f.vars.find((x: any) => x.id === id) ?? { id, name: 'gone' });
      const snap = (ids: string[]): string => JSON.stringify(held(ids).map((x: any) => [x.id, x.name, x.valuesByMode]));
      const names = (ids: string[]): string => J(held(ids).map((x: any) => x.name));
      const links = f.vars.filter((x: any) => REST.test(x.name)), rows = links.filter((x: any) => !isTwin(x)).map((x: any) => x.id), hidden = links.filter(isTwin).map((x: any) => x.id);
      const want = [snap(rows), snap(hidden)], count = f.vars.length;
      ok(rows.length === 4 && hidden.length === twins, `#4165 Q premise: ${what}, ${path}: the file holds four link variables and ${twins} hidden twins (${rows.length}, ${hidden.length})`);
      for (const x of links) x.name = x.name.replace(/rest$/, 'default');
      await run(f);
      ok(snap(rows) === want[0], `#4165 Q: ${what}, ${path}: the four link variables are renamed with the same ids and colors, so a layer bound to one stays bound (${names(rows)})`);
      ok(snap(hidden) === want[1] && f.vars.length === count, `#4165 Q: ${what}, ${path}: so are the ${twins} hidden twins, and nothing is added or removed (${count} → ${f.vars.length} variables; ${names(hidden)})`);
    }
  }

  // ── R  A BRAND REMOVED IN STUDIO (#4472, Q-AM1 A) ────────────────────────────────────────────────
  // What Update file's Theme line says, held against the file: the wording is `file-brands.ts`'s, the facts are these.
  console.log('R — a brand removed from the theme');
  {
    const APPS = ['light', 'dark', 'hc-light', 'hc-dark'];
    /** Every color role, font family, corner and motion value as a frame set to `mode` of `brand` (by id) shows it. */
    const seenBy = (f: FileShim, mode: string): Map<string, string> => {
      const byId = new Map<string, any>(f.vars.map((x: any) => [x.id, x])), out = new Map<string, string>();
      for (const x of f.vars as any[]) for (const a of /^pds3\/color\//.test(x.name) ? APPS : /^pds3\/(core\/font\/family|radius|motion)\//.test(x.name) ? ['light'] : []) {
        let at: any = x, val: any;
        for (let i = 0; at && i < 9; i++) {
          const c: any = f.collections.find((k: any) => k.id === at.variableCollectionId), first = c.modes[0].modeId;
          val = at.valuesByMode[c.name === 'brand' ? mode : c.name === 'color' ? modeId(c, a)! : first] ?? at.valuesByMode[first];
          if (val?.type !== 'VARIABLE_ALIAS') break;
          at = byId.get(val.id);
        }
        out.set(`${x.name} @${a}`, JSON.stringify(val));
      }
      return out;
    };
    const moved = (a: Map<string, string>, b: Map<string, string>): string[] => [...a].filter(([k, x]) => b.get(k) !== x).map(([k]) => k);
    // The last added brand goes: its frames show the file's own brand, and the file's own look holds.
    const one = fileFor([prism3, prism3Alone()]);
    await apply(prism3, one);
    const own = modeId(col(one, 'brand'), 'prism3')!, b = modeId(col(one, 'brand'), 'brand-b')!;
    const ownWas = seenBy(one, own), bWas = seenBy(one, b);
    const r1 = (await apply(prism3Alone(), one)).guarded;
    ok(r1.ok && moved(ownWas, seenBy(one, own)).length === 0 && moved(bWas, seenBy(one, b)).length > 100 && !moved(seenBy(one, own), seenBy(one, b)).length,
      `#4472 R: with the last added brand gone, frames set to it show prism3, and prism3 doesn't move (${moved(bWas, seenBy(one, b)).length} values)`);
    // Undone and applied again: the mode is claimed by its name, so the same frames show Brand B again.
    const r1b = (await apply(prism3, one)).guarded;
    ok(r1b.ok && modeId(col(one, 'brand'), 'brand-b') === b && !moved(bWas, seenBy(one, b)).length, '#4472 R: added back, the brand takes its own mode again, and those frames look as they did');
    // One of several goes: its frames keep every color and font, the others don't move, and the log names the mode left.
    const h = addBrandAsModes(structuredClone(prism3), structuredClone(aurora)).input;
    const two = fileFor([h, prism3]);
    await apply(h, two);
    const m = (n: string): string => modeId(col(two, 'brand'), n)!;
    const [pId, bId, aId] = [m('prism3'), m('brand-b'), m('aurora')];
    const was = [seenBy(two, pId), seenBy(two, bId), seenBy(two, aId)] as const;
    const r2 = (await apply(prism3, two)).guarded;
    const auroraMoved = moved(was[2], seenBy(two, aId));
    ok(r2.ok && !moved(was[0], seenBy(two, pId)).length && !moved(was[1], seenBy(two, bId)).length, '#4472 R: with one of two added brands gone, the brands that stay look as they did');
    ok(auroraMoved.length > 0 && auroraMoved.every((k) => /^pds3\/(radius|motion)\//.test(k)), `#4472 R: frames set to it keep every color and font family, and only corners and motion move (${J(auroraMoved.slice(0, 4))})`);
    ok(r2.ok && J(r2.result.lb) === '["aurora"]' && leftoverCoreModesItem('brand', r2.result.lb) === "Leftover mode on brand: aurora. This theme doesn't write it. Nothing was removed — Update file › Clean up lists it",
      `#4472 R: the run log names the mode it left (${J(r2.ok ? r2.result.lb : r2)})`);
    // Renamed in the panel (#5828, owner decision A): its mode is renamed in place, so frames set to it stay on it.
    const ren = fileFor([prism3]);
    await apply(prism3, ren);
    const renId = modeId(col(ren, 'brand'), 'brand-b')!, renWas = seenBy(ren, renId);
    const summer = JSON.parse(JSON.stringify(prism3).replaceAll('brand-b', 'summer')) as BrandInput;
    const rr = (await runApplyTheme(summer, ren as any, undefined, undefined, undefined, { summer: ['brand-b'] })).guarded;
    const looks = (x: Map<string, string>): string => J([...x].filter(([k]) => /^pds3\/color\//.test(k)).map(([, v]) => v));
    ok(rr.ok && modeId(col(ren, 'brand'), 'summer') === renId && modeId(col(ren, 'brand'), 'brand-b') === undefined && col(ren, 'brand').modes.length === 2 && looks(renWas) === looks(seenBy(ren, renId)),
      `#5828 R: a recorded brand renamed in the panel keeps its mode, under the new name, and looks as it did (${J(rr.ok ? col(ren, 'brand').modes : rr)})`);
    // Clean up keeps a mode a layer still pins, and with it the colors that mode shows.
    const cols = two.collections as any[], vars = two.vars.filter((x: any) => !x.removed) as any[];
    const palette = vars.filter((x) => x.name.startsWith('pds3/core/palette/aurora-primary/')).map((x) => x.name);
    const plan = { variables: [{ collection: 'core', names: [...palette, 'pds3/core/palette/unused/500'] }], collections: [], modes: [], styles: [], keptModes: [{ collection: 'brand', mode: 'aurora', layers: ['Hero'] }] };
    const kept = keepUsedByKeptModes(plan, cols, vars).variables[0]?.names ?? [];
    const shown = palette.filter((n) => !kept.includes(n));
    ok(palette.length === 20 && shown.length > 3 && kept.includes('pds3/core/palette/unused/500')
      && keepUsedByKeptModes({ ...plan, keptModes: [] }, cols, vars).variables[0]!.names.length === 21,
      `#4472 R: while a layer pins the removed brand's mode, Clean up leaves the ${shown.length} of its colors that mode shows`);
  }

  // ── S  A MODE'S OWN DENSITY ───────────────────────────────────────────────────────────────────────────────────────
  console.log("S — a mode's and a brand's own density, over a file that already exists (#5279)");
  for (const [path, run] of [['Update file', async (f: FileShim, i: BrandInput) => { await apply(i, f); }], ['the agent paste', (f: FileShim, i: BrandInput) => PASTE(i, f)]] as const) {
    const levers = (i: BrandInput, more: Record<string, unknown>): BrandInput => ({ ...i, modeLevers: { ...(i as any).modeLevers, ...more } }) as BrandInput;
    const DARK = levers(prism3Alone(), { dark: { density: 'compact' } });
    const f = fileFor([prism3Alone(), prism3]);
    await run(f, prism3Alone());
    // A person's own work in the two collections: a mode of their own on `size`, with a height set in it, and a variable.
    const size = col(f, 'size'), mine = size.addMode('kiosk'), H = 'pds3/size/md/height';
    v(f, H).setValueForMode(mine, 72);
    const own = f.createVariable('kiosk/rail', size, 'FLOAT');
    own.setValueForMode(size.modes[0].modeId, 96);
    const was = f.vars.map((x: any) => [x.id, x.name]), sizeId = size.id;
    const kept = (): boolean => { const now = new Map(f.vars.map((x: any) => [x.id, x.name])); return was.every(([id, n]) => now.get(id) === n) && col(f, 'size').id === sizeId && v(f, H).valuesByMode[mine] === 72 && own.valuesByMode[size.modes[0].modeId] === 96; };
    const px = (name: string, mode: string): unknown => { let x = at(f, name, mode); if (typeof x === 'string' && x.includes('/brand/')) x = at(f, x, 'prism3'); return typeof x === 'string' ? at(f, x, 'Default') : x; };
    ok(px(H, 'Default') === 44 && !modeId(size, 'dark'), `#5279 S premise, ${path}: the file has 44px and no dark mode on size (${J(px(H, 'Default'))})`);
    await run(f, DARK);
    ok(px(H, 'dark') === 36 && px(H, 'Default') === 44 && px('pds3/control/size/md/track', 'dark') === 24,
      `#5279 S: ${path}: Dark's compact heights land in a dark mode, and the rest holds: 36px in dark, 44px still in Default (${J([px(H, 'dark'), px(H, 'Default')])})`);
    ok(kept(), `#5279 S: ${path}: every variable keeps its id and name, the size collection is the same one, and a person's own mode and variable hold`);
    const before = J(f.vars.length) + JSON.stringify(f.vars.map((x: any) => [x.id, x.valuesByMode]));
    await run(f, DARK);
    ok(J(f.vars.length) + JSON.stringify(f.vars.map((x: any) => [x.id, x.valuesByMode])) === before, `#5279 S: ${path}: a second run moves nothing`);
    // An added brand's own density comes through its twin; taking it off again removes the twin and leaves the height.
    const TWO = levers(prism3, Object.fromEntries(['brand-b-light', 'brand-b-dark'].map((m) => [m, { ...(prism3 as any).modeLevers?.[m], density: 'spacious' }])));
    await run(f, TWO);
    ok(at(f, H, 'Default') === 'pds3/brand/size/md/height' && at(f, 'pds3/brand/size/md/height', 'brand-b') === 'pds3/core/dimension/56' && px(H, 'Default') === 44 && kept(),
      `#5279 S: ${path}: Brand B's spacious 56px comes through brand, prism3's stays 44px, and every id holds (${J(at(f, 'pds3/brand/size/md/height', 'brand-b'))})`);
    await run(f, prism3);
    ok(!v(f, 'pds3/brand/size/md/height') && px(H, 'Default') === 44 && kept(), `#5279 S: ${path}: with Brand B back on the file's density its twin goes and the height stays 44px`);
  }

  // DARK'S RADIUS MOVED ON A FILE THAT ALREADY HAS THE MODE (#6768): every corner follows it each time, the control's with the others. Typed
  // here: the control corner is square at 0, and 2px from 0.5 to 1.25. MUTATION: `control` given a mode only where the corner differs
  // (`controlModes`, emit-figma-dims.ts) → `#6768 S`, at 1.25, where the 0 from before would stay.
  for (const [path, run] of [['Update file', async (f: FileShim, i: BrandInput) => { await apply(i, f); }], ['the agent paste', (f: FileShim, i: BrandInput) => PASTE(i, f)]] as const) {
    const f = fileFor([prism3Alone()]), px = (name: string): unknown => { const x = at(f, name, 'dark'); return typeof x === 'string' ? at(f, x, 'Default') : x; };
    const seen: string[] = [];
    for (const radius of [0, 1.25, 0.5, 0]) {
      await run(f, { ...prism3Alone(), modeLevers: { dark: { radius } } } as BrandInput);
      seen.push(`${radius}: ${px('pds3/control/size/md/radius')}`);
    }
    ok(seen.join(', ') === '0: 0, 1.25: 2, 0.5: 2, 0: 0', `#6768 S: ${path}: as Dark's radius moves, the control corner in the file's dark mode moves with it (${seen.join(', ')})`);
  }

  // A PERSON'S OWN `dark` MODE on `size`, `control` and `radius`, made by hand before Dark had these in Figma: it steps aside with
  // its id and values, by Update file, by the agent paste, and by the paste on a host that refuses shared data (a ledger).
  {
    const { mergeLedgers } = await import('./mcp-paste');
    const DARK = { ...prism3Alone(), modeLevers: { dark: { density: 'compact', radius: 0 } } } as BrandInput;
    const HAND = [['size', 'pds3/size/md/height', 40, 36], ['control', 'pds3/control/size/md/track', 26, 24], ['radius', 'pds3/radius/md', 77, 0]] as const;
    const pasteWith = async (input: BrandInput, f: FileShim, ledger?: any): Promise<any> => { const out: any[] = []; for (const st of number(themeScripts(input, ledger ? { ledger } : {}))) out.push(await new AsyncFunction('figma', st.js)(f)); return { reports: out, ledger: mergeLedgers(out) }; };
    for (const path of ['Update file', 'the agent paste', 'the paste with a ledger'] as const) {
      const f = path === 'the paste with a ledger' ? new FileShim({ refuseSharedData: true } as any) : fileFor([prism3Alone()]);
      f.faces = facesFor([prism3Alone()]);
      const run = async (i: BrandInput, ledger?: any): Promise<any> => path === 'Update file' ? (await apply(i, f)).guarded : pasteWith(i, f, ledger);
      const first = await run(prism3Alone());
      const ids = HAND.map(([c, n, px]) => { const id = col(f, c).addMode('dark'); v(f, n).setValueForMode(id, px); return id; });
      const r = await run(DARK, first.ledger);
      const held = HAND.map(([c, n], i) => [col(f, c).modes.find((m: any) => m.modeId === ids[i])?.name, v(f, n).valuesByMode[ids[i]!]]);
      const now = HAND.map(([, n]) => { const t = at(f, n, 'dark'); return typeof t === 'string' ? at(f, t, 'Default') : t; });
      const modes = HAND.map(([c]) => col(f, c).modes.map((m: any) => m.name).join('+')).join();
      ok(J(held) === '[["dark-2",40],["dark-2",26],["dark-2",77]]', `#5279 S: ${path}: a person's own dark mode keeps its id and values, as dark-2, on size, control and radius (${J(held)})`);
      ok(J(now) === '[36,24,0]' && modes === Array(3).fill('Default+dark-2+dark').join(), `#5279 S: ${path}: and Prism3's dark is a mode of its own beside it, once (${J([now, modes])})`);
      const said = path === 'Update file' ? r.result?.handModes : r.reports.flatMap((x: any) => x.handModes ?? []);
      ok(J(said?.map((m: any) => `${m.collection}:${m.from}→${m.to}`).sort()) === '["control:dark→dark-2","radius:dark→dark-2","size:dark→dark-2"]', `#5279 S: ${path}: the run names each one (${J(said)})`);
      await run(DARK, r.ledger);
      ok(HAND.every(([c]) => col(f, c).modes.length === 3), `#5279 S: ${path}: a second run renames nothing more`);
    }
    // A run Figma stops between two modes: the one it added is Prism3's on the next run, not a person's.
    {
      const { reconcileModes } = await import('./src/write-figma');
      const f = fileFor([prism3Alone()]);
      await apply(prism3Alone(), f);
      const size = col(f, 'size'), add = size.addMode.bind(size);
      size.addMode = (n: string) => { if (n === 'late') throw new Error('in addMode: refused'); return add(n); };
      let threw = '';
      try { reconcileModes(size, ['Default', 'dark', 'late']); } catch (e) { threw = (e as Error).message; }
      size.addMode = add;
      reconcileModes(size, ['Default', 'dark', 'late']);
      ok(threw.includes('refused') && J(size.modes.map((m: any) => m.name)) === '["Default","dark","late"]', `#5279 S: a run stopped between two modes: the next one finishes it, and takes neither for a person's (${J(size.modes.map((m: any) => m.name))})`);
    }
    // At the plan's mode limit: the mode Prism3 needs beside the person's is counted first, so nothing is written.
    const f = fileFor([prism3Alone()]);
    await apply(prism3Alone(), f);
    const id = col(f, 'size').addMode('dark');
    v(f, 'pds3/size/md/height').setValueForMode(id, 40);
    for (const n of ['a', 'b']) col(f, 'size').addMode(n);
    const make = f.createVariableCollection.bind(f);   // a plan that allows four, as section E models one
    (f as any).createVariableCollection = (name: string) => {
      const c = make(name), add = c.addMode.bind(c);
      c.addMode = (n: string) => { if (c.modes.length >= 4) throw new Error('in addMode: Limited to 4 modes only'); return add(n); };
      return c;
    };
    const g = await tryApply(DARK, f);
    ok(!g.ok && J((g as any).limit) === '{"allowed":4,"needed":5}' && at(f, 'pds3/size/md/height', 'dark') === 40, `#5279 S: with no room for a second dark, the run is refused before any write, and theirs stays (${J(g)})`);
  }

  // SEVERAL BRANDS, each with its own density, and the file's Dark with one too: the brand mode picks the height, a brand on the
  // file's density keeps it, and Dark's own mode stays the file's. Then one brand goes, as Studio's Remove does (#6091).
  {
    const three = addBrandAsModes(structuredClone(prism3), structuredClone(aurora)).input as BrandInput & Record<string, any>;
    const at_ = (d: Record<string, string>): BrandInput => ({ ...three, modeLevers: { ...three.modeLevers, dark: { density: 'compact' },
      ...Object.fromEntries((three.customModes ?? []).filter((c: any) => d[c.brand]).map((c: any) => [c.name, { ...three.modeLevers?.[c.name], density: d[c.brand] }])) } }) as BrandInput;
    const H = 'pds3/size/md/height', T = 'pds3/brand/size/md/height', K = 'pds3/brand/control/size/md/track';
    const f = fileFor([three, prism3]);
    const heights = (n: string): string => ['prism3', 'brand-b', 'aurora'].map((m) => { const t = at(f, n, m); return typeof t === 'string' ? at(f, t, 'Default') : t; }).join();
    const all = (await apply(at_({ 'brand-b': 'spacious', aurora: 'compact' }), f)).guarded;
    ok(all.ok && heights(T) === '44,56,36' && heights(K) === '32,40,24' && at(f, H, 'Default') === T && at(f, H, 'dark') === 'pds3/core/dimension/36' && J(col(f, 'size').modes.map((m: any) => m.name)) === '["Default","dark"]',
      `#5279 S: three brands: a medium button is 44, 56 and 36px and a switch 32, 40 and 24px by brand, and size has Dark's mode and no brand's (${J(all.ok ? [heights(T), heights(K), col(f, 'size').modes.map((m: any) => m.name)] : all)})`);
    const id = v(f, T).id, aId = modeId(col(f, 'brand'), 'aurora')!;
    const some = (await apply(at_({ 'brand-b': 'spacious' }), f)).guarded;
    ok(some.ok && heights(T) === '44,56,44' && v(f, T).id === id, `#5279 S: three brands: aurora back on the file's density is 44px, Brand B stays 56px (${heights(T)})`);
    // Aurora is set to compact again and removed. Brand B still differs, so the twin and Aurora's mode stay, holding 36px.
    await apply(at_({ 'brand-b': 'spacious', aurora: 'compact' }), f);
    const gone = (await apply({ ...prism3, modeLevers: { ...(prism3 as any).modeLevers, dark: { density: 'compact' }, ...Object.fromEntries(['brand-b-light', 'brand-b-dark'].map((m) => [m, { ...(prism3 as any).modeLevers?.[m], density: 'spacious' }])) } } as BrandInput, f)).guarded;
    ok(gone.ok && heights(T) === '44,56,36' && modeId(col(f, 'brand'), 'aurora') === aId, `#5279 S: three brands: with aurora removed the others hold, and its frames keep 36px while Brand B still differs there (${heights(T)})`);
    const last = (await apply({ ...prism3, modeLevers: { ...(prism3 as any).modeLevers, dark: { density: 'compact' } } } as BrandInput, f)).guarded;
    ok(last.ok && !v(f, T) && at(f, H, 'Default') === 'pds3/core/dimension/44' && at(f, H, 'dark') === 'pds3/core/dimension/36', '#5279 S: three brands: once no brand left differs, the height is the file\'s own for every frame, 44px, and Dark keeps 36px');
  }

  // ── T  A MODE A PERSON ADDED TO `core` ────────────────────────────────────────────────────────────────────────────
  console.log('T — the values a person set in a mode they added to core (#6782)');
  {
    const { mergeLedgers } = await import('./mcp-paste');
    const A = prism3Alone(), B = { ...A, primary: { l: 0.45, c: 0.2, h: 150 }, typography: { ...(A as any).typography, weightRoles: { ...(A as any).typography?.weightRoles, emphasis: 700 } } } as BrandInput;
    const RED = { r: 1, g: 0, b: 0, a: 1 };
    const DIM = 'pds3/core/dimension/36', PAL = 'pds3/core/palette/primary/500', FAM = 'pds3/core/font/family/body';
    // Four rows this run makes: a dimension, a palette color, a font size and a weight role, which aliases its weight.
    const NEW = ['pds3/core/dimension/44', 'pds3/core/palette/primary/600', 'pds3/core/font/weight/400', 'pds3/core/font/weight-role/default'];
    /** A mode as Figma adds one: every variable takes its first mode's value there (the shim leaves it empty). */
    const addAsFigma = (f: FileShim, c: any, name: string): string => {
      const id = c.addMode(name), first = c.modes[0].modeId;
      for (const x of f.vars) if (x.variableCollectionId === c.id) x.valuesByMode[id] = x.valuesByMode[first];
      return id;
    };
    const OWNED = 'modes:owned';
    const { compareReadback } = await import('./mcp-paste');
    const { presumedModesNote } = await import('./src/rename-modes');
    for (const path of ['Update file', 'the agent paste', 'the paste with a ledger'] as const) {
      const ledgered = path === 'the paste with a ledger';
      const start = async () => {
        const f = new FileShim(ledgered ? { refuseSharedData: true } as any : {});
        f.faces = facesFor([A, B]);
        let ledger: any;
        const run = async (i: BrandInput): Promise<any> => {
          if (path === 'Update file') return (await apply(i, f)).guarded;
          const out: any[] = [];
          for (const st of number(themeScripts(i, ledger ? { ledger } : {}))) out.push(await new AsyncFunction('figma', st.js)(f));
          if (ledgered) ledger = mergeLedgers(out, ledger);
          return { ok: out.every((r) => r.ok), out };
        };
        await run(A);
        const core = col(f, 'core');
        const stamp = (to?: string[]): string[] => {
          if (to) { if (ledgered) ledger.collections[core.id].data[`prism3/${OWNED}`] = JSON.stringify(to); else core.setSharedPluginData('prism3', OWNED, to.length ? JSON.stringify(to) : ''); }
          return JSON.parse((ledgered ? ledger.collections[core.id].data[`prism3/${OWNED}`] : core.getSharedPluginData('prism3', OWNED)) || '[]');
        };
        const forget = (): void => { if (ledgered) ledger.collections = {}; else for (const c of f.collections) c.setSharedPluginData('prism3', OWNED, ''); };
        return { f, run, core, stamp, forget };
      };
      {
        const { f, run, core, stamp } = await start();
        const old = addAsFigma(f, core, 'old-brand');
        stamp([...stamp(), old]);   // one of Prism3's own, left over
        const mine = addAsFigma(f, core, 'kiosk');
        v(f, DIM).setValueForMode(mine, 35); v(f, PAL).setValueForMode(mine, RED); v(f, FAM).valuesByMode[mine] = 'Georgia';
        const was = new Map(f.vars.filter((x: any) => x.variableCollectionId === core.id).map((x: any) => [x.id, J(x.valuesByMode[mine])]));
        const held = (): string[] => [...was].filter(([id, x]) => J(f.vars.find((y: any) => y.id === id)?.valuesByMode[mine]) !== x).map(([id]) => f.vars.find((y: any) => y.id === id)?.name ?? 'gone');
        v(f, DIM).setValueForMode(old, 99);
        // The rows the next run makes: gone from the file, so it creates them.
        for (const n of NEW) { was.delete(v(f, n).id); v(f, n).remove(); }
        // The weight the new brand drops is Prism3's to remove, unless the person set it.
        const w = f.vars.filter((x: any) => /\/font\/weight\/\d+$/.test(x.name)).map((x: any) => x.id);
        const r = await run(B);
        const moved = held().filter((n) => n !== 'gone');
        ok(r.ok && J([v(f, DIM).valuesByMode[mine], v(f, PAL).valuesByMode[mine], v(f, FAM).valuesByMode[mine]]) === J([35, RED, 'Georgia']) && !moved.length && w.length > 0,
          `#6782 T: ${path}: a dimension, a color and a font a person set in their core mode hold, and so does the rest of it (${J([v(f, DIM).valuesByMode[mine], v(f, PAL).valuesByMode[mine], moved.length, moved.slice(0, 3)])})`);
        const def = core.modes[0].modeId;
        const reads = async (i: BrandInput): Promise<string[]> => {
          const out: any[] = [];
          for (const st of number(themeScripts(i)).filter((x) => x.phase === 'readback')) out.push(await new AsyncFunction('figma', st.js)(f));
          return compareReadback(themePlans(i), out).findings.filter((x) => x.category === 'value').map((x) => `${x.name} ${x.detail}`);
        };
        const blank = NEW.filter((n) => v(f, n).valuesByMode[mine] === undefined || J(v(f, n).valuesByMode[mine]) !== J(v(f, n).valuesByMode[def]));
        ok(!blank.length && (v(f, NEW[3]!).valuesByMode[mine] as any)?.type === 'VARIABLE_ALIAS', `#6782 T: ${path}: a core variable this run made has its Default value in their mode, a weight role's alias too (${J(blank)})`);
        const stale = f.vars.filter((x: any) => /\/core\/(palette|dimension)\//.test(x.name) && J(x.valuesByMode[old]) !== J(x.valuesByMode[def])).map((x: any) => x.name)
          .filter((n: string) => themePlans(B).colorPlan.palette.some((p) => p.name === n) || n.includes('/dimension/'));
        ok(!stale.length && J(v(f, PAL).valuesByMode[def]) !== J(RED), `#6782 T: ${path}: a leftover mode of Prism3's own is filled as before (${J(stale.slice(0, 3))})`);
        // Dragged first in the panel, the person's mode is where a write by position would land.
        core.modes.unshift(core.modes.splice(core.modes.findIndex((m: any) => m.modeId === mine), 1)[0]);
        await run(A);
        ok(v(f, DIM).valuesByMode[mine] === 35 && J(v(f, PAL).valuesByMode[mine]) === J(RED) && J(v(f, PAL).valuesByMode[def]) === J(themePlans(A).colorPlan.palette.find((p) => p.name === PAL)!.value),
          `#6782 T: ${path}: it holds as the first mode too, and Default takes the brand's color (${J([v(f, PAL).valuesByMode[mine], v(f, PAL).valuesByMode[def]])})`);
        const good = await reads(A);
        v(f, PAL).setValueForMode(def, { r: 0, g: 1, b: 0, a: 1 });
        const bad = await reads(A);
        ok(!good.length && bad.length === 1 && bad[0]!.startsWith(`${PAL} @Default`), `#6782 T: ${path}: the paste's report finds nothing wrong with their color, and names Default's when that is wrong (${J([good, bad])})`);
      }
      // A FILE THEMED BEFORE MODES WERE STAMPED: nothing says whose the mode is, so it is never written over, on the run that
      // starts the stamp or on the next. Clean up still offers it, as it always has in such a file (#1581).
      // With a ledger, it is one that lost its collections and kept the brand, so the pre-flight still passes.
      {
        const { f, run, core, stamp, forget } = await start();
        const mine = addAsFigma(f, core, 'kiosk');
        v(f, DIM).setValueForMode(mine, 35); v(f, PAL).setValueForMode(mine, RED);
        const size = col(f, 'size'), H = 'pds3/size/md/height', dark = addAsFigma(f, size, 'dark');
        v(f, H).setValueForMode(dark, 40);
        forget();
        const got: string[] = [];
        for (const i of [B, A]) { await run(i); got.push(J([v(f, DIM).valuesByMode[mine], v(f, PAL).valuesByMode[mine]])); }
        ok(got.every((x) => x === J([35, RED])) && stamp().includes(mine), `#6782 T: ${path}: with no stamp in the file their values hold, on the first run and the next (${got.join(' then ')})`);
        await run({ ...A, modeLevers: { dark: { density: 'compact' } } } as BrandInput);
        ok(v(f, H).valuesByMode[dark] === 40 && size.modes.find((m: any) => m.modeId === dark)?.name === 'dark-2', `#6782 T: ${path}: and a dark mode on size from before the stamp steps aside once Prism3 writes one (${J([v(f, H).valuesByMode[dark], size.modes.map((m: any) => m.name)])})`);
      }
      // PRISM3'S OWN MODES IN SUCH A FILE: fewer breakpoints, then all of them again, and nobody added a mode. Nothing says who made
      // `lg`, so it steps aside with its values, and no line says a person made it. With the stamp, it is taken back.
      for (const stamped of [false, true]) {
        const { f, run, forget } = await start();
        const bps = (breakpoints: number[]): BrandInput => ({ ...A, layout: { ...(A as any).layout, breakpoints } }) as BrandInput;
        const FIVE = bps([0, 768, 1024, 1280, 1536]), layout = col(f, 'layout');
        await run(FIVE);
        const was = new Map(layout.modes.map((m: any) => [m.name, m.modeId])), names = [...was.keys()] as string[], dropped = names.slice(2);
        const vals = (): string => J(f.vars.filter((x: any) => x.variableCollectionId === layout.id).map((x: any) => dropped.map((n) => x.valuesByMode[was.get(n) as string])));
        if (!stamped) forget();
        await run(bps([0, 768]));
        const held = vals(), r = await run(FIVE);
        const said = path === 'Update file' ? r.result.handModes : r.out.find((x: any) => x.handModes?.length)?.handModes ?? [];
        const now = dropped.map((n) => layout.modes.find((m: any) => m.modeId === was.get(n)).name);
        if (stamped) ok(!said.length && J(now) === J(dropped) && layout.modes.length === names.length, `#6782 T: ${path}: breakpoints taken off and put back use their own modes again, with the stamp (${J([now, said])})`);
        else ok(dropped.length === 3 && J(now) === J(dropped.map((n) => `${n}-2`)) && vals() === held && said.length === 3 && said.every((m: any) => m.presumed === true)
          && presumedModesNote(said).includes(`${dropped[0]}→${dropped[0]}-2 on layout`) && !/you made/.test(presumedModesNote(said)),
          `#6782 T: ${path}: with no stamp they step aside with their values, and the run doesn't say a person made them (${J([now, said])})`);
      }
    }
  }

  console.log(`\nplugin brand layer writer: ${failed === 0 ? 'ALL PASS' : `${failed} FAILED`} — ${executed} assertions executed`);
  process.exit(failed ? 1 : 0);
};
await main();
