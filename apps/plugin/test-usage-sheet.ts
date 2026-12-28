/**
 * THE TWO USAGE SHEETS (#4488, PR 6): what Overview and Guidance say (`usage-plan.ts`) and how they're drawn
 * (`usage-sheet.ts`), over a brand's committed emission and the engine's own component plans (`plan-set.ts`). Titles, order
 * and widths are typed by hand from the drawing approved on #4488. The host lays nothing out, so where a number lands isn't
 * checked here: `test-doc-panel.ts` holds the markers' places, which both drawings share (`part-markers.ts`).
 *
 *   npx tsx apps/plugin/test-usage-sheet.ts
 *
 * Mutations, each failing the line named:
 *   leave out `note(overview, W.changed, …)`                    → `words/<def>`, and when it last changed
 *   cut Avoid when to two sentences                             → `words/…`
 *   leave the stage's mode pin out                              → `draw/Light and Dark`
 *   fill a sheet white                                          → `draw/the brand's page`
 *   pin a stage after its examples are on it                    → `draw/pinned first`
 *   an example of the set's first variant, whatever is asked    → `draw/examples`
 *   draw a size the set lacks as the default                    → `sizes/one turned off`
 *   skip a part whose font won't load                           → `fonts/no word is lost`
 *   leave the sheets' frames out of what a refusal takes back   → `refused/…`
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { componentDefs, docSections, type DocSection } from '@prism3/engine/components';
import { wholeFile, type DocsHost } from './docs-shim';
import { setInDocs } from './plan-set';
import { codeRuns, firstSentences, leadsPanel, panelModes, plain, wholeDraw } from './src/doc-panel';
import { badgePart, ensureDocsParts, headerPart, rowPart, sectionPart, stagePart, textPart } from './src/docs-parts';
import { linkedDefs, planUsage, type UsagePlan } from './src/usage-plan';
import { drawUsage, memberFor, usageExamples, type UsageContext } from './src/usage-sheet';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #4488 ${label}`); else { failed++; console.error(`  ✗ #4488 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${String(g).slice(0, 900)}`); };
const HERE = dirname(fileURLToPath(import.meta.url));
const def = (id: string) => componentDefs.find((d) => d.id === id)!;
const names = (id: string): string => def(id)?.name ?? id;
const PARTS = [headerPart, sectionPart, stagePart, rowPart, badgePart, textPart];
const fileOf = (brand: string): { host: DocsHost; page: Any; parts: Any; brand: BrandInput } => {
  const host = wholeFile((f) => JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma', brand, f), 'utf8')));
  return { host, page: host.page('Buttons'), parts: host.page('↳ File Components'), brand: (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>)[brand] };
};
const layers = (n: Any): Any[] => [n, ...n.findAll(() => true)];
const texts = (n: Any): string[] => layers(n).filter((x) => x.type === 'TEXT').map((x) => String(x.characters));
const leads = componentDefs.filter((d) => leadsPanel(d.id));

// ── what they say ──
/** What the docs page says that the sheets keep, by the cuts typed here: two sentences for a purpose, a use, a pattern and the
 *  guidelines, one for a part and an accessibility row, all of Avoid when, and four Do and four Don't items. */
const modelWords = (id: string): string[] => docSections(def(id)).sections.flatMap((s: DocSection): string[] => (
  s.id === 'overview' ? s.fields.map((f) => (f.label === 'Avoid when' ? plain(f.text[0]) : firstSentences(f.text[0], 2)))
    : s.id === 'anatomy' ? s.parts.filter((p) => !/\d$/.test(p.id)).map((p) => firstSentences(p.caption ?? '', 1))
      : s.id === 'usage' ? [firstSentences(s.usage ?? '', 2), ...s.do.slice(0, 4).map(plain), ...s.dont.slice(0, 4).map(plain)]
        : s.id === 'accessibility' ? s.fields.map((f) => firstSentences(f.text[0], 1))
          : s.id === 'content' ? [firstSentences(s.guidelines ?? '', 2), ...s.patterns.map((f) => firstSentences(f.text[0], 2))] : [])).filter(Boolean);
