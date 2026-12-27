/**
 * THE SCRIPT LAYER, WRITTEN (#5510, owner decisions 2026-12-21) — Apply Theme and the agent paste put a brand's Arabic type
 * into Figma, keep Latin as it was, and take the bindings off again when Arabic is turned off.
 *
 *   npx tsx apps/plugin/test-write-script.ts
 *
 * Every arm runs the real `runApplyTheme`, or the real paste scripts, into `FileShim`. What Latin should be is read from
 * the SAME brand applied with Arabic off, in its own file: its bound sizes and its percentages, resolved by a reader typed
 * here (docs/34). Arabic values, names and modes are typed here, from the approved table on #5510.
 *
 * Mutations, each by its arm: `followScripts` returning `text` → `C`'s Brand B, custom mode and spelling arms; the release of a bound line
 * height dropped from `applyTextStylePlan` → `B … let go`; `script` left out of the pre-flight → `D`; a `script` row given
 * a scope or shown in the library → `A … hidden`; line heights left as fractions → `A … Latin`; `reconcile` stopping at an
 * alias → `C … text-style stage`; `latinOf` returning the catalog as read → `F`.
 */
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { applyTextStylePlan } from './src/write-text-styles';
import { resolveCollisions } from './src/collision-choice';
import { strandedCollections } from './src/write-figma';
import { textApiOf } from './src/theme-ports';
import { readFigmaVariables } from './src/read-figma';
import { verifyTypographyReadback } from '@prism3/engine/figma';
import { planStyleGuide, readCatalog } from './src/style-guide';
import { themeScripts, number } from './mcp-paste';
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const J = (x: unknown): string => { const s = JSON.stringify(x); return s && s.length > 260 ? `${s.slice(0, 260)}…` : String(s); };
const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (...x: unknown[]) => Promise<any>;

const ex = exampleBrands as Record<string, BrandInput>;
const off = structuredClone(ex.prism3);
const withArabic = (b: BrandInput, font = 'Noto Sans Arabic'): BrandInput => ({ ...structuredClone(b), typography: { ...structuredClone(b.typography), scripts: { arabic: { font } } } });
const on = withArabic(off);

/** The cuts each family is installed with. Noto Sans Arabic and DM Sans spell 600 their own way, `SemiBold`. */
const INSTALLED: Record<string, string[]> = {
  'DM Sans': ['Regular', 'Medium', 'SemiBold', 'Bold'], Inter: ['Regular', 'Italic', 'Medium', 'Semi Bold', 'Semi Bold Italic', 'Bold'],
  'JetBrains Mono': ['Regular'], 'Instrument Serif': ['Regular', 'Italic'], 'Noto Sans Arabic': ['Regular', 'Medium', 'SemiBold', 'Bold'], Urbanist: ['Regular', 'Bold'],
};
const FIELDS = ['fontFamily', 'fontStyle', 'fontSize', 'lineHeight', 'letterSpacing'];
/** A file whose text styles refuse a line height or letter spacing written while one is bound, so a missed release throws. */
const fileWith = (faces = INSTALLED): FileShim => {
  const f = new FileShim();
  f.faces = Object.entries(faces).flatMap(([family, styles]) => styles.map((style) => ({ family, style })));
  const make = f.createTextStyle.bind(f);
  f.createTextStyle = () => {
    const s = make();
    for (const k of ['lineHeight', 'letterSpacing']) {
      let held: unknown;
      Object.defineProperty(s, k, { configurable: true, enumerable: true, get: () => held, set: (x) => { if (s.boundVariables[k]) throw new Error(`${k} written while bound`); held = x; } });
    }
    return s;
  };
  return f;
};
const apply = async (b: BrandInput, f: FileShim): Promise<{ err: string; r?: Awaited<ReturnType<typeof runApplyTheme>> }> => {
  f.loaded.clear();   // a plugin run starts with no font loaded
  try { const r = await runApplyTheme(b, f as any); return { err: r.guarded.ok ? '' : J(r.guarded), r }; } catch (e) { return { err: (e as Error).message }; }
};
const paste = async (b: BrandInput, f: FileShim): Promise<{ err: string }> => {
  for (const st of number(themeScripts(b))) {
    f.loaded.clear();
    const r = await new AsyncFunction('figma', st.js)(f);
    if (r?.ok === false || r?.threw || r?.misses?.length || r?.refused?.length) return { err: `${st.label}: ${J(r)}` };
  }
  return { err: '' };
};

