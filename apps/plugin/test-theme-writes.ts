/**
 * THEME WRITES ONLY WHAT DIFFERS (#6595), over the file shim, through `runApplyTheme` as the plugin runs it.
 *
 *   npx tsx apps/plugin/test-theme-writes.ts
 *
 * On a file holding every set, Theme took 4 to 8 minutes with little changed: it set all 9,666 values and 9,000 names, scopes
 * and descriptions again each time, 19,357 writes, and Figma works through what uses a variable at each one. It reads each
 * first now. Two things are held: that it writes little, and that reading first loses nothing.
 *
 * INDEPENDENCE (docs/34). The counts are the host's own calls, taken by a view around the shim (`counting`), and the caps are
 * typed here. What the file should hold is the first Theme's file, whole, compared as text; no arm asks the writer what it
 * wrote. `FLOAT32` hands numbers back as Figma stores them, which the shim alone does not.
 *
 * Arms, and the mutation each fails under, in `src/write-differs.ts` unless named:
 *   same/writes         nothing changed: no variable and no text style is written. Theme's writers handed `host.variables`
 *                       (`apply-theme.ts`), or `same` always false → fails.
 *   same/links          a value that links is never set plain on the way. `linked` always false → fails.
 *   same/reads          the reads that pays for stay under a cap. `inId` back to `collection.id` (`write-figma.ts`) → fails.
 *   same/float32        the same on a host that hands numbers back at float32. `Math.fround` dropped, or `/ 100` from
 *                       `samePct` → fails.
 *   color/writes        one color changed: every variable write is a value that moved, and each that moved is written.
 *   edited/<what>       somebody changes every value or link of the variables: each stays (#678), and so does every text style's setting. But a font read through its two links is the links', and those are put back where the links are as Theme left them.
 *                       `theirs` not asked in `looked` → a variable's; a comparison dropped from `holdsRow` → the arm of that field.
 *   details/<what>      a description, scopes, a code name or the publishing switch set by hand is left and named (#7102). `asked` always false (`variable-details.ts`) → fails;
 *                       the held value printed in place of Prism3's → the second Theme of each fails; `unsure` not noted → `…, an older file`; no print on a stop → `details/stopped`.
 *   meanwhile/kept      a value another window lands while Theme runs, before its turn, is met by a read made at its turn, and left (#678).
 *                       The values read once a run → fails.
 *   miss/plain          a link whose target is gone goes back to the plain value, and is named, as before. `linked` going by
 *                       the target's name alone → fails.
 *   miss/wash           the same for a tint whose opacity step is gone. The opacity left out of `linked` → fails.
 *   turned/no loop      two links that change places never point at each other on the way. `linked` true for any link → fails.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { keptDetailsNote, unsureDetailsNote } from './src/variable-details';
import { onlyWhatDiffers, plannedLinks } from './src/write-differs';
import { applyFloatPlan, applyWritePlan } from './src/write-figma';
import { FileShim } from './file-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
type Any = any;

/* ── a host that counts what it is asked ── */
type Tally = Map<string, number>;
const kindOf = (o: Any): string | null => {
  const m = o && typeof o === 'object' && typeof o.id === 'string' ? /^(VariableID|VariableCollectionId|S:text|S)/.exec(o.id)?.[1] : undefined;
  return m && o.type !== 'VARIABLE_ALIAS' ? ({ VariableID: 'variable', VariableCollectionId: 'collection', 'S:text': 'text style', S: 'style' } as Record<string, string>)[m]! : null;
};
/** Each number as Figma hands it back: a value at float32, a percentage as a float32 fraction. */
const f32 = (x: Any, k = ''): Any => (typeof x === 'number' ? Math.fround(x) : !x || typeof x !== 'object' ? x : Array.isArray(x) ? x.map((y) => f32(y))
  : x.unit === 'PERCENT' ? { ...x, value: Math.fround(x.value / 100) * 100 } : Object.fromEntries(Object.entries(x).map(([j, y]) => [j, f32(y, j)])));
/** `host`, each variable, collection and style it hands out seen through a view: a read, a set (` =`) and a call (`()`) each
 *  count once by kind and name. The host is called with its own objects, so it is left as an uncounted run leaves it. */