const planWords = (p: UsagePlan): string => p.sheets.flatMap((s) => [p.title, p.lede, ...s.notes.map((n) => n.text.join(' ')), ...s.sections.flatMap((x) => [x.line, ...(x.doDont ? [...x.doDont.do, ...x.doDont.dont] : []), ...x.rows.flatMap((r) => [r.name, r.text ?? '', ...(r.links ?? []).map((l) => l.name)])])]).join('\n');
for (const d of leads) {
  const p = planUsage(d, { modes: ['light', 'dark'], names }), all = planWords(p);
  is(modelWords(d.id).filter((w) => !all.includes(w)), [], `words/${d.id}: what its docs say is on a sheet`);
  ok(p.sheets[0].notes.some((n) => n.title === 'Last changed'), `words/${d.id}: and when it last changed`);
}
{
  const p = planUsage(def('button'), { modes: ['light', 'dark'], names, rtl: (id) => id === 'button' });
  is(p.sheets.map((s) => [s.id, s.notes.map((n) => n.title), s.sections.map((x) => x.title)]), [
    ['overview', ['About', 'When to use', 'When not to use', 'Last changed'], ['At a glance', 'Anatomy', 'Sizes', 'States', 'Properties', 'In this family', 'Related']],
    ['guidance', ['How to use it', 'Right to left'], ['Do and Don’t', 'Accessibility', 'Content']],
  ], 'plan/Button: the approved drawing’s two sheets, in its order');
  ok(p.sheets[1].notes[1].text.includes('Use `rtl/button` on right-to-left pages.'), 'plan/right to left: the set to use is named where the brand has one');
  const glance = p.sheets[0].sections[0];
  is(glance.stages!.map((s) => [s.mode ?? 'inverse', s.examples.map((e) => e.caption)]), [['light', ['filled, light', 'outline, light', 'text, light']], ['dark', ['filled, dark', 'outline, dark', 'text, dark']], ['inverse', ['filled, inverse', 'outline, inverse', 'text, inverse']]], 'plan/At a glance: each appearance in Light, in Dark and on the inverse surface');
  is(p.sheets[0].sections[4].rows.find((r) => r.name === 'size')?.text, 'small · medium (default) · large', 'plan/a size row runs small to large, with the default marked');
  is(p.sheets[0].sections[3].line, 'Inactive exists in code only.', 'plan/States: the one no variant shows is said to be in code only');
  ok(planUsage(def('button'), { modes: [], names }).sheets[0].sections[0].stages!.length === 2, 'plan/a file with no color modes has one plain stage and the inverse one');
  ok(p.hash !== planUsage(def('button'), { modes: ['light'], names }).hash, 'plan/its hash moves with what it says');
  is(planUsage(def('divider'), { names }).sheets[0].sections.find((x) => x.id === 'properties')!.rows.find((r) => r.name === 'labeled')?.text, 'off (default) · on', 'plan/a yes or no value reads as on and off');
}