const v = (f: FileShim, name: string): any => f.vars.find((x: any) => x.name === name);
const colOf = (f: FileShim, x: any): any => f.collections.find((c: any) => c.id === x.variableCollectionId);
const inCol = (f: FileShim, name: string): any[] => { const c = f.collections.find((k: any) => k.name === name) as any; return c ? f.vars.filter((x: any) => x.variableCollectionId === c.id) : []; };
/** What a bound field resolves to with a frame's modes set, and the variables it passed through. */
const follow = (f: FileShim, id: string, modes: Record<string, string>): { value: unknown; via: string[] } => {
  const via: string[] = [];
  let x = f.vars.find((k: any) => k.id === id) as any;
  for (let i = 0; i < 8 && x; i++) {
    via.push(x.name);
    const c = colOf(f, x), m = c.modes.find((k: any) => k.name === modes[c.name]) ?? c.modes[0];
    const raw = x.valuesByMode[m.modeId];
    if (raw?.type !== 'VARIABLE_ALIAS') return { value: raw, via };
    x = f.vars.find((k: any) => k.id === raw.id);
  }
  return { value: undefined, via };
};
/** A text style as a frame in these modes draws it. A percentage is worked out from the size, and a line height rounded as Figma rounds one. */
const drawn = (f: FileShim, name: string, modes: Record<string, string>) => {
  const s = f.styles.text.find((x: any) => x.name === name) as any;
  const get = (k: string): unknown => (s.boundVariables[k] ? follow(f, s.boundVariables[k].id, modes).value : undefined);
  const size = get('fontSize') as number;
  const px = (k: string): number => (get(k) as number | undefined) ?? (s[k].unit === 'PERCENT' ? size * s[k].value / 100 : NaN);
  return { family: get('fontFamily'), cut: get('fontStyle'), size, line: s.boundVariables.lineHeight ? px('lineHeight') : Math.round(px('lineHeight')), spacing: Math.round(px('letterSpacing') * 1e4) / 1e4 };
};
const names = (f: FileShim): string[] => f.styles.text.map((s: any) => s.name);
const VIEWS = ['desktop', 'mobile'], BRANDS = ['prism3', 'brand-b'];

