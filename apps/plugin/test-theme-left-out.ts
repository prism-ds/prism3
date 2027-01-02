/**
 * WHAT APPLY THEME LEAVES OUT, AND WHAT IT REFUSES BEFORE WRITING (#6017, #6018, #6020), the panel's messages through the
 * real `main.ts` over the shared file model (`file-shim.ts`).
 *
 *   npx tsx apps/plugin/test-theme-left-out.ts
 *
 *   · #6020: a brand Figma can't store (100 kB an entry) is refused with its size before anything is written. The host here
 *     refuses such an entry, as Figma does.
 *   · #6017: after a run that lacked a font, Theme is not "Up to date" but names the font, and is due once the font is there.
 *     After a refused value it stays due.
 *   · #6018: a family whose normal weight is named Book or Roman gets that weight, Roman when it has both.
 *
 * INDEPENDENCE (docs/34): the families, weights, sizes and copy are typed here; what was written is read off the file model.
 *
 * Mutations that fail here BY NAME: the size check dropped from `apply-theme.ts` → `#6020 …: nothing written`; `stampLeftOut`
 * dropped → `#6017 missing: …`; `fontsNow` answering no family back → `#6017 back: …`; the print stamped whatever was refused →
 * `#6017 refused: …`; the `listed` mark dropped → `#6017 listed, not loadable`; `loads` not passed → `#6315 loads again`; its answer not kept → `#6315 once`; `rec.print` not compared → `#6017 another run's record`; `book` or `roman` dropped from `NORMAL_NAMES` → `#6018 Book …` or `#6018 Roman …`; `book` put before
 * `roman` → `#6018 both …`; the weight rank dropped from `nearestWeightStyle` → `#6018 nearest …`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { persistInput } from './src/persist-figma';
import { nearestWeightStyle } from './src/preload-fonts';
import { themeFontsLine, themeMatchesOf } from '../studio/src/state/update-file';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const examples = EXAMPLE_BRANDS_JSON as Record<string, BrandInput>;
const aurora = examples.aurora!, harbor = examples.harbor!;
type Face = { family: string; style: string };
const facesOf = (b: BrandInput): Face[] => [...new Map(themePlans(b).textPlan.map((r) => [`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle }])).values()];

const file = new FileShim();
const posted: any[] = [];
let versions = 0;
const shared = file.root;
Object.defineProperty(file, 'root', { value: {
  ...shared, name: 'left out file', type: 'DOCUMENT', children: [] as unknown[],
  setSharedPluginData: (ns: string, k: string, v: string): void => {
    if (Buffer.byteLength(ns + k + v) > 100_000) throw new Error('in setSharedPluginData: entry exceeds 100 kB');
    shared.setSharedPluginData(ns, k, v);
  },
  findAllWithCriteria: () => [], findAll: () => [], getPluginData: () => '', setPluginData: () => undefined,
} });
Object.assign(file, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null, resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined, getNodeByIdAsync: async () => null, loadAllPagesAsync: async () => undefined,
  saveVersionHistoryAsync: async () => { versions++; return { id: 'v' }; },
});
const g = globalThis as Record<string, unknown>;
g.figma = file; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-23T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };
await import('./src/main');

const send = async (msg: Record<string, unknown>, kind: string): Promise<any> => {
  posted.length = 0;
  (file as unknown as { ui: { onmessage: (m: unknown) => void } }).ui.onmessage(msg);
  for (const t0 = Date.now(); Date.now() - t0 < 60_000;) {
    const r = posted.find((m) => m?.type === kind);
    if (r) return r;
    await new Promise((res) => setTimeout(res, 2));
  }
  return null;
};
const apply = (input: BrandInput) => send({ type: 'apply-theme', input }, 'apply-result');
let seq = 0;
/** The recount as the panel reads it: whether Theme is due, whether its row reads "Up to date", and the row's font line. */
const row = async (input: BrandInput): Promise<{ due: boolean; current: boolean; line: string | null; error?: string }> => {
  const m = await send({ type: 'due-request', input, seq: ++seq }, 'file-due');
  const live = { present: [], theme: m?.theme, error: m?.error ?? null, due: {}, themeFonts: m?.themeFonts };
  return { due: m?.theme, current: themeMatchesOf(live), line: themeFontsLine(live), ...(m?.error ? { error: m.error } : {}) };
};
const J = JSON.stringify;