// ── how they're drawn ──
const F = fileOf('harbor');
await ensureDocsParts(F.host.api, F.parts, PARTS);
const { modes, pin } = await panelModes(F.host.api);
const ctx = (more: Partial<UsageContext> = {}): UsageContext => ({ modes: pin, links: {}, brand: 'Harbor', ...more });
const colorOf = (n: Any, h = F.host): string | undefined => h.vars.find((v) => v.id === n.fills?.[0]?.boundVariables?.color?.id)?.name.split('/').slice(1).join('/');
{
  F.host.current = F.page;
  const set = setInDocs(F.host, F.page, 'button', F.brand), plan = planUsage(def('button'), { modes, names });
  const links = Object.fromEntries(linkedDefs(plan).map((d) => [d, `set:${d}`]));
  const color = F.host.cols.find((c) => c.name === 'color')!;
  const d = await drawUsage(F.host.api, F.parts, set, plan, ctx({ links }));
  const f = d.frame as Any, [overview, guidance] = f.children as Any[];
  is([f.name, f.layoutMode, f.itemSpacing, f.fills], ['Buttons usage', 'HORIZONTAL', 200, []], 'draw/one frame holds both, side by side, with no color of its own');
  is([overview, guidance].map((s) => [s.name, s.width]), [['Overview', 2200], ['Guidance', 2200]], 'draw/two sheets, 2200 wide');
  is([overview, guidance].map((s) => colorOf(s)), ['color/background/primary', 'color/background/primary'], 'draw/the brand’s page color, bound');
  is(d.misses, [], 'draw/nothing missed');
  const stages = overview.findAll((n: Any) => n.name === 'Stage') as Any[];
  is(stages.slice(0, 3).map((s) => color.modes.find((m) => m.modeId === s.explicitVariableModes[color.id])?.name ?? null), ['light', 'dark', null], 'draw/Light and Dark: a stage pinned to each, and the inverse one follows the page');
  is(stages.slice(0, 3).map((s) => colorOf(s)), ['color/foreground/primary', 'color/foreground/primary', 'color/inverse/background/primary'], 'draw/each stage on its own ground');
  const shown = (s: Any): string[] => s.children.filter((x: Any) => x.name === 'Example').map((x: Any) => x.children[0].mainComponent?.name ?? '');
  is(stages.slice(0, 3).map((s) => shown(s).map((n) => /appearance=(\w+), surface=(\w+)/.exec(n)!.slice(1).join(' '))), [['filled default', 'outline default', 'text default'], ['filled default', 'outline default', 'text default'], ['filled inverse', 'outline inverse', 'text inverse']], 'draw/examples: real instances of the variants asked for');
  const states = overview.findAll((n: Any) => n.name === 'States')[0].findAll((n: Any) => n.name === 'Stage')[0];
  is(shown(states).map((n) => /state=([\w-]+)/.exec(n)![1]), ['rest', 'hover', 'pressed', 'pending', 'focus-visible', 'disabled'], 'draw/States: one of each');
  const tabs = (s: Any): string[] => s.findAll((n: Any) => /^Tab \d+$/.test(n.name) && n.visible).map((t: Any) => `${t.children[0].visible ? '●' : ''}${t.children[1].characters}`);
  is([tabs(overview), tabs(guidance)], [['●Overview', 'Guidance'], ['Overview', '●Guidance']], 'draw/tabs name the two sheets, and the dot is on this one');
  const linked = layers(f).filter((n) => n._own?._links?.length).flatMap((n) => n._own._links.map((l: Any) => [String(n.characters).slice(l.start, l.end), l.to.value]));
  ok(linked.some(([t, v]) => t === 'Button.Neutral' && v === 'set:button-neutral') && linked.some(([t, v]) => t === 'Icon button' && v === 'set:icon-button'), 'draw/a family’s names and Related’s link to their sets');
  const avoid = layers(overview).find((n) => n.type === 'TEXT' && String(n.characters).startsWith('The target is a different'))!;
  ok(avoid._own._list === 'UNORDERED' && !String(avoid.characters).includes('`') && avoid._own._runs.length === 2, 'draw/When not to use is a list, its code in the code face');
  is(await d.mark(), 5, 'draw/every part has its number');
  is(layers(f).filter((n) => /^part \d+$/.test(n.name)).map((n) => Number(n.name.slice(5))).sort(), [1, 2, 3, 4, 5], 'draw/each number once');
  ok(layers(f).filter((n) => /^part \d+$/.test(n.name)).every((n) => n.parent.name === 'Numbered' && n.layoutPositioning === 'ABSOLUTE'), 'draw/a number is beside its example, never inside it');
  is(texts(guidance).filter((t) => t === 'Do' || t === 'Don’t'), ['Do', 'Don’t'], 'draw/one Do and one Don’t');
  set.remove(); f.remove();
  // Pinned before anything is on it (#6685): as each example is made, the stage it goes on already has its mode.
  const thin = setInDocs(F.host, F.page, 'divider', F.brand), pinned: number[] = [];
  const spied = new Proxy(thin, { get: (t, k) => (k !== 'children' ? Reflect.get(t, k) : t.children.map((m: Any) => new Proxy(m, { get: (n, key) => (key !== 'createInstance' ? Reflect.get(n, key) : () => { const on = F.page.findAll((x: Any) => x.name === 'Stage').at(-1); pinned.push(Object.keys(on.explicitVariableModes).length); return n.createInstance(); }) }))) });
  const e = await drawUsage(F.host.api, F.parts, spied, planUsage(def('divider'), { modes, names }), ctx());
  is(pinned.slice(0, 4), [1, 1, 1, 1], 'draw/pinned first: a stage has its mode before an example is made for it');
  thin.remove(); (e.frame as Any).remove();
}
{
  // A brand with fewer sizes: the ones it has, and no default standing in for the rest.
  const set = setInDocs(F.host, F.page, 'button', F.brand, (n) => !n.includes('size=large')), plan = planUsage(def('button'), { modes, names });
  const d = await drawUsage(F.host.api, F.parts, set, plan, ctx()), f = d.frame as Any;
  const sizes = f.findAll((n: Any) => n.name === 'Sizes')[0];
  is(sizes.findAll((n: Any) => n.name === 'Example').map((e: Any) => /size=(\w+)/.exec(e.children[0].mainComponent.name)![1]), ['small', 'medium'], 'sizes/one turned off is left out');
  ok(memberFor(set, { size: 'large' }) === undefined, 'sizes/a value the set lacks has no variant');
  const whole = setInDocs(F.host, F.page, 'button', F.brand);
  ok(JSON.stringify(usageExamples(set, plan)) !== JSON.stringify(usageExamples(whole, plan)), 'sizes/the examples a sheet shows say when that moves');
  set.remove(); whole.remove(); f.remove();
}
{
  // A provider's black button on the dark stage (#5242).
  const set = setInDocs(F.host, F.page, 'sign-in-button', F.brand), d = await drawUsage(F.host.api, F.parts, set, planUsage(def('sign-in-button'), { modes, names }), ctx()), f = d.frame as Any;
  const dark = f.findAll((n: Any) => n.name === 'Stage')[1], one = dark.children[0];
  ok(/provider=apple,/.test(one.children[0].mainComponent.name) && !/style=black/.test(one.children[0].mainComponent.name), 'dark/an example whose own color doesn’t read there is the variant that does');
  is(one.children[1].characters, 'apple, dark · White', 'dark/and its caption says which');
  set.remove(); f.remove();
}
{
  // The brand's title font isn't on this computer.
  const B = fileOf('aurora'); await ensureDocsParts(B.host.api, B.parts, PARTS); B.host.current = B.page;
  const set = setInDocs(B.host, B.page, 'divider', B.brand), m = await panelModes(B.host.api), plan = planUsage(def('divider'), { modes: m.modes, names });
  const face = B.host.styles.find((s) => /\/?display\//.test(s.name))!.fontName;
  B.host.refuse.add(`${face.family}|${face.style}`); B.host.loaded.delete(`${face.family}|${face.style}`);
  let d: Awaited<ReturnType<typeof drawUsage>> | null = null, why = '';
  try { d = await drawUsage(B.host.api, B.parts, set, plan, { modes: m.pin, links: {}, brand: 'Aurora' }); } catch (e) { why = (e as Error).message; }
  const all = d ? texts(d.frame).join('\n') : why;
  is([plan.title, plan.lede, ...plan.sheets.flatMap((s) => s.notes.flatMap((n) => [n.title, ...n.text]))].map((w) => codeRuns(w).text).filter((w) => !all.includes(w)), [], 'fonts/no word is lost to a font this computer lacks');
  ok(!!d?.misses.some((x) => x.startsWith(face.family)), 'fonts/and the font is named');
}
{
  // The host refuses partway: nothing is left on the page, and the shared parts stay.
  const G = fileOf('harbor'); G.host.current = G.page;
  const set = setInDocs(G.host, G.page, 'button', G.brand), m = await panelModes(G.host.api), plan = planUsage(def('button'), { modes: m.modes, names });
  await ensureDocsParts(G.host.api, G.parts, PARTS);
  for (const at of [0, 1, 9, 30]) {
    G.host.failInstance = at;
    let threw = false;
    try { await wholeDraw(G.host.api, (api, made) => drawUsage(api as Any, G.parts, set, plan, { modes: m.pin, links: {}, brand: null }, made)); } catch { threw = true; }
    G.host.failInstance = Infinity;
    is([threw, G.page.children.map((n: Any) => n.name), G.parts.children.length], [true, ['button'], 6], `refused/at instance ${at + 1}: nothing is left on the page`);
  }
}

// ── what they cost, beside the panel they took the place of ──
/** Each component's panel as the last release drew it into this host: its layers, then its writes and reads (#6811). */
const PANEL: Record<string, [number, number]> = {
  'focus-ring': [429, 23926], button: [911, 89868], 'wallet-button': [665, 35781], 'sign-in-button': [685, 39228], 'icon-button': [776, 46088],
  'toggle-button': [700, 40550], 'field-label': [623, 32458], 'field-message': [466, 32323], 'text-field': [829, 67583], textarea: [884, 144408],
  'checkbox-row': [636, 34888], 'radio-row': [643, 35065], 'choice-tile-group': [1014, 93007], 'switch-row': [636, 34554], select: [777, 52949],
  veil: [522, 27680], image: [534, 32332], badge: [818, 46668], avatar: [680, 41506], tag: [804, 52891],
  tabs: [621, 33357], divider: [688, 38506], accordion: [969, 70019], list: [536, 30298], 'segmented-control': [549, 32099],
  link: [868, 49637], dialog: [865, 74746], 'password-field': [876, 78923], toast: [540, 36749], breadcrumbs: [682, 37852],
  counter: [734, 44875], pagination: [917, 65304], progress: [1010, 74058], 'search-field': [829, 67547], 'card-number-field': [833, 67750],
  'number-input': [926, 80411], banner: [720, 48279], slider: [1131, 158423], 'code-input': [689, 42935], 'page-nav': [503, 27162],
  skeleton: [584, 37279], popover: [522, 33972], steps: [594, 32446], menu: [500, 26311], title: [623, 32489],
  tooltip: [500, 33104],
};
{
  const over: string[] = [], missed: string[] = [], sum = [0, 0];
  for (const x of leads) {
    const s = setInDocs(F.host, F.page, x.id, F.brand), a = F.host.writes + F.host.reads, d = await drawUsage(F.host.api, F.parts, s, planUsage(x, { modes, names }), ctx());
    await d.mark();
    const calls = F.host.writes + F.host.reads - a, n = layers(d.frame).length, [pn, was] = PANEL[x.id] ?? [900, 60000];
    if (d.misses.length) missed.push(`${x.id}: ${d.misses.join('; ')}`);
    s.remove(); (d.frame as Any).remove();
    if (n > pn || calls > was) over.push(`${x.id}: ${n} layers and ${calls} calls, over ${pn} and ${was}`);
    sum[0] += n; sum[1] += calls;
  }
  is(missed, [], `every/all ${leads.length} components draw with nothing missed`);
  is(over, [], 'cost/no component’s sheets take more layers or more calls to Figma than its panel did');
  console.log(`    ${leads.length} components: ${sum[0]} layers, ${sum[1]} calls`);
}

console.log(failed ? `\n${failed} FAILED of ${count}` : `\n✅ ALL PASS — ${count} assertions executed`);
if (failed) process.exit(1);