const counting = (host: Any, tally: Tally, float32 = false, onSet?: (v: Any, value: Any) => void): Any => {
  const views = new WeakMap<object, object>(), real = new WeakMap<object, object>();
  const add = (k: string): void => { tally.set(k, (tally.get(k) ?? 0) + 1); };
  const bare = (x: Any): Any => (x && typeof x === 'object' ? real.get(x) ?? x : x);
  const out = (x: Any): Any => (Array.isArray(x) && kindOf(x[0]) ? x.map(out) : x instanceof Promise ? x.then(out) : kindOf(x) ? view(x, kindOf(x)!) : x);
  const view = (o: Any, kind: string): Any => {
    if (views.has(o)) return views.get(o);
    const v = new Proxy(o, {
      get: (t, k) => {
        const x = t[k];
        if (typeof k === 'symbol' || k === 'then') return x;
        if (typeof x !== 'function') { add(`${kind}.${k}`); return float32 && typeof x === 'object' ? f32(x) : x; }
        return (...a: Any[]) => { add(`${kind}.${k}()`); if (k === 'setValueForMode') onSet?.(t, a[1]); return out(x.apply(t, a.map(bare))); };
      },
      set: (t, k, x) => { add(`${kind}.${String(k)} =`); t[k] = x; return true; },
    });
    views.set(o, v); real.set(v, o);
    return v;
  };
  const host2: Any = new Proxy(host, { get: (t, k) => {
    if (k === 'variables') return host2;
    const x = t[k];
    return typeof x === 'function' ? (...a: Any[]) => out(x.apply(t, a.map(bare))) : x;
  } });
  return host2;
};
const n = (t: Tally, re: RegExp): number => [...t].reduce((k, [name, c]) => (re.test(name) ? k + c : k), 0);
const VARIABLE_WRITE = /^variable\.(.* =|setValueForMode\(\)|setVariableCodeSyntax\(\)|remove\(\))$/, TEXT_WRITE = /^text style\.(.* =|setBoundVariable\(\)|setSharedPluginData\(\))$/;
const VARIABLE_READ = /^(variable|collection)\.\w+$/;

/* ── the file ── */
const BRAND = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).prism3!;
const themed = async (brand = BRAND): Promise<FileShim> => {
  const f = new FileShim();
  f.faces = themePlans(brand).textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle }));
  await runApplyTheme(brand, f as Any);
  // The mark Figma keeps on a style, which this shim has no place for: without it an edited description reads as a style somebody else made.
  for (const s of f.styles.text) Object.defineProperty(s, 'getSharedPluginData', { enumerable: false, configurable: true, writable: true, value: () => '1' });
  return f;
};
/** Everything a Theme writes, by name, so two files compare. An object's keys are sorted: an order is no difference. */
const sorted = (_k: string, x: Any): Any => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x);
const linesOf = (f: FileShim): string[] => [
  ...f.vars.flatMap((v) => [...Object.entries(v.valuesByMode).map(([m, x]) => `${v.name} ${m} ${JSON.stringify(x, sorted)}`), `${v.name} ${JSON.stringify([v.scopes, v.description, v.hiddenFromPublishing, v.codeSyntax])}`]),
  ...f.styles.text.map((s) => JSON.stringify(s, sorted)),
];
const differing = (a: string[], b: string[]): string[] => { const had = new Set(a); return b.filter((x) => !had.has(x)); };
const again = async (f: FileShim, o: { brand?: BrandInput; float32?: boolean; onSet?: (v: Any, value: Any) => void; tick?: () => void } = {}): Promise<Tally> => {
  const t: Tally = new Map();
  await runApplyTheme(o.brand ?? BRAND, counting(f, t, o.float32, o.onSet), undefined, { check() {}, async stage() {}, async tick() { o.tick?.(); } });
  return t;
};
const isLink = (x: Any): boolean => x?.type === 'VARIABLE_ALIAS' || x?.color?.type === 'VARIABLE_ALIAS';

console.log('Theme again, nothing changed (#6595)');
{
  const f = await themed(), was = linesOf(f);
  let unlinked = 0;
  const t = await again(f, { onSet: (v, value) => { if (Object.values(v.valuesByMode).some(isLink) && !isLink(value)) unlinked++; } });
  const vars = n(t, VARIABLE_WRITE), text = n(t, TEXT_WRITE), reads = n(t, VARIABLE_READ);
  ok(f.vars.length > 1500 && f.styles.text.length > 50, `same/premise: the default brand's full theme (${f.vars.length} variables, ${f.styles.text.length} text styles)`);
  ok(vars === 0 && text === 0, `same/writes: no variable and no text style is written (${vars} and ${text}; 18,586 and 664 before)`);
  ok(unlinked === 0, `same/links: no value that links is set plain on the way (${unlinked})`);
  ok(reads > 1000 && reads < 330_000, `same/reads: under 330,000 reads of variables and collections, the check before a write and its notes among them (${reads})`);
  ok(differing(was, linesOf(f)).length === 0, 'same/file: the file is as it was');
}
{
  const f = await themed(), t = await again(f, { float32: true });
  ok(n(t, VARIABLE_WRITE) === 0 && n(t, TEXT_WRITE) === 0, `same/float32: nor on a host that hands numbers back at float32 (${n(t, VARIABLE_WRITE)} and ${n(t, TEXT_WRITE)})`);
}