console.log('\n1. #6020: a brand the file can\'t store is refused before anything is written');
{
  const icons = (n: number, chars: number): BrandInput['icons'] => ({ glyphs: Object.fromEntries(Array.from({ length: n }, (_, i) => [`mine-${i}`, { path: `M2 2h20v20H2z${'M4 4h2v2H4z'.repeat(Math.round((chars - 13) / 11))}` }])) }) as BrandInput['icons'];
  const large = { ...aurora, icons: icons(150, 1000) } as BrandInput, fits = { ...aurora, icons: icons(50, 1000) } as BrandInput;
  file.faces = facesOf(aurora);
  const held = () => J([file.collections.length, file.vars.length, file.styles.text.length, file.rootRecord()]);
  const empty = held();
  const r = await apply(large);
  const LINE = 'This brand is 156 kB, and Figma stores at most 100 kB for it in a file. Its icons take 154 kB. Nothing was written. Use fewer or simpler icons, then run Update file again.';
  ok(r?.ok === false && r.headline === '✗ not applied' && held() === empty && file.vars.length === 0 && versions === 0,
    `#6020 new file: nothing written, no variable, style, brand or saved version (${r?.headline}, ${file.vars.length} variables, ${versions} versions)`);
  ok(r?.lines?.[0] === LINE && r.summary.startsWith(LINE), `#6020 words: the refusal gives the brand's size, the limit and what takes the room (${r?.summary})`);
  const c = await apply(fits);
  ok(c?.ok === true && file.vars.length > 0 && !!file.rootRecord()['prism3/brandInput']?.includes('mine-49'), `#6020 control: 50 icons of the same size apply and are saved (${c?.headline})`);
  const themed = held(), v = versions;
  const again = await apply({ ...large, density: 'compact' });
  ok(again?.headline === '✗ not applied' && held() === themed && versions === v, `#6020 themed file: nothing written, the brand and values it had stay (${again?.headline})`);
}