const main = async () => {
  const plain = fileWith();
  const base = await apply(off, plain);
  ok(!base.err && names(plain).length === 68 && !inCol(plain, 'script').length, `premise: with Arabic off the brand writes 68 text styles and no script collection (${base.err || names(plain).length})`);

  // ── A  WHAT ARABIC ADDS, AND LATIN AS IT WAS ─────────────────────────────────────────────────────
  for (const [route, run] of [['Apply Theme', apply], ['the agent paste', paste]] as const) {
    console.log(`A — ${route}`);
    const f = fileWith();
    const { err } = await run(on, f);
    ok(!err, `#5510 A ${route}: a brand with Arabic applies with no miss and no refusal (${err})`);
    const script = f.collections.find((c: any) => c.name === 'script') as any;
    const added = [...inCol(f, 'script'), ...inCol(f, 'type-sets').filter((x) => /^pds3\/script-fluid\//.test(x.name))];
    ok(J(script?.modes.map((m: any) => m.name)) === '["latin","arabic"]' && inCol(f, 'script').length === 94 && added.length === 94 + 36,
      `#5510 A ${route}: script has latin then arabic, 94 variables, and type-sets gains 36 (${J([script?.modes.map((m: any) => m.name), inCol(f, 'script').length, added.length])})`);
    const shown = added.filter((x) => x.hiddenFromPublishing !== true || J(x.scopes) !== '[]').map((x) => x.name);
    ok(added.length > 0 && !shown.length, `#5510 A ${route}: every one is hidden from publishing with no scopes (${J(shown)})`);
    const loose = f.styles.text.filter((s: any) => FIELDS.some((k) => !/^pds3\/script\/font\//.test(f.vars.find((x: any) => x.id === s.boundVariables[k]?.id)?.name ?? ''))).map((s: any) => s.name);
    ok(names(f).length === 68 && !loose.length, `#5510 A ${route}: all 68 text styles bind script for all five fields (${J(loose)})`);

    const moved: string[] = [];
    for (const n of names(plain)) for (const view of VIEWS) for (const brand of BRANDS) {
      const m = { 'type-sets': view, brand };
      const a = J(drawn(plain, n, m)), b = J(drawn(f, n, { ...m, script: 'latin' }));
      if (a !== b) moved.push(`${n} ${view} ${brand}: ${a} → ${b}`);
    }
    ok(!moved.length, `#5510 A ${route}: Latin text keeps its font, size, line and spacing in both viewports and both brands (${moved.length} moved, ${moved[0] ?? ''})`);

    // The approved table on #5510, body lines as the owner set them on 2026-12-22, in the whole pixels the live test asked for.
    const TABLE: [string, string, number, number][] = [
      ['display/3xl/max', 'desktop', 160, 232], ['display/3xl/max', 'mobile', 48, 70], ['title/2xl/max', 'desktop', 40, 58], ['title/xl/max', 'desktop', 36, 52], ['title/xl/max', 'mobile', 32, 46],
      ['title/md/max', 'desktop', 28, 41], ['title/sm/max', 'mobile', 24, 35], ['body/lg/default', 'desktop', 20, 29], ['body/md/default', 'desktop', 18, 26], ['body/sm/default', 'desktop', 16, 23], ['body/xs/strong', 'mobile', 14, 20], ['label/md/emphasis', 'desktop', 16, 23],
      ['caption/md/default', 'desktop', 12, 19], ['eyebrow/lg/emphasis', 'mobile', 18, 26],
    ];
    const wrong = TABLE.flatMap(([n, view, size, line]) => { const d = drawn(f, n, { 'type-sets': view, script: 'arabic' }); return d.size === size && d.line === line && d.spacing === 0 ? [] : [`${n} ${view}: ${J(d)}`]; });
    ok(!wrong.length, `#5510 A ${route}: Arabic draws the approved sizes and lines, with no letter spacing (${J(wrong)})`);
    const cut = (n: string): unknown => { const d = drawn(f, n, { script: 'arabic' }); return [d.family, d.cut]; };
    const cuts = J(['body/md/default', 'label/md/emphasis', 'body/md/strong', 'title/xl/max', 'body/md/strong-italic', 'code/inline/default'].map(cut));
    ok(cuts === J([['Noto Sans Arabic', 'Regular'], ['Noto Sans Arabic', 'Medium'], ['Noto Sans Arabic', 'SemiBold'], ['Noto Sans Arabic', 'Bold'], ['Noto Sans Arabic', 'SemiBold'], ['JetBrains Mono', 'Regular']]),
      `#5510 A ${route}: Arabic uses the font's own spelling of each cut, upright for an italic style, and code keeps its font (${cuts})`);

    const famId = (f.styles.text.find((s: any) => s.name === 'display/3xl/max') as any).boundVariables.fontFamily.id;
    const latinB = follow(f, famId, { script: 'latin', brand: 'brand-b' }), latinA = follow(f, famId, { script: 'latin', brand: 'prism3' });
    ok(J(latinB) === J({ value: 'Instrument Serif', via: ['pds3/script/font/family/display', 'pds3/core/font/family/display', 'pds3/brand/core/font/family/display', 'pds3/core/font/typeface/instrument-serif'] }) && latinA.value === 'DM Sans',
      `#5510 A ${route}: in Latin the chain is style, script, core, brand, and a brand switch changes the font (${J(latinB)})`);
    ok(BRANDS.every((brand) => follow(f, famId, { script: 'arabic', brand }).value === 'Noto Sans Arabic'), `#5510 A ${route}: in Arabic every brand uses the file's Arabic font`);
  }

  // ── B  AN EXISTING FILE: ON, AGAIN, AND OFF ─────────────────────────────────────────────────────
  for (const [route, run] of [['Apply Theme', apply], ['the agent paste', paste]] as const) {
    console.log(`B — ${route}`);
    const f = fileWith();
    await apply(off, f);
    const ids = (): string => J(f.styles.text.map((s: any) => [s.name, s.id]).sort());
    const before = { styles: ids(), vars: new Map(f.vars.map((x: any) => [x.name, x.id])) };
    const drawnBefore = new Map(names(f).map((n) => [n, J(VIEWS.map((view) => drawn(f, n, { 'type-sets': view })))]));
    const same = (): string[] => [...before.vars].filter(([n, id]) => v(f, n as string)?.id !== id).map(([n]) => n as string);
    const first = await run(on, f);
    ok(!first.err && ids() === before.styles && !same().length, `#5510 B ${route}: turning Arabic on keeps every text style and variable id (${first.err}, ${J(same())})`);
    const scriptIds = J(inCol(f, 'script').map((x) => [x.name, x.id]).sort());
    const again = await run(on, f);
    ok(!again.err && ids() === before.styles && J(inCol(f, 'script').map((x) => [x.name, x.id]).sort()) === scriptIds, `#5510 B ${route}: applying it again keeps them too (${again.err})`);
    const back = await run(off, f);
    const held = f.styles.text.filter((s: any) => s.boundVariables.lineHeight || s.boundVariables.letterSpacing || s.lineHeight.unit !== 'PERCENT').map((s: any) => s.name);
    ok(!back.err && !held.length, `#5510 B ${route}: turning Arabic off, each line height and letter spacing binding is let go before its percentage is written (${back.err}, ${J(held)})`);
    const inScript = f.styles.text.filter((s: any) => Object.values(s.boundVariables).some((a: any) => /\/script\//.test(f.vars.find((x: any) => x.id === a.id)?.name ?? ''))).length;
    const changed = [...drawnBefore].filter(([n, d]) => J(VIEWS.map((view) => drawn(f, n, { 'type-sets': view }))) !== d).map(([n]) => n);
    ok(ids() === before.styles && inScript === 0 && !changed.length, `#5510 B ${route}: the styles keep their ids, bind nothing in script, and draw as they first did (${inScript}, ${J(changed)})`);
    const p = themePlans(off);
    const stranded = strandedCollections(f.collections.map((c: any) => c.name), ['core', 'color', ...[...p.floatPlan, ...p.fontPlan, ...p.motionPlan, ...p.brandPlan].map((c) => c.name)]);
    ok(J(stranded) === '["script"]', `#5510 B ${route}: the script collection stays, as one Clean up offers (${J(stranded)})`);
  }

  // ── C  THE FONTS, READ THROUGH THE ALIASES ─────────────────────────────────────────────────────
  console.log('C — fonts');
  {
    const run1 = async (b: BrandInput, faces = INSTALLED) => { const f = fileWith(faces); const a = await apply(b, f); return { f, ...a }; };
    const a = await run1(on);
    const need = ['Noto Sans Arabic|Regular', 'Noto Sans Arabic|SemiBold', 'Instrument Serif|Italic'];
    ok(need.every((k) => a.f.loaded.has(k)), `#5510 C: the Arabic cuts and Brand B's own font are loaded before the write (${J(need.filter((k) => !a.f.loaded.has(k)))})`);
    const { 'Instrument Serif': _i, ...noB } = INSTALLED;
    const b = await run1(on, noB as typeof INSTALLED), bOff = await run1(off, noB as typeof INSTALLED);
    ok(b.r!.brandFonts.length > 0 && J(b.r!.brandFonts) === J(bOff.r!.brandFonts), `#5510 C: Brand B's missing font is still named, as it is with Arabic off (${J(b.r?.brandFonts)})`);
    const { 'Noto Sans Arabic': _n, ...noAr } = INSTALLED;
    const c = await run1(on, noAr as typeof INSTALLED);
    const gone = c.r!.pf.unavailable.map((x) => x.face).sort();
    ok(!c.err && J(gone) === J(['Bold', 'Medium', 'Regular', 'Semi Bold'].map((s) => `Noto Sans Arabic|${s}`)), `#5510 C: a missing Arabic font is reported by name, once per cut it needs, and the theme still applies (${c.err}, ${J(gone)})`);
    ok(c.r!.brandFonts.some((x) => x.brand === 'brand-b' && x.family === 'Noto Sans Arabic' && J(x.styles) === '["Regular"]'),
      `#5510 C: the missing-font notice names Brand B's limited Arabic cut (${J(c.r!.brandFonts)})`);
    const mode = withArabic({ ...off, customModes: [...(off.customModes ?? []), { name: 'promo', base: 'light' }], modeLevers: { ...off.modeLevers, promo: { families: { display: 'Urbanist' } } } } as BrandInput);
    const d = await run1(mode);
    ok(!d.err && d.f.loaded.has('Urbanist|Bold'), `#5510 C: a custom mode's own font is still loaded (${d.err})`);
    const coreCut = (f: FileShim) => { const x = v(f, 'pds3/core/font/style/body/strong'); return Object.values(x.valuesByMode)[0]; };
    const spelled = { ...INSTALLED, Inter: ['Regular', 'Italic', 'Medium', 'SemiBold', 'SemiBold Italic', 'Bold'] };
    const e = await run1(on, spelled);
    ok(!e.err && coreCut(e.f) === 'SemiBold' && e.r!.guarded.ok && (e.r!.guarded as any).result.ts.resolvedCuts === 0, `#5510 C: a Latin cut is spelled the font's way before the variable stage writes it (${e.err}, ${J(coreCut(e.f))})`);
    const e2 = await apply(on, e.f);
    ok(!e2.err && !(e2.r!.guarded as any).result.tv.refused.length, `#5510 C: a second apply writes no cut its font doesn't have (${J((e2.r!.guarded as any).result?.tv?.refused)})`);
    // The text-style stage alone, over cuts put back to the engine's spelling: the second reader follows the aliases too.
    const back = [v(e.f, 'pds3/core/font/style/body/strong'), v(e.f, 'pds3/script/font/style/body/strong')];
    const arabicId = (e.f.collections.find((k: any) => k.name === 'script') as any).modes[1].modeId;
    back[0].valuesByMode[Object.keys(back[0].valuesByMode)[0]!] = 'Semi Bold';
    back[1].valuesByMode[arabicId] = 'Semi Bold';
    const ts = await applyTextStylePlan(themePlans(on).textPlan, textApiOf(e.f as any));
    ok(ts.resolvedCuts === 2 && coreCut(e.f) === 'SemiBold' && back[1].valuesByMode[arabicId] === 'SemiBold', `#5510 C: the text-style stage corrects a Latin and an Arabic cut through their aliases (${J([ts.resolvedCuts, coreCut(e.f), back[1].valuesByMode[arabicId]])})`);
    // A weight the Arabic font lacks takes the nearest, as a Latin one does (#4474).
    const g = await run1(on, { ...INSTALLED, 'Noto Sans Arabic': ['Regular', 'Bold'] });
    const arabicCut = follow(g.f, v(g.f, 'pds3/script/font/style/body/strong').id, { script: 'arabic' }).value;
    ok(!g.err && arabicCut === 'Bold' && g.r!.weightFallbacks.some((x) => x.family === 'Noto Sans Arabic' && x.asked === 'Semi Bold' && x.used === 'Bold'), `#5510 C: an Arabic weight the font lacks takes the nearest it has, and the run says so (${J([arabicCut, g.r?.weightFallbacks])})`);
  }

  // ── D  A FILE WITH ITS OWN `script` COLLECTION ─────────────────────────────────────────────────
  console.log('D — a foreign script collection');
  {
    const f = fileWith();
    await apply(off, f);
    const own = f.createVariableCollection('script');
    f.createVariable('house/voice', own, 'STRING').setValueForMode(own.modes[0].modeId, 'x');
    const shot = (): string => JSON.stringify([f.collections.map((c: any) => [c.id, c.name, c.modes]), f.vars.map((x: any) => [x.id, x.name, x.valuesByMode, x.description]), f.styles.text.map((s: any) => [s.id, s.boundVariables, s.lineHeight])]);
    const before = shot();
    const r = await apply(on, f);
    const g = r.r?.guarded as { ok: boolean; conflicts?: { kind: string; name: string }[] } | undefined;
    ok(g?.ok === false && J(g.conflicts?.map((c) => [c.kind, c.name])) === '[["collection","script"]]' && shot() === before, `#5510 D: the file's own script collection refuses the apply, named, with nothing written (${J(g)})`);
    const pre = number(themeScripts(on)).filter((s) => s.phase === 'preflight');
    const answers = [];
    for (const s of pre) answers.push(await new AsyncFunction('figma', s.js)(f));
    ok(answers.some((x) => x.conflicts?.some((c: any) => c.kind === 'collection' && c.name === 'script')) && shot() === before, '#5510 D: the paste\'s pre-flight names it too, with nothing written');
    const p = themePlans(on);
    const plans = { color: p.colorPlan, float: p.floatPlan, font: p.fontPlan, motion: p.motionPlan, brand: p.brandPlan, styles: p.stylesPlan, grid: p.gridPlan, text: p.textPlan };
    const s = resolveCollisions(plans, [{ kind: 'collection', name: 'script', detail: '' }], { 'collection:script': 'skip' });
    const t = s.ok ? s.plans.text[0]! : undefined;
    ok(!!t && !t.lineHeightVar && !t.letterSpacingVar && !t.fontFamilyVar && t.lineHeightPct === 105 && t.fontSizePx === 160, `#5510 D: skipped, a text style lets go of every script binding and keeps its Latin values (${J(t)})`);
  }

  // ── E  READ-BACK ───────────────────────────────────────────────────────────────────────────────
  console.log('E — read-back');
  {
    const f = fileWith();
    await apply(on, f);
    const read = async () => verifyTypographyReadback(await readFigmaVariables(f as any, f as any));
    const good = await read();
    ok(good.ok && good.details.fontCollections.includes('script'), `#5510 E: the read-back covers script and passes (${J(good)})`);
    const core = v(f, 'pds3/core/font/size/18');
    f.vars = f.vars.filter((x: any) => x !== core);
    const bad = await read();
    ok(!bad.ok && bad.details.danglingAliases.some((x) => /^pds3\/script\/font\/size\/body\/md @arabic/.test(x)), `#5510 E: a script value whose target is gone fails by name (${J(bad.details.danglingAliases)})`);
  }

  // ── F  THE STYLE GUIDE ─────────────────────────────────────────────────────────────────────────
  console.log('F — style guide');
  {
    const tables = async (b: BrandInput) => {
      const f = fileWith();
      await apply(b, f);
      const { catalog } = await readCatalog(f as any, () => f.getLocalTextStylesAsync());
      const plan = planStyleGuide(catalog, null);
      return { list: plan.tables.map((t) => [t.page, t.title, t.rows.length]), notes: plan.notes, ...Object.fromEntries([['sizes', undefined], ['arabic', 'Arabic']].map(([k, script]) => [k, plan.tables.find((t) => t.type === 'typography')!.rows.map((r) => [r.name, r.cells.filter((c) => c.script === script).map((c) => c.value.split(' /')[0])])])) } as { list: unknown[][]; notes: readonly string[]; sizes: [string, string[]][]; arabic: [string, string[]][] };
    };
    const [a, b] = [await tables(off), await tables(on)];
    ok(a.list.length > 0 && J(a.list) === J(b.list) && J([a.notes, a.sizes]) === J([b.notes, b.sizes]), `#5510 F: with Arabic on, the guide draws the tables and Latin sizes it drew before (${J(b.list.filter((x) => !a.list.some((y) => J(x) === J(y))))})`);
    ok(a.arabic.every(([, c]) => !c.length) && b.arabic.length > 0 && b.arabic.every(([, c]) => c.length > 0), `#5818 F: and each text style shows its Arabic beside it, which a file without Arabic doesn't (${J(b.arabic.find(([, c]) => !c.length) ?? b.arabic[0])})`);
  }

  // ── G  THE HEAVIEST WEIGHT (owner decision 2026-12-22, Q-RC5 A) ────────────────────────────────
  // Prism3's Brand B holds `max` at 400 for headings, so its Arabic headings draw Regular; its `strong` is still 600.
  for (const [route, run] of [['Apply Theme', apply], ['the agent paste', paste]] as const) {
    console.log(`G — ${route}`);
    const arabic = (f: FileShim, n: string, brand: string): unknown => drawn(f, n, { script: 'arabic', brand }).cut;
    const each = (f: FileShim): string => J(['display/3xl/max', 'title/xl/max', 'body/md/strong'].map((n) => BRANDS.map((brand) => arabic(f, n, brand))));
    const f = fileWith();
    const { err } = await run(on, f);
    ok(!err && each(f) === J([['Bold', 'Regular'], ['Bold', 'Regular'], ['SemiBold', 'SemiBold']]),
      `#5510 G ${route}: Brand B's Arabic headings stop at its heaviest weight, and its bold body stays level with Latin (${err} ${each(f)})`);
    // A limit of 600, a cut two fonts spell two ways, and one a font lacks: Brand B's twin is written as the font has it.
    const at600 = structuredClone(on);
    for (const m of ['brand-b-light', 'brand-b-dark']) { at600.modeLevers![m as 'dark']!.weights = { max: 600 }; at600.modeLevers![m as 'dark']!.families = {}; }
    const g = fileWith();
    const spelled = await run(at600, g);
    ok(!spelled.err && arabic(g, 'display/3xl/max', 'brand-b') === 'SemiBold', `#5510 G ${route}: Brand B's limited cut is spelled the Arabic font's way (${spelled.err} ${J(arabic(g, 'display/3xl/max', 'brand-b'))})`);
    const h = fileWith({ ...INSTALLED, 'Noto Sans Arabic': ['Regular', 'Bold'] });
    const lacked = await run(at600, h);
    ok(!lacked.err && arabic(h, 'display/3xl/max', 'brand-b') === 'Bold', `#5510 G ${route}: a limited weight the Arabic font lacks takes the nearest, as Latin does (${lacked.err} ${J(arabic(h, 'display/3xl/max', 'brand-b'))})`);
  }

  console.log(`\nplugin script layer writer: ${failed === 0 ? 'ALL PASS' : `${failed} FAILED`} — ${executed} assertions executed`);
  process.exit(failed ? 1 : 0);
};
void main();