console.log('One color changed');
{
  const f = await themed(), was = linesOf(f);
  const brand = { ...BRAND, brandColors: BRAND.brandColors!.map((c: Any) => (c.name === 'accent' ? { ...c, oklch: { ...c.oklch, h: c.oklch.h + 5 } } : c)) } as BrandInput;
  const t = await again(f, { brand }), moved = differing(was, linesOf(f)), fresh = await themed(brand);
  ok(moved.length > 5 && moved.length < 60 && n(t, VARIABLE_WRITE) === moved.length, `color/writes: each variable write is one that moved (${n(t, VARIABLE_WRITE)} writes, ${moved.length} moved)`);
  ok(differing(linesOf(fresh), linesOf(f)).length === 0, 'color/file: the file is what a new file with that brand holds');
}

console.log('Somebody changed it first: a variable\'s value stays, and a text style whole (#678)');
{
  const other = (f: FileShim, v: Any): Any => f.vars.find((x) => x !== v && x.resolvedType === v.resolvedType && !Object.values(x.valuesByMode).some(isLink))!;
  const nudge = (x: Any): Any => (typeof x === 'number' ? x + 0.25 : typeof x === 'string' ? `${x} edited` : 'r' in x ? { ...x, r: x.r > 0.5 ? x.r - 0.01 : x.r + 0.01 }
    : x.easingFunctionCubicBezier ? { ...x, easingFunctionCubicBezier: { ...x.easingFunctionCubicBezier, y2: x.easingFunctionCubicBezier.y2 + 0.1 } } : { ...x, easingFunctionSpring: { bounce: x.easingFunctionSpring.bounce + 0.1 } });
  /** Every value the edit applies to, in every mode. Set on the file, not through it: no font has to be loaded for an edit. */
  const values = (f: FileShim, edit: (v: Any, x: Any) => Any): void => { for (const v of f.vars) for (const [m, x] of Object.entries(v.valuesByMode)) { const to = edit(v, x); if (to !== undefined) v.valuesByMode[m] = to; } };
  const text = (edit: (s: Any) => void) => (f: FileShim): void => f.styles.text.forEach(edit);
  const EDITS: Record<string, [(f: FileShim) => void, number]> = {
    'a plain value': [(f) => values(f, (_v, x) => (isLink(x) ? undefined : nudge(x))), 500],
    'a color\'s alpha': [(f) => values(f, (_v, x) => (x && typeof x === 'object' && 'r' in x ? { ...x, a: 0.5 } : undefined)), 200],
    'a link to another variable': [(f) => values(f, (v, x) => (x?.type === 'VARIABLE_ALIAS' ? { ...x, id: other(f, v).id } : undefined)), 1000],
    'a link made plain': [(f) => { const plain = new Map(f.vars.map((v) => [v.resolvedType, Object.values(other(f, v).valuesByMode)[0]])); values(f, (v, x) => (isLink(x) ? plain.get(v.resolvedType) : undefined)); }, 1000],
    'a plain value made a link': [(f) => { const sound = new Set(f.vars.filter((v) => v.resolvedType === 'FLOAT' && !Object.values(v.valuesByMode).some(isLink)).slice(0, 1)); values(f, (v, x) => (v.resolvedType === 'FLOAT' && !isLink(x) && !sound.has(v) ? { type: 'VARIABLE_ALIAS', id: [...sound][0].id } : undefined)); }, 200],
    'a wash\'s opacity': [(f) => values(f, (_v, x) => (x?.color ? { ...x, opacity: 0.5 } : undefined)), 4],
    'a style\'s description': [text((s) => { s.description += ' edited'; }), 50],
    'a style\'s font': [text((s) => { s.fontName = { ...s.fontName, style: 'Mine' }; }), 50],
    'a style\'s family binding': [text((s) => s.setBoundVariable('fontFamily', null)), 50],
    'a style\'s size binding': [text((s) => { s.boundVariables.fontSize = { type: 'VARIABLE_ALIAS', id: 'VariableID:other' }; }), 50],
    'a style\'s cut binding': [text((s) => s.setBoundVariable('fontStyle', null)), 50],
    'a style\'s line height': [text((s) => { s.lineHeight = { unit: 'PERCENT', value: s.lineHeight.value + 1 }; }), 50],
    'a style\'s line height in pixels': [text((s) => { s.lineHeight = { unit: 'PIXELS', value: s.lineHeight.value }; }), 50],
    'a style\'s letter spacing': [text((s) => { s.letterSpacing = { unit: 'PERCENT', value: s.letterSpacing.value + 1 }; }), 50],
    'a style\'s bound line height': [text((s) => { s.boundVariables.lineHeight = { type: 'VARIABLE_ALIAS', id: 'VariableID:other' }; }), 50],
    'a style\'s case': [text((s) => { s.textCase = s.textCase === 'UPPER' ? 'LOWER' : 'UPPER'; }), 50],
    'a style\'s decoration': [text((s) => { s.textDecoration = 'STRIKETHROUGH'; }), 50],
    'an underline\'s place': [text((s) => { if (s.textDecoration === 'UNDERLINE') s.textDecorationOffset = { unit: 'PERCENT', value: 77 }; }), 5],
  };
  for (const [what, [edit, least]] of Object.entries(EDITS)) {
    const f = await themed(), was = linesOf(f);
    edit(f);
    const edited = differing(was, linesOf(f)).length;
    await again(f);
    const left = differing(was, linesOf(f)), kept = what !== 'a style\'s font';
    ok(edited >= least && left.length === (kept ? edited : 0), `edited/${what}: ${edited} changed, ${left.length} left${left.length && !kept ? ` (${left[0]!.slice(0, 160)})` : ''}`);
  }
}
console.log('Somebody set a description, scopes, a code name or the publishing switch: theirs stays (#7102)');
{
  const roles = new Set(themePlans(BRAND).colorPlan.color.create.map((r) => r.name));
  /** The edit, whether a variable has the detail from Theme, and how many do. */
  const DETAILS: Record<string, [(v: Any) => void, (v: Any) => boolean, number]> = {
    description: [(v) => { v.description += ' edited'; }, () => true, 1500],
    scopes: [(v) => { v.scopes = v.scopes.length ? [] : ['GAP']; }, (v) => v.resolvedType !== 'TIMING' && v.resolvedType !== 'EASING', 1500],
    'code name': [(v) => v.setVariableCodeSyntax('WEB', 'mine'), (v) => !!v.codeSyntax.WEB, 300],
    'publishing setting': [(v) => { v.hiddenFromPublishing = !v.hiddenFromPublishing; }, (v) => !roles.has(v.name), 1000],
  };
  const run = async (f: FileShim, brand = BRAND) => { const r = await runApplyTheme(brand, f as Any); if (!r.guarded.ok) throw new Error('premise: Theme runs'); return r.guarded.result.details; };
  const older = (f: FileShim): void => f.root.setSharedPluginData('prism3', 'themeDetails', '');
  const hue = { ...BRAND, brandColors: BRAND.brandColors!.map((c: Any) => (c.name === 'accent' ? { ...c, oklch: { ...c.oklch, h: c.oklch.h + 5 } } : c)) } as BrandInput;
  for (const [what, [edit, has, least]] of Object.entries(DETAILS)) {
    const f = await themed(), was = linesOf(f), all = f.vars.filter(has), some = all.filter((_, i) => i % 7 === 3);
    some.forEach(edit);
    const mine = linesOf(f), one = await run(f), kept = differing(mine, linesOf(f)).length, two = await run(f, hue), left = differing(was, mine).filter((l) => linesOf(f).includes(l)).length;
    ok(all.length >= least && kept === 0 && left === some.length && one.kept.length === some.length && two.kept.length === some.length && !one.unsure.length,
      `details/${what}: ${some.length} set by hand, each kept and named, and at the next Theme with another color too (${kept} put back; ${one.kept.length}, ${two.kept.length} named; ${left} left)`);
    const line = keptDetailsNote(one.kept);
    ok(line.startsWith(`Kept the ${what} somebody set on ${some.length} variables: `) && line.endsWith(` and ${some.length - 3} more`), `details/${what}, said: ${line}`);
    // A file last written before there was a record.
    const g = await themed(), before = linesOf(g);
    const two2 = g.vars.filter(has).slice(0, 2);
    two2.forEach(edit); older(g);
    const first = await run(g), back = differing(before, linesOf(g)).length;
    two2.forEach(edit);
    const then = await run(g);
    ok(back === 0 && first.unsure.length === 2 && !first.kept.length && then.kept.length === 2 && !then.unsure.length && unsureDetailsNote(first.unsure).startsWith(`Replaced the ${what} on 2 variables, and Prism3 can’t tell if somebody set it: `),
      `details/${what}, an older file: the first Theme writes it and names both, and the next keeps one set since (${back}; ${first.unsure.length}, ${then.kept.length})`);
  }
  {
    const f = await themed(), d = await run(f);
    const g = await themed(); older(g);
    const e = await run(g);
    ok(d.kept.length + d.unsure.length + e.kept.length + e.unsure.length === 0, `details/untouched: nothing is named, in this version's file or an older one (${d.kept.length}, ${d.unsure.length}, ${e.kept.length}, ${e.unsure.length})`);
  }
  {
    // Prism3's own wording, moved by a new version: what the file holds is what the last Theme wrote.
    const f = await themed(), plans = themePlans(BRAND), row = (plans.colorPlan.color.create as Any[])[0];
    row.description = 'Reworded in a new version';
    const r = await runApplyTheme(BRAND, f as Any, undefined, undefined, undefined, undefined, plans), v = f.vars.find((x) => x.name === row.name)!;
    ok(r.guarded.ok && v.description === row.description && !r.guarded.result.details.kept.length, `details/reworded: a description a new version words differently is written, and is nobody's (${v.description})`);
  }
  {
    // Stopped part-way, over another brand's words, then run again: what the stopped run wrote is Prism3's.
    const f = await themed(), plans = themePlans(BRAND);
    for (const r of plans.colorPlan.palette as Any[]) r.description = `${r.description} again`;
    let n = 0;
    await runApplyTheme(BRAND, f as Any, undefined, { check() {}, async stage(s) { if (s === 'styles' && !n++) throw new Error('stopped'); }, async tick() {} }, undefined, undefined, plans).catch(() => undefined);
    const d = await run(f);
    ok(n === 1 && !d.kept.length && !d.unsure.length, `details/stopped: nothing a stopped Theme wrote reads as somebody's (${d.kept.length})`);
  }
  const round = { ...BRAND, density: (BRAND as Any).density === 'compact' ? 'spacious' : 'compact' } as BrandInput;
  /** A file with one description of somebody's, kept by a Theme since. `off`: the details that aren't as Theme first wrote them, among the variables it had then: the other density makes a size this
   *  brand has none of, which Theme leaves. */
  const withOne = async (): Promise<{ f: FileShim; own: Any; off: () => string[] }> => {
    const f = await themed(), own = f.vars.find((v) => v.description && !roles.has(v.name))!, was = linesOf(f), first = new Set(f.vars.map((v) => v.name));
    own.description = 'Ours';
    await run(f);
    return { f, own, off: () => differing(was, linesOf(f)).filter((l) => first.has(l.split(' ')[0]!)) };
  };
  {
    // An earlier version writes another density and leaves the record as it was. Mutations: `sure` always true → `its words are nobody's`; what was kept not printed → `kept before`.
    const { f, own, off } = await withOne(), keys = ['themeDetails', ...Array.from({ length: 12 }, (_, i) => `themeDetails.${i}`)], was = keys.map((k) => f.root.getSharedPluginData('prism3', k));
    await run(f, round);
    keys.forEach((k, i) => f.root.setSharedPluginData('prism3', k, was[i]!));
    const moved = off().length, one = await run(f), two = await run(f);
    ok(moved > 20 && one.kept.length === 1 && own.description === 'Ours' && off().length === 1, `details/after an earlier version: its words are nobody's, and Theme's own are back (${moved} moved; ${one.kept.length} kept; ${off().length} differ)`);
    ok(two.kept.length === 1 && !two.unsure.length, `details/after an earlier version, kept before: the one a person set stays, and nothing else is said the next time (${two.kept.length}, ${two.unsure.length})`);
  }
  {
    // THE PLUGIN CLOSED, at many points of a run over another density: the file as it stood each time Figma had control back. Then somebody sets another description, and Theme runs. Nothing it wrote is
    // taken for a person's, nothing of a person's is written over, and nothing is unsure. Mutations: no print put down as it goes → `… nothing kept that is Theme's`; `open` by Theme not trusted → `… nothing unsure`.
    type Cut = { root: Record<string, string>; vars: Map<string, Any> };
    const { f, own } = await withOne(), cuts: Cut[] = [], had = new Set(f.vars.map((v) => v.name)), seen = { words: '' };
    const take = (): void => {
      const words = JSON.stringify(f.vars.map((v) => v.description));
      if (words === seen.words) return;   // nothing was written since the last one
      seen.words = words;
      cuts.push({ root: f.rootRecord() as Record<string, string>, vars: new Map(f.vars.map((v) => [v.id, { description: v.description, scopes: [...v.scopes], hiddenFromPublishing: v.hiddenFromPublishing, web: v.codeSyntax.WEB }])) });
    };
    await runApplyTheme(round, f as Any, undefined, { check() {}, async stage() { await Promise.resolve(); take(); }, async tick() { await Promise.resolve(); take(); } });
    const bad: string[] = [], pick = cuts.filter((_, i) => i % Math.max(1, Math.floor(cuts.length / 8)) === 0);
    for (const cut of pick) {
      for (const k of Object.keys(f.rootRecord())) { const [ns, key] = [k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1)]; f.root.setSharedPluginData(ns, key, ''); }
      for (const [k, v] of Object.entries(cut.root)) f.root.setSharedPluginData(k.slice(0, k.indexOf('/')), k.slice(k.indexOf('/') + 1), v);
      for (let i = f.vars.length - 1; i >= 0; i--) if (!cut.vars.has(f.vars[i]!.id)) f.vars.splice(i, 1);
      for (const v of f.vars) { const w = cut.vars.get(v.id); Object.assign(v, { description: w.description, hiddenFromPublishing: w.hiddenFromPublishing }); if (JSON.stringify(v.scopes) !== JSON.stringify(w.scopes)) v.scopes = [...w.scopes]; if (w.web) v.setVariableCodeSyntax('WEB', w.web); }
      const since = f.vars.find((v) => v.description && !roles.has(v.name) && v.id !== own.id && had.has(v.name) && v.name.includes('radius'))!;
      since.description = 'Set after it closed';
      const d = await run(f), names = d.kept.map((k) => k.name).sort().join();
      if (names !== [own.name, since.name].sort().join() || d.unsure.length || own.description !== 'Ours' || since.description !== 'Set after it closed') bad.push(`${cuts.indexOf(cut)}: kept ${names.slice(0, 80)}, unsure ${d.unsure.length}`);
    }
    ok(pick.length >= 5 && !bad.length, `details/after a plugin closed part-way: at ${pick.length} of ${cuts.length} points, only the two a person set are kept, one from before and one since, and nothing is unsure (${bad.slice(0, 3).join('; ')})`);
    const left = Object.keys(f.rootRecord()).filter((k) => k.includes('themeDetails.ahead'));
    ok(!left.length, `details/after a plugin closed part-way, tidied: a whole run leaves none of the prints it put down as it went (${left.length})`);
  }
  {
    // Closed part-way, then the brand from before written whole by an earlier version, which leaves the emission the record was taken with and the prints of the run that closed. Mutation: a record left
    // open trusted under that emission → this.
    const { f, own } = await withOne(), emission = f.root.getSharedPluginData('prism3', 'themeEmission'), keys = (): string[] => Object.keys(f.rootRecord()).filter((k) => k.startsWith('prism3/themeDetails'));
    let cut: [string, string][] = [];
    await runApplyTheme(round, f as Any, undefined, { check() {}, async stage() { await Promise.resolve(); if (keys().some((k) => k.includes('.ahead.'))) cut = keys().map((k) => [k.slice('prism3/'.length), f.rootRecord()[k]!]); }, async tick() {} });
    await run(f);
    for (const k of keys()) f.root.setSharedPluginData('prism3', k.slice('prism3/'.length), '');
    for (const [k, v] of cut) f.root.setSharedPluginData('prism3', k, v);
    const d = await run(f, round), e = await run(f, round);
    ok(cut.length > 1 && f.root.getSharedPluginData('prism3', 'themeEmission') !== emission && d.kept.map((k) => k.name).join() === own.name && e.kept.length === 1 && !e.unsure.length,
      `details/closed, then an earlier version over it: only the one a person set is kept (${cut.length} entries; ${d.kept.length} kept, ${d.unsure.length} unsure, then ${e.kept.length} and ${e.unsure.length})`);
  }
  {
    // A variable Theme has just made is its own. Mutation: `made` doing nothing → this.
    const f = await themed(), more = { ...BRAND, radius: (BRAND as Any).radius } as BrandInput, gone = f.vars.filter((v) => v.description).slice(0, 40).map((v) => v.name);
    for (const n of gone) f.vars.splice(f.vars.findIndex((v) => v.name === n), 1);
    const d = await run(f, more);
    ok(gone.every((n) => f.vars.some((v) => v.name === n)) && !d.kept.length && !d.unsure.length, `details/made: nothing is said of ${gone.length} variables Theme makes (${d.kept.length}, ${d.unsure.length})`);
  }
  {
    // A variable the next brand doesn't write keeps its print, and comes back with it. Mutation: the record not started from the last one → this.
    const two = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).aurora!, f = await themed(two), names = new Set((await themed()).vars.map((v) => v.name));
    const v = f.vars.find((x) => x.description && !names.has(x.name))!;
    v.description = 'Ours';
    await run(f, two);
    await run(f, BRAND);
    const back = await run(f, two);
    ok(!!v && v.description === 'Ours' && back.kept.some((k) => k.name === v.name), `details/left out for a while: a variable another brand doesn't write keeps its own (${v?.name}; ${v?.description})`);
  }
  {
    // In an older file, a code name already right is never written, so it has to be noted where it is read. Mutation: the `codeSyntax` getter not asking → this.
    const f = await themed();
    older(f);
    await run(f);
    const v = f.vars.find((x) => x.codeSyntax.WEB)!;
    v.setVariableCodeSyntax('WEB', 'ours');
    const d = await run(f);
    ok(v.codeSyntax.WEB === 'ours' && d.kept.length === 1, `details/code name, an older file already right: one set after its first Theme is kept (${v.codeSyntax.WEB}; ${d.kept.length})`);
  }
  {
    // Figma gives a list of scopes in its own order. Mutation: scopes printed as given → this.
    const f = await themed(), some = f.vars.filter((v) => v.scopes.length > 1);
    for (const v of some) v.scopes = [...v.scopes].reverse();
    const d = await run(f);
    ok(some.length > 50 && !d.kept.length && !d.unsure.length, `details/scopes, in another order: ${some.length} turned round, and none is somebody's (${d.kept.length})`);
  }
  {
    // A root that won't take the record: the theme is written all the same, and a run that fails says why it did.
    const f = await themed(), real = f.root as Any; let refused = 0;
    Object.defineProperty(f, 'root', { configurable: true, get: () => ({ ...real, setSharedPluginData: (ns: string, k: string, v: string) => { if (k.startsWith('themeDetails')) { refused++; throw new Error('too big'); } real.setSharedPluginData(ns, k, v); } }) });
    const r = await runApplyTheme(BRAND, f as Any).then((x) => x.guarded.ok, (e) => String(e));
    const why = await runApplyTheme(BRAND, f as Any, undefined, { check() {}, async stage(s) { if (s === 'styles') throw new Error('stopped'); }, async tick() {} }).then(() => 'ran', (e) => String(e));
    ok(refused > 1 && r === true && why.includes('stopped'), `details/refused: a record Figma won't keep fails no theme, and hides no other failure (${r}; ${why})`);
  }
  {
    const f = await themed(), b = f.root.getSharedPluginData('prism3', 'themeDetails'), parts = (JSON.parse(b) as { parts: number }).parts, size = Array.from({ length: parts }, (_, i) => f.root.getSharedPluginData('prism3', `themeDetails.${i}`).length).reduce((x, y) => x + y, 0);
    ok(size / f.vars.length < 50 && parts >= 1, `details/size: under 50 characters a variable (${size} for ${f.vars.length})`);
  }
}
{
  // Another window's change that lands while Theme runs. Every variable of the last collection written is changed at the first
  // hand-back, before its turn.
  const f = await themed(), was = linesOf(f), motion = new Set(themePlans(BRAND).motionPlan.flatMap((p) => p.rows.map((r) => r.name)));
  let landed = 0;
  await again(f, { tick: () => { if (landed) return; for (const v of f.vars) if (motion.has(v.name) && v.resolvedType === 'TIMING') for (const [m, x] of Object.entries(v.valuesByMode)) if (typeof x === 'number') { v.valuesByMode[m] = x + 1; landed++; } } });
  ok(landed > 5 && differing(was, linesOf(f)).length === landed, `meanwhile/kept: ${landed} values that land before their turn are read at their turn, and stay (#678) (${differing(was, linesOf(f)).length} left)`);
}