console.log('\n2. #6017: a run that left something out');
{
  const all = facesOf(aurora), without = all.filter((f) => f.family !== 'Clash Display');
  file.faces = all;
  await apply({ ...aurora, density: 'compact' });
  file.faces = without;
  const r = await apply(aurora);
  const skipped = /^✓ applied, (\d+) skipped$/.exec(r?.headline ?? '')?.[1];
  ok(r?.ok === true && Number(skipped) > 0, `#6017 premise: with no Clash Display the run skips text styles (${r?.headline})`);
  const LINE = 'Some text styles weren’t updated: Prism3 can’t use Clash Display here. Check that it’s installed';
  const missing = await row(aurora);
  ok(missing.due === false && missing.current === false && missing.line === LINE,
    `#6017 missing: Theme is not due and not "Up to date", and its row names the font (${J(missing)})`);
  const changed = await row({ ...aurora, density: 'spacious' });
  ok(changed.due === true && changed.line === null, `#6017 changed brand: a brand that differs is due for that, with no font line (${J(changed)})`);
  file.faces = all;
  const back = await row(aurora);
  ok(back.due === true && back.line === 'Clash Display is installed now. Update the theme to use it', `#6017 back: once the font is there Theme is due, and says why (${J(back)})`);
  const again = await apply(aurora), done = await row(aurora);
  ok(again?.headline === '✓ applied' && done.due === false && done.current === true && done.line === null, `#6017 rerun: the next run writes them, and the row reads "Up to date" (${again?.headline}, ${J(done)})`);

  // A weight the family lacks: written in the nearest (#4474), so the row stays quiet, and due when the weight arrives.
  file.faces = all.filter((f) => !(f.family === 'Clash Display' && f.style === 'Bold'));
  const near = await apply(aurora), quiet = await row(aurora);
  file.faces = all;
  const arrived = await row(aurora);
  ok(near?.headline === '✓ applied' && quiet.due === false && quiet.current === true && arrived.due === true && arrived.line === 'Clash Display Bold is installed now. Update the theme to use it', `#6017 nearest weight: up to date in the nearest weight, due once Bold is there (${near?.headline}, ${J(quiet)}, ${J(arrived)})`);
  await apply(aurora);

  // A face the host lists and can't load: running Theme again changes nothing, so it is not due for being listed.
  const load = file.loadFontAsync.bind(file);
  file.loadFontAsync = async (f: any) => { if (f.family === 'Clash Display') throw new Error('could not be loaded'); return load(f); };
  const broken = await apply(aurora), stuck = await row(aurora);
  file.loadFontAsync = load;
  ok(/skipped$/.test(broken?.headline ?? '') && stuck.due === false && stuck.line === LINE, `#6017 listed, not loadable: named, and not due (${broken?.headline}, ${J(stuck)})`);
  // #6315: a listed face that starts to load again. The recount asks for it, once a session. Clash Display was asked for
  // above and refused, so this is another family of the brand's.
  const second = all.find((f) => f.family !== 'Clash Display')!.family;
  file.faces = all;
  file.loadFontAsync = async (f: any) => { if (f.family === second) throw new Error('could not be loaded'); return load(f); };
  await apply(aurora);
  let asked = 0;
  file.loadFontAsync = async (f: any) => { asked++; return load(f); };
  const loads = await row(aurora), once = asked, twice = await row(aurora);
  ok(loads.due === true && !!loads.line?.startsWith(`${second} is installed now.`) && twice.due === true, `#6315 loads again: a listed font that loads now makes Theme due, and its row names it (${J(loads)})`);
  ok(once > 0 && asked === once, `#6315 once: each face is asked for once a session (${once}, then ${asked - once})`);
  file.loadFontAsync = load;
  await apply(aurora);
  ok((await row(aurora)).current === true, '#6315 rerun: the next run writes its styles, and the row reads "Up to date"');
  // Installed under weight names Prism3 doesn't read: still named, still not due.
  file.faces = [...without, { family: 'Clash Display', style: 'W3' }];
  await apply(aurora);
  const odd = await row(aurora);
  ok(odd.due === false && odd.line === LINE, `#6017 unread weight names: named, and not due (${J(odd)})`);
  // The record belongs to the run that made it: with another print on the file, as a paste leaves, it says nothing.
  const rec = file.root.getSharedPluginData('prism3', 'themeFonts');
  file.faces = all;
  await apply(aurora);
  file.root.setSharedPluginData('prism3', 'themeFonts', rec.replace(/"print":"[^"]*"/, '"print":"0000000000000000"'));
  const stale = await row(aurora);
  ok(rec !== '' && stale.due === false && stale.current === true, `#6017 another run's record: read as none (${J(stale)})`);
  await apply(aurora);

  // A value the host refuses for another reason: still due, whatever is installed.
  const hit = file.vars.find((v: any) => /\/core\/font\/weight-role\/emphasis$/.test(v.name)) as any;
  const write = hit.setValueForMode;
  for (const m of Object.keys(hit.valuesByMode)) hit.valuesByMode[m] = 1;   // changed since, so Theme has it to write (#6595)
  hit.setValueForMode = () => { throw new Error('in setValueForMode: no permission'); };
  // #678: a value changed by hand is kept unless Prism3's is chosen over the list that names it.
  await send({ type: 'file-sets-request', input: aurora, seq: 9001 }, 'file-sets');
  const list = await send({ type: 'due-request', input: aurora, seq: 9002 }, 'theme-edits');
  const ref = await send({ type: 'apply-theme', input: aurora, edits: { choice: 'overwrite', print: list?.print } }, 'apply-result'), due = await row(aurora);
  hit.setValueForMode = write;
  ok(ref?.ok === false && due.due === true && due.line === null, `#6017 refused: after a refused value Theme stays due (${ref?.headline}, ${J(due)})`);
  const clean = await apply(aurora), upToDate = await row(aurora);
  ok(clean?.headline === '✓ applied' && upToDate.current === true, `#6017 refused, rerun: a clean run ends it (${clean?.headline}, ${J(upToDate)})`);
}

console.log('\n#6937: a text layer set by hand, in a font face no text style uses');
{
  // It follows the body family in a cut of its own. Installed, Theme finishes on the first press; not installed, the report
  // names the whole font. Mutations: `loadFace` not handed on in `apply-theme.ts` → `#6937 installed`; the reason cut at 60
  // characters in `main.ts` → `#6937 not installed`.
  const cut = 'Condensed Extra Black Italic', moved = { ...aurora, typography: { ...aurora.typography, families: { ...aurora.typography?.families, body: 'Work Sans' } } } as BrandInput;
  file.faces = [...facesOf(aurora), ...facesOf(moved)];
  await apply(aurora);
  file.layers = [{ familyVar: file.vars.find((v: any) => v.name === 'ads/core/font/family/body').id, style: cut }];
  const no = await apply(moved);
  ok(no?.ok === false && no.summary.includes(`unloaded font "Work Sans ${cut}"`), `#6937 not installed: Theme says it couldn't finish, and names the whole font (${no?.headline}, ${/⚠ \d+ variable writes refused.*?\)/.exec(no?.summary ?? '')?.[0]})`);
  file.faces.push({ family: 'Work Sans', style: cut });
  const yes = await apply(moved);
  ok(yes?.ok === true && yes.headline === '✓ applied', `#6937 installed: Theme finishes on the first press (${yes?.headline})`);
  file.layers = [];
}

console.log('\n3. #6018: a family whose normal weight is called Book or Roman');
{
  const asked = facesOf(harbor);
  ok(asked.some((f) => f.family === 'Inter' && f.style === 'Regular') && asked.every((f) => f.family !== 'Inter' || !/Book|Roman/.test(f.style)), '#6018 premise: harbor asks for Inter Regular, and never for Book or Roman');
  const wrote = async (names: string[]): Promise<{ style: string; cuts: string; warned: number }> => {
    const f = new FileShim();
    f.faces = [...asked.filter((x) => !(x.family === 'Inter' && x.style === 'Regular')), ...['Light', 'Medium', ...names].map((style) => ({ family: 'Inter', style }))];
    const run = await runApplyTheme(harbor, f as any);
    const rows = themePlans(harbor).textPlan.filter((r) => r.fontFamilyPrimary === 'Inter' && r.fontStyle === 'Regular');
    const styles = new Set(rows.map((r) => f.styles.text.find((s: any) => s.name === r.name)?.fontName?.style));
    const cutVars = new Set(rows.map((r) => r.fontStyleVar));
    const cuts = new Set(f.vars.filter((v: any) => cutVars.has(v.name)).flatMap((v: any) => Object.values(v.valuesByMode)));
    return { style: [...styles].join(), cuts: [...cuts].join(), warned: run.weightFallbacks.length };
  };
  for (const [id, names, want] of [['Book', ['Book'], 'Book'], ['Roman', ['Roman'], 'Roman'], ['both', ['Book', 'Roman'], 'Roman'], ['beside Regular', ['Book', 'Roman', 'Regular'], 'Regular']] as const) {
    const r = await wrote([...names]);
    ok(r.style === want && r.cuts === want && r.warned === 0, `#6018 ${id}: normal text is written in ${want}, with no warning (${J(r)})`);
  }
  ok(nearestWeightStyle(['Book', 'Regular', 'Bold'], 'Medium') === 'Regular', '#6018 nearest: a missing 500 takes Regular, not the Book listed before it');
}
console.log('\n#5828: a custom mode renamed in the panel, through main.ts');
{
  // `modes` says what became of the names. Mutations: it is dropped from the verdict → `#5828 main: said`; `modesWere` not handed on by main's apply → `#5828 main: applied`; by its due read → `#5828 main: listed`.
  const withMode = (name: string): BrandInput => ({ ...harbor, customModes: [...(harbor.customModes ?? []), { name, base: 'light' }], surfaces: { ...harbor.surfaces, [name]: { base: 100 } } }) as BrandInput;
  file.faces = facesOf(harbor);
  const ids = (n: string): string[] => file.collections.flatMap((c: any) => c.modes.filter((m: any) => m.name === n).map((m: any) => `${c.name} ${m.modeId}`));
  const first = await apply(withMode('promo')), held = ids('promo');
  const modesWere = { sale: ['promo'] };
  const due = await send({ type: 'due-request', input: withMode('sale'), seq: ++seq, modesWere }, 'file-due');
  ok(first?.ok === true && held.length > 0 && due?.theme === true && J(due.themeDetail?.collections) === '[]', `#5828 main: listed: a rename alone is due, and lists no variable (${J(due?.themeDetail?.collections?.map((c: any) => c.name))})`);
  const r = await send({ type: 'apply-theme', input: withMode('sale'), modesWere }, 'apply-result');
  ok(r?.ok === true && J(ids('sale')) === J(held) && !ids('promo').length, `#5828 main: applied: the Figma mode is renamed in place (${J([held, ids('sale'), ids('promo')])})`);
  // What the panel keeps of it: the file holds the names, a refusal wrote nothing, and a run that stopped may have renamed one.
  const none = await send({ type: 'apply-theme', input: { ...withMode('sale'), icons: { glyphs: { big: { path: 'M2 2h20v20H2z'.repeat(12_000) } } } } }, 'apply-result');
  const vars = file.getLocalVariablesAsync.bind(file);
  let calls = 0;
  file.getLocalVariablesAsync = async (...a: any[]) => { if (++calls > 5) throw new Error('the host stopped'); return (vars as any)(...a); };
  const part = await send({ type: 'apply-theme', input: withMode('deal'), modesWere: { deal: ['sale'] } }, 'apply-result');
  file.getLocalVariablesAsync = vars;
  ok(r?.modes === 'written' && none?.ok === false && !('modes' in none) && part?.ok === false && part.modes === 'part', `#5828 main: said: written, nothing for a refusal, and part-way for a run that stopped (${J([r?.modes, none?.headline, none?.modes, part?.headline, part?.modes])})`);
  await send({ type: 'apply-theme', input: withMode('sale'), modesWere: { sale: ['deal', 'sale'] } }, 'apply-result');
  // Asked for while Theme runs, a build is refused with the words for it: the guard finds where to answer by its shape, since
  // the build's options come last. Mutation: the guard's sink read as the last argument again → `#5828 main: refused`.
  const onmessage = (file as unknown as { ui: { onmessage: (m: unknown) => void } }).ui.onmessage;
  posted.length = 0;
  let threw = '';
  const lost = (e: unknown): void => { threw = (e as Error).message; };
  process.on('unhandledRejection', lost);
  onmessage({ type: 'apply-theme', input: withMode('sale') });
  onmessage({ type: 'build-components', def: 'badge' });
  for (const t0 = Date.now(); Date.now() - t0 < 60_000 && !posted.some((m) => m?.type === 'apply-result');) await new Promise((res) => setTimeout(res, 2));
  process.off('unhandledRejection', lost);
  ok(!threw && posted.filter((m) => m?.type === 'refused').length === 1, `#5828 main: refused: a build asked for while Theme runs is answered, not dropped (${threw || J(posted.find((m) => m?.type === 'refused') ?? null)})`);
}


console.log('\n4. #4472: the recount names the added brands the file holds');
{
  // Update file says which brand it adds or stops writing from this list (`brandChangeLines`), so it is read from the file,
  // never from the panel's brand. MUTATION: `brands: heldBrands()` dropped from `file-due` → this arm, by name.
  const heldWith = async (input: BrandInput): Promise<unknown> => {
    persistInput(shared as any, input);
    return (await send({ type: 'due-request', input: harbor, seq: ++seq }, 'file-due'))?.brands;
  };
  const two = await heldWith(examples.prism3!), one = await heldWith(aurora);
  ok(J(two) === '["brand-b"]' && J(one) === '[]', `#4472 held brands: the file's own list, Brand B with Prism3 and none with a brand alone (${J([two, one])})`);
}

console.log(`\nTheme left-out test: ${failed === 0 ? 'all passed' : failed + ' FAILED'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