console.log('A link that is missed, and two that change places');
/** The writer over the port Theme hands it. */
const write = (f: FileShim, plans: Any): ReturnType<typeof applyFloatPlan> =>
  applyFloatPlan(plans, onlyWhatDiffers(f as Any, plannedLinks(plans.map((p: Any) => ({ modes: p.modes, rows: p.aliases }))), ['space']), undefined, undefined, ['space']);
const row = (name: string, value: number) => ({ name, scopes: ['GAP'], description: '', hidden: false, valuesByMode: [value], codeSyntax: null });
const plan = (rows: [string, number][], links: Record<string, string>) => [{ name: 'space', modes: ['Default'], create: rows.map(([a, b]) => row(a, b)), aliases: Object.entries(links).map(([name, to]) => ({ name, targetsByMode: [to] })) }] as Any;
{
  // `b` links to a variable of the target's name in a collection this Theme doesn't write, so its own target is missing.
  const f = new FileShim(), theirs = f.createVariable('r/space/gone', f.createVariableCollection('theirs'), 'FLOAT');
  await applyFloatPlan(plan([['r/space/b', 8]], {}), f as Any);
  const b = f.vars.find((v) => v.name === 'r/space/b'), mode = Object.keys(b.valuesByMode)[0]!;
  b.setValueForMode(mode, { type: 'VARIABLE_ALIAS', id: theirs.id });
  const r = await write(f, plan([['r/space/b', 8]], { 'r/space/b': 'r/space/gone' }));
  ok(b.valuesByMode[mode] === 8 && r.misses.length === 1, `miss/plain: the plain value is back, and the miss is named (${JSON.stringify(b.valuesByMode[mode])}; ${r.misses.join()})`);
}
{
  // A tint links to its color at an opacity, and the only step of that name is in a collection this Theme doesn't write.
  const f = new FileShim(), step = f.createVariable('r/opacity/10', f.createVariableCollection('theirs'), 'FLOAT'), ink = { r: 0, g: 0, b: 0, a: 1 };
  const role = (name: string) => ({ name, scopes: [], description: '', valuesByMode: [ink], codeSyntax: null });
  const color = { modes: ['light'], create: [role('r/color/ink'), role('r/color/tint')], aliases: [{ name: 'r/color/tint', targetsByMode: ['r/color/ink'], opacityByMode: [{ name: 'r/opacity/10' }] }] };
  const port = onlyWhatDiffers(f as Any, plannedLinks([{ modes: color.modes, rows: color.aliases }]), ['color']), go = () => applyWritePlan({ palette: [], color } as Any, port, undefined, undefined, undefined, ['color']);
  await go();
  const [t, to] = ['r/color/tint', 'r/color/ink'].map((x) => f.vars.find((v) => v.name === x)), mode = Object.keys(t.valuesByMode)[0]!;
  t.valuesByMode[mode] = { color: { type: 'VARIABLE_ALIAS', id: to.id }, opacity: { type: 'VARIABLE_ALIAS', id: step.id } };
  const r = await go();
  ok(JSON.stringify(t.valuesByMode[mode]) === JSON.stringify(ink) && r.misses.length === 1, `miss/wash: the tint is plain again, and the miss is named (${JSON.stringify(t.valuesByMode[mode])}; ${r.misses.join()})`);
}
{
  // `a` links to `b`; the next brand links `b` to `a`, and `a` to `c`. Figma refuses a loop, so `b` can't be linked while `a` still points at it.
  const f = new FileShim(), rows: [string, number][] = [['r/space/b', 2], ['r/space/a', 1], ['r/space/c', 3]];
  await applyFloatPlan(plan(rows, { 'r/space/a': 'r/space/b' }), f as Any);
  const to = (v: Any): Any => f.vars.find((x) => x.id === (Object.values(v.valuesByMode)[0] as Any)?.id);
  let loops = 0;
  const looped = (): void => { for (const v of f.vars) { let x = v; for (let i = 0; x && i < 9; i++) x = to(x); if (x) loops++; } };
  for (const v of f.vars) { const set = v.setValueForMode; v.setValueForMode = function (this: Any, ...a: Any[]) { set.apply(this, a); looped(); }; }
  await write(f, plan(rows, { 'r/space/b': 'r/space/a', 'r/space/a': 'r/space/c' }));
  const [b, a, c] = f.vars;
  ok(to(b) === a && to(a) === c && loops === 0, `turned/no loop: both links land, and at no write do two point at each other (${loops})`);
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
